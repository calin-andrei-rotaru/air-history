# Databricks job

**Not run on Databricks yet.** The code has been checked against Spark 4 through
Spark Connect on a local machine, with a made-up batch: the results equal the
local Spark 3.5 run. That check replaces Delta with Parquet, so Delta tables,
volumes and the job itself are still unverified.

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

After a verified run, save the job and run IDs, runtime, timestamps, profile and
the comparison with the local output under `docs/evidence/`. Never save tokens.
