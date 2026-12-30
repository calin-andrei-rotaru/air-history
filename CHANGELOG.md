# Changelog

## Unreleased

- Repository links in the portal and documentation now use the owner's current
  GitHub name, `calin-andrei-rotaru`.
- Prepared the pipeline for Databricks serverless compute: managed Delta tables
  instead of Delta files in a volume, no caching, and a bundle that creates the
  schema, volume and job. Verified on Free Edition, with output equal to the local run.
- Fixed means that could change by 0.0001 between runs: values exactly on a rounding
  edge depended on row order. Averages now use exact decimals.
- Still open: a schedule and automatic publishing of the Databricks output.
- Desktop/mobile visual and interaction checks in an available browser.
- AWS plan/apply after account and budget confirmation; runtime S3 publishing.

## 2026-11-12 — Aer Iași v2

- Replaced the single dashboard with a civic portal shell, Romanian navigation,
  station search, page breadcrumbs and a shared attribution/sitemap footer.
- Added a client-loaded Leaflet/OSM map with verified station coordinates,
  a common historical date, pollutant filters, concentration legend and an
  accessible station list that remains usable when map tiles fail.
- Pre-generated station history routes, preserved the selected pollutant in
  links and made unavailable-series fallback explicit at IS-3.
- Reused daily charts, heatmaps, statistics and themes; made chart geometry
  support one-day and short report intervals.
- Added methodology, glossary, particulate factsheets and official resources.
- Added daily reports with inclusive date validation, shareable URL filters,
  browser-history integration, interval totals, a chart/table and UTF-8 CSV.
  Suppressed days retain empty values and coverage counts in the export.
- Added one-day/short/all-missing chart rendering regressions and CSV/selection
  checks, bringing the frontend suite to 19 tests. Corrected React SVG title
  warnings and preserved marker keyboard focus during selection updates.
- Added a static-export link/asset/snapshot check to CI, a Romanian 404 page,
  OSM/Leaflet attribution and a preview option for the clean Vercel packaging script.
- Verified 11 frontend tests, TypeScript and static production export at the
  first checkpoint. Browser visual/interaction checks remain unavailable.

## 2026-11-12 — First published snapshot

### Data pipeline

- Verified EEA E2a data for three Iași stations and five particulate series.
- Selected 12 October–10 November 2026, including the 25-hour autumn clock change.
- Added checksummed ingestion manifests, shared PySpark Bronze/Silver/Gold
  transforms, conflict handling and schema/semantic validation before publishing.
- Verified offline overlapping-batch replay: raw rows doubled, while 37,870 Silver
  keys and all daily/heatmap results stayed unchanged.
- Added nine pipeline regression tests and recorded local execution evidence.

### Romanian dashboard

- Published the bundled real snapshot on Vercel, independently of Databricks.
- Added station/pollutant selection, gap-preserving daily charts and hourly patterns.
- Localized the UI, dates, numbers and accessible labels into Romanian.
- Added light/dark/system themes, saved preferences and reduced-motion support.
- Added contextual indicator explanations, a sample-weighted period mean,
  keyboard/touch day selection and optional WHO daily guideline reference.
- Made each pollutant's heatmap scale consistent between stations.
- Added seven frontend checks, a local production build and public HTTP checks.
  These do not substitute for browser visual/interaction verification.

### Infrastructure and repository

- Added private S3 Terraform configuration and verified formatting/validation.
  No plan/apply or Databricks job has run; the workspace does not yet exist.
- Added a parameterized Databricks notebook and a web-only Vercel deployment script.
- Split the GitHub landing page from detailed technical/design documentation.
- Added project-wide commit/documentation guidance, contribution instructions,
  a pull-request template and CI for web, pipeline and Terraform checks.
- Checkpoints are committed as pipeline, dashboard and repository/documentation
  milestones. Git history supplies their exact hashes and timestamps.
