# Changelog

## Unreleased

- A verified Databricks run and exported snapshot, once a workspace exists.
- Desktop/mobile visual and interaction checks in an available browser.
- AWS plan/apply after account and budget confirmation; runtime S3 publishing.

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
