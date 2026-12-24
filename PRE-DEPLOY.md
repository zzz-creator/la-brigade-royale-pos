# Pre-deploy checklist: La Brigade Royale Apps Script POS

This gate is intentionally blocked until every line has real evidence. Do not invent names, dates, commits or versions.
Local-only files are excluded from `clasp push` by `.claspignore`.

## Required before any `clasp push` / `clasp redeploy`

- [ ] **Commit exists**: the code being deployed is committed; record the full SHA from `git rev-parse HEAD` in `commit`.
- [ ] **Backup verified**: a current backup of the whole spreadsheet exists and was opened/verified; record when and how in `backupVerifiedAt` / `backupEvidence`.
- [ ] **Restore dated**: an actual restore has been run and dated; record the date and what was checked in `restoreTestedOn` / `restoreEvidence`.
- [ ] **Rollback version recorded**: the Apps Script version to redeploy if this deploy fails is recorded in `rollbackVersion` (current live version is 41; confirm the intended rollback version at deploy time).
- [ ] **Second key-holder named**: `secondKeyHolder` is a real person (not the primary owner alone).
- [ ] **Break-glass Google account access**: `breakGlassGoogleAccount` exists and access has been confirmed; set `breakGlassAccessConfirmed` to `true` only after confirming.
- [ ] **Backup-failure alert owned by someone awake**: `backupAlertOwner`, `backupAlertContact` and `backupAlertTestedOn` are filled from a real, tested alert path.

## How the gate is enforced

1. Copy `scripts/deploy-evidence.example.json` to `scripts/deploy-evidence.json` (local only; `scripts/**` is excluded from clasp).
2. Fill every field with real evidence — no `<fill: ...>` placeholders.
3. Run:

   ```powershell
   node scripts/pre-deploy-check.js
   ```

The script fails if:

- the perimeter scan or its self-test fails;
- the git repository/commit does not exist, the working tree has uncommitted changes, or `commit` does not equal `HEAD`;
- any required evidence field is missing, a placeholder, or a boolean still `false`;
- `restoreTestedOn` / `backupAlertTestedOn` is not a real date on or before today;
- `backupVerifiedAt` is not a valid timestamp on or before now;
- `rollbackVersion` is not a positive integer.

Current status (2026-12-24): **BLOCKED / NOT READY TO DEPLOY**. This repository is not yet a git repo, there is no backup/restore evidence in this file, and no second key-holder or alert owner has been named. Do not deploy until the fields above are genuinely satisfied.
