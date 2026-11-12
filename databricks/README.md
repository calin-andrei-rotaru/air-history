# Databricks run preparation — not yet verified

No workspace exists yet (confirmed by the owner). There is no job ID, run ID,
or exported Databricks snapshot. This is a setup guide, not run evidence.

Free Edition currently provides serverless compute and restricts outbound network
access: [official limitations](https://docs.databricks.com/aws/en/getting-started/free-edition-limitations).
Run `pipeline.ingest` locally, not inside that workspace.

1. Create a workspace and a Unity Catalog managed volume supported by that
   workspace, e.g. `/Volumes/workspace/default/air_history`. Confirm the actual
   catalog/schema/volume names; do not assume this example exists.
2. Import the repository into a workspace Git folder. Upload one entire local
   `data/raw/<batchId>/` directory, including `manifest.json`, `urls.csv`,
   `stations.json` and all five original Parquet files, under the volume's `raw/`.
   Preserve folder names and checksums.
3. Open `databricks/job.py` as a notebook. Install the non-runtime dependencies
   listed at its top in a separate `%pip` cell and restart Python. Keep the
   workspace's built-in PySpark/Delta. Local baseline is Python 3.11, Java 17,
   Spark 3.5.3 and Delta 3.2.0; record actual workspace runtime compatibility.
4. Create a serverless notebook job with the six path/date parameters shown in
   the notebook, plus `repo_path`. Use volume paths for raw, processed and
   snapshot outputs. This writes Silver/Gold as Delta using the same functions
   tested locally. Bronze preparation retains raw checksums and emits Parquet
   with source metadata in the volume. No external download is performed.
5. Run once, then repeat with the overlapping batch. Download `snapshot.json`
   and `profile.json` through the volume browser. Validate the downloaded JSON
   with `pipeline.run.validate`; compare key counts and all daily/heatmap values
   against the local output before copying it into `web/public/data/`.
6. Save the exact job configuration, runtime, workspace URL, job ID, run IDs,
   timestamps, task output, profile, snapshot hash and comparison results under
   `docs/evidence/`. Never save tokens.

Terraform-managed Databricks jobs are deferred until API/provider support and the
working job configuration are verified in the actual workspace.
