"""Run Bronze -> Silver -> Gold -> validated JSON, locally or in Databricks."""
import argparse
import hashlib
import json
import os
import math
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pyarrow as pa
import pyarrow.parquet as pq
from jsonschema import Draft202012Validator, FormatChecker
from pyspark.sql import SparkSession, functions as F

from pipeline.ingest import SOURCE, window
from pipeline.transform import silver, gold


def spark_session():
    builder = SparkSession.builder.appName("iasi-air-history")
    if not os.environ.get("DATABRICKS_RUNTIME_VERSION"):
        builder = builder.master("local[2]").config("spark.sql.shuffle.partitions", "4").config("spark.driver.bindAddress", "127.0.0.1").config("spark.driver.host", "127.0.0.1").config("spark.ui.enabled", "false")
    spark = builder.getOrCreate()
    spark.conf.set("spark.sql.session.timeZone", "UTC")
    if not os.environ.get("DATABRICKS_RUNTIME_VERSION"):
        spark.conf.set("spark.sql.jsonGenerator.ignoreNullFields", "false")
        spark.sparkContext.setLogLevel("ERROR")
    return spark


def prepare_bronze(raw, output):
    """Bridge EEA timestamp[ns] to Spark timestamp[us], preserving originals."""
    files, manifests, stations, profiles = [], [], {}, []
    for path in sorted(raw.glob("*/manifest.json")):
        m = json.loads(path.read_text(encoding="utf-8"))
        manifests.append(m)
        metadata = json.loads((path.parent / "stations.json").read_text(encoding="utf-8"))
        for f in metadata["features"]:
            a = f["attributes"]
            stations[a["AirQualityStationEoICode"]] = {"id": a["AirQualityStationEoICode"], "name": a["AQStationName"], "latitude": f["geometry"]["y"], "longitude": f["geometry"]["x"]}
        for item in m["files"]:
            source = path.parent / item["name"]
            if hashlib.sha256(source.read_bytes()).hexdigest() != item["sha256"]:
                raise ValueError(f"Checksum mismatch: {source}")
            table = pq.read_table(source)
            profiles.append({"batchId": m["batchId"], "file": item["name"], "rows": table.num_rows, "schema": str(table.schema)})
            # Cast timestamps to strings to retain malformed records in a future
            # input batch; try_cast in Silver classifies them without dropping.
            for name in ("Start", "End", "ResultTime"):
                table = table.set_column(table.schema.get_field_index(name), name, table[name].cast(pa.string()))
            for name, value in {"batchId": m["batchId"], "sourceFile": item["url"], "sourceSha256": item["sha256"], "retrievedAt": m["retrievedAt"]}.items():
                table = table.append_column(name, pa.array([value] * table.num_rows))
            target = output / "bronze" / m["batchId"] / item["name"]
            target.parent.mkdir(parents=True, exist_ok=True)
            pq.write_table(table, target)
            files.append(str(target.resolve()))
    if not files:
        raise ValueError("No complete raw batch manifests found")
    if len({m['query']['dataset'] for m in manifests}) != 1:
        raise ValueError("Do not mix E1a and E2a batches in one raw root")
    return files, manifests, stations, profiles


def records(frame):
    """Collect small demo outputs via JVM JSON (avoids Windows socket resets)."""
    if os.name == "nt":
        values = frame._jdf.toJSON().collectAsList()
        joined = frame.sparkSession._jvm.java.lang.String.join("\n", values)
        return [json.loads(line) for line in joined.splitlines()]
    return [r.asDict() for r in frame.collect()]


def write_frame(frame, path, tables=None):
    if tables:
        # Unity Catalog managed table. Databricks does not store Delta tables in volumes.
        frame.write.format("delta").mode("overwrite").option("overwriteSchema", "true").saveAsTable(f"{tables}.{path.name}")
    else:
        # The demo fits in memory. Arrow handles local persistence on Windows
        # without untrusted third-party winutils/hadoop.dll binaries.
        rows = records(frame)
        path.parent.mkdir(parents=True, exist_ok=True)
        if rows:
            pq.write_table(pa.Table.from_pylist(rows), path.with_suffix(".parquet"))


def validate(snapshot):
    contract = Path(__file__).with_name("snapshot.schema.json")
    Draft202012Validator(json.loads(contract.read_text(encoding="utf-8")), format_checker=FormatChecker()).validate(snapshot)
    begin, finish = window(snapshot["window"]["start"], snapshot["window"]["endExclusive"])
    first = datetime.fromisoformat(snapshot["window"]["start"])
    dates = [(first + timedelta(days=i)).date().isoformat() for i in range(30)]
    if (datetime.fromisoformat(snapshot["window"]["endExclusive"]) - first).days != 30:
        raise ValueError("Snapshot must cover exactly 30 consecutive local dates")
    station_ids = [s["id"] for s in snapshot["stations"]]
    if len(station_ids) != len(set(station_ids)):
        raise ValueError("Duplicate stations")
    seen = set()
    for series in snapshot["series"]:
        key = (series["stationId"], series["pollutant"])
        if key in seen:
            raise ValueError("Duplicate snapshot series")
        seen.add(key)
        if series["stationId"] not in station_ids:
            raise ValueError("Unknown station in series")
        if len(series["daily"]) != snapshot["window"]["days"] or len(series["heatmap"]) != 168:
            raise ValueError("Incomplete daily/heatmap grid")
        for point in series["daily"] + series["heatmap"]:
            valid, expected = point["validCount"], point["expectedCount"]
            if not 0 <= valid <= expected or abs(point["coverage"] - valid / expected) > 1e-9:
                raise ValueError("Invalid coverage")
            if point["mean"] is not None and valid == 0:
                raise ValueError("Mean without valid samples")
            if point["mean"] is not None and not math.isfinite(point["mean"]):
                raise ValueError("Non-finite mean")
        if [p["date"] for p in series["daily"]] != dates:
            raise ValueError("Daily dates must be ordered and complete")
        if {(p["weekday"], p["hour"]) for p in series["heatmap"]} != {(w, h) for w in range(7) for h in range(24)}:
            raise ValueError("Heatmap coordinates must be unique and complete")
        for point in series["daily"]:
            day_end = (datetime.fromisoformat(point["date"]) + timedelta(days=1)).date().isoformat()
            lo, hi = window(point["date"], day_end)
            if point["expectedCount"] != (hi - lo).total_seconds() / 3600:
                raise ValueError("Daily expected count disagrees with local-day boundaries")
            if point["validCount"] < .75 * point["expectedCount"] and point["mean"] is not None:
                raise ValueError("Low-coverage daily mean must be null")
        if sum(p["validCount"] for p in series["daily"]) != sum(p["validCount"] for p in series["heatmap"]) or sum(p["expectedCount"] for p in series["heatmap"]) != (finish - begin).total_seconds() / 3600:
            raise ValueError("Daily and hourly counts disagree")
        if series["latestMeasurement"]:
            latest = datetime.fromisoformat(series["latestMeasurement"].replace("Z", "+00:00"))
            if not begin < latest <= finish:
                raise ValueError("Latest measurement lies outside the snapshot window")


def run(raw, output, start, end, snapshot_path, tables=None):
    """tables: a Unity Catalog "catalog.schema" for Silver/Gold; None writes local Parquet."""
    files, manifests, stations, profiles = prepare_bronze(raw, output)
    spark = spark_session()
    try:
        bronze = spark.read.parquet(*files)
        observations = silver(bronze)
        if not os.environ.get("DATABRICKS_RUNTIME_VERSION"):
            observations = observations.cache()  # Serverless compute does not support caching.
        data, daily, heatmap = gold(spark, observations, start, end)
        daily_rows = records(daily.orderBy("stationId", "Pollutant", "date"))
        heat_rows = records(heatmap.orderBy("stationId", "Pollutant", "weekday", "hour"))
        latest_rows = {(r["stationId"], r["Pollutant"]): r["latest"] for r in records(data.where("isValid").groupBy("stationId", "Pollutant").agg(F.date_format(F.max("endUtc"), "yyyy-MM-dd'T'HH:mm:ssXXX").alias("latest")))}
        series = []
        for station, pollutant, unit in sorted({(r["stationId"], r["Pollutant"], r["Unit"]) for r in daily_rows}):
            def points(rows):
                return [{k: v for k, v in r.items() if k not in ("stationId", "Pollutant", "Unit")} for r in rows if r["stationId"] == station and r["Pollutant"] == pollutant]
            latest = latest_rows.get((station, pollutant))
            if isinstance(latest, str):
                latest = datetime.fromisoformat(latest.replace("Z", "+00:00"))
            series.append({"stationId": station, "pollutant": "PM10" if pollutant == 5 else "PM2.5", "sourceUnit": unit, "unit": "µg/m³", "latestMeasurement": latest.replace(tzinfo=timezone.utc).isoformat() if latest else None, "daily": points(daily_rows), "heatmap": points(heat_rows)})
        window_days = (datetime.fromisoformat(end) - datetime.fromisoformat(start)).days
        snapshot = {"schemaVersion": 1, "city": "Iași", "generatedAt": datetime.now(timezone.utc).isoformat(), "window": {"start": start, "endExclusive": end, "days": window_days, "timezone": "Europe/Bucharest"}, "source": {"name": "European Environment Agency", "url": SOURCE, "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0/", "dataset": "E2a · provisional" if manifests[0]["query"]["dataset"] == 1 else "E1a · verified", "sourceTimezone": "+01:00", "attribution": "© European Environment Agency; measurements reported by Romania. Aggregated by Iași Air History.", "batchIds": [m["batchId"] for m in manifests]}, "latestMeasurement": max((s["latestMeasurement"] for s in series if s["latestMeasurement"]), default=None), "stations": [stations[k] for k in sorted({s["stationId"] for s in series})], "series": series}
        validate(snapshot)
        write_frame(observations, output / "silver", tables)
        write_frame(daily, output / "gold_daily", tables)
        write_frame(heatmap, output / "gold_heatmap", tables)
        reasons = {str(r.get("rejectionReason")): r["count"] for r in records(data.groupBy("rejectionReason").count())}
        report = {"rawRows": sum(p["rows"] for p in profiles), "silverKeyCount": observations.count(), "windowRows": data.count(), "rejectionCountsInWindow": reasons, "files": profiles, "coverage": [{"stationId": s["stationId"], "pollutant": s["pollutant"], "validHours": sum(p["validCount"] for p in s["daily"]), "expectedHours": sum(p["expectedCount"] for p in s["daily"]), "publishedDays": sum(p["mean"] is not None for p in s["daily"])} for s in series]}
        output.mkdir(parents=True, exist_ok=True)
        (output / "profile.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
        snapshot_path.parent.mkdir(parents=True, exist_ok=True)
        temp = snapshot_path.with_suffix(".tmp")
        temp.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2, allow_nan=False), encoding="utf-8")
        temp.replace(snapshot_path)
        archive = output / "snapshots" / f"v1-{start}-{end}-{hashlib.sha256(snapshot_path.read_bytes()).hexdigest()[:12]}.json"
        archive.parent.mkdir(parents=True, exist_ok=True)
        archive.write_bytes(snapshot_path.read_bytes())
        print(json.dumps({k: v for k, v in report.items() if k != "files"}, indent=2))
        return snapshot, report
    finally:
        if not os.environ.get("DATABRICKS_RUNTIME_VERSION"):
            spark.stop()


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--raw", type=Path, default=Path("data/raw"))
    p.add_argument("--output", type=Path, default=Path("data/processed"))
    p.add_argument("--start", required=True)
    p.add_argument("--end", required=True)
    p.add_argument("--snapshot", type=Path, default=Path("web/public/data/snapshot.json"))
    a = p.parse_args()
    run(a.raw, a.output, a.start, a.end, a.snapshot)
