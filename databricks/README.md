# Databricks job

**Verified on 30 December 2026** in a Free Edition workspace, on serverless compute.
Two consecutive runs over 78,096 raw rows, half of them an exact replay of the other
half, kept 39,048 Silver keys and gave the same Gold SHA-256 as the local Spark 3.5
run. [Run evidence](../docs/evidence/databricks-run.json).

The first two runs exposed a rounding problem: means that sit exactly on a rounding
edge changed by 0.0001 between runs, because binary sums depend on row order. The
pipeline now averages exact decimals, with a regression test.

Not done: a schedule, automatic publishing to the website, and incremental loads.
Every run recomputes all batches in the volume.

`databricks.yml` in the repository root describes one serverless job, a schema
and a managed volume. Silver and Gold become managed Delta tables in
`workspace.air_history`: `silver`, `gold_daily` and `gold_heatmap`. The volume
`files` keeps the original batches, Bronze Parquet, `profile.json` and
`snapshot.json`.

[Free Edition](https://docs.databricks.com/aws/en/getting-started/free-edition-limitations)
has serverless compute only and restricts outbound network access, so download
the data on your own computer. It is never downloaded inside the job.

## Run it

Needs the [Databricks CLI](https://docs.databricks.com/dev-tools/cli/install) 1.0 or newer
and a workspace. Sign in once:

```sh
databricks auth login --host https://<workspace>.cloud.databricks.com --profile air-history
```

Then, from the repository root:

```sh
# 1. Download a batch (see docs/implementation.md for the local Python setup)
python -m pipeline.ingest --start 2026-10-12 --end 2026-11-11

# 2. Create the schema, volume and job
databricks bundle validate --strict --profile air-history
databricks bundle deploy --profile air-history

# 3. Upload the original files, keeping the batch folder
databricks fs cp -r data/raw dbfs:/Volumes/workspace/air_history/files/raw --profile air-history

# 4. Run, then fetch the results
databricks bundle run air_history --profile air-history
databricks fs cp dbfs:/Volumes/workspace/air_history/files/snapshot.json artifacts/snapshot.json --profile air-history
```

If your catalog is not called `workspace`, add `--var catalog=<name>` to the
`bundle` commands and change the volume paths.

To record a new run, save the job and run IDs, runtime, timestamps, profile and
the comparison with the local output under `docs/evidence/`. Never save tokens.
