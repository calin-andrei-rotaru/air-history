"""Databricks job entry point. Paths are Unity Catalog volumes; Silver/Gold become managed Delta tables."""
import argparse
import json
import sys
from pathlib import Path


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--repo", required=True, help="Workspace folder that contains pipeline/")
    p.add_argument("--volume", type=Path, required=True, help="/Volumes/<catalog>/<schema>/<volume>, with batches under raw/")
    p.add_argument("--tables", required=True, help="<catalog>.<schema> for the Delta tables")
    p.add_argument("--start", required=True, help="First Bucharest date, inclusive")
    p.add_argument("--end", required=True, help="Last Bucharest date, exclusive")
    a = p.parse_args()
    if not str(a.volume).startswith("/Volumes/"):
        raise ValueError("--volume must be a Unity Catalog volume path")
    sys.path.append(a.repo)
    from pipeline.run import run

    snapshot, report = run(a.volume / "raw", a.volume / "processed", a.start, a.end, a.volume / "snapshot.json", a.tables)
    print(json.dumps({"silverKeyCount": report["silverKeyCount"], "generatedAt": snapshot["generatedAt"]}))


if __name__ == "__main__":
    main()
