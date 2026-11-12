# Iași Air History — Codex handover

## Start here

> Read this handover and inspect the workspace. Start with Milestone 1. Fetch and profile a real EEA sample for Iași, then implement and test the first end-to-end slice locally. Use the actual source schema. Continue with the dashboard and deployment preparation as far as the available accounts and permissions allow. Report what ran, what the data showed, and any remaining blockers.

**Project status.** This is an implementation brief. No repo, dataset extract, Databricks job, cloud resources, or Vercel deployment has been verified.

**Product.** Build a portfolio app that shows how measured particulate pollution in Iași varied by monitoring station and time of day over a 30-day period. A visitor should be able to select a station and PM2.5 or PM10, see the daily trend, and spot typical hourly patterns and data gaps. The portfolio evidence is the reproducible Python/PySpark pipeline, a verified Databricks run, and the infrastructure needed to publish its output.

## 1. Prove the source

- Start with the [EEA Air Quality Download Service](https://www.eea.europa.eu/en/datahub/datahubitem-view/778ef9f5-6293-4846-badd-56a29c70880d). Follow its current API documentation. Verify reuse terms and record the source and attribution in the README and dashboard.
- Fetch 30 consecutive days of actual hourly Romanian measurements. Identify Iași stations using station metadata and stable source IDs. Record the exact query, chosen dates, station IDs and names, available pollutants, units, validity fields, row counts, and coverage by station and pollutant.
- Prefer a recent window with usable coverage. If recent data is incomplete, find a usable historical window and date the demo visibly. If PM2.5 coverage is absent, ship PM10 first and document the observed limitation. Keep synthetic data confined to tests.

## 2. Build the pipeline

| Stage | Deliverable |
| --- | --- |
| Python ingestion | Date-range CLI with a half-open interval, timeouts, bounded retries for transient failures, and a manifest with source references, retrieval time, checksums, and file counts. Save raw source files before transforming. |
| PySpark Bronze | Load raw files with batch and source metadata. Derive the input schema from the sample. |
| PySpark Silver | Normalize timestamps to UTC, retain original validity flags and units, and keep invalid or unparseable rows traceable. Build the observation key from the verified series identity and measurement interval. Merge overlapping downloads idempotently. Document how source revisions are identified and how conflicting observations are handled when revision order is unknown. |
| PySpark Gold | Calculate daily means and weekday-by-hour means by station and pollutant. Track valid versus expected observations, and publish the number of valid samples behind each heatmap cell. |
| Snapshot export | Write versioned JSON containing the station list, available pollutants, daily points, heatmap cells, source attribution, date window, generation time, and latest included measurement. Validate the contract before publishing. |

Bucket display data in `Europe/Bucharest`. For hourly data, derive expected counts from the actual local-day boundaries, including 23- and 25-hour days. Calculate daily means only with at least 75% valid hourly coverage as a project rule. Emit null for suppressed or missing values and preserve coverage counts. Handle duplicates before calculating coverage. Keep PM2.5 and PM10 separate and display the verified source units.

Run the same transformations locally and in a Databricks job with parameterized paths and date ranges. Pin compatible Python, Java, Spark, and Delta versions for local development. Run the downloader outside Databricks when using Free Edition. For the first Databricks run, use supported workspace storage and transfer a real sample in and a validated snapshot out. Record the job configuration and actual run evidence. [Databricks Free Edition limitations](https://docs.databricks.com/aws/en/getting-started/free-edition-limitations)

## 3. Ship the Vercel demo

- Build one Next.js page with station and pollutant selectors, a daily trend chart, and a weekday-by-hour heatmap. Include a readable mobile layout, source attribution, the measurement window, and the latest reading time. Render missing days as chart gaps. Label the first release as a dated snapshot.
- Bundle the first validated snapshot with the app so the demo can load independently of Databricks. Serve subsequent snapshots from storage once the publishing path is verified. Preserve the last valid snapshot if refresh fails.
- Verify the production build, run a desktop and mobile smoke test, and record the Vercel URL after deployment. Keep account credentials and tokens in environment variables or platform secrets.

## 4. Make the infrastructure reproducible

- Add Terraform for a private S3 bucket, public access block, and scoped IAM permissions for publishing and reading the snapshot prefix. Use server-side reads if the Vercel app reads from S3. Keep secrets and Terraform state out of Git.
- Run formatting and validation locally. Record plan and apply status separately. Run the cloud plan when credentials are available, and confirm account and budget before creating billable resources. Keep the bundled snapshot path available while provisioning is pending.
- Add a Terraform-managed Databricks job only after verifying support in the target workspace. Until then, keep the working job setup documented. [Databricks Terraform documentation](https://docs.databricks.com/gcp/en/dev-tools/terraform/workspace-management)

## Suggested repository layout

| Path | Purpose |
| --- | --- |
| `pipeline/` | Python CLI, PySpark transforms, and JSON export |
| `tests/` | Small deterministic pipeline fixtures and regression checks |
| `databricks/` | Job configuration and run instructions |
| `web/` | Next.js dashboard and validated demo snapshot |
| `infra/` | Terraform and environment setup |
| `README.md` | Setup, pipeline diagram, source notes, verification evidence, and demo URL |

## Acceptance checklist

- [ ] README identifies the real source, dates, stations, pollutants, and coverage observed in the sample.
- [ ] A clean local environment can run the documented ingestion, transform, and export commands.
- [ ] Running the same backfill twice keeps the Silver key count and Gold values stable. A test covers an overlapping batch and a revised or conflicting reading.
- [ ] A missing-hours fixture proves that low-coverage days become null. A daylight-saving fixture proves that expected hour counts follow local time.
- [ ] The Databricks job processes a real batch and exports a snapshot that passes the same validation as the local run.
- [ ] The Vercel dashboard loads the real snapshot, filters correctly, and shows coverage and timestamps with Databricks offline.
- [ ] Terraform formatting, validation, and any plan or apply are documented with their actual status. README links the deployed demo and includes the commands and results for the repeat-backfill demonstration.

**Scope.** Start with Iași, two pollutants where available, one 30-day window, and one dashboard. Add other cities or scheduled refreshes after the first verified release. A successful local slice is the first checkpoint. The finished portfolio entry includes the source code, a real Databricks run, Terraform configuration, and a working Vercel URL.
