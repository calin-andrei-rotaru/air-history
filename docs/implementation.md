# Technical implementation and verification

Run commands from the repository root. This document records the real source,
transformation rules, local setup, run evidence and remaining cloud work.

## Verified source and sample

Source: [EEA Air Quality Download Service](https://www.eea.europa.eu/en/datahub/datahubitem-view/778ef9f5-6293-4846-badd-56a29c70880d).
The [API contract](https://eeadmz1-downloads-api-appservice.azurewebsites.net/swagger/index.html)
was saved to [docs/sources/eea-openapi.json](sources/eea-openapi.json).
The city lookup `POST /City` with `["RO"]` returns `Iasi`.

The demo covers **12 October–10 November 2026 inclusive**, the half-open interval
`[2026-10-12, 2026-11-11)` in `Europe/Bucharest`. Dataset **1 / E2a** is provisional
up-to-date data, not verified E1a. The autumn clock change gives each series
**721 expected hours**. No synthetic data appears in the demo.

- **IS-1 / RO0083A:** PM10 and PM2.5, each **721/721 valid hours**, 30 published daily means.
- **IS-2 / RO0084A:** PM10 and PM2.5, each **720/721 valid hours**, 30 published daily means.
- **IS-3 / RO0085A:** PM10, **602/721 valid hours**, 23 published days and seven withheld. PM2.5 is absent for this station in the selection.

Names, stable EoI codes and coordinates come from the
[EEA station metadata service](https://air.discomap.eea.europa.eu/arcgis/rest/services/AirQuality/AirQualityDownloadServiceEUMonitoringStations/MapServer/0).
The exact metadata query and measurement query are in
[source-manifest.json](evidence/source-manifest.json); the station response
is [saved separately](sources/iasi-stations.json). This is the API's `Iasi`
city selection, not an assumed list of all stations in Iași county.

Five original files each contain **7,574 rows**, totaling **37,870 raw rows**.
The local window contains **3,605 hourly records**: **3,484 valid**, 121 with
`Validity=-1`. The observed source unit **`ug.m-3`** is displayed as **µg/m³**
without rescaling. The original schema includes `Samplingpoint`, `Pollutant`,
`Start`, `End`, `Value`, `Unit`, `AggType`, `Validity`, `Verification`,
`ResultTime`, `DataCapture`, and `FkObservationLog`.
[Full schemas, file counts and coverage](evidence/profile.json).

`POST /ParquetFile/urls` returns a CSV list of Parquet URLs. The verified query
uses full Eionet pollutant URIs for codes **5** and **6001**, `aggregationType:
"hour"`, and UTC equivalents of the local date bounds. An exploratory request
using bare pollutant codes did not filter correctly. Files include more history
than requested, so Silver/Gold independently filter the normalized observation
timestamps. The download web UI returned `403 Site Disabled`; the API, blob
downloads and station service worked without authentication.

## Time, validity and revisions

The [EEA reporting guide](https://eeadata.github.io/AQ.Documentation.ReportingGuide/tables/ObservationMeasurementResult.html)
specifies fixed **UTC+1** storage for measurements. The Parquet timestamps are
timezone-naive `timestamp[ns]`; Silver converts from that fixed offset to UTC.
Gold groups in `Europe/Bucharest`. Python passes aware UTC boundaries to Spark,
so results do not depend on the Windows host timezone.

Expected coverage follows actual local midnight boundaries: **23/24/25 hours**.
In this sample 25 October has 25 hours, including two occurrences of local 03:00.
Daily means require **at least 75% valid hourly coverage**, a project rule.
Missing or suppressed values are null, and the chart leaves a gap. Every daily
point and heatmap cell includes valid/expected counts and coverage.

The [EEA validity vocabulary](https://dd.eionet.europa.eu/vocabulary/aq/observationvalidity/view)
defines positive validity flags for valid readings, including detection-limit
cases. This PM pipeline accepts flags **1, 2, 3** with finite values and supported
units; negative/missing flags are rejected. Original units, flags and observation
logs remain available. Invalid timestamps, intervals, units and conflicting
readings stay traceable and do not contribute to Gold.

The observation key is **Samplingpoint + Pollutant + AggType + UTC start/end**.
Identical overlapping readings collapse to one key. Different measurement,
flag or unit payloads are marked `conflicting_revision` and excluded. ResultTime
is result generation time, not a guaranteed source revision sequence. Later
retrieval times and ETags do not silently override conflicting observations.
All candidates remain in raw batches and Bronze. Multiple instruments/units for
one station/pollutant make Gold fail until a canonical series is chosen.

## Run locally

Verified environment: **Python 3.11.18, Java 17.0.21+9 (Temurin), Spark 3.5.3,
Delta 3.2.0, PyArrow 19.0.1, Node 24.14.1, Next.js 16.4.6, Terraform 1.14.0**.
The [Delta compatibility matrix](https://docs.delta.io/releases/) supports
Delta 3.2.x with Spark 3.5.x. Python and npm dependencies are locked in `uv.lock`
and `web/package-lock.json`. Python 3.14 is not the pipeline runtime.

Install uv, Python 3.11 and Java 17, then run from the repository root:

```powershell
uv sync --frozen --extra test
# Set JAVA_HOME to your Java 17 JDK if it is not already configured.
. ./scripts/local-env.ps1
.venv/Scripts/python.exe -m pipeline.ingest --start 2026-10-12 --end 2026-11-11
.venv/Scripts/python.exe -m pipeline.run --start 2026-10-12 --end 2026-11-11
.venv/Scripts/python.exe -m pytest -q
```

Without uv: `py -3.11 -m venv .venv`, then
`.venv/Scripts/python.exe -m pip install -e ".[test]"` installs the direct pins.
On Linux/macOS use `.venv/bin/python`, Java 17 and `SPARK_LOCAL_IP=127.0.0.1`;
the Python command arguments are identical.

```powershell
cd web
npm ci
npm run dev
# http://localhost:3000
npm run build
npm run typecheck
```

The Next.js static export imports `web/public/data/snapshot.json`. It works with
Databricks and AWS offline. The JSON is also downloadable at `/data/snapshot.json`.
There is no runtime S3 integration or scheduled refresh yet.

## Pipeline

The v2 web application adds static station routes, a client-only Leaflet map and
daily report selection/CSV. It does not alter this pipeline, its schema or the
bundled snapshot. Report means use only published daily means, weighted by their
valid hours; the station's full-period mean continues to use all valid hours
through the preaggregated heatmap. See [v2 implementation and checks](portal-v2.md).

```mermaid
flowchart LR
  E[EEA API + station metadata] --> R[Original files + manifest]
  R --> B[Bronze with source metadata]
  B --> S[Silver UTC keys + rejection reasons]
  S --> G[Gold daily + weekday/hour means]
  G --> V[Contract validation]
  V --> J[Versioned JSON]
  J --> N[Next.js on Vercel]
```

- `pipeline/ingest.py`: date-range CLI, explicit timeouts, at most three retries
  for transient errors, raw files, URL queries, retrieval time, checksums, ETags,
  last-modified headers and file counts. Incomplete batches have no manifest.
- `pipeline/run.py`: checksum verification, Bronze schema bridge, shared Spark
  transformations, profile and JSON export. Validation precedes atomic replacement
  of the last valid snapshot; archived versions use `v1-<dates>-<hash>.json` under
  `data/processed/snapshots/`.
- `pipeline/transform.py`: deduplication, UTC normalization, traceable rejection
  reasons and Gold. All raw manifests are recomputed idempotently; this is a batch
  materialization, not an incremental Delta MERGE implementation.
- Local persistence uses PyArrow Parquet, while Spark runs all transformations.
  A Windows JSON bridge avoids observed Python/JVM socket resets; local Silver
  Parquet stores its normalized timestamps as ISO strings. Original files retain
  their types. No third-party winutils/Hadoop DLLs were installed.
- On Databricks, Silver and Gold are written as Unity Catalog managed Delta tables,
  because volumes cannot hold Delta tables, and caching is skipped because serverless
  compute does not support it. Both were verified in a workspace.
- `databricks/job.py`, `databricks/air_history.job.yml`, `databricks.yml`: serverless
  job, schema and volume as a bundle. [Setup guide](../databricks/README.md).
- `infra/`: private S3 bucket, public access block, encryption, versioning, TLS
  enforcement and separate prefix-scoped read/publish IAM policies. [Instructions](../infra/README.md).

Raw data, local runtimes, secrets, Terraform state/plans and account-specific
tfvars are ignored. The bundled demo snapshot and public provenance are tracked.

## What ran and what remains

The repeat demonstration runs the full backfill after replaying the original
files under a second batch ID. It is an offline complete-overlap test, not a
claim that the source was fetched twice:

```powershell
. ./scripts/local-env.ps1
.venv/Scripts/python.exe scripts/check-repeat.py
```

- Raw rows **37,870 -> 75,740**; Silver keys **37,870 -> 37,870**; all Gold values
  and counts have identical SHA-256. [Repeat evidence](evidence/repeat-backfill.json).
- Regression tests cover overlapping batches, changed readings with a later
  ResultTime, missing/invalid hours, the 75% threshold, malformed timestamps,
  invalid intervals and daylight-saving days. [Test result](evidence/tests.txt).
- Next.js production build and TypeScript checks passed locally. Vercel's build
  reached **READY**; public HTML returned **200** with desktop and mobile User-Agent
  headers. The deployed snapshot matches the local file byte for byte and passes
  the same validator. [Deployment evidence](evidence/deployment.json).
- HTTP checks do **not** prove browser hydration, selectors or responsive layout.
  Visual/interaction smoke tests were unavailable: no browser provider and no
  native Computer Use pipe in this session.
- Terraform formatting and validation passed with AWS provider **6.20.0**.
  [Format result](evidence/terraform-fmt.txt), [validation result](evidence/terraform-validate.txt).
  **Plan: not run. Apply: not run.** No AWS credentials, confirmed account or budget;
  no resources created or IAM policies attached.
- **Databricks: verified** on 30 December 2026, on Free Edition serverless compute.
  Two runs with an overlapping replay gave the same Silver key count and Gold SHA-256
  as the local run. [Evidence](evidence/databricks-run.json). The job is manual, with
  no schedule, and its output is not published to the website automatically.
- Means are averaged as exact decimals. The published snapshot predates this and
  differs by 0.0001 in 8 of its 990 means, all exactly on a rounding edge.

Vercel project `smasher421/air-history` is connected to the GitHub repository,
with root directory **`web/`** and **Node 24.x** selected for future builds.
The first CLI deployment succeeded on Vercel's then-default Node 26.x image.
Implementation checkpoints are recorded in Git; see CHANGELOG.md for the release history.

Remaining browser smoke: test desktop and 390px mobile widths, switch all three
stations and both available pollutants, check that IS-3 disables PM2.5 and has
seven chart gaps, focus/tap heatmap cells, inspect daily values and download JSON.
Only the heatmap and data table should scroll horizontally on small screens.

## Attribution

© European Environment Agency. Measurements reported by Romania. Aggregated and
presented by Iași Air History. The
[official metadata factsheet](https://sdi.eea.europa.eu/catalogue/datahub/api/records/fe809728-9cec-41c0-a9be-3a8f04600974/formatters/xsl-view?approved=true&language=eng&output=pdf)
specifies [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Attribution,
source, licence, measurement window and timestamps also appear in the dashboard.
This is an independent portfolio project, not an official EEA product.
