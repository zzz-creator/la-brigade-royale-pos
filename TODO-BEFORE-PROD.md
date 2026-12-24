# TODO before production — La Brigade Royale POS

Date: 2026-12-24. Scope: deferred backlog after implementing council items 4, 6, 7 and 8. Live deployment remains **blocked** until the items below and the evidence in `PRE-DEPLOY.md` are real. No live `/exec` probing has been done.

## Deferred from the council report (not yet done)

### 1. First recovery point (owner action, today)
- Copy the live spreadsheet, transfer ownership of that copy to the second business Google account's Drive, and open the copy in a scratch spreadsheet to confirm it loads.
- Until this exists, the restaurant has no offsite undo. Do this before any live deploy.

### 2. Offsite backup and restore runbook
- Add a daily time-driven backup trigger (independent of every other job) that copies the whole spreadsheet, all 19 tabs, to a Drive folder owned by the second business Google account; transfer ownership, keep 14–30 rolling copies, send failure email, and never expose "anyone with link."
- Add a day-close copy to cut RPO to roughly 12 hours; keep backup writing out of other jobs so a 6-minute limit or fixture error cannot silently stop it.
- Run and time a restore on a scratch spreadsheet: tabs, row counts, login, one bill, `checkBooks`.
- Write the one-page runbook covering the non-Sheet rebuild: script/deployment/version, `/exec` URL, OAuth grants, triggers, Script Properties, Calendar events, Drive images. Include disabling copied triggers/notifications and reconciling sales/payments after the snapshot from Logs, drawer and paper.

### 3. Git and rollback rehearsal
- `clasp pull` into a local git repo, commit and tag the current deployed version (@41), and record the last-known-good version (@40 or the actual recorded rollback version).
- In a quiet hour, redeploy the rollback version, check login and one bill on a copy, then redeploy the current version. Never push without explicit approval; commits must be signed.
- Record the rollback version and commit evidence in `scripts/deploy-evidence.json` before any deploy.

### 5. Daily tripwire and golden bill fixtures
- Add a separate daily trigger that runs `checkBooks` after day close, writes one `Ops` row, confirms the backup row exists, and emails on FAIL only. Do not write the tripwire into the live money tabs before backup exists.
- Extract 30–50 hand-verified closed-day cases into an editor-run `billMath_` fixture function; prove it fails once on a deliberately broken expectation, then run it before every redeploy.

## Item 8 — evidence still required before deploy

`PRE-DEPLOY.md`, `scripts/deploy-evidence.example.json` and `scripts/pre-deploy-check.js` exist, but every field is intentionally a placeholder and the gate currently fails. Still needed from the owner:
- commit exists and matches the code being deployed;
- backup verified (timestamp, location and what was verified);
- restore actually tested and dated, with evidence;
- rollback version recorded at deploy time;
- second key-holder named;
- break-glass Google account access confirmed (`breakGlassAccessConfirmed: true` only after confirming);
- backup-failure alert owned by someone awake, with contact and tested date.

## Implemented locally but not deployed or live-tested

- **Item 4:** `scripts/perimeter-scan.js` + `scripts/perimeter-allowlist.json` review all 160 public top-level functions (145 `api_`, 9 `ownerOnly_`, 4 reviewed public endpoints, 1 trigger, `doGet`) and 314 underscore-private helpers; `include` was renamed to private `include_`; `onEdit` guards the event shape; scanner verifies `resetCleanInstall` starts with `if (!ownerOnly_()) throw` and no public function references it; scanner self-test proves it catches an unreviewed public function, unguarded `resetCleanInstall`, and a fake `api_` entry. Local pre-push script: `scripts/pre-push.ps1`. No live `/exec` probing.
- **Item 6:** client sends a stable browser signal for login lockout; client-generated idempotency keys exist for `generateBill`, `updateBill`, `takePayment` and `closeDay`, reused on retries/PIN prompts and cleared after confirmed success; server reads/writes `_idempotency` under `withLock_` (TABS_V bumped to 3 so existing deploys create the tab); order autosave shows `NOT SAVED — call the owner` and keeps the open ticket draft locally; no offline sync engine.
- **Item 7:** approval checks stay server-side using live `who_(tok)` identity; `approveBy_` throttles per user/action, logs `approval.pin` / `approval.reauth` / `approval.pin_failed`; `adjustLine` and `voidBill` require re-auth (`mustReauth=true`); own login-password fallback works even when a PIN exists; one live login per user via `su_`; login lockout keyed by username + client signal so a stranger cannot lock out the owner by username alone.
- **Not yet live-tested:** these edits have only local syntax/static checks so far. Redeploy only after the deferred recovery items and `PRE-DEPLOY.md` evidence are satisfied.

## Residual follow-ups to review

- `_idempotency` grows without retention pruning; add a safe pruning/archival step after backup/rollback is proven.
- Other approval paths (`issueCoupon`, `redeemCoupon`, discount/tax-exempt/service-removal inside `billApply_`) are server-bound, throttled and logged but do not require re-auth like `adjustLine`/`voidBill`; decide whether any of them need `mustReauth`.
- Confirm the live behavior of `ownerOnly_()` under owner browser/editor conditions and run the perimeter scan against a copy fixture if the owner wants runtime hostile probes; do not probe live `/exec`.

## Deliberately skipped (per council resolution)

- staging pipeline, CI, test framework, APM/BigQuery/per-request logging;
- session-renewal redesign (TTL default is already 6 hours; check Logs for expiry rejects first);
- offline sync, payments/email/SMS integrations, multi-tenant;
- close-packet analytics/AI, new UI;
- PIN hashing (owner decision: keep plaintext PIN storage; controls are server-side binding, throttling, logging, one login per user, and lockout signals).

## Leave alone

- CSS/themes, Babel-in-browser, CDN React, monolith, Sheets-as-DB, `withLock_`, `checkBooks` invariants, `api_` wrapper.
