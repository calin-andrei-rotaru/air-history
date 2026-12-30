from datetime import datetime, timedelta
import json
from pathlib import Path

import pytest
from pyspark.sql import functions as F

from pipeline.ingest import window
from pipeline.transform import calendar, silver, gold
from pipeline.run import validate, records

SCHEMA = "Samplingpoint string, Pollutant int, Start string, End string, Value string, Unit string, AggType string, Validity int, Verification int, ResultTime string, DataCapture string, batchId string, sourceFile string"


def frame(spark, rows, schema):
    # File fixtures avoid Windows Python-worker startup/socket races, while
    # exercising the same Spark expressions as production Parquet input.
    import hashlib
    names = [part.strip().split()[0] for part in schema.split(",")]
    payload = "\n".join(json.dumps(dict(zip(names, r))) for r in rows)
    path = Path("data/test-fixtures") / (hashlib.sha256(payload.encode()).hexdigest() + ".json")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(payload, encoding="utf-8")
    return spark.read.schema(schema).json(str(path.resolve()))


def row(hour=0, value="20", batch="a", validity=1, start=None, result="2026-01-02 00:00:00"):
    t = datetime(2026, 1, 1) + timedelta(hours=hour)
    return ("RO/SPO-RO0083A_00005_101", 5, start or str(t), str(t + timedelta(hours=1)), value, "ug.m-3", "hour", validity, 3, result, None, batch, "test.parquet")


def test_overlap_is_idempotent_and_revisions_are_not_silently_selected(spark):
    source = frame(spark, [row(), row(batch="b"), row(hour=1), row(hour=1, value="40", batch="b", result="2026-02-02 00:00:00")], SCHEMA)
    once = records(silver(source).orderBy("startUtc"))
    twice = records(silver(source.unionByName(source)).orderBy("startUtc"))
    assert [(r["observationKey"], r["numericValue"], r["isValid"]) for r in once] == [(r["observationKey"], r["numericValue"], r["isValid"]) for r in twice]
    assert len(once) == 2
    assert once[0]["variantCount"] == 1 and once[0]["isValid"]
    assert once[1]["variantCount"] == 2 and once[1]["rejectionReason"] == "conflicting_revision"


@pytest.mark.parametrize("day,end,expected", [("2026-03-29", "2026-03-30", 23), ("2026-10-25", "2026-10-26", 25), ("2026-01-01", "2026-01-02", 24)])
def test_calendar_counts_real_local_hours(spark, day, end, expected):
    assert calendar(spark, day, end).count() == expected


def test_missing_hours_suppress_daily_means_and_missing_days_remain(spark):
    # EEA fixed UTC+1 midnight is Bucharest 01:00 in January.
    source = frame(spark, [row(hour=h) for h in range(17)], SCHEMA)
    _, daily, _ = gold(spark, silver(source), "2026-01-01", "2026-01-03")
    days = records(daily.orderBy("date"))
    assert days[0]["validCount"] == 17 and days[0]["expectedCount"] == 24 and days[0]["mean"] is None
    assert days[1]["validCount"] == 0 and days[1]["mean"] is None
    _, threshold, _ = gold(spark, silver(frame(spark, [row(hour=h) for h in range(18)], SCHEMA)), "2026-01-01", "2026-01-02")
    assert records(threshold)[0]["mean"] == 20


def test_invalid_and_unparseable_rows_are_retained(spark):
    data = records(silver(frame(spark, [row(validity=-1), row(hour=1, start="broken"), row(hour=2, validity=3)], SCHEMA)).withColumn("startUtc", F.date_format("startUtc", "yyyy-MM-dd'T'HH:mm:ss.SSSX")))
    assert len(data) == 3
    assert {r["rejectionReason"] for r in data} == {"invalid_source_flag", "unparseable_timestamp", None}
    valid = next(r for r in data if r["isValid"])
    assert valid["startUtc"] == "2026-01-01T01:00:00.000Z"  # fixed +01 -> UTC


def test_heatmap_samples_count_repeated_dst_hour(spark):
    cal = calendar(spark, "2026-10-25", "2026-10-26")
    assert cal.where("hour=3").count() == 2


def test_invalid_interval_does_not_inflate_expected_coverage(spark):
    bad = list(row())
    bad[3] = "2026-01-01 02:00:00"
    source = frame(spark, [row(), tuple(bad), row(hour=1, validity=None)], SCHEMA)
    _, daily, _ = gold(spark, silver(source), "2026-01-01", "2026-01-02")
    day = records(daily)[0]
    assert day["expectedCount"] == 24 and day["validCount"] == 1


def test_contract_rejects_corrupted_coverage():
    path = Path("web/public/data/snapshot.json")
    if not path.exists():
        pytest.skip("Run the real-data backfill to exercise snapshot contract")
    snapshot = json.loads(path.read_text(encoding="utf-8"))
    validate(snapshot)
    snapshot["series"][0]["daily"][0]["validCount"] = 100
    with pytest.raises(ValueError):
        validate(snapshot)


def test_means_on_a_rounding_edge_do_not_depend_on_row_order(spark):
    # The exact mean is 14.38245. Binary sums land on either side of it, depending on order.
    values = ["10.1", "13.3", "15.7", "18.4298"] * 6
    means = set()
    for order in (values, sorted(values), sorted(values, reverse=True)):
        source = frame(spark, [row(hour=h - 1, value=v) for h, v in enumerate(order)], SCHEMA)
        _, daily, _ = gold(spark, silver(source), "2026-01-01", "2026-01-02")
        means.add(records(daily)[0]["mean"])
    assert means == {14.3825}
