"""Shared local/Databricks PySpark transformations; no network access."""
from pyspark.sql import Window, functions as F

from pipeline.ingest import window

KEY = ["Samplingpoint", "Pollutant", "AggType", "startUtc", "endUtc"]
PAYLOAD = ["Value", "Unit", "Validity", "Verification", "DataCapture"]


def silver(bronze):
    normalized = (bronze.withColumn("startUtc", F.to_utc_timestamp(F.expr("try_cast(Start as timestamp)"), "+01:00"))
                  .withColumn("endUtc", F.to_utc_timestamp(F.expr("try_cast(End as timestamp)"), "+01:00"))
                  .withColumn("numericValue", F.expr("try_cast(Value as double)"))
                  .withColumn("stationId", F.regexp_extract("Samplingpoint", r"(RO\d{4}[AR])", 1))
                  .withColumn("payloadHash", F.sha2(F.to_json(F.struct(*[F.col(c) for c in PAYLOAD]), options={"ignoreNullFields": "false"}), 256))
                  .withColumn("observationKey", F.sha2(F.to_json(F.struct(*[F.col(c) for c in KEY])), 256)))
    # ResultTime is result generation, not a guaranteed revision sequence. Never
    # silently choose a changed reading by download time or by ResultTime.
    variants = normalized.groupBy("observationKey").agg(F.countDistinct("payloadHash").alias("variantCount"))
    order = Window.partitionBy("observationKey").orderBy(F.col("ResultTime").desc_nulls_last(), "payloadHash", "batchId", "sourceFile")
    unique = normalized.withColumn("rank", F.row_number().over(order)).where("rank=1").drop("rank").join(variants, "observationKey")
    reason = (F.when(F.col("startUtc").isNull() | F.col("endUtc").isNull(), "unparseable_timestamp")
              .when(~F.coalesce(F.col("AggType") == "hour", F.lit(False)) | ((F.col("endUtc").cast("long") - F.col("startUtc").cast("long")) != 3600), "non_hourly_interval")
              .when((F.col("startUtc").cast("long") % 3600) != 0, "unaligned_interval")
              .when(~F.col("Pollutant").isin(5, 6001) | (F.col("stationId") == ""), "unknown_series")
              .when(F.col("variantCount") > 1, "conflicting_revision")
              .when(~F.coalesce(F.col("Validity").isin(1, 2, 3), F.lit(False)), "invalid_source_flag")
              .when(F.col("numericValue").isNull() | F.isnan("numericValue") | (F.abs(F.col("numericValue")) == float("inf")), "invalid_value")
              .when(~F.coalesce(F.col("Unit").isin("ug.m-3", "ug/m3"), F.lit(False)), "unsupported_unit"))
    return unique.withColumn("rejectionReason", reason).withColumn("isValid", F.col("rejectionReason").isNull())


def calendar(spark, start, end):
    begin, finish = window(start, end)
    hours = int((finish - begin).total_seconds() / 3600)
    # Build entirely in Spark. Aware UTC epoch boundaries avoid conversion through
    # the host's timezone when Python and Spark have different session zones.
    return (spark.range(hours)
            .withColumn("startUtc", F.timestamp_seconds(F.lit(int(begin.timestamp())) + F.col("id") * 3600))
            .withColumn("local", F.from_utc_timestamp("startUtc", "Europe/Bucharest"))
            .select("startUtc", F.date_format("local", "yyyy-MM-dd").alias("date"), ((F.dayofweek("local") + 5) % 7).alias("weekday"), F.hour("local").alias("hour")))


def gold(spark, observations, start, end):
    begin, finish = window(start, end)
    data = observations.where((F.col("startUtc") >= F.lit(begin)) & (F.col("startUtc") < F.lit(finish)))
    series = data.select("stationId", "Pollutant", "Samplingpoint", "Unit").distinct()
    # Mixing instruments or units inflates coverage and must be resolved explicitly.
    if series.groupBy("stationId", "Pollutant").count().where("count > 1").count():
        raise ValueError("Multiple sampling points/units for a station/pollutant; select a canonical series first")
    grid = series.crossJoin(calendar(spark, start, end))
    hour_data = data.where("AggType = 'hour' AND endUtc = startUtc + INTERVAL 1 HOUR").select("Samplingpoint", "Pollutant", "startUtc", "isValid", "endUtc", F.expr("try_cast(Value as decimal(28,18))").alias("exactValue"))
    # Average exact decimals. Binary sums depend on row order, which can flip the last
    # published digit when a mean sits exactly on a rounding edge.
    joined = grid.join(hour_data, ["Samplingpoint", "Pollutant", "startUtc"], "left")
    groups = ["stationId", "Pollutant", "Unit"]

    def aggregate(keys, suppress):
        result = joined.groupBy(*groups, *keys).agg(F.count("startUtc").alias("expectedCount"), F.sum(F.when(F.col("isValid"), 1).otherwise(0)).alias("validCount"), F.avg(F.when(F.col("isValid"), F.col("exactValue"))).alias("mean"))
        enough = (F.col("validCount") >= F.col("expectedCount") * .75) if suppress else (F.col("validCount") > 0)
        return result.withColumn("mean", F.when(enough, F.round("mean", 4).cast("double"))).withColumn("coverage", F.col("validCount") / F.col("expectedCount"))

    return data, aggregate(["date"], True), aggregate(["weekday", "hour"], False)
