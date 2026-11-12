# Project workflow

The owner asks for regular commits and complete, useful documentation.

- Commit after each coherent, validated milestone; do not accumulate a session's
  unrelated changes into one final commit. Use clear, scoped commit messages.
- Update the changelog for user-visible changes. Keep setup, data provenance,
  design decisions, deployment steps and verification evidence current in docs.
- Document what changed, why, how it was verified, and any remaining limitation.
  Do not claim that cloud jobs, provisioning or browser checks ran unless they did.
- Keep README.md concise and visitor-facing, with links to deeper documentation.
- The product UI is Romanian. Preserve diacritics, Romanian number/date formats,
  accessible controls, both themes and reduced-motion support.
- Never commit credentials, raw local batches, runtime installations, build
  outputs, account-specific Terraform variables, state or saved plans.
- Run relevant checks before committing; investigate failures. Push completed
  checkpoints when requested or already authorized, without rewriting history.
- Preserve unrelated user edits and report final commit/push status.
