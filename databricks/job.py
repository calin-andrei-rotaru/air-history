# Databricks notebook source
# Install the repository as a workspace Git folder before running this notebook.
# In a notebook cell, install only the non-runtime dependencies, then restart Python:
# %pip install requests==2.32.3 pyarrow==19.0.1 jsonschema==4.23.0 tzdata==2025.2
# Do not replace the workspace's built-in Spark or Delta packages.

from pathlib import Path
import sys

dbutils.widgets.text("repo_path", "")
dbutils.widgets.text("raw_path", "")
dbutils.widgets.text("output_path", "")
dbutils.widgets.text("snapshot_path", "")
dbutils.widgets.text("start", "2026-10-12")
dbutils.widgets.text("end", "2026-11-11")

repo = dbutils.widgets.get("repo_path")
if not repo:
    raise ValueError("Set repo_path to the workspace Git folder containing pipeline/")
sys.path.insert(0, repo)

from pipeline.run import run

paths = {name: dbutils.widgets.get(name) for name in ("raw_path", "output_path", "snapshot_path")}
if any(not p.startswith("/Volumes/") for p in paths.values()):
    raise ValueError("Set all data paths to confirmed Unity Catalog Volume paths")

snapshot, report = run(Path(paths["raw_path"]), Path(paths["output_path"]), dbutils.widgets.get("start"), dbutils.widgets.get("end"), Path(paths["snapshot_path"]), storage="delta")
dbutils.notebook.exit(__import__("json").dumps({"snapshot_path": paths["snapshot_path"], "silverKeyCount": report["silverKeyCount"], "generatedAt": snapshot["generatedAt"]}))
