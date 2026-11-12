# Contributing

Start with [the README](README.md), then [local setup and pipeline rules](docs/implementation.md)
and [UI decisions](docs/design.md). The product interface is Romanian; technical
documentation can be English. Keep diacritics and meaningful accessible labels.

## Small, reviewable checkpoints

1. Keep one coherent change per commit. Commit regularly after a milestone passes
   its relevant checks, rather than collecting unrelated changes for one commit.
2. Document the behavior changed and the reason. Update CHANGELOG.md for user-visible
   work, the relevant setup/design document, and evidence when verification changes.
3. Use scoped messages, for example `feat(web): explain particulate indicators`,
   `fix(pipeline): preserve DST coverage` or `docs: record deployment evidence`.
4. In a PR, state the problem, resulting behavior, checks run and any limitations.
   Include browser captures for UI work when browser access is available.

## Checks

Run from the repository root, with Java 17 and Python 3.11 configured:

```powershell
uv sync --frozen --extra test
. ./scripts/local-env.ps1
.venv/Scripts/python.exe -m pytest -q
```

For the dashboard:

```powershell
cd web
npm ci
npm test
npm run typecheck
npm run build
```

For infrastructure:

```powershell
terraform -chdir=infra fmt -check
terraform -chdir=infra init -backend=false
terraform -chdir=infra validate
```

CI repeats these checks on a clean Linux runner. It does not fetch fresh EEA data,
provision resources or deploy the application. The committed snapshot keeps tests
independent of EEA/Databricks availability. Before replacing it, run the same
contract validator and keep source provenance, dates and attribution current.

Never add synthetic observations to the demo, substitute zero for missing data,
or classify a monthly mean as an hourly AQI score. Preserve the 75% daily coverage
rule, local DST boundaries and the conservative conflict policy.

Do not commit `.env`, credentials, local runtimes/raw batches, Terraform state,
plans or account-specific `.tfvars`. Data attribution is covered by
[NOTICE.md](NOTICE.md); third-party data licensing does not license the app code.
