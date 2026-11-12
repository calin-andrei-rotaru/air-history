# Optional S3 publishing infrastructure

The first demo bundles its validated snapshot. AWS is not required to run it.

This configuration creates a private, encrypted, versioned bucket, blocks public
access, requires TLS, and defines separate PutObject/GetObject policies limited
to `snapshots/*`. It creates no access keys or trust relationships. Attach the
policies only to confirmed workload roles; prefer short-lived credentials.

```powershell
terraform fmt -check
terraform init -backend=false
terraform validate
# After confirming the account, region and budget:
Copy-Item terraform.tfvars.example terraform.tfvars
# Edit terraform.tfvars and configure AWS authentication outside Git.
terraform plan -out=deployment.tfplan
# Review the concrete plan and approve costs before apply.
terraform apply deployment.tfplan
```

State stays local for now and is ignored by Git. Before a real deployment,
configure a separately provisioned encrypted remote state backend with locking.
Keep account-specific `.tfvars`, state and saved plans out of Git.

No AWS credentials were available in the implementation session. Plan/apply are
pending; no cloud resources have been created. The policies are not attached to
roles. A future Vercel S3 integration must read on the server and fall back to the
bundled last valid snapshot; never expose AWS credentials or make the bucket
public. The current static app intentionally has no S3 credentials or refresh job.
