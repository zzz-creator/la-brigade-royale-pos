# AGENTS.md

Container-bound Google Apps Script web app: **La Brigade Royale**, a restaurant
POS / back-office (users + RBAC, menu, tables, reservations, orders, KDS, bills,
day close, reports). One script project, no package manager, no bundler.

- Spreadsheet: `1uVkRS8TzYSKCelDPuyNgMhBg7cs96tlwMY8I5dT-BUE` ("La Brigade
  Royale Booking Web App"). The script is bound to it and reads
  `SpreadsheetApp.getActiveSpreadsheet()` — it cannot run unbound.
- Apps Script `scriptId` lives in `.clasp.json`. Never edit that file by hand.
- No `package.json`, lockfile, tests, CI, or build config. Client libraries are
  pinned CDN `<script>` tags.

## Layout — sources are at the repo root, not `./src`

- `.clasp.json` sets `rootDir: ""`. Moving files into `src/` breaks
  `clasp push` unless `rootDir` is changed in the same commit.
- `code.js` — all server code (~4k lines). V8 runtime, written in ES5 style
  (`var`, `function`, no modules/imports, no classes).
- `index.html` — the only complete HTML document; `doGet` evaluates it.
- `CSS.html` — a `<style>` fragment. `JavaScript.html` — one
  `<script type="text/x-jsx" id="app-src">` block plus its loader.
- Keep both as fragments (no `<html>`/`<head>`/`<body>`). `index.html` pulls them
  in via `include_('CSS')` / `include_('JavaScript')`; the names are file basenames
  (the helper is underscore-private so it is not callable through `google.script.run`).
- `JavaScript.html` is compiled **in the browser** by Babel standalone, cached by
  a source hash. A JSX syntax error does not fail `clasp push`; it white-screens
  at runtime with a console error. Check the browser console, not just clasp.

## Commands

```powershell
clasp push            # upload root files (-f force, -w watch)
clasp logs            # recent execution logs (--watch to tail)
clasp version "msg"   # immutable version
clasp list-deployments  # list deployments (ID + version) — use this, not `clasp deployments`
clasp redeploy <deploymentId> -V <version>
```

`clasp push` updates the script project only. An existing versioned `/exec`
web-app deployment keeps serving old code until you create a version and
redeploy it (`clasp deploy -i <deploymentId> -V <version>` works too).

Before any deploy, satisfy `PRE-DEPLOY.md` and run `node scripts/pre-deploy-check.js`.
Current recovery blockers and deferred work are tracked in `TODO-BEFORE-PROD.md`.

There is no test runner. Verify by pushing, opening the web app, and checking
the browser console plus `clasp logs`. Server failures are logged by `api_` via
`console.error` (Stackdriver / Executions).

## Deploy fast path (don't re-derive these facts)

- Live URL: `https://script.google.com/macros/s/AKfycbzMo8Brxo_dSBHJ1t9d8GANNFKgJVIZ7izfWBj2MJCVakh14vBiWK_dho71QJCd9ZY/exec`
  — the `s/<id>` segment is the **deployment** ID, not the script ID
  (`scriptId` URLs 404; the `labrigaderoyale.com` domain does not exist).
- Live deployment: `AKfycbzMo8Brxo_dSBHJ1t9d8GANNFKgJVIZ7izfWBj2MJCVakh14vBiWK_dho71QJCd9ZY`
  (the versioned one). The `@HEAD` deployment is read-only — `clasp redeploy`
  on it fails with "Read-only deployments may not be modified".
- Change → live in two chained calls, no pausing between steps:

```powershell
clasp push; clasp version "<why>"    # note the version number it prints
clasp redeploy AKfycbzMo8Brxo_dSBHJ1t9d8GANNFKgJVIZ7izfWBj2MJCVakh14vBiWK_dho71QJCd9ZY -V <version>
```

- Verify anonymously: `curl.exe -sL <live URL>` then grep the saved HTML for a
  **bare substring** of the change. Gotcha: the served page JS-escapes string
  literals (`/` → `\/`, quotes → `\x27`), so grep a fragment like the new URL's
  tail without surrounding syntax — a full-string match can return 0 hits while
  the change is actually served.
- Only then check the browser console / `clasp logs` for runtime issues.

## Server endpoint contract

Most breakage happens when a new endpoint skips one of these:

- Wrap every session endpoint in `api_(tok, page, perm, fn)`. It handles auth,
  the RBAC gate, `AUTH` responses, and error shaping. Return `ok_(...)` /
  `err_(...)`; let `api_` catch exceptions.
- `tok` is argument 0 for every client call. The client's `gsCall` injects
  `_auth.tok` automatically; tokenless fns are `OPEN_FNS` in `JavaScript.html`
  (`authenticateUser` sign-in + forgot password, and the public booking pair
  `publicGetAvailability` / `publicCreateReservation`). Self sign-up is closed —
  accounts are created by staff via `addUser`.
- `_`-suffixed helpers are internal by **convention only**. The web app is
  deployed `ANYONE_ANONYMOUS`, so authorise inside the endpoint; never rely on
  the UI or the naming to hide data. `node scripts/perimeter-scan.js` (or
  `scripts/pre-push.ps1`) statically checks every public top-level function
  against `scripts/perimeter-allowlist.json`; an unreviewed public function fails
  the scan.
- Read-modify-write paths go in `withLock_`; it re-reads inside the lock. JDB
  writes are deliberately lock-free, so the caller must already hold the lock.
  The lazy `Date | Data` conversion checks `_m.locked` (set by `withLock_`) and
  converts inside the caller's lock instead of taking a second one.
- `JDB` memoises a tab's header, column map and row index in `_m.jdb[n]` for the
  request; `withLock_` clears it. Reads are date-scoped: `created` picks the
  rows, so a full-tab read is the only place that touches every row.
- After a write, bump the touched stamps (`bump_('users')`, …) and clear the
  matching cache key (`bustUsers_`, `bustRoles_`, `bustTax_`), or open tabs keep
  stale data.
- A new **read** must be registered in three places, or batching/stamps break:
  `VER_OF` (which stamps it depends on), `BATCH` (server dispatch table), and
  `BATCHABLE` (client set in `JavaScript.html`). If other writes invalidate it,
  add it to `SWR_DIRT`.
- A new **write** must match a `WRITE_VERBS` regex in `JavaScript.html`. A write
  that matches none is treated as a read: no busy overlay and no automatic SWR
  invalidation (and, if it is also in `BATCHABLE`, it fails as "Not a batchable
  read"). Name it `save*`/`add*`/`update*`/`set*`/… or extend that table.
- Use `_m` for per-request memoisation (sheets, users, config). The code assumes
  a fresh context per call; do not put request state in module globals.

## Data model

Every tab is a header row plus one record per row. Two conventions for the
header:

- **Positional tables**: `Users`, `Roles`, `Logs`, `Notifications`, `Settings`.
  Column order is fixed in code (`U`, `ROLE_C`, `N`, …); append new columns at
  the end and update both the index map and the `*_HEAD` array.
- **JDB tabs** (the restaurant data): `Tax_Rates`, `Dining_Tables`,
  `Menu_Categories`, `Menu_Items`, `Guests`, `Reservations`, `Business_Days`,
  `Cash_Moves`, `Orders`, `Order_Items`, `Kitchen_Tickets`, `Bills`, `Offers`,
  `Coupons`. Row 1 names every field, so a reader looks a field up by name,
  never by position. Always go through `JDB`; never read or write these tabs by
  column number.
- A JDB header starts `id | created | updated | deleted` (in that order,
  `JDB_CORE`) followed by the domain fields in `JDB_COLS` (`code.js`, near `TB`).
  `created` is what date-scoped reads filter on; `deleted` is a soft delete.
- A field a tab has never seen is appended as a new column on first write, so
  adding a record field needs no schema change — but declare it in `JDB_COLS`
  when you want it in the header for a fresh install.
- `JDB_TYPE` decides how a cell round-trips: `n` = number, `b` = 0/1 flag,
  `j` = array/object stored as JSON text in one cell (`joined_table_ids`,
  `pos_keys`, bill `lines` / `tax_lines`). Undeclared fields default to text.
- The live sheet has all 19 expected tabs; positional headers match `USER_HEAD`,
  `ROLE_HEAD`, `LOG_HEAD`, `NOTIF_HEAD`, `SETTINGS_HEAD`, and each JDB tab
  starts `id | created | updated | deleted` (the `JDB_CORE` prefix).
- Old installs (and any tab still headed `Date | Data`) are converted lazily:
  the first `JDB` touch copies the raw day rows to `_jdb_backup`
  (`migrated_at | tab | date | data`) and rewrites the tab one record per row.
  `devJdbCheck` reports what a conversion would produce; `migrateJdbSheets`
  forces it. The backup tab is deleted once the conversion is verified.
- Tabs are created and repaired at boot by `ensureSheets_`; do not hand-create
  them. `newTab_` writes the real field header and formats the cells as text.
- App-wide settings are `Key | Value` in `Settings`, defaults in `CFG_DEFAULTS`.
  Use `cfg_()`/`cfgN_()`, not hardcoded values.
- Secrets and runtime counters live in **Script Properties** (`AI_API_KEY`,
  session/sequence counters, theme defaults), not in the sheet.
  Never return `AI_API_KEY` to the client.

## Roles & Permissions (RBAC)

Rebuilt from a per-page V/A/E/D matrix into a **capability + scope + field-rule**
model. The server is the source of truth; the client only renders it.

- **Roles sheet** (`ROLE_HEAD`, 9 columns): `role_key | label | color |
  sort_order | is_owner | home_page | grants | updated_at | updated_by`.
  `grants` is a JSON map keyed by capability — a bare `1` (or `true`), or a scope
  object `{scope:'own'|'all'}`, `{max_percent:N}`, or `{stations:[...]}`.
- **Capabilities** (`CAPS`, built from `RBAC_PAGES × PAGE_ACTS` + `SPECIAL_CAPS`):
  page actions are `page.view/create/edit/delete` (e.g. `bills.edit`); specials are
  dotted keys the old CRUD couldn't express (`orders.serve`, `kds.advance`,
  `bills.void`, `bills.discount`, `approvals.*`, `reports.export`, `users.*`,
  `settings.*`, `roles.manage`). `roles.manage` is `owner_only`.
- **Default-deny.** A role holds exactly the capabilities in its `grants`;
  everything else is refused. The **owner role** (`is_owner`, key `Admin`)
  implicitly holds every capability and cannot be edited or deleted.
- **Default roles** (seeded on a clean install): `Admin` (owner), `Manager`,
  `Host`, `Waiter`, `Cashier`, `Kitchen`. There is no self-sign-up `User` role.
- **Scopes** (read by `scopeOf_` / `maxPercent_` / `stationOk_`):
  `orders.view/edit` and `bills.view/edit` carry `own_all` (store `true`=all or
  `{scope:'own'}`) so a waiter only sees the records they served or made;
  `bills.discount` carries `percent` (`{max_percent}`, clamped 0–100);
  `kds.advance`/`kds.serve` carry `stations` (a list of station names — a bare
  grant covers every station).
- **Field rules** (server-side, enforced in the read endpoints): `guests.contact.view`
  gates full guest phone/email/address (else last-4), `guests.finance.view` gates
  spend/dues/ledger, `reports.sales.view` and `reports.finance.view` gate the
  report sections, `day.expected.view` hides the expected-cash figure, and
  `bills.discount {max_percent}` caps the discount before an approval is needed.
- **Approvals** are separate capabilities (`approvals.void`, `approvals.comp`,
  `approvals.discount`, `approvals.tax_exempt`, `approvals.service_remove`,
  `approvals.no_show`), not a rank. `approveBy_(me, pin, what, cap)`: a holder
  passes directly; a non-holder may present a valid PIN from someone who holds the
  capability (5 wrong tries lock that person 10 min and notify the approvers).
- **Anti-escalation** (`outranks_` / `guarded_`): an actor may only add/edit/lock/
  delete a user whose role holds no capability the actor's role lacks. Only the
  owner role manages roles.
- **Endpoints** are gated by `api_(tok, page, perm, fn)` → `capKey_` maps
  `(page, perm)` to a capability (`'bills','e'`→`bills.edit`, `'rbac'`→
  `roles.manage`, dotted keys pass through). Role CRUD + `getRbacMatrix` gate on
  `roles.manage` (owner only). `getRoleOptions` gates on `users.view`.
- **Client** keeps `can(perms, page, perm)` for page-level gates (the server sends
  a compatibility `permissions` map) plus `cap(sess.caps, key)` for capability
  checks. The session carries `caps` (a key array), `homePage`, and
  `canEditRbac` (= owner). The server sends **no per-role grants** to the client,
  so scope/field enforcement is server-side only.

## Coupons (welcome, return & visit milestones)

A guest-tied goodwill benefit: issued at or after a visit, redeemed at a **future**
visit. **No per-guest cap on open coupons** (D6) — a guest may hold several, but
one coupon per bill (a coupon replaces any other discount, all-or-nothing, never
the full bill). Because issuing is open, every coupon action is logged and
grouped by staff so misuse is traceable and actionable.

- **Data**: two JDB tabs. `Offers` = the predefined catalog (`offer_key` is the
  stable id staff pick by; `offer_type` is `welcome`/`return`/`visit`; for
  `visit`, the appended numeric `visit_count` column is the milestone N;
  `kind` is `item`/`percent`/`fixed`; an item offer **requires** a
  `category_id` (validated in `saveOffer`) and may set a price cap
  `value_amount`). `Coupons` = issued
  instances — a snapshot of the offer at issue time (`kind`, `item_id`/
  `item_name`, `category_id`, `value`, `value_amount`), `code` (`CPN-` + 6 chars from
  `23456789ABCDEFGHJKLMNPQRSTUVWXYZ`, no 0/O/1/I — reciteable), `reason`,
  stored `status` `open`/`redeemed`/`void`, `issued_at/by/bill_id`, `expires_at`,
  `redeemed_at/by/bill_id`, `substitute_item`. Expiry is **derived on read** by
  pure `couponState_(c, today)` — an `open` row past `expires_at` reads
  `expired`; no read writes status. `Bills` gained a `coupon_id`
  column (appended last). Deleting an offer never touches issued coupons — they
  keep their snapshot. There is no free-text/custom offer: staff issue a
  catalog offer, and an item redemption picks a real menu item from the offer's
  section within its cap (recorded in `substitute_item`).
- **Visits**: `Guests.visit_count` advances once per visit when the order's last
  unpaid bill is paid. A visit is a **seating session** — the reservation row
  (booked or walk-in), completed on the first payment in that seating; further
  orders/bills with the same `reservation_id` add no visit — or, for an order
  with **no reservation row** (a counter `posSale`, or a POS-opened table order
  that never got a booking), one visit per order. `paidOrder_` does this for
  `takePayment` and `posTable`; `posSale` bumps the guest directly. A voided bill
  does not reverse the visit, and a replacement bill for a bill that was already
  paid does not count again. `rebuildGuests_` and `checkBooks` I11 recompute the
  same rule from completed reservations plus orders having a bill with `paid_at`
  (paid, even if later voided) and no linked seating reservation.
- **Auto-welcome**: `welcomeCoupon_` runs on every counted visit when the guest
  is known — `takePayment` (Bills screen), `posTable` and `posSale` — issuing
  the Settings `coupon_welcome_offer` (default `welcome10`, a percent/fixed
  offer — a system-issued coupon can't ask staff to pick an item). It is issued
  **once per guest ever**: any earlier non-voided coupon with `reason: 'welcome'`
  blocks another (voiding it frees it again). Other open coupons do not block
  welcome. Welcome beats a milestone on the same payment. The response's
  `coupon`/`code` and `record.coupons` put it on the receipt's second page.
  Settings `coupon_auto_issue` (`1` default) is the kill switch: `'0'` stops both
  auto-issue paths while manual issuing still works.
- **Visit milestones**: an active offer with `offer_type: 'visit'` and
  `visit_count: N` is auto-issued by `milestoneCoupon_` on the same counted
  visits, after `welcomeCoupon_` (skipped when welcome was just issued). It is
  system-issued with `reason: 'loyalty'`, `offer_type: 'visit'`, and
  `issued_bill_id` = the triggering bill, so the receipt second page prints it.
  Rules: once per guest per `offer_key` (any status counts as received); the
  earliest eligible unreceived milestone wins; other open coupons do not block
  it; same item/percent/fixed kinds, expiry and approval thresholds as other
  offers. Seed catalog adds `visit5`
  on fresh installs (free drink when a drink category exists, else 10% off);
  item seeds are skipped when the menu has no matching active section; existing
  catalogs keep theirs.
- **Redemption & ownership**: a coupon owns the bill's discount (D3). `redeemCoupon`
  accepts `coupon_id` or an **exact** `code` match (a mistyped code never falls
  back to the guest's first open coupon); it refuses a bill that already carries
  `coupon_id`. Item-kind adds a comp line (`is_comp:1`, `coupon_line:1`,
  `line_amount:0`) using a real menu item from its section within the cap
  (`item_id` on issue, else `item_id` picked at redemption); percent/fixed sets
  the bill discount (`discount_reason='Coupon <code>'`, replaces any existing
  discount). `releaseCoupon` (needs `bills.edit`) takes the coupon off an unpaid
  bill, clears the discount/comp line, and returns the coupon to `open`.
  While `Bills.coupon_id` is set, `updateBill` and `takePayment` refuse a
  discount change and `splitBill` refuses the split ("Release the coupon first").
  `voidBill` carries `coupon_id` to the replacement bill and re-derives the
  discount, moving `redeemed_bill_id`; `dropUnpaid_` (items changed / reopen)
  releases the coupon back to `open`; `voidCoupon` only sets `status: 'void'`.
  Fixed coupons compare their money `value` against `coupon_approval_amount`
  (percent against `coupon_approval_percent`); item coupons compare the covered
  item's price at redemption (or the offer cap at issue).
- **Audit (no per-guest cap)**: every coupon write logs to `Logs` with the staff
  user, guest id and code — `coupon.issue`, `coupon.welcome`, `coupon.milestone`,
  `coupon.void`, `coupon.redeem`, `coupon.release`, plus `offer.add`/`offer.update`/
  `offer.delete` (who + terms). `getCouponReport` also returns `by_issuer`,
  `by_redeemer` and `by_offer` maps (per catalog offer issued/redeemed/expired,
  labelled from the catalog, key fallback for deleted offers); the Coupons list
  shows the issuing user (`issued_by`, `system` shown as Auto). Review activity
  in Logs or the Report tab. The report is **raw stats only** — no matched
  non-coupon cohort (deferred by owner, 17 Dec 2026).
- **Caps**: `coupons.view` (guest-360 tab), `coupons.issue`, `coupons.redeem`,
  `coupons.manage` (catalog CRUD), `coupons.report`; there is no
  `coupons.issue_custom`. Manager holds all; Host/Waiter/Cashier hold
  view/issue/redeem; Kitchen holds none. The `coupons` nav page is shown only
  when the role has `coupons.report` or `coupons.manage` (`PAGE_META.caps`).
  Issue/redeem value above `coupon_approval_amount` (money) or
  `coupon_approval_percent` (% off) needs `approvals.coupon` via `approveBy_`
  (same lockout/notify as the other approvals).
- **Settings**: `coupon_auto_issue` (`1`), `coupon_welcome_offer`,
  `coupon_expiry_days` (60), `coupon_approval_amount` (25),
  `coupon_approval_percent` (20).
- **Endpoints**: `getOffers`, `saveOffer`, `deleteOffer`, `issueCoupon`,
  `voidCoupon`, `redeemCoupon`, `releaseCoupon` (gated `bills.edit`),
  `getGuestCoupons`, `getCoupons`, `getCouponReport`. Coupon endpoints use
  `api_(tok, null, null, fn)` plus an explicit `hasCap_` check; `releaseCoupon`
  uses `api_(tok, 'bills', 'e', fn)`. The four reads are in `VER_OF` (stamp
  `coupons`), `BATCH`, and the client's `BATCHABLE`; writes dirty
  `coupons:list*`, `coupons:report*`, `coupons:offers`, `guest:list`,
  `guest:pick`, `bill:list:*` via `SWR_DIRT`; `releaseCoupon` also matches
  `WRITE_VERBS` (`/^release/`).
- **UI**: `coupons` page (List / Report / Offers tabs) in `PAGE_META` +
  `MainContent`; `IssueCouponModal` + `OfferModal` (item offers require a
  section); the guest 360 gets a Coupons tab (count from `getGuest360`'s
  `open`); the bill screen shows the guest's open coupons under the discount
  fields with a code fallback, an item picker from the offer's section, and a
  Release action when a coupon is applied; discount fields lock while a coupon
  is on the bill; the thermal receipt prints a second page on a **paid** bill
  listing **every open coupon the guest holds** (the reminder page, newly earned
  first then soonest expiry; one block each with code and expiry) and a
  `Coupon <code>` line for a used free-item coupon; the letter bill lists the
  coupons used and newly issued in its notes. Coupons list has an "Issued by"
  column; Report tab shows "Issued by", "Redeemed by" and "By offer" breakdowns.

## Non-obvious rules

- `billMath_` is the single source of truth for all bill figures; `phoneE164_`
  for phone numbers. `doGet` serialises both into the page with `.toString()`, so
  **keep them pure** — no sheet, cache, or global access, or the client copy
  breaks. Use `window.billMath` / `window.phoneE164` client-side instead of
  reimplementing them.
- Point of Sale identifies a guest by **email**, not phone: `posSale`/`posTable`
  accept `email` (validated with `EMAIL_RX`) and require a guest name for a new
  email; `guestFor_` matches email (lowercased) before name/phone, and a picked
  `guest_id` wins unless the email belongs to another guest. `getGuestPick`
  carries email under `guests.contact.view`; the floor board carries booking and
  order email (masked without the cap); the POS Guest/Email inputs suggest saved
  guests by email (`GuestInput ident="email"`). Reservations keep phone.
- Time: the manifest says `America/Toronto`, but Settings `timezone` overrides it
  via `tz_()`. The spreadsheet's own timezone (`America/Nassau`, same UTC offset
  as the manifest) is not read by app code, so it only affects manual cell
  editing/display. Use `tz_()`, `day_()`, `today_()`, `fmtDate_()`; never format
  with a raw `new Date()`. Money uses `round_` / `fmtMoney_`.
- Sheets coerce values (e.g. numeric-looking passwords); compare with `String()`.
  Passwords are stored hashed in the `Users` `Password` column as
  `pbkdf2_sha256$<iterations>$<saltHex>$<hashHex>` (pure-JS PBKDF2-HMAC-SHA256:
  `pwdHash_` / `pwdVerify_`, `PWD_ITER`). Legacy plaintext rows still verify
  and are upgraded to hashes: in bulk by `pwdMigrate_` (first sign-in, or
  owner-run `hashStoredPasswords`), otherwise `pwdUpgrade_` on a successful
  sign-in. PINs are still stored in plain text in `Users.Pin`. Never log or
  return them (`userOut_` deliberately omits them).
- `doGet` prints server values into `<script>` via `<?!= ... ?>`. Only pass
  through the sanitisers (`themeVarsSafe_`, `themeIdSafe_`, `JSON.stringify`);
  never inject raw user input.
- `onEdit` is a simple trigger that only busts caches/stamps for the edited tab;
  it is not where feature logic belongs.
- Themes = `UI_THEMES` (JavaScript.html) + `--navy-*` tokens and
  `data-ui` / `data-shape` / `data-sb` attributes (CSS.html). Add palettes to
  `UI_THEMES`; use tokens in components instead of new hardcoded hexes.
- Appearance lock: Settings key `theme_lock` (`CFG_DEFAULTS`) makes every account
  that lacks the `settings.appearance` capability follow the site default look
  and light mode, hides the Theme/dark controls, and makes `updateUserSettings`
  reject `customColors` / `themeMode`. The default itself stays a Script Property
  (`DEFAULT_THEME_*` via `setDefaultTheme`); only accounts holding
  `settings.appearance` can toggle it.
- Adding a screen touches `RBAC_PAGES` (server gate list), `PAGE_META` (client
  nav/routing), and the page switch; its reads need the registration above.
- Demo data tooling is gone: there is no `seedDemoData` / `removeDemoData` and no
  `is_demo` column. To wipe everything and rebuild a clean install, run
  `resetCleanInstall` **from the Apps Script editor** (owner-only, refuses web
  callers). It deletes every sheet, recreates the tabs + default settings + the
  six default roles, keeps exactly one owner account (the runner's, else the
  first owner row) so you can sign in, and clears the stale Script Properties
  (`PERM_V`, `DEMO_AT`, `SIGNUP_OFF`). It is destructive — back up the Drive file
  first and confirm with the user before running.

## Inspecting spreadsheet data

The `google-sheets` MCP server, when connected, is the read-only-friendly way to
inspect structure and verify output for the spreadsheet above:
`get_spreadsheet` (titles/metadata), `get_values`, `update_values`,
`update_formulas`, `append_values`. Read before writing; do not overwrite live
data unless asked. An unauthenticated session returns `Unauthorized` — run the
MCP's login first. The sheet is also the app's live database, so a write can
change app behaviour, not just test data.
