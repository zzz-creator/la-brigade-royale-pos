
// ============== Configuration ==============
var USERS_SHEET = 'Users', LOGS_SHEET = 'Logs', ROLES_SHEET = 'Roles', NOTIF_SHEET = 'Notifications', ASSETS_FOLDER_NAME = 'ASSETS';
var USER_HEAD = ['Username', 'Email', 'Password', 'Role', 'Status', 'ProfileImage', 'ThemeMode', 'CustomColors', 'CreatedAt', 'CreatedBy', 'UpdatedAt', 'UpdatedBy', 'Pin'];
var LOG_HEAD = ['Timestamp', 'User', 'Action', 'Details'];
var ROLE_HEAD = ['role_key', 'label', 'color', 'sort_order', 'is_owner', 'home_page', 'grants', 'updated_at', 'updated_by'];
var NOTIF_HEAD = ['Id', 'User', 'Type', 'Title', 'Message', 'Read', 'CreatedAt'];
var UI_STYLES = ['soft', 'classic'], UI_SHAPES = ['squared', 'rounded', 'glass'], UI_SIDEBARS = ['light', 'navy', 'theme'];   // site look: first = default

// ============== RBAC Config ==============
// cols: 0=role_key, 1=label, 2=color, 3=sort, 4=is_owner, 5=home_page, 6=grants(JSON), 7=updated_at, 8=updated_by
var ROLE_C = { KEY: 0, LABEL: 1, COLOR: 2, SORT: 3, OWNER: 4, HOME: 5, GRANTS: 6, UPDATED: 7, BY: 8 };

// pages the nav and the compatibility gate know. account + notifications are always-on.
var RBAC_PAGES = [
  { key: 'dashboard', label: 'Dashboard', group: 'General' },
  { key: 'pos', label: 'Point of Sale', group: 'General' },
  { key: 'floor', label: 'Floor', group: 'Front of House' },
  { key: 'reservations', label: 'Reservations', group: 'Front of House' },
  { key: 'guests', label: 'Guests', group: 'Front of House' },
  { key: 'coupons', label: 'Coupons', group: 'Front of House' },
  { key: 'orders', label: 'Orders', group: 'Service' },
  { key: 'kds', label: 'Kitchen Display', group: 'Service' },
  { key: 'bills', label: 'Bills', group: 'Money' },
  { key: 'day_close', label: 'Day Close', group: 'Money' },
  { key: 'reports', label: 'Reports', group: 'Money' },
  { key: 'menu', label: 'Menu', group: 'Setup' },
  { key: 'tables', label: 'Tables', group: 'Setup' },
  { key: 'taxes', label: 'Taxes', group: 'Setup' },
  { key: 'users', label: 'Users', group: 'System' },
  { key: 'settings', label: 'Settings', group: 'System' },
  { key: 'logs', label: 'Activity Logs', group: 'System' }
];
// which page actions actually exist. page.view is also the nav gate.
var PAGE_ACTS = {
  dashboard: ['v'], pos: ['v', 'a'], floor: ['v', 'e'], reservations: ['v', 'a', 'e', 'd'], guests: ['v', 'a', 'e', 'd'], coupons: ['v'],
  orders: ['v', 'a', 'e', 'd'], kds: ['v'], bills: ['v', 'a', 'e', 'd'], day_close: ['v', 'a', 'e', 'd'], reports: ['v'],
  menu: ['v', 'a', 'e', 'd'], tables: ['v', 'a', 'e', 'd'], taxes: ['v', 'a', 'e'], users: ['v', 'a', 'e', 'd'], settings: ['v', 'e'], logs: ['v']
};
var ACT_WORD = { v: 'view', a: 'create', e: 'edit', d: 'delete' };
var ACT_LABEL = { v: 'View', a: 'Create', e: 'Edit', d: 'Delete' };

// roles — keys MATCH Users.Role values. Admin is the protected owner role and cannot be edited or deleted.
var RBAC_ROLE_DEFS = [
  { key: 'Admin', label: 'Admin', color: '#001f3f', is_owner: 1, home_page: 'dashboard' },
  { key: 'Manager', label: 'Manager', color: '#0f7b6c', is_owner: 0, home_page: 'dashboard' },
  { key: 'Host', label: 'Host', color: '#0074D9', is_owner: 0, home_page: 'floor' },
  { key: 'Waiter', label: 'Waiter', color: '#b45309', is_owner: 0, home_page: 'floor' },
  { key: 'Cashier', label: 'Cashier', color: '#1565c0', is_owner: 0, home_page: 'bills' },
  { key: 'Kitchen', label: 'Kitchen', color: '#c2410c', is_owner: 0, home_page: 'kds' }
];

// default page grants, letters = v a e d. seat + move ride floor:e, so orders:e stays "edit the items"
var ROLE_GRANTS = {
  Manager: { dashboard: 'v', floor: 've', reservations: 'vaed', guests: 'vae', orders: 'vaed', kds: 'v', pos: 'va', bills: 'vaed', day_close: 'vaed', reports: 'v', menu: 'vaed', tables: 'vae', taxes: 'v', users: 'vae', settings: 'v', logs: 'v' },
  Host: { floor: 've', reservations: 'vaed', guests: 'vae', orders: 'v', menu: 'v' },
  Waiter: { floor: 've', reservations: 'v', orders: 'vaed', bills: 'v', menu: 'v' },
  Cashier: { floor: 'v', reservations: 'v', guests: 'vae', orders: 've', pos: 'va', bills: 'vae', day_close: 'vae', menu: 'v' },
  Kitchen: { kds: 'v', menu: 'v' }
};

// action grants that the old page CRUD could not express
var ROLE_EXTRA = {
  Manager: {
    'orders.assign_waiter': 1, 'orders.serve': 1, 'kds.advance': 1, 'kds.serve': 1, 'kds.soldout': 1,
    'bills.discount': { max_percent: 100 }, 'bills.void': 1, 'bills.reopen': 1, 'day.expected.view': 1,
    'approvals.void': 1, 'approvals.comp': 1, 'approvals.discount': 1, 'approvals.tax_exempt': 1, 'approvals.service_remove': 1, 'approvals.no_show': 1,
    'guests.contact.view': 1, 'guests.finance.view': 1,
    'reports.sales.view': 1, 'reports.finance.view': 1, 'reports.export': 1,
    'users.assign_role': 1, 'users.reset_password': 1, 'users.set_status': 1,
    'settings.appearance': 1, 'settings.integrations': 1,
    'coupons.view': 1, 'coupons.issue': 1, 'coupons.redeem': 1, 'coupons.manage': 1, 'coupons.report': 1, 'approvals.coupon': 1
  },
  Host: { 'orders.assign_waiter': 1, 'guests.contact.view': 1, 'coupons.view': 1, 'coupons.issue': 1, 'coupons.redeem': 1 },
  Waiter: { 'orders.serve': 1, 'guests.contact.view': 1, 'bills.view': { scope: 'own' }, 'coupons.view': 1, 'coupons.issue': 1, 'coupons.redeem': 1 },
  Cashier: {
    'orders.assign_waiter': 1, 'orders.serve': 1,
    'bills.discount': { max_percent: 10 }, 'bills.void': 1, 'bills.reopen': 1,
    'guests.contact.view': 1, 'guests.finance.view': 1, 'coupons.view': 1, 'coupons.issue': 1, 'coupons.redeem': 1
  },
  Kitchen: { 'kds.advance': 1, 'kds.serve': 1, 'kds.soldout': 1 }
};

// the complete capability catalog. the server is the source of truth; the client renders this.
var SPECIAL_CAPS = [
  { key: 'orders.assign_waiter', label: 'Assign another waiter', group: 'Orders', risk: 'high' },
  { key: 'orders.serve', label: 'Serve / recall tickets', group: 'Orders' },
  { key: 'kds.advance', label: 'Move tickets on the kitchen screen', group: 'Kitchen', scope: 'stations' },
  { key: 'kds.serve', label: 'Mark tickets served / recalled', group: 'Kitchen' },
  { key: 'kds.soldout', label: 'Mark a menu item sold out', group: 'Kitchen' },
  { key: 'bills.discount', label: 'Give a discount', group: 'Bills', scope: 'percent', risk: 'high' },
  { key: 'bills.void', label: 'Void a paid bill', group: 'Bills', risk: 'high' },
  { key: 'bills.reopen', label: 'Reopen a billed order', group: 'Bills', risk: 'high' },
  { key: 'day.expected.view', label: 'See the expected cash before counting', group: 'Day Close', risk: 'high' },
  { key: 'guests.contact.view', label: 'See guest phone, email and address', group: 'Guests', risk: 'high' },
  { key: 'guests.finance.view', label: 'See guest spend, dues and ledger', group: 'Guests', risk: 'high' },
  { key: 'reports.sales.view', label: 'See sales and item reports', group: 'Reports' },
  { key: 'reports.finance.view', label: 'See tax, tips, payments and adjustments', group: 'Reports', risk: 'high' },
  { key: 'reports.export', label: 'Export report data', group: 'Reports' },
  { key: 'users.assign_role', label: 'Assign a role to a user', group: 'Users', risk: 'high' },
  { key: 'users.reset_password', label: 'Reset another user password', group: 'Users', risk: 'high' },
  { key: 'users.set_status', label: 'Activate / deactivate a user', group: 'Users', risk: 'high' },
  { key: 'settings.appearance', label: 'Change the site appearance default', group: 'System' },
  { key: 'settings.integrations', label: 'Manage API keys and integrations', group: 'System', risk: 'high' },
  { key: 'roles.manage', label: 'Manage roles and permissions', group: 'System', owner_only: 1, risk: 'high' },
  { key: 'approvals.void', label: 'Approve a void', group: 'Approvals', risk: 'high' },
  { key: 'approvals.comp', label: 'Approve a comp', group: 'Approvals', risk: 'high' },
  { key: 'approvals.discount', label: 'Approve a discount above the limit', group: 'Approvals', risk: 'high' },
  { key: 'approvals.tax_exempt', label: 'Approve a tax-exempt bill', group: 'Approvals', risk: 'high' },
  { key: 'approvals.service_remove', label: 'Approve removing the service charge', group: 'Approvals', risk: 'high' },
  { key: 'approvals.no_show', label: 'Approve undoing a no-show', group: 'Approvals', risk: 'high' },
  { key: 'coupons.issue', label: 'Issue a catalog coupon to a guest', group: 'Coupons' },
  { key: 'coupons.redeem', label: 'Apply a coupon to a bill', group: 'Coupons' },
  { key: 'coupons.manage', label: 'Manage the coupon catalog', group: 'Coupons', risk: 'high' },
  { key: 'coupons.report', label: 'See coupon and return-visit reports', group: 'Coupons' },
  { key: 'approvals.coupon', label: 'Approve a high-value coupon', group: 'Approvals', risk: 'high' }
];
var CAPS = (function () {
  var out = [];
  RBAC_PAGES.forEach(function (p) {
    PAGE_ACTS[p.key].forEach(function (a) {
      var scoped = (p.key === 'orders' || p.key === 'bills') && (a === 'v' || a === 'e');
      out.push({ key: p.key + '.' + ACT_WORD[a], label: p.label + ' — ' + ACT_LABEL[a], group: p.group, page: p.key, act: a, scope: scoped ? 'own_all' : '' });
    });
  });
  return out.concat(SPECIAL_CAPS);
})();
var CAP_BY_KEY = (function () { var o = {}; CAPS.forEach(function (c) { o[c.key] = c; }); return o; })();
function rbacDefaultGrants_(roleKey) {
  if (roleKey === 'Admin') return {};                    // owner is implicit-all and locked
  var out = {}, g = ROLE_GRANTS[roleKey] || {};
  RBAC_PAGES.forEach(function (p) {
    var letters = g[p.key] || '';
    PAGE_ACTS[p.key].forEach(function (a) { if (letters.indexOf(a) !== -1) out[p.key + '.' + ACT_WORD[a]] = 1; });
  });
  var extra = ROLE_EXTRA[roleKey] || {};
  Object.keys(extra).forEach(function (k) { out[k] = extra[k]; });
  return out;
}

// ============== Tiny helpers (DRY spine) ==============
var DEFAULT_LOGO = 'https://lh3.googleusercontent.com/d/1poI-hJhCPyx0BamPi7mFM74I0cvxU1NW';   // La Brigade Royale emblem — public Drive copy (ASSETS folder, anyone-with-link); local copy: assets/La_Brigade_Royale_Logo.png
// Users cols: 0=name 1=email 2=pwd 3=role 4=status 5=img 6=theme 7=colors 8=createdAt 9=createdBy 10=updatedAt 11=updatedBy 12=pin
var U = { NAME: 0, EMAIL: 1, PWD: 2, ROLE: 3, STATUS: 4, IMG: 5, THEME: 6, COLORS: 7, CREATED: 8, CREATED_BY: 9, UPDATED: 10, UPDATED_BY: 11, PIN: 12 };
var EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/, COLOR_RX = /^#[0-9a-f]{6}$/i;
var ok_ = function (o) { o = o || {}; o.success = true; return o; };
var err_ = function (m) { return { success: false, message: m }; };
var _m = {};   // per-request memo — every google.script.run call is a fresh V8 context, so it can never go stale across users
var ss_ = function () { return _m.ss || (_m.ss = SpreadsheetApp.getActiveSpreadsheet()); };
var sh_ = function (n) { var c = _m.sh || (_m.sh = {}); return (n in c) ? c[n] : (c[n] = ss_().getSheetByName(n)); };
var nowIso_ = function () { return new Date().toISOString(); };
var iso_ = function (v) { if (v && !(typeof v === 'string' && v.indexOf('T') !== -1)) { try { return new Date(v).toISOString(); } catch (e) { } } return v; };
var safeParse_ = function (s, d) { try { return JSON.parse(s); } catch (e) { return d; } };   // a corrupt cell must not nuke a read
// only a css-var map of plain values may reach the raw pre-paint injection in index.html
var themeVarsSafe_ = function (json) {
  var o = safeParse_(json, null), out = {};
  if (!o || typeof o !== 'object') return '';
  Object.keys(o).forEach(function (k) { var v = String(o[k]); if (/^--[\w-]{1,40}$/.test(k) && /^[#\w(),.% -]{1,60}$/.test(v)) out[k] = v; });
  return JSON.stringify(out);
};
var themeIdSafe_ = function (id) { return String(id || '').replace(/[^\w -]/g, '').slice(0, 20); };
var pick_ = function (v, list) { return list.indexOf(v) !== -1 ? v : list[0]; };
var head_ = function (sh, cols) { sh.getRange(1, 1, 1, cols.length).setValues([cols]).setBackground('#001f3f').setFontColor('white').setFontWeight('bold'); return sh; };

// cache: roles + identity index ride along with every session lookup (one getAll per request)
var CACHE_ = CacheService.getScriptCache(), ROLES_KEY = 'rbac_roles_v3', UIX_KEY = 'users_ix_v1';
var CACHE_TTL = 21600, UIX_TTL = 1800;   // roles 6h · identity 30m safety net
// bump whenever a JDB tab is added or removed: the new 'tabs_ok_v<TABS_V>' key is absent, so the boot gate re-runs ensureSheets_ — creating the new tab AND running its one-time seed (e.g. the offer catalog). a stale pre-deploy 'tabs_ok' would otherwise skip the seed
var TABS_V = 3;
var sessTtl_ = function () { return Math.min(21600, Math.max(3600, (Number(cfg_('session_hours')) || 6) * 3600)); };   // absolute; 6 h is the CacheService ceiling
var cachePut_ = function (k, v, ttl) { var s = JSON.stringify(v); if (s.length < 95000) CACHE_.put(k, s, ttl); };   // 100 KB/value cap

// version stamps — every write bumps the stamp of what it touched; a read whose stamp the client already holds answers "same"
// without touching a sheet. sources: users · logs · roles · ai · notif (hand-edit epoch) · n_<user>
var VER_TTL = 21600, mint_ = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };
var bump_ = function () { var o = {}, v = mint_();[].slice.call(arguments).forEach(function (n) { o['v_' + n] = v; if (n === 'res') _m.gcal = 1; }); CACHE_.putAll(o, VER_TTL); };   // a booking changed: its calendar event follows when the call ends
function vers_(names) {                                                   // one getAll; an evicted stamp is re-minted (= one full refetch)
  var hit = CACHE_.getAll(names.map(function (n) { return 'v_' + n; })), out = {}, put = {};
  names.forEach(function (n) { if (n === 'tick') { out.tick = Math.floor(Date.now() / 60000); return; } var v = hit['v_' + n]; if (!v) put['v_' + n] = v = mint_(); out[n] = v; });   // tick: Reserved and Late move with the clock, not with a write
  if (Object.keys(put).length) CACHE_.putAll(put, VER_TTL);
  return out;
}

var userRows_ = function () {
  return _m.users || (_m.users = (function () {
    var s = sh_(USERS_SHEET); if (!s) throw 'Users sheet not found';
    var d = s.getDataRange().getValues(), ix = {};
    for (var i = 1; i < d.length; i++) ix[String(d[i][U.NAME])] = i;   // decorate once: name -> row idx
    return { sh: s, data: d, ix: ix };
  })());
};
var uRow_ = function (u, name) { var i = u.ix[String(name)]; return i === undefined ? -1 : i; };
var saveRow_ = function (u, i, r, by) { r[U.UPDATED] = nowIso_(); r[U.UPDATED_BY] = by; u.sh.getRange(i + 1, 1, 1, r.length).setValues([r]); bump_('users'); };
var bustUsers_ = function () { _m.users = _m.uix = null; CACHE_.remove(UIX_KEY); bump_('users'); };
// keep the identity cache in step with a write instead of dropping it (inside the lock, so it re-reads the live copy)
var ixPatch_ = function (fn) { _m.users = null; bump_('users'); var ix = safeParse_(CACHE_.get(UIX_KEY), null); if (!ix) return; fn(ix); cachePut_(UIX_KEY, (_m.uix = ix), UIX_TTL); };
var bustRoles_ = function () { _m.roles = null; CACHE_.remove(ROLES_KEY); bump_('roles'); };
var userOut_ = function (r) { return { Username: r[U.NAME] || '', Email: r[U.EMAIL] || '', Role: r[U.ROLE] || '', Status: r[U.STATUS] || '', CreatedAt: iso_(r[U.CREATED]) || '', hasPin: r[U.PIN] ? 1 : 0 }; };

// read-modify-write under one lock — the read happens INSIDE it, so row indexes can't shift underneath
function withLock_(fn) {
  var l = LockService.getScriptLock();
  if (!l.tryLock(20000)) throw new Error('The system is busy. Try again in a moment.');
  _m.locked = 1;                                             // tells a lazy JDB conversion the lock is already ours
  try { _m.users = null; _m.jdb = null; return fn(); } finally { _m.locked = 0; l.releaseLock(); }
}

// ============== Session ==============
var AUTH = 'AUTH';
// name -> [role, status]; cached so a gate costs zero sheet reads
function uix_() {
  if (_m.uix) return _m.uix;
  var d = userRows_().data, ix = {};
  for (var i = 1; i < d.length; i++) ix[String(d[i][U.NAME])] = [d[i][U.ROLE], d[i][U.STATUS]];
  cachePut_(UIX_KEY, ix, UIX_TTL);
  return (_m.uix = ix);
}
// token -> {u, role}; inactive / deleted users are cut off on their very next call
function who_(tok) {
  if (_m.me) return _m.me;
  if (!tok || typeof tok !== 'string') throw AUTH;
  var hit = CACHE_.getAll(['s_' + tok, UIX_KEY, ROLES_KEY]), name = hit['s_' + tok];
  if (!name) throw AUTH;
  if (hit[UIX_KEY]) _m.uix = safeParse_(hit[UIX_KEY], null);
  if (hit[ROLES_KEY]) _m.roles = safeParse_(hit[ROLES_KEY], null);
  var row = uix_()[name];
  if (!row || row[1] !== 'Active') { CACHE_.remove('s_' + tok); throw AUTH; }
  return (_m.me = { u: name, role: row[0] });
}
// endpoint funnel: session -> capability -> body. page null = any signed-in user.
// page is a page key plus a letter ('bills','e'), or a capability key ('bills.void'). 'rbac' = roles.manage (owner only).
function capKey_(page, perm) {
  if (!page) return '';
  if (page === 'rbac') return 'roles.manage';
  if (String(page).indexOf('.') !== -1) return String(page);
  return page + '.' + (ACT_WORD[perm || 'v'] || '');
}
function api_(tok, page, perm, fn) {
  try {
    var me = who_(tok), cap = capKey_(page, perm);
    if (cap && !hasCap_(me.role, cap)) return err_('Access denied');
    var out = fn(me);
    if (_m.gcal) gcalAfter_();   // outside every lock, and it never fails the call
    return out;
  } catch (e) {
    if (e === AUTH) return { success: false, code: AUTH, message: 'Session expired. Please login again.' };
    console.error('api ' + (page || '-') + ': ' + ((e && e.stack) || e));      // -> Executions / gas logs
    return err_('Error: ' + ((e && e.message) || e));
  }
}

// ============== Main Web App Entry Point ==============
function doGet(e) {
  var t = HtmlService.createTemplateFromFile('index'), p = PropertiesService.getScriptProperties().getProperties();
  t.defaultThemeVars = themeVarsSafe_(p.DEFAULT_THEME_VARS);   // zero-flash first paint (printed raw, so re-checked)
  t.defaultLook = JSON.stringify({ id: themeIdSafe_(p.DEFAULT_THEME_ID), style: pick_(p.DEFAULT_UI_STYLE, UI_STYLES), shape: pick_(p.DEFAULT_UI_SHAPE, UI_SHAPES), sidebar: pick_(p.DEFAULT_UI_SIDEBAR, UI_SIDEBARS) });
  var page = String((e && e.parameter && e.parameter.page) || '').toLowerCase().replace(/[^a-z-]/g, '').slice(0, 20);
  var pub = page === 'reserve' ? {
    page: 'reserve', title: 'Reserve a Table', max: PUBLIC_RES_MAX, deposit: PUBLIC_RES_DEPOSIT,
    dial: cfg_('dial_code') || '+1', maxDays: cfgN_('max_days_ahead') || 60,
    today: today_(), max_date: addDays_(today_(), cfgN_('max_days_ahead') || 60),
    hours: slotWord_(cfg_('open_time')) + ' - ' + slotWord_(cfg_('close_time')),
    grace: cfgN_('grace_minutes') || 15, tz: tz_(), time_format: cfg_('time_format') || '12h'
  } : null;
  t.appCfg = JSON.stringify({ theme_lock: cfg_('theme_lock') === '1' ? 1 : 0, pub: pub });  // login page + first paint
  var lv = themeVarsSafe_(p.LOGIN_THEME_VARS);   // login page wears the owner's look ('' = site default)
  t.loginLook = lv ? JSON.stringify({ vars: JSON.parse(lv), style: pick_(p.LOGIN_UI_STYLE, UI_STYLES), shape: pick_(p.LOGIN_UI_SHAPE, UI_SHAPES) }) : '';
  t.billMathSrc = billMath_.toString(); t.phoneSrc = phoneE164_.toString();   // screens run the server's own text, so the two can't disagree
  return t.evaluate()
    .setTitle(pub ? 'Reserve a Table — La Brigade Royale' : 'La Brigade Royale')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// server-side splice — 4 editor files, ONE document in the browser
function include_(f) {
  var ok = { CSS: 1, JavaScript: 1 };                                     // only the template partials this app ships
  if (!ok.hasOwnProperty(String(f))) throw new Error('Unknown include');
  return HtmlService.createHtmlOutputFromFile(String(f)).getContent();
}

// simple trigger: hand edits in the sheet drop the matching cache (row deletes by hand fall back to UIX_TTL)
function onEdit(e) {
  if (!e || !e.range) return;                                             // trigger event only: no event shape, no work
  var n = e.range.getSheet().getName(), src = {}; src[USERS_SHEET] = 'users'; src[ROLES_SHEET] = 'roles'; src[LOGS_SHEET] = 'logs'; src[NOTIF_SHEET] = 'notif';
  if (n === USERS_SHEET) CACHE_.remove(UIX_KEY);
  if (n === ROLES_SHEET) CACHE_.remove(ROLES_KEY);
  if (n === SETTINGS_SHEET) { CACHE_.remove(CFG_KEY); bump_('cfg'); }
  if (src[n]) bump_(src[n]);                                              // open tabs see the hand edit on their next revalidate
  if (TAB_SRC[n]) bump_.apply(null, TAB_SRC[n]);
}

// ============== Password hashing ==============
// stored as pbkdf2_sha256$<iterations>$<saltHex>$<hashHex>. Legacy plaintext rows still verify and are upgraded on
// the next successful sign-in (or in bulk by pwdMigrate_). PBKDF2 is pure JS because Apps Script only exposes
// single-shot digest/HMAC calls, and one Utilities call per iteration is far slower than this loop.
var PWD_SCHEME = 'pbkdf2_sha256', PWD_ITER = 10000, PWD_MIG_KEY = 'pwd_v1';
var PWD_SHA_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
];
// one SHA-256 block: feeds 64 bytes at b[o..o+64) into the eight-word state h (w is a reusable 64-word scratch array)
function pwdShaBlock_(h, w, b, o) {
  var i, x, y, t1, t2, a, bb, c, d, e, f, g, hh;
  for (i = 0; i < 16; i++) w[i] = (b[o + i * 4] << 24) | (b[o + i * 4 + 1] << 16) | (b[o + i * 4 + 2] << 8) | b[o + i * 4 + 3];
  for (i = 16; i < 64; i++) {
    x = w[i - 15]; y = w[i - 2];
    w[i] = (w[i - 16] + (((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)) + w[i - 7] + (((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10))) | 0;
  }
  a = h[0]; bb = h[1]; c = h[2]; d = h[3]; e = h[4]; f = h[5]; g = h[6]; hh = h[7];
  for (i = 0; i < 64; i++) {
    t1 = (hh + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + PWD_SHA_K[i] + w[i]) | 0;
    t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0;
    hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0;
  }
  h[0] = (h[0] + a) | 0; h[1] = (h[1] + bb) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0;
  h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + g) | 0; h[7] = (h[7] + hh) | 0;
}
function pwdSha256_(bytes) {
  var l = bytes.length, n = ((l + 9 + 63) >> 6) << 6, b = new Uint8Array(n), i, hi = Math.floor(l / 0x20000000), lo = (l << 3) >>> 0;
  b.set(bytes); b[l] = 0x80;
  b[n - 8] = (hi >>> 24) & 255; b[n - 7] = (hi >>> 16) & 255; b[n - 6] = (hi >>> 8) & 255; b[n - 5] = hi & 255;
  b[n - 4] = (lo >>> 24) & 255; b[n - 3] = (lo >>> 16) & 255; b[n - 2] = (lo >>> 8) & 255; b[n - 1] = lo & 255;
  var h = new Int32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]), w = new Int32Array(64), out = new Uint8Array(32);
  for (i = 0; i < n; i += 64) pwdShaBlock_(h, w, b, i);
  for (i = 0; i < 8; i++) { out[i * 4] = (h[i] >>> 24) & 255; out[i * 4 + 1] = (h[i] >>> 16) & 255; out[i * 4 + 2] = (h[i] >>> 8) & 255; out[i * 4 + 3] = h[i] & 255; }
  return out;
}
function pwdUtf8_(s) {
  var out = [], i, c, c2, cp;
  for (i = 0; i < s.length; i++) {
    c = s.charCodeAt(i);
    if (c < 128) out.push(c);
    else if (c < 2048) out.push(192 | (c >> 6), 128 | (c & 63));
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) { c2 = s.charCodeAt(++i); cp = 0x10000 + ((c & 0x3ff) << 10) + (c2 & 0x3ff); out.push(240 | (cp >> 18), 128 | ((cp >> 12) & 63), 128 | ((cp >> 6) & 63), 128 | (cp & 63)); }
    else out.push(224 | (c >> 12), 128 | ((c >> 6) & 63), 128 | (c & 63));
  }
  return new Uint8Array(out);
}
function pwdHmac_(key, msg) {
  var k = key.length > 64 ? pwdSha256_(key) : key, ip = new Uint8Array(64), op = new Uint8Array(64), i, kb;
  for (i = 0; i < 64; i++) { kb = i < k.length ? k[i] : 0; ip[i] = kb ^ 0x36; op[i] = kb ^ 0x5c; }
  var ib = new Uint8Array(64 + msg.length), ob = new Uint8Array(96), inner;
  ib.set(ip); ib.set(msg, 64); inner = pwdSha256_(ib); ob.set(op); ob.set(inner, 64);
  return pwdSha256_(ob);
}
function pwdHex_(bytes) { var s = '', i; for (i = 0; i < bytes.length; i++) s += (bytes[i] < 16 ? '0' : '') + bytes[i].toString(16); return s; }
function pwdUnhex_(hex) { var b = new Uint8Array(hex.length / 2), i; for (i = 0; i < b.length; i++) b[i] = parseInt(hex.substr(i * 2, 2), 16); return b; }
// PBKDF2-HMAC-SHA256, one 32-byte block (enough for a SHA-256 output), returned as hex
function pwdDerive_(pw, saltHex, iters) {
  var pwB = pwdUtf8_(String(pw)), salt = pwdUnhex_(saltHex), s = new Uint8Array(salt.length + 4);
  s.set(salt); s[salt.length + 3] = 1;
  var u = pwdHmac_(pwB, s), out = new Uint8Array(u), i, j;
  for (i = 1; i < iters; i++) { u = pwdHmac_(pwB, u); for (j = 0; j < 32; j++) out[j] ^= u[j]; }
  return pwdHex_(out);
}
function pwdSalt_() { return String(Utilities.getUuid()).replace(/-/g, '').toLowerCase(); }   // 16 random bytes as 32 hex chars
function pwdHash_(pw) { var salt = pwdSalt_(); return PWD_SCHEME + '$' + PWD_ITER + '$' + salt + '$' + pwdDerive_(pw, salt, PWD_ITER); }
function pwdParse_(stored) {
  var p = String(stored == null ? '' : stored).split('$'), it;
  if (p.length !== 4 || p[0] !== PWD_SCHEME) return null;
  it = Number(p[1]);
  if (!(it >= 1) || it > 1000000 || Math.floor(it) !== it || !/^[0-9a-f]{32}$/i.test(p[2]) || !/^[0-9a-f]{64}$/i.test(p[3])) return null;
  return { it: it, salt: p[2].toLowerCase(), hash: p[3].toLowerCase() };
}
function pwdIsHash_(stored) { return !!pwdParse_(stored); }
function pwdEq_(a, b) {   // same-length hex compare without an early exit
  if (a.length !== b.length) return false;
  var d = 0, i; a = a.toLowerCase(); b = b.toLowerCase();
  for (i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
function pwdVerify_(pw, stored) {
  var h = pwdParse_(stored), plain;
  if (!h) { plain = String(stored == null ? '' : stored); return plain !== '' && String(pw) === plain; }   // legacy plaintext row
  return pwdEq_(pwdDerive_(pw, h.salt, h.it), h.hash);
}
function pwdNeedsRehash_(stored) { var h = pwdParse_(stored); return !h || h.it < PWD_ITER; }
// bulk: hash every plaintext password left in Users; every hash is round-trip checked before anything is written
function pwdMigrate_() {
  var n = 0;
  withLock_(function () {
    var u = userRows_(), d = u.data, i, cur;
    for (i = 1; i < d.length; i++) {
      cur = d[i][U.PWD];
      if (cur == null || cur === '') continue;
      cur = String(cur);
      if (pwdIsHash_(cur)) continue;
      d[i][U.PWD] = pwdHash_(cur);
      if (!pwdVerify_(cur, d[i][U.PWD])) throw new Error('password hash self-check failed');
      n++;
    }
    if (n) {
      u.sh.getRange(2, U.PWD + 1, d.length - 1, 1).setValues(d.slice(1).map(function (r) { return [r[U.PWD]]; }));
      bump_('users');
      addLog_('System', 'Passwords Hashed', n + ' stored password(s) migrated to hashes');
    }
  });
  CACHE_.put(PWD_MIG_KEY, '1', CACHE_TTL);
  return n;
}
// runs at most once per cache window, on sign-in; never lets a migration hiccup block authentication
function pwdEnsureMigrated_() {
  if (CACHE_.get(PWD_MIG_KEY)) return;
  try { var n = pwdMigrate_(); if (n) console.log('Passwords hashed: ' + n); }
  catch (e) { console.error('password migration: ' + ((e && e.message) || e)); }
}
// after a successful verification of a legacy or older-iteration hash: replace it with a fresh hash of the same password
function pwdUpgrade_(username, pw) {
  try {
    withLock_(function () {
      var u = userRows_(), i = uRow_(u, username); if (i === -1) return;
      var r = u.data[i], stored = String(r[U.PWD] == null ? '' : r[U.PWD]);
      if (!pwdNeedsRehash_(stored) || !pwdVerify_(pw, stored)) return;   // never replace a credential we couldn't verify
      r[U.PWD] = pwdHash_(pw);
      saveRow_(u, i, r, 'System');
    });
  } catch (e) { console.error('password upgrade: ' + ((e && e.message) || e)); }   // login still succeeds; retried next time
}

// ============== Authentication ==============
var LOGIN_MAX = 5, LOGIN_LOCK = 900;   // 5 failures -> 15 min lockout, per username + client signal
// A public /exec means a shared username-only lock can be used to lock the owner out. The client sends a random
// browser id; failures lock that username+browser only. Missing signal falls back to 'nosig' (still locked).
var clientSig_ = function (v) { return String(v == null ? '' : v).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64) || 'nosig'; };
function authenticateUser(username, password, client) {
  try {
    pwdEnsureMigrated_();
    var name = String(username || '').trim().slice(0, 80), lk = 'lf_' + name.toLowerCase() + '_' + clientSig_(client), fails = Number(CACHE_.get(lk)) || 0;
    if (fails >= LOGIN_MAX) { addLog_(name, 'Login Blocked', 'Too many failed attempts'); return err_('Too many failed attempts. Try again in 15 minutes.'); }
    var fail_ = function (msg, why) { CACHE_.put(lk, String(fails + 1), LOGIN_LOCK); addLog_(name, 'Login Failed', why); return err_(msg); };
    var u = userRows_(), i = name.indexOf('@') > 0 ? emailRow_(u, name) : uRow_(u, name);   // username OR email
    if (i === -1) return fail_('Invalid username or password', 'Username not found');   // same message either way
    var r = u.data[i];
    if (r[U.STATUS] !== 'Active') return fail_('Account is inactive. Please contact administrator.', 'Account is inactive');
    if (!pwdVerify_(password, r[U.PWD])) return fail_('Invalid username or password', 'Invalid password');
    if (pwdNeedsRehash_(r[U.PWD])) pwdUpgrade_(r[U.NAME], password);   // legacy plaintext / older iterations -> fresh hash
    var uname = String(r[U.NAME]), prev = CACHE_.get('su_' + uname);   // one live login per user: the new token kills the old one
    if (prev) { CACHE_.remove('s_' + prev); CACHE_.remove('s0_' + prev); }
    var tok = Utilities.getUuid();
    CACHE_.put('s_' + tok, uname, sessTtl_()); CACHE_.put('s0_' + tok, String(Date.now()), 21600);
    CACHE_.put('su_' + uname, tok, 21600);
    CACHE_.remove(lk); uix_();                                          // warm the identity cache from the read we hold
    addLog_(uname, 'Login Success', 'User logged in successfully');
    // first screen rides along: badges + dashboard numbers, no second round trip after sign-in
    return ok_(bootOf_(r, { token: tok }));
  } catch (e) { return err_('Error: ' + e); }
}

var emailRow_ = function (u, email) {
  email = String(email).trim().toLowerCase();
  for (var i = 1; i < u.data.length; i++) if (String(u.data[i][U.EMAIL]).trim().toLowerCase() === email) return i;
  return -1;
};

// accounts are created by someone holding users.create — there is no self sign-up

// identity + perms + settings + badges + dashboard — login and a restored session share this shape
function bootOf_(r, o, have) {
  var role = r[U.ROLE], o2 = o || {}, me = { u: r[U.NAME], role: role };
  var _tk = 'tabs_ok_v' + TABS_V;
  if (!CACHE_.get(_tk)) { ensureSheets_(); CACHE_.put(_tk, '1', CACHE_TTL); }
  var v = vers_(verNames_('getDashboardStats', me).concat(verNames_('getNavCounts', me)));   // stamps first, data after
  o2.stamps = { dash: stamp_('getDashboardStats', me, v), nav: stamp_('getNavCounts', me, v) };
  o2.username = r[U.NAME]; o2.email = r[U.EMAIL]; o2.role = role;
  o2.permissions = permsMapFor_(role); o2.caps = capsFor_(role); o2.homePage = (roleByKey_(role) || {}).home_page || 'account';
  o2.canEditRbac = isOwnerRole_(role) ? 1 : 0;
  var st = settingsOf_(r); Object.keys(st).forEach(function (k) { o2[k] = st[k]; });
  o2.app = appPublic_();
  o2.nav = navCounts_(r[U.NAME]);
  o2.dashSame = !!(have && have.dash && have.dash === o2.stamps.dash);   // client already holds these numbers: skip the logs + users pass
  o2.dash = null;
  return o2;
}

// restored session: one call refreshes everything the shell needs (perms may have changed since login); have = stamps the client holds
function getBoot(tok, have) {
  return api_(tok, null, null, function (me) {
    var u = userRows_(), i = uRow_(u, me.u);
    if (i === -1) throw AUTH;
    return ok_(bootOf_(u.data[i], null, have));
  });
}

// sidebar / bell badges — self-clearing queues only (unread notifications)
function getNavCounts(tok) { return api_(tok, null, null, function (me) { return ok_({ nav: navCounts_(me.u) }); }); }

// ============== Read batching (SWR v3) ==============
// what each read's stamp is made of; role + roles ride along so a permission change always refetches
var VER_OF = {
  getAllUsers: ['users'], getRoleOptions: [], getRbacMatrix: [], getLogs: ['logs'], getDashboardStats: ['users', 'logs'],
  getNotifications: ['notif', 'n_'], getNavCounts: ['notif', 'n_', 'floor', 'kds', 'bills', 'day', 'tick'], getAiConfig: ['ai'], getAppSettings: ['cfg'], getTaxRates: ['tax'], getTables: ['tables', 'res'], getMenu: ['menu'], getGuests: ['guests', 'bills'], getGuestPick: ['guests'], getLedger: ['bills', 'guests'], getGuestLedger: ['bills', 'guests'], getGuest360: ['guests', 'res', 'bills', 'coupons'], getGuestReservations: ['res'], getGuestBills: ['bills'], getOffers: ['coupons'], getGuestCoupons: ['coupons', 'guests'], getCoupons: ['coupons'], getCouponReport: ['coupons'],
  getTable360: ['tables', 'res', 'orders', 'bills'], getTableReservations: ['res'], getTableOrders: ['orders'], getItem360: ['menu', 'orders', 'kds'], getItemSales: ['orders'], getActivity: ['logs'], getReservations: ['res', 'tables', 'guests', 'tick'], getReservation360: ['res', 'orders', 'guests'], getResOrder: ['orders'], getDayState: ['day'], getCashMoves: ['day'], getFloorBoard: ['floor', 'day', 'tick'], getOrders: ['orders', 'kds', 'tick'], getOrder360: ['orders', 'kds', 'bills', 'tick'], getOrderItems: ['orders'], getOrderTickets: ['kds'], getOrderBills: ['bills'], getOrderScreen: ['orders', 'kds', 'bills'], getKdsBoard: ['kds', 'tick'], getRecallTickets: ['kds'], getBills: ['bills', 'tick'], getBill: ['bills'], getReplacedBills: ['bills'], getDayLive: ['day', 'bills', 'orders'], getDayHistory: ['day'], getDay360: ['day', 'bills'], getDayBills: ['bills'], getDayCash: ['day'], getDayAdjust: ['orders', 'bills'], getReport: ['bills', 'orders', 'res', 'kds', 'day'], getDashboard: ['bills', 'orders', 'res', 'kds', 'day', 'floor', 'tick', 'guests', 'menu', 'logs']
};
var verNames_ = function (fn, me) { return (VER_OF.hasOwnProperty(fn) ? VER_OF[fn] : []).map(function (n) { return n === 'n_' ? 'n_' + me.u : n; }).concat('roles'); };
var stamp_ = function (fn, me, v) { return VER_OF.hasOwnProperty(fn) ? me.role + '|' + verNames_(fn, me).map(function (n) { return v[n]; }).join('.') : ''; };
// several reads, ONE round trip: each still runs its own gate, and they share the per-request sheet memo (_m)
var BATCH_MAX = 12, BATCH = {
  getBoot: getBoot, getAllUsers: getAllUsers, getRoleOptions: getRoleOptions, getRbacMatrix: getRbacMatrix, getLogs: getLogs,
  getDashboardStats: getDashboardStats, getNotifications: getNotifications, getNavCounts: getNavCounts, getAiConfig: getAiConfig, getAppSettings: getAppSettings, getTaxRates: getTaxRates, getTables: getTables, getMenu: getMenu, getGuests: getGuests, getGuestPick: getGuestPick, getLedger: getLedger, getGuestLedger: getGuestLedger, getGuest360: getGuest360, getGuestReservations: getGuestReservations, getGuestBills: getGuestBills, getOffers: getOffers, getGuestCoupons: getGuestCoupons, getCoupons: getCoupons, getCouponReport: getCouponReport,
  getTable360: getTable360, getTableReservations: getTableReservations, getTableOrders: getTableOrders, getItem360: getItem360, getItemSales: getItemSales, getActivity: getActivity, getReservations: getReservations, getReservation360: getReservation360, getResOrder: getResOrder, getDayState: getDayState, getCashMoves: getCashMoves, getFloorBoard: getFloorBoard, getOrders: getOrders, getOrder360: getOrder360, getOrderItems: getOrderItems, getOrderTickets: getOrderTickets, getOrderBills: getOrderBills, getOrderScreen: getOrderScreen, getKdsBoard: getKdsBoard, getRecallTickets: getRecallTickets, getBills: getBills, getBill: getBill, getReplacedBills: getReplacedBills, getDayLive: getDayLive, getDayHistory: getDayHistory, getDay360: getDay360, getDayBills: getDayBills, getDayCash: getDayCash, getDayAdjust: getDayAdjust, getReport: getReport, getDashboard: getDashboard
};
function batch(tok, calls) {
  return api_(tok, null, null, function (me) {
    calls = [].concat(calls || []).slice(0, BATCH_MAX);
    var names = {}; calls.forEach(function (c) { verNames_(String(c && c[0]), me).forEach(function (n) { names[n] = 1; }); });
    var v = vers_(Object.keys(names));                                    // stamps read BEFORE the data: a race costs a refetch, never a missed change
    return ok_({
      out: calls.map(function (c) {
        var fn = String(c && c[0]), f = BATCH.hasOwnProperty(fn) && BATCH[fn], s = stamp_(fn, me, v);
        if (!f) return err_('Not a batchable read: ' + fn);
        if (s && c[2] === s) return { success: true, same: 1 };               // client already holds this exact data
        var r = f.apply(null, [tok].concat(c[1] || []));
        if (s && r && r.success) r.v = s;
        return r;
      })
    });
  });
}

function logout(tok) {
  if (tok && typeof tok === 'string') {
    var uname = CACHE_.get('s_' + tok);
    CACHE_.remove('s_' + tok); CACHE_.remove('s0_' + tok);
    if (uname && CACHE_.get('su_' + uname) === tok) CACHE_.remove('su_' + uname);
  }
  return ok_();
}

// ============== Users ==============
// Nobody hands out, edits or deletes an account more privileged than their own, and only the owner touches the
// owner role. "More privileged" means the target role holds a capability the actor does not.
function roleCaps_(role) { var o = {}; capsFor_(role).forEach(function (k) { o[k] = 1; }); return o; }
function outranks_(actorRole, targetRole) {
  if (isOwnerRole_(actorRole)) return true;
  if (isOwnerRole_(targetRole)) return false;
  var mine = roleCaps_(actorRole), theirs = capsFor_(targetRole);
  return theirs.every(function (k) { return mine[k]; });
}
function roleBad_(key, me) {
  if (!roleByKey_(key)) return 'Choose a role';
  if (isOwnerRole_(key)) return isOwnerRole_(me.role) ? '' : 'Only the owner can assign the ' + key + ' role';
  if (!hasCap_(me.role, 'users.assign_role')) return 'You cannot assign roles';
  return outranks_(me.role, key) ? '' : 'That role has permissions you do not have';
}
var guarded_ = function (r, me) { return String(r[U.NAME]) !== me.u && (isOwnerRole_(r[U.ROLE]) ? !isOwnerRole_(me.role) : !outranks_(me.role, r[U.ROLE])); };

function getAllUsers(tok) {
  return api_(tok, 'users', 'v', function () { return ok_({ data: userRows_().data.slice(1).map(userOut_) }); });
}

function addUser(tok, d) {
  return api_(tok, 'users', 'a', function (me) {
    d = d || {};
    var name = String(d.Username || '').trim(), role = String(d.Role || '');
    if (!name || !d.Password) return err_('Username and password are required');
    if (!EMAIL_RX.test(String(d.Email || '').trim())) return err_('Enter a valid email');
    var bad = roleBad_(role, me); if (bad) return err_(bad);
    return withLock_(function () {
      var u = userRows_();
      if (uRow_(u, name) !== -1) return err_('Username already exists');
      var pinBad = pinCheck_(d.Pin, u, -1); if (pinBad) return err_(pinBad);
      var ts = nowIso_(), row = [name, String(d.Email).trim(), pwdHash_(String(d.Password)), role, d.Status === 'Inactive' ? 'Inactive' : 'Active',
        DEFAULT_LOGO, 'light', '', ts, me.u, ts, me.u, str_(d.Pin, 6)];
      u.sh.appendRow(row);
      ixPatch_(function (ix) { ix[name] = [row[U.ROLE], row[U.STATUS]]; }); addLog_(me.u, 'User Added', 'Added user: ' + name);
      notify_('owners', 'success', 'New user added', name + ' (' + role + ') was added by ' + me.u, me.u, 'user_added');
      return ok_({ message: 'User added successfully!', user: userOut_(row) });
    });
  });
}

// skip-and-collect: bad rows -> errors[], good rows still land; ONE setValues, ONE log
function bulkImportUsers(tok, rows) {
  return api_(tok, 'users', 'a', function (me) {
    if (!rows || !rows.length) return err_('No rows to import');
    return withLock_(function () {
      var u = userRows_(), existing = {}, ts = nowIso_(), out = [], errors = [];
      Object.keys(u.ix).forEach(function (k) { existing[k.trim().toLowerCase()] = 1; });
      rows.forEach(function (r, i) {
        var name = String(r.Username || '').trim(), key = name.toLowerCase(), role = String(r.Role || '').trim(), n = 'Row ' + (i + 1) + ': ';
        if (!name) return errors.push(n + 'missing Username');
        if (!r.Password || !EMAIL_RX.test(String(r.Email || '').trim())) return errors.push(n + 'missing Password or bad Email');
        if (existing[key]) return errors.push(n + 'duplicate ' + name);
        if (roleBad_(role, me)) return errors.push(n + roleBad_(role, me));
        existing[key] = 1;                                                             // dups inside the same csv
        out.push([name, String(r.Email).trim(), pwdHash_(String(r.Password)), role, r.Status === 'Inactive' ? 'Inactive' : 'Active',
          DEFAULT_LOGO, 'light', '', ts, me.u, ts, me.u, '']);
      });
      if (out.length) u.sh.getRange(u.data.length + 1, 1, out.length, out[0].length).setValues(out);
      ixPatch_(function (ix) { out.forEach(function (r) { ix[r[U.NAME]] = [r[U.ROLE], r[U.STATUS]]; }); }); addLog_(me.u, 'Bulk Import', 'Users: ' + out.length + ' imported, ' + errors.length + ' skipped');
      return ok_({ count: out.length, errors: errors });
    });
  });
}

// bulk status flip — one read, two column writes; skips self + owner accounts a non-owner can't touch
function bulkSetStatus(tok, usernames, status) {
  return api_(tok, 'users', 'e', function (me) {
    if (!usernames || !usernames.length) return err_('No users selected');
    if (status !== 'Active' && status !== 'Inactive') return err_('Invalid status');
    if (!hasCap_(me.role, 'users.set_status')) return err_('Access denied');
    return withLock_(function () {
      var u = userRows_(), d = u.data, want = {}, ts = nowIso_(), changed = [], skipped = 0;
      if (d.length < 2) return ok_({ count: 0 });
      usernames.forEach(function (x) { want[String(x)] = 1; });
      d.slice(1).forEach(function (r) {
        if (!want[String(r[U.NAME])] || r[U.STATUS] === status) return;
        if (String(r[U.NAME]) === me.u || guarded_(r, me)) return skipped++;
        r[U.STATUS] = status; r[U.UPDATED] = ts; r[U.UPDATED_BY] = me.u; changed.push(String(r[U.NAME]));
      });
      if (changed.length) {
        u.sh.getRange(2, U.STATUS + 1, d.length - 1, 1).setValues(d.slice(1).map(function (r) { return [r[U.STATUS]]; }));
        u.sh.getRange(2, U.UPDATED + 1, d.length - 1, 2).setValues(d.slice(1).map(function (r) { return [r[U.UPDATED], r[U.UPDATED_BY]]; }));
        ixPatch_(function (ix) { changed.forEach(function (x) { if (ix[x]) ix[x][1] = status; }); });
      }
      addLog_(me.u, 'Bulk Status', status + ': ' + changed.length + ' user(s)' + (skipped ? ', ' + skipped + ' skipped' : ''));
      notify_(changed, status === 'Active' ? 'success' : 'warning', 'Account ' + (status === 'Active' ? 'activated' : 'deactivated'), 'Changed by ' + me.u, me.u, 'user_status');
      return ok_({ count: changed.length, skipped: skipped, changed: changed });
    });
  });
}

// bulk delete — compact survivors up, then ONE block delete; never the caller, never an owner for a non-owner
function bulkDeleteUsers(tok, usernames) {
  return api_(tok, 'users', 'd', function (me) {
    if (!usernames || !usernames.length) return err_('No users selected');
    return withLock_(function () {
      var u = userRows_(), want = {}, keep = [], gone = [], skipped = 0;
      usernames.forEach(function (x) { want[String(x)] = 1; });
      u.data.slice(1).forEach(function (r) {
        var nm = String(r[U.NAME]);
        if (want[nm] && nm !== me.u && !guarded_(r, me)) return gone.push(nm);
        if (want[nm]) skipped++;
        keep.push(r);
      });
      if (gone.length) {
        if (keep.length) u.sh.getRange(2, 1, keep.length, u.data[0].length).setValues(keep);
        u.sh.deleteRows(keep.length + 2, gone.length);
        ixPatch_(function (ix) { gone.forEach(function (x) { delete ix[x]; }); });
      }
      addLog_(me.u, 'Bulk Delete', 'Users deleted: ' + gone.length + (skipped ? ' (' + skipped + ' skipped)' : ''));
      return ok_({ count: gone.length, skipped: skipped, deleted: gone });
    });
  });
}

function updateUser(tok, username, d) {
  return api_(tok, 'users', 'e', function (me) {
    d = d || {};
    var bad = username === me.u && d.Role === me.role ? '' : roleBad_(d.Role, me); if (bad) return err_(bad);
    if (d.Status !== 'Active' && d.Status !== 'Inactive') return err_('Invalid status');
    if (!EMAIL_RX.test(String(d.Email || '').trim())) return err_('Enter a valid email');
    if (username === me.u && (d.Role !== me.role || d.Status !== 'Active')) return err_('You cannot change your own role or status');
    return withLock_(function () {
      var u = userRows_(), i = uRow_(u, username);
      if (i === -1) return err_('User not found');
      var r = u.data[i], pwd = d.Password && String(d.Password).trim();
      if (guarded_(r, me)) return err_('That account is above your level');
      if (pwd && username !== me.u && !hasCap_(me.role, 'users.reset_password')) return err_('Access denied');
      if (r[U.STATUS] !== d.Status && !hasCap_(me.role, 'users.set_status')) return err_('Access denied');
      var what = [['Role', r[U.ROLE], d.Role], ['Status', r[U.STATUS], d.Status]].filter(function (x) { return x[1] !== x[2]; })
        .map(function (x) { return x[0] + ' → ' + x[2]; }).concat(pwd ? ['password reset'] : []);
      r[U.EMAIL] = String(d.Email).trim(); r[U.ROLE] = d.Role; r[U.STATUS] = d.Status;
      if (pwd) r[U.PWD] = pwdHash_(String(d.Password));
      var pinBad = pinCheck_(d.Pin, u, i); if (pinBad) return err_(pinBad);
      if (str_(d.Pin, 6)) r[U.PIN] = str_(d.Pin, 6);
      saveRow_(u, i, r, me.u);
      ixPatch_(function (ix) { ix[username] = [r[U.ROLE], r[U.STATUS]]; }); addLog_(me.u, 'User Updated', 'Updated user: ' + username);
      if (what.length) notify_([username], 'info', 'Your account was updated', what.join(' · ') + ' (by ' + me.u + ')', me.u, 'account_updated');
      return ok_({ message: 'User updated successfully!', user: userOut_(r) });
    });
  });
}

// inline grid edit — whitelisted fields only, same guards as the full form, old -> new in the log
var FIELD_COL = { Role: U.ROLE, Status: U.STATUS };
function updateUserField(tok, username, field, value) {
  return api_(tok, 'users', 'e', function (me) {
    var col = FIELD_COL[field]; value = String(value == null ? '' : value);
    if (col === undefined) return err_('That field cannot be edited here');
    if (username === me.u) return err_('You cannot change your own ' + field.toLowerCase());
    var bad = field === 'Role' ? roleBad_(value, me) : (value === 'Active' || value === 'Inactive' ? (hasCap_(me.role, 'users.set_status') ? '' : 'You cannot change account status') : 'Invalid status');
    if (bad) return err_(bad);
    return withLock_(function () {
      var u = userRows_(), i = uRow_(u, username);
      if (i === -1) return err_('User not found');
      var r = u.data[i], old = r[col];
      if (guarded_(r, me)) return err_('That account is above your level');
      if (old === value) return ok_({ user: userOut_(r) });
      r[col] = value; saveRow_(u, i, r, me.u);
      ixPatch_(function (ix) { ix[username] = [r[U.ROLE], r[U.STATUS]]; });
      addLog_(me.u, 'User Updated', username + ' · ' + field + ': ' + old + ' → ' + value);
      notify_([username], 'info', 'Your account was updated', field + ' → ' + value + ' (by ' + me.u + ')', me.u, 'account_updated');
      return ok_({ message: 'Saved', user: userOut_(r) });
    });
  });
}

function deleteUser(tok, username) {
  return api_(tok, 'users', 'd', function (me) {
    if (username === me.u) return err_('You cannot delete your own account');
    return withLock_(function () {
      var u = userRows_(), i = uRow_(u, username);
      if (i === -1) return err_('User not found');
      if (guarded_(u.data[i], me)) return err_('That account is above your level');
      u.sh.deleteRow(i + 1);
      ixPatch_(function (ix) { delete ix[username]; }); addLog_(me.u, 'User Deleted', 'Deleted user: ' + username);
      return ok_({ message: 'User deleted successfully!' });
    });
  });
}

// own profile — CurrentPassword is re-checked on top of the session
function updateMyAccount(tok, f) {
  return api_(tok, null, null, function (me) {
    f = f || {};
    if (!EMAIL_RX.test(String(f.Email || '').trim())) return err_('Enter a valid email');
    return withLock_(function () {
      var u = userRows_(), i = uRow_(u, me.u), r = u.data[i];
      if (i === -1) throw AUTH;                                         // deleted since the identity cache filled
      if (!pwdVerify_(f.CurrentPassword, r[U.PWD])) return err_('Current password is incorrect');
      r[U.EMAIL] = String(f.Email).trim();
      var np = f.NewPassword && String(f.NewPassword).trim() ? String(f.NewPassword) : '';
      if (np) r[U.PWD] = pwdHash_(np);
      else if (pwdNeedsRehash_(r[U.PWD])) r[U.PWD] = pwdHash_(String(f.CurrentPassword));   // verified above; refresh the stored hash
      saveRow_(u, i, r, me.u);
      addLog_(me.u, 'Profile Updated', 'Updated own profile');
      return ok_({ message: 'Account updated successfully!' });
    });
  });
}

// ============== Dashboard ==============
function getDashboardStats(tok) {
  return api_(tok, 'dashboard', 'v', function (me) { return ok_({ data: dashData_(me.role) }); });
}

// one pass over users; recent activity + 7-day logins only for roles that may read the logs
function dashData_(role) {
  var d = userRows_().data, active = 0, admins = 0, byRole = {};
  for (var i = 1; i < d.length; i++) {
    if (d[i][U.STATUS] === 'Active') active++;
    if (isOwnerRole_(d[i][U.ROLE])) admins++;
    byRole[d[i][U.ROLE]] = (byRole[d[i][U.ROLE]] || 0) + 1;
  }
  var total = Math.max(0, d.length - 1), o = { totalUsers: total, activeUsers: active, inactiveUsers: total - active, adminUsers: admins, roles: readRoles_().length, byRole: byRole };
  if (!hasPerm_(role, 'logs', 'v')) return o;
  var logs = logTail_(400), day = {}, tz = tz_();
  logs.forEach(function (l) { if (l.Action === 'Login Success') { var k = Utilities.formatDate(new Date(l.Timestamp), tz, 'yyyy-MM-dd'); day[k] = (day[k] || 0) + 1; } });
  o.logins7 = [6, 5, 4, 3, 2, 1, 0].map(function (n) { var k = Utilities.formatDate(new Date(Date.now() - n * 86400000), tz, 'yyyy-MM-dd'); return [k, day[k] || 0]; });
  o.recent = logs.slice(0, 8);
  return o;
}

// ============== Profile image + settings ==============
function getAssetsFolder_() {
  var it = DriveApp.getFoldersByName(ASSETS_FOLDER_NAME);
  if (it.hasNext()) return it.next();
  return DriveApp.createFolder(ASSETS_FOLDER_NAME).setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
}

// the one settings shape every call hands back — callers apply it directly instead of re-reading
var settingsOf_ = function (r) { return { profileImage: r[U.IMG] || '', themeMode: r[U.THEME] || 'light', customColors: r[U.COLORS] || '' }; };
// patch own row under the lock, return fresh settings
var patchMe_ = function (me, fn) {
  return withLock_(function () {
    var u = userRows_(), i = uRow_(u, me.u), r = u.data[i];
    if (i === -1) throw AUTH;
    fn(r); saveRow_(u, i, r, me.u); return settingsOf_(r);
  });
};

// Drive write happens outside the lock; the row write inside it
function uploadProfileImage(tok, base64Data, filename) {
  return api_(tok, null, null, function (me) {
    var b64 = String(base64Data || '').split(',').pop();
    if (!b64) return err_('No image data');
    if (b64.length > 4000000) return err_('Image too large — 3 MB max');            // base64 ~4/3 of bytes
    filename = String(filename || 'image').replace(/[^\w.\-]/g, '_').slice(0, 60);   // never trust a client filename
    var file = getAssetsFolder_().createFile(Utilities.newBlob(Utilities.base64Decode(b64), 'image/jpeg', filename))
      .setName(me.u + '_' + Date.now() + '_' + filename).setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    var url = 'https://lh3.google.com/u/0/d/' + file.getId();
    var st = patchMe_(me, function (r) { r[U.IMG] = url; });
    addLog_(me.u, 'Profile Image Uploaded', 'Uploaded profile image: ' + file.getName());
    return ok_({ fileId: file.getId(), fileUrl: url, fileName: file.getName(), settings: st });
  });
}

function updateUserSettings(tok, s) {
  return api_(tok, null, null, function (me) {
    s = s || {};
    // when appearance is locked, only permission editors may change their own look/mode
    if (String(cfg_('theme_lock')) === '1' && !hasCap_(me.role, 'settings.appearance') && (s.customColors !== undefined || s.themeMode === 'light' || s.themeMode === 'dark'))
      return err_('Appearance is managed by your administrator');
    var st = patchMe_(me, function (r) {
      if (s.profileImage !== undefined) r[U.IMG] = s.profileImage;
      if (s.themeMode === 'light' || s.themeMode === 'dark') r[U.THEME] = s.themeMode;
      if (s.customColors !== undefined) r[U.COLORS] = String(s.customColors).slice(0, 5000);
    });
    addLog_(me.u, 'Settings Updated', 'Updated user settings');
    return ok_({ message: 'Settings updated successfully!', settings: st });
  });
}

// owner-only: the look every visitor gets on first load (injected by doGet); applyAll = everyone follows it again
function setDefaultTheme(tok, look, applyAll) {
  return api_(tok, 'settings.appearance', null, function (me) {
    look = look || {};
    var id = themeIdSafe_(look.id), n = 0;
    PropertiesService.getScriptProperties().setProperties({
      DEFAULT_THEME_ID: id, DEFAULT_THEME_VARS: themeVarsSafe_(look.vars),
      DEFAULT_UI_STYLE: pick_(look.style, UI_STYLES), DEFAULT_UI_SHAPE: pick_(look.shape, UI_SHAPES), DEFAULT_UI_SIDEBAR: pick_(look.sidebar, UI_SIDEBARS)
    });
    if (applyAll) withLock_(function () {
      var u = userRows_(), d = u.data;
      if (d.length < 2) return;
      u.sh.getRange(2, U.COLORS + 1, d.length - 1, 1).setValues(d.slice(1).map(function (r) { if (r[U.COLORS]) n++; return ['']; }));   // one column write
    });
    addLog_(me.u, 'Default Theme Set', id + ' · ' + pick_(look.style, UI_STYLES) + ' · ' + pick_(look.shape, UI_SHAPES) + ' · ' + pick_(look.sidebar, UI_SIDEBARS) + ' sidebar' + (applyAll ? ' · applied to everyone (' + n + ' reset)' : ''));
    return ok_({ message: applyAll ? 'Every user now follows this look' : 'Default look saved', cleared: n });
  });
}

// owner's own look -> the login page (client sends it only when it changed); housekeeping, no log
function setLoginLook(tok, look) {
  return api_(tok, 'settings.appearance', null, function () {
    look = look || {};
    var lv = themeVarsSafe_(JSON.stringify(look.vars || {}));
    if (!lv || lv === '{}') return err_('Invalid look');
    PropertiesService.getScriptProperties().setProperties({ LOGIN_THEME_VARS: lv, LOGIN_UI_STYLE: pick_(look.style, UI_STYLES), LOGIN_UI_SHAPE: pick_(look.shape, UI_SHAPES) });
    return ok_({});
  });
}
// one-off brand setup (owner only, editor context): the La Brigade Royale palette (LBR — gold on navy)
// becomes the site default, and a pinned login look follows the brand too. idempotent, safe to re-run
function setupBrandTheme() {
  if (!ownerOnly_()) return err_('Owner only — run from the Apps Script editor');
  var rgb = function (h) { var n = parseInt(String(h).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(', '); };
  var t = { primary: '#001f3f', secondary: '#14324e', accent: '#c9a227', onAccent: '#1a1a1a', dark: '#001529', hover: '#0a2a4d' };
  var vars = JSON.stringify({ '--navy-primary': t.primary, '--navy-dark': t.dark, '--navy-light': t.secondary, '--navy-hover': t.hover, '--navy-accent': t.accent, '--navy-primary-rgb': rgb(t.primary), '--navy-light-rgb': rgb(t.secondary), '--navy-accent-rgb': rgb(t.accent), '--on-accent': t.onAccent });
  var p = PropertiesService.getScriptProperties(), loginPinned = !!p.getProperty('LOGIN_THEME_VARS');
  p.setProperties({ DEFAULT_THEME_ID: 'LBR', DEFAULT_THEME_VARS: vars });
  if (loginPinned) p.setProperty('LOGIN_THEME_VARS', vars);   // unset = login already follows the site default
  addLog_('System', 'Default Theme Set', 'LBR (La Brigade Royale) made the site default' + (loginPinned ? ' · login look aligned' : ''));
  return ok_({ message: 'La Brigade Royale palette is now the site default', id: 'LBR', loginPinned: loginPinned });
}

function addLog_(user, action, details) {
  try { var s = sh_(LOGS_SHEET); if (s) { s.appendRow([nowIso_(), String(user || '').slice(0, 80), action, details]); bump_('logs'); } }
  catch (e) { Logger.log('Error adding log: ' + e); }
}

// ============== RBAC Backend ==============
// The Roles sheet is the whole permission store: one row per role, one JSON `grants` cell keyed by capability
// (true, or {scope}/{max_percent}/{stations}). Capabilities default to deny. The owner role is flagged is_owner,
// holds every capability implicitly, and is never edited or deleted.

// create the tab, or convert a pre-v3 sheet (page letters v/a/e/d) into capability grants
function ensureRbac_() {
  var sh = sh_(ROLES_SHEET);
  if (!sh) {
    sh = _m.sh[ROLES_SHEET] = head_(ss_().insertSheet(ROLES_SHEET), ROLE_HEAD);
    seedRoles_(sh);
    return sh;
  }
  var head = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), ROLE_HEAD.length)).getValues()[0];
  if (String(head[ROLE_C.KEY]) !== ROLE_HEAD[0] || String(head[ROLE_C.OWNER]) !== ROLE_HEAD[4] || String(head[ROLE_C.GRANTS]) !== ROLE_HEAD[6]) migrateRoles_(sh);
  return sh;
}
function seedRoles_(sh) {
  sh.getRange(2, 1, RBAC_ROLE_DEFS.length, ROLE_HEAD.length).setValues(RBAC_ROLE_DEFS.map(function (r, i) {
    return [r.key, r.label, r.color, i, r.is_owner, r.home_page, JSON.stringify(rbacDefaultGrants_(r.key)), nowIso_(), 'system'];
  }));
}
// every existing role key survives (users point at them); its old page letters become capabilities
function migrateRoles_(sh) {
  var old = sh.getDataRange().getValues().slice(1), rows = [], seen = {};
  old.forEach(function (r) {
    var key = String(r[0] || '').trim(); if (!key) return;
    seen[key.toLowerCase()] = 1;
    var owner = Number(r[4]) ? 1 : 0, def = RBAC_ROLE_DEFS.filter(function (d) { return d.key === key; })[0] || {};
    rows.push([key, String(r[1] || key).slice(0, 40), COLOR_RX.test(String(r[2])) ? String(r[2]) : (def.color || '#0074D9'), rows.length,
      owner, owner ? 'dashboard' : (def.home_page || 'account'), JSON.stringify(owner ? {} : grantsFromLegacy_(key, safeParse_(r[6], {}) || {})), nowIso_(), 'migration']);
  });
  RBAC_ROLE_DEFS.forEach(function (d) { if (!seen[d.key.toLowerCase()]) rows.push([d.key, d.label, d.color, rows.length, d.is_owner, d.home_page, JSON.stringify(rbacDefaultGrants_(d.key)), nowIso_(), 'system']); });
  sh.clear();
  head_(sh, ROLE_HEAD);
  if (rows.length) sh.getRange(2, 1, rows.length, ROLE_HEAD.length).setValues(rows);
  bustRoles_();
  addLog_('system', 'Roles Migrated', rows.length + ' role(s) converted to capability grants');
}
// a v2 row stored {page:{v,a,e,d}}; page grants carry over, special capabilities come from the role's defaults
function grantsFromLegacy_(key, old) {
  var out = {}, def = rbacDefaultGrants_(key);
  Object.keys(def).forEach(function (k) { var c = CAP_BY_KEY[k]; if (c && !c.page) out[k] = def[k]; });
  RBAC_PAGES.forEach(function (p) {
    var g = old[p.key]; if (!g || typeof g !== 'object') return;
    PAGE_ACTS[p.key].forEach(function (a) { if (g[a]) out[p.key + '.' + ACT_WORD[a]] = 1; });
  });
  return normalizeGrants_(out);
}
// one shape for a grants map: unknown and owner-only capabilities are dropped, a page action implies its view
function normalizeGrants_(g) {
  var out = {};
  if (!g || typeof g !== 'object') return out;
  Object.keys(g).forEach(function (k) {
    var c = CAP_BY_KEY[k]; if (!c || c.owner_only) return;
    var v = g[k], rec = 0;
    if (v === true || v === 1 || v === '1') rec = 1;
    else if (v && typeof v === 'object') {
      if (c.scope === 'own_all') rec = { scope: v.scope === 'own' ? 'own' : 'all' };
      else if (c.scope === 'percent') { var mx = Math.max(0, Math.min(100, Number(v.max_percent) || 0)); rec = mx ? { max_percent: mx } : 0; }
      else if (c.scope === 'stations') rec = { stations: [].concat(v.stations || []).map(function (x) { return String(x).trim(); }).filter(function (x) { return x !== ''; }) };
      if (rec && rec.stations && !rec.stations.length) rec = 0;
    }
    if (!rec) return;
    if (c.scope === 'percent' && rec === 1) rec = { max_percent: 100 };   // a bare tick = the full limit
    out[k] = rec;
  });
  RBAC_PAGES.forEach(function (p) {
    if (PAGE_ACTS[p.key].some(function (a) { return a !== 'v' && out[p.key + '.' + ACT_WORD[a]]; })) out[p.key + '.view'] = 1;
  });
  return out;
}

// read-through cache — roles drive every permission check but change rarely
function readRoles_() {
  if (_m.roles) return _m.roles;
  var hit = safeParse_(CACHE_.get(ROLES_KEY), null);
  if (hit) return (_m.roles = hit);
  var out = ensureRbac_().getDataRange().getValues().slice(1).filter(function (r) { return r[ROLE_C.KEY]; }).map(function (r) {
    return {
      key: String(r[ROLE_C.KEY]), label: String(r[ROLE_C.LABEL] || r[ROLE_C.KEY]), color: String(r[ROLE_C.COLOR] || '#0074D9'),
      sort: Number(r[ROLE_C.SORT]) || 0, is_owner: Number(r[ROLE_C.OWNER]) ? 1 : 0,
      home_page: String(r[ROLE_C.HOME] || 'account'), grants: safeParse_(r[ROLE_C.GRANTS], {}) || {}
    };
  }).sort(function (a, b) { return (a.sort - b.sort) || (a.key < b.key ? -1 : 1); });
  cachePut_(ROLES_KEY, out, CACHE_TTL);
  return (_m.roles = out);
}
function roleByKey_(key) { return readRoles_().filter(function (r) { return r.key === key; })[0] || null; }
// role-row lookup inside the sheet — keys unique case-insensitively (addRole's dup rule)
var roleRowIx_ = function (rows, key) {
  key = String(key).toLowerCase();
  for (var i = 1; i < rows.length; i++) if (String(rows[i][ROLE_C.KEY]).toLowerCase() === key) return i;
  return -1;
};
function isOwnerRole_(role) { return !!(roleByKey_(role) || {}).is_owner; }
var canManageRoles_ = function (me) { return !!me && hasCap_(me.role, 'roles.manage'); };
// the raw grant: true (full), an options object, or false. the owner role answers true for everything
function capGrant_(role, cap) {
  var r = roleByKey_(role);
  if (!r) return false;
  if (r.is_owner) return true;
  var g = r.grants ? r.grants[cap] : 0;
  return (g === 0 || g === false || g === null || g === undefined || g === '') ? false : g;
}
var hasCap_ = function (role, cap) { return !!capGrant_(role, cap); };
// page + letter call sites ('bills','e') resolve through the same map the client uses
function hasPerm_(role, page, perm) { return hasCap_(role, capKey_(page, perm)); }
// the capability list the client mirrors, and the page/action map older screens still read
function capsFor_(role) {
  var r = roleByKey_(role); if (!r) return [];
  return r.is_owner ? CAPS.map(function (c) { return c.key; }) : Object.keys(r.grants || {}).filter(function (k) { return CAP_BY_KEY[k] && hasCap_(role, k); });
}
function permsMapFor_(role) {
  var out = {};
  RBAC_PAGES.forEach(function (p) {
    var m = {};
    PAGE_ACTS[p.key].forEach(function (a) { if (hasCap_(role, p.key + '.' + ACT_WORD[a])) m[a] = 1; });
    if (m.v) out[p.key] = m;
  });
  return out;
}
// record scope of a capability: 'all' | 'own' | ''
function scopeOf_(role, cap) {
  var g = capGrant_(role, cap);
  if (g === true) return 'all';
  return (g && typeof g === 'object' && g.scope === 'own') ? 'own' : (g ? 'all' : '');
}
function maxPercent_(role, cap) {
  var g = capGrant_(role, cap);
  return g === true ? 100 : (g && typeof g === 'object' ? (Number(g.max_percent) || 0) : 0);
}
function stationOk_(role, cap, station) {
  var g = capGrant_(role, cap);
  if (g === true) return true;
  return !!(g && typeof g === 'object' && g.stations && g.stations.map(String).indexOf(String(station)) !== -1);
}
// field rules: guest money, sales figures and contact details are separate switches from page access
var seeMoney_ = function (me) { return hasCap_(me.role, 'bills.view'); };
var seeGuestMoney_ = function (me) { return hasCap_(me.role, 'guests.finance.view'); };
var seeSales_ = function (me) { return hasCap_(me.role, 'reports.sales.view'); };
var seePhones_ = function (me) { return hasCap_(me.role, 'guests.contact.view'); };
var maskPhone_ = function (p) { return p ? '•••• ' + String(p).slice(-4) : ''; };
// bills.view with scope 'own' sees only the bills this user served or made
var ownRec_ = function (me, cap, r) { return scopeOf_(me.role, cap) !== 'own' || r.waiter === me.u || r.created_by === me.u; };
var ownBill_ = function (me, b) { return ownRec_(me, 'bills.view', b); };
var ownBillEdit_ = function (me, b) { return ownRec_(me, 'bills.edit', b); };
var ownOrder_ = function (me, o) { return ownRec_(me, 'orders.view', o); };
var ownOrderEdit_ = function (me, o) { return ownRec_(me, 'orders.edit', o); };
var rolesOut_ = function () { return readRoles_().map(function (r) { return { key: r.key, label: r.label, color: r.color, is_owner: r.is_owner, home_page: r.home_page }; }); };

// the whole catalog + every role's grants, for the editor
function getRbacMatrix(tok) {
  return api_(tok, 'roles.manage', null, function () {
    return ok_({
      pages: RBAC_PAGES, caps: CAPS, words: ACT_LABEL,
      roles: readRoles_().map(function (r) { return { key: r.key, label: r.label, color: r.color, sort: r.sort, is_owner: r.is_owner, home_page: r.home_page, grants: r.grants }; })
    });
  });
}

// replace one role's grants in one write — the editor sends the whole map, so a half-saved role cannot exist
function saveRoleGrants(tok, roleKey, grants) {
  return api_(tok, 'roles.manage', null, function (me) {
    return withLock_(function () {
      var sh = ensureRbac_(), data = sh.getDataRange().getValues(), i = roleRowIx_(data, roleKey);
      if (i === -1) return err_('Role not found');
      if (Number(data[i][ROLE_C.OWNER])) return err_('The owner role holds every permission and cannot be edited');
      var g = normalizeGrants_(grants);
      sh.getRange(i + 1, ROLE_C.GRANTS + 1, 1, 3).setValues([[JSON.stringify(g), nowIso_(), me.u]]);
      bustRoles_(); addLog_(me.u, 'Permissions Updated', roleKey + ' · ' + Object.keys(g).length + ' capability(ies)');
      return ok_({ message: 'Saved', grants: g });
    });
  });
}

// role list for pickers (user modal, filters) — anyone who can see users
function getRoleOptions(tok) {
  return api_(tok, 'users', 'v', function () { return ok_({ data: rolesOut_() }); });
}

// add a role — key is what Users.Role stores, so it must be unique and stable
function addRole(tok, role) {
  return api_(tok, 'roles.manage', null, function (me) {
    role = role || {};
    var key = String(role.key || '').trim();
    if (!/^[A-Za-z0-9 _-]{2,30}$/.test(key)) return err_('Role key: 2-30 characters — letters, numbers, space, _ or - only');
    return withLock_(function () {
      var sh = ensureRbac_(), data = sh.getDataRange().getValues();
      if (roleRowIx_(data, key) !== -1) return err_('That role already exists');
      var src = role.copy_from ? roleByKey_(role.copy_from) : null;                 // copy a template, else deny-all
      var grants = src ? normalizeGrants_(src.grants) : {};
      sh.appendRow([key, String(role.label || key).trim().slice(0, 40), COLOR_RX.test(role.color) ? role.color : '#0074D9', data.length,
        0, homePage_(role.home_page), JSON.stringify(grants), nowIso_(), me.u]);   // is_owner is never granted from the UI
      bustRoles_(); addLog_(me.u, 'Role Added', key + (src ? ' (copied from ' + src.key + ')' : ''));
      return ok_({ message: 'Role added', role: { key: key, label: String(role.label || key).trim().slice(0, 40), color: role.color || '#0074D9', home_page: homePage_(role.home_page), grants: grants } });
    });
  });
}
var homePage_ = function (v) { return RBAC_PAGES.some(function (p) { return p.key === v; }) ? v : 'account'; };

// rename / recolor / home screen — the KEY never changes, Users.Role points at it
function updateRole(tok, roleKey, role) {
  return api_(tok, 'roles.manage', null, function (me) {
    role = role || {};
    return withLock_(function () {
      var sh = ensureRbac_(), data = sh.getDataRange().getValues(), i = roleRowIx_(data, roleKey);
      if (i === -1) return err_('Role not found');
      if (Number(data[i][ROLE_C.OWNER])) return err_('The owner role cannot be edited');
      var label = String(role.label || roleKey).trim().slice(0, 40), color = COLOR_RX.test(role.color) ? role.color : '#0074D9', sort = Number(data[i][ROLE_C.SORT]) || 0;
      sh.getRange(i + 1, ROLE_C.LABEL + 1, 1, 4).setValues([[label, color, sort, homePage_(role.home_page)]]);
      sh.getRange(i + 1, ROLE_C.UPDATED + 1, 1, 2).setValues([[nowIso_(), me.u]]);
      bustRoles_(); addLog_(me.u, 'Role Updated', roleKey);
      return ok_({ message: 'Role updated' });
    });
  });
}

// delete — refused while any user still holds it, so nobody is orphaned without perms
function deleteRole(tok, roleKey) {
  return api_(tok, 'roles.manage', null, function (me) {
    var r = roleByKey_(roleKey);
    if (!r) return err_('Role not found');
    if (r.is_owner) return err_('The owner role cannot be deleted');
    return withLock_(function () {
      var n = userRows_().data.filter(function (x) { return x[U.ROLE] === roleKey; }).length;
      if (n) return err_(n + ' user(s) still have this role — reassign them first');
      var sh = ensureRbac_(), j = roleRowIx_(sh.getDataRange().getValues(), roleKey);
      if (j !== -1) sh.deleteRow(j + 1);
      bustRoles_(); addLog_(me.u, 'Role Deleted', roleKey);
      return ok_({ message: 'Role deleted' });
    });
  });
}

// ============== AI Model Settings ==============
// models change fast — the picker also accepts a custom id, so this list is a convenience, not a limit
var AI_PROVIDERS = {
  openai: { label: 'ChatGPT (OpenAI)', models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4.1', 'gpt-4.1-mini', 'o3', 'o4-mini'] },
  gemini: { label: 'Gemini (Google)', models: ['gemini-2.5-pro', 'gemini-2.5-flash', 'gemini-2.0-flash'] },
  grok: { label: 'Grok (xAI)', models: ['grok-4', 'grok-3', 'grok-3-mini'] }
};

// the key lives in Script Properties, NOT the spreadsheet — anyone with sheet access must not be able to read it
function getAiConfig(tok) {
  return api_(tok, 'settings', 'v', function () {
    var p = PropertiesService.getScriptProperties().getProperties(), key = p.AI_API_KEY || '';
    return ok_({
      providers: AI_PROVIDERS, provider: p.AI_PROVIDER || '', model: p.AI_MODEL || '',
      hasKey: !!key, keyHint: key ? '••••••••' + key.slice(-4) : ''
    });   // never the key itself
  });
}

function saveAiConfig(tok, cfg) {
  return api_(tok, 'settings.integrations', null, function (me) {
    cfg = cfg || {};
    if (!AI_PROVIDERS[cfg.provider]) return err_('Pick a provider');
    var model = String(cfg.model || '').trim(), k = String(cfg.apiKey || '').trim(), p = PropertiesService.getScriptProperties();
    if (!model) return err_('Pick a model');
    var props = { AI_PROVIDER: cfg.provider, AI_MODEL: model.slice(0, 60) };
    if (k) { if (k.length < 16 || /\s/.test(k)) return err_('That does not look like an API key'); props.AI_API_KEY = k; }
    else if (!p.getProperty('AI_API_KEY')) return err_('An API key is required');   // blank = keep the stored one
    p.setProperties(props, false); bump_('ai');
    addLog_(me.u, 'AI Config Saved', cfg.provider + ' · ' + props.AI_MODEL + (k ? ' · key updated' : ''));
    return ok_({ message: 'AI settings saved' });
  });
}

function clearAiKey(tok) {
  return api_(tok, 'settings.integrations', null, function (me) {
    PropertiesService.getScriptProperties().deleteProperty('AI_API_KEY'); bump_('ai');
    addLog_(me.u, 'AI Key Cleared', 'Stored API key removed');
    return ok_({ message: 'API key removed' });
  });
}

// server-side only — call this from your own features; the key never reaches the browser
function aiAsk_(prompt) {
  var p = PropertiesService.getScriptProperties().getProperties(), key = p.AI_API_KEY, prov = p.AI_PROVIDER, model = p.AI_MODEL;
  if (!key || !prov) throw 'AI is not configured — set it in Settings';
  var gem = prov === 'gemini', opt = { method: 'post', contentType: 'application/json', muteHttpExceptions: true },
    ep = gem ? 'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + encodeURIComponent(key)
      : (prov === 'grok' ? 'https://api.x.ai/v1/chat/completions' : 'https://api.openai.com/v1/chat/completions');
  if (gem) opt.payload = JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] });
  else {
    opt.headers = { Authorization: 'Bearer ' + key };                       // OpenAI + xAI share this shape
    opt.payload = JSON.stringify({ model: model, messages: [{ role: 'user', content: prompt }] });
  }
  var r = UrlFetchApp.fetch(ep, opt), body = safeParse_(r.getContentText(), {});
  if (r.getResponseCode() >= 300) throw 'AI error ' + r.getResponseCode() + ': ' + ((body.error || {}).message || '');
  if (gem) { var c = (body.candidates || [])[0] || {}; return ((((c.content || {}).parts || [])[0]) || {}).text || ''; }
  return (((body.choices || [])[0] || {}).message || {}).content || '';
}

// ============== Activity Logs ==============
var LOGS_VIEW_MAX = 1000;   // newest N shipped to the UI — full history stays in the sheet
function getLogs(tok) { return api_(tok, 'logs', 'v', function () { return ok_({ data: logTail_(LOGS_VIEW_MAX) }); }); }
// tail only — bounded however big the log grows; newest first
function logTail_(max) {
  var s = sh_(LOGS_SHEET), last = s ? s.getLastRow() : 0;
  if (last < 2) return [];
  var n = Math.min(last - 1, max);
  return s.getRange(last - n + 1, 1, n, 4).getValues().map(function (r) {
    return { Timestamp: iso_(r[0]) || '', User: r[1] || '', Action: r[2] || '', Details: r[3] || '' };
  }).reverse();
}

// ============== Notifications ==============
// cols: 0=id 1=user 2=type 3=title 4=msg 5=read 6=createdAt — every query is scoped to the caller's own rows
var N = { ID: 0, USER: 1, TYPE: 2, TITLE: 3, MSG: 4, READ: 5, AT: 6 }, NOTIF_MAX = 500, NOTIF_TYPES = ['info', 'success', 'warning', 'danger'];
var notifSh_ = function () { return sh_(NOTIF_SHEET) || (_m.sh[NOTIF_SHEET] = head_(ss_().insertSheet(NOTIF_SHEET), NOTIF_HEAD)); };   // self-healing on old installs
var notifOut_ = function (r) { return { Id: String(r[N.ID]), Type: r[N.TYPE] || 'info', Title: r[N.TITLE] || '', Message: r[N.MSG] || '', Read: Number(r[N.READ]) ? 1 : 0, CreatedAt: iso_(r[N.AT]) || '' }; };

// to = [usernames] | 'owners' (active owner-role accounts); the actor never notifies themself
function notify_(to, type, title, msg, skip, cat) {
  try {
    if (cat && String(cfg_('notify_' + cat)) === '0') return;   // switched off in Settings
    if (to === 'owners') { var ix = uix_(); to = Object.keys(ix).filter(function (n) { return ix[n][1] === 'Active' && isOwnerRole_(ix[n][0]); }); }
    to = [].concat(to || []).filter(function (u) { return u && u !== skip; });
    if (!to.length) return;
    var s = notifSh_(), ts = nowIso_(), b = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    s.getRange(s.getLastRow() + 1, 1, to.length, NOTIF_HEAD.length).setValues(to.map(function (u, i) {
      return [b + i, u, pick_(type, NOTIF_TYPES), String(title).slice(0, 120), String(msg || '').slice(0, 500), 0, ts];
    }));
    CACHE_.removeAll(to.map(function (u) { return 'nc_' + u; })); bump_.apply(null, to.map(function (u) { return 'n_' + u; }));
  } catch (e) { Logger.log('notify: ' + e); }
}

// unread badge — cached per user, dropped by every write that touches their rows
function navCounts_(u) {
  var k = 'nc_' + u, hit = CACHE_.get(k), n = hit != null ? Number(hit) : null;
  if (n == null) {
    var s = sh_(NOTIF_SHEET), d = s ? s.getDataRange().getValues() : []; n = 0;
    for (var i = 1; i < d.length; i++) if (String(d[i][N.USER]) === u && !Number(d[i][N.READ])) n++;
    CACHE_.put(k, String(n), 600);
  }
  var live = liveCounts_(), row = uix_()[u], waiter = !!row && !hasCap_(row[0], 'orders.assign_waiter');
  var sees = function (pg, pm) { return !!row && hasPerm_(row[0], pg, pm || 'v'); };                              // a count belongs to the page it badges
  return { notif: n, res: sees('reservations') ? live.res : 0, kds: sees('kds') ? live.kds_new : 0, orders: !sees('orders') ? 0 : waiter ? Object.keys(live.ready_by).reduce(function (n, w) { return n + (w === u || !isWaiter_(w) ? live.ready_by[w] : 0); }, 0) : live.ready, bills: sees('bills', 'e') ? live.bills : 0, day: sees('day_close') ? live.day : 0 };
}
// every queue badge at once, shared by all screens: a stamp or clock change rebuilds it once, a missing tab means no badge, never a broken sidebar
function liveCounts_() {
  if (_m.live) return _m.live;
  var v = vers_(['floor', 'kds', 'bills', 'day', 'tick']), key = 'live_' + [v.floor, v.kds, v.bills, v.day, v.tick].join('.'), hit = safeParse_(CACHE_.get(key), null);
  if (hit) return (_m.live = hit);
  var out = { res: 0, late: 0, kds_new: 0, kds_late: 0, ready: 0, ready_by: {}, bills: 0, day: 0 };
  try { var ra = resAlert_(), kc = kdsCounts_(); out.bills = billCounts_().unpaid; out.day = dayAlert_().stale ? 1 : 0; out.res = ra.due; out.late = ra.late; out.kds_new = kc.fresh; out.kds_late = kc.late; out.ready = kc.ready; out.ready_by = kc.ready_by; } catch (e) { console.error('live: ' + e); }
  cachePut_(key, out, 120); return (_m.live = out);
}

function getNotifications(tok) {
  return api_(tok, null, null, function (me) {
    var d = notifSh_().getDataRange().getValues(), out = [];
    for (var i = d.length - 1; i > 0 && out.length < NOTIF_MAX; i--) if (String(d[i][N.USER]) === me.u) out.push(notifOut_(d[i]));   // newest first
    return ok_({ data: out, nav: navCounts_(me.u) });
  });
}

// own rows only: ids = [..] | null (all); read 1/0 -> one column write, del -> compact survivors + ONE block delete
function notifWrite_(me, ids, fn) {
  return withLock_(function () {
    var s = notifSh_(), d = s.getDataRange().getValues(), want = ids ? {} : null, hit = 0;
    (ids || []).forEach(function (x) { want[String(x)] = 1; });
    var mine = function (r) { return String(r[N.USER]) === me.u && (!want || want[String(r[N.ID])]); };
    if (d.length > 1) hit = fn(s, d, mine);
    CACHE_.remove('nc_' + me.u); if (hit) bump_('n_' + me.u);
    return ok_({ count: hit, nav: navCounts_(me.u) });
  });
}
function setNotifRead(tok, ids, read) {
  return api_(tok, null, null, function (me) {
    if (!ids || !ids.length) return err_('Nothing selected');
    return notifWrite_(me, ids, function (s, d, mine) { return markRead_(s, d, mine, read ? 1 : 0); });
  });
}
function readAllNotifs(tok) {
  return api_(tok, null, null, function (me) { return notifWrite_(me, null, function (s, d, mine) { return markRead_(s, d, mine, 1); }); });
}
var markRead_ = function (s, d, mine, v) {
  var n = 0, col = d.slice(1).map(function (r) { if (mine(r) && Number(r[N.READ]) !== v) { n++; return [v]; } return [r[N.READ]]; });
  if (n) s.getRange(2, N.READ + 1, col.length, 1).setValues(col);
  return n;
};
function deleteNotifs(tok, ids) {
  return api_(tok, null, null, function (me) {
    if (!ids || !ids.length) return err_('Nothing selected');
    return notifWrite_(me, ids, function (s, d, mine) {
      var keep = d.slice(1).filter(function (r) { return !mine(r); }), gone = d.length - 1 - keep.length;
      if (!gone) return 0;
      if (keep.length) s.getRange(2, 1, keep.length, NOTIF_HEAD.length).setValues(keep);
      s.deleteRows(keep.length + 2, gone);
      return gone;
    });
  });
}

// ============== Restaurant core: tabs, JDB, settings, region helpers ==============
var SETTINGS_SHEET = 'Settings', SETTINGS_HEAD = ['Key', 'Value'];
var TB = {
  TAX: 'Tax_Rates', TBL: 'Dining_Tables', CAT: 'Menu_Categories', ITEM: 'Menu_Items', GUEST: 'Guests', RES: 'Reservations',
  DAY: 'Business_Days', CASH: 'Cash_Moves', ORD: 'Orders', LINE: 'Order_Items', TIX: 'Kitchen_Tickets', BILL: 'Bills',
  OFFER: 'Offers', COUPON: 'Coupons'
};
var JDB_TABS = Object.keys(TB).map(function (k) { return TB[k]; });
// one record per row, a fixed header per tab: the header names every field, so no reader guesses a position.
// order is stable — a field added to this list later is appended at the end of the tab, never inserted mid-row.
var JDB_CORE = ['id', 'created', 'updated', 'deleted'];
var JDB_COLS = {
  Tax_Rates: ['tax_name', 'rate_percent', 'tax_group', 'payment_method', 'sort_order', 'is_active', 'created_by'],
  Dining_Tables: ['table_no', 'table_label', 'seats', 'area', 'sort_order', 'is_active', 'created_by', 'pos_x', 'pos_y'],
  Menu_Categories: ['category_name', 'station', 'tax_group', 'image_url', 'sort_order', 'is_active', 'created_by'],
  Menu_Items: ['item_code', 'item_name', 'local_name', 'category_id', 'price_amount', 'prep_minutes', 'image_url', 'is_sold_out', 'sort_order', 'is_active', 'created_by', 'slot', 'required_slots'],
  Guests: ['guest_name', 'phone_e164', 'email', 'tags', 'notes', 'address', 'birthday', 'visit_count', 'no_show_count', 'total_spent_amount', 'last_visit_at', 'is_erased', 'created_by'],
  Reservations: ['reservation_no', 'source', 'guest_id', 'guest_name', 'phone_e164', 'party_size', 'reservation_date', 'slot_time', 'start_at', 'end_at', 'duration_minutes', 'table_id', 'joined_table_ids', 'note', 'status', 'confirm_status', 'seated_at', 'completed_at', 'closed_reason', 'order_id', 'gcal_event_id', 'gcal_sig', 'gcal_when', 'created_by', 'updated_by'],
  Business_Days: ['business_date', 'status', 'opened_at', 'opened_by', 'opening_float_amount', 'closed_at', 'closed_by', 'net_sales_amount', 'tax_total_amount', 'tips_total_amount', 'cash_received_amount', 'card_received_amount', 'online_received_amount', 'paid_in_amount', 'paid_out_amount', 'expected_cash_amount', 'counted_cash_amount', 'over_short_amount', 'over_short_note', 'float_left_amount', 'bank_amount', 'bills_count', 'covers_count'],
  Cash_Moves: ['business_date', 'move_type', 'amount', 'reason', 'is_void', 'void_reason', 'created_by'],
  Orders: ['order_no', 'business_date', 'reservation_id', 'guest_id', 'guest_name', 'party_size', 'table_id', 'table_label', 'joined_table_ids', 'waiter', 'order_note', 'status', 'is_table_released', 'opened_at', 'billed_at', 'paid_at', 'cancel_reason', 'source', 'order_type', 'pos_key', 'pos_keys', 'is_again', 'created_by', 'updated_by', 'send_key', 'send_round'],
  Order_Items: ['order_id', 'business_date', 'menu_item_id', 'item_name', 'local_name', 'category_name', 'station', 'tax_group', 'prep_minutes', 'qty', 'unit_price', 'line_amount', 'note', 'round_no', 'ticket_id', 'status', 'adjust_reason', 'adjusted_by', 'approved_by', 'adjusted_at', 'created_by'],
  Kitchen_Tickets: ['ticket_no', 'business_date', 'order_id', 'order_no', 'table_label', 'waiter', 'station', 'round_no', 'target_minutes', 'status', 'sent_at', 'ready_at', 'served_at', 'prep_seconds', 'recall_count', 'created_by'],
  Bills: ['bill_no', 'order_id', 'order_no', 'business_date', 'table_label', 'guest_id', 'guest_name', 'party_size', 'waiter', 'split_mode', 'split_index', 'split_count', 'lines', 'price_mode', 'currency_code', 'currency_decimals', 'is_tax_exempt', 'exempt_ref', 'discount_type', 'discount_value', 'discount_reason', 'discount_approved_by', 'service_label', 'is_service_removed', 'payment_method', 'payment_ref', 'amount_tendered', 'status', 'paid_at', 'paid_by', 'void_reason', 'voided_by', 'void_approved_by', 'voided_at', 'replaces_bill_id', 'print_count', 'created_by', 'subtotal_amount', 'exempt_removed_amount', 'discount_amount', 'discounted_amount', 'service_rate', 'service_amount', 'tax_lines', 'tax_total', 'total_amount', 'rounding_amount', 'grand_total', 'tip_amount', 'amount_paid', 'change_amount', 'coupon_id'],
  // Offers = the predefined coupon catalog staff pick from. kind: item = a free menu item from a required section (optional price cap), percent = % off the bill, fixed = a fixed amount off.
  Offers: ['offer_key', 'label', 'offer_type', 'kind', 'category_id', 'value', 'value_amount', 'expires_days', 'is_active', 'sort_order', 'created_by', 'updated_by', 'visit_count'],
  // Coupons = one row per issued coupon, self-contained (the catalog entry can change later without rewriting history).
  // stored status: open -> redeemed | void; expiry is derived on read (open past expires_at reads expired), never written by a read. item kind carries the picked item + its price or category/cap; percent/fixed carry value.
  Coupons: ['guest_id', 'offer_key', 'offer_type', 'kind', 'item_id', 'item_name', 'category_id', 'value', 'value_amount', 'code', 'reason', 'status', 'issued_at', 'issued_by', 'issued_bill_id', 'expires_at', 'redeemed_at', 'redeemed_by', 'redeemed_bill_id', 'substitute_item']
};
// how a cell round-trips: n = number, b = 0/1 flag, j = JSON text; every other column is plain text.
// a field not listed here reads back as text, which is the safe default for anything nobody declared yet.
var JDB_TYPE = {};
['id', 'rate_percent', 'sort_order', 'table_no', 'seats', 'category_id', 'price_amount', 'prep_minutes', 'visit_count', 'no_show_count', 'total_spent_amount', 'guest_id', 'party_size', 'duration_minutes', 'table_id', 'reservation_id', 'order_id', 'menu_item_id', 'qty', 'unit_price', 'line_amount', 'round_no', 'ticket_id', 'target_minutes', 'prep_seconds', 'recall_count', 'split_index', 'split_count', 'currency_decimals', 'discount_value', 'amount_tendered', 'replaces_bill_id', 'print_count',
  'subtotal_amount', 'exempt_removed_amount', 'discount_amount', 'discounted_amount', 'service_rate', 'service_amount', 'tax_total', 'total_amount', 'rounding_amount', 'grand_total', 'tip_amount', 'amount_paid', 'change_amount',
  'amount', 'opening_float_amount', 'net_sales_amount', 'tax_total_amount', 'tips_total_amount', 'cash_received_amount', 'card_received_amount', 'online_received_amount', 'paid_in_amount', 'paid_out_amount', 'expected_cash_amount', 'counted_cash_amount', 'over_short_amount', 'float_left_amount', 'bank_amount', 'bills_count', 'covers_count', 'send_round', 'pos_x', 'pos_y',
  'value', 'value_amount', 'expires_days', 'item_id', 'issued_bill_id', 'redeemed_bill_id', 'coupon_id'
].forEach(function (k) { JDB_TYPE[k] = 'n'; });
['deleted', 'is_active', 'is_sold_out', 'is_erased', 'is_void', 'is_tax_exempt', 'is_service_removed', 'is_table_released', 'is_again'
].forEach(function (k) { JDB_TYPE[k] = 'b'; });
['joined_table_ids', 'pos_keys', 'lines', 'tax_lines', 'required_slots'].forEach(function (k) { JDB_TYPE[k] = 'j'; });
var jdbType_ = function (k) { return JDB_TYPE[k] || 's'; };
var jdbHead_ = function (n) { return JDB_CORE.concat(JDB_COLS[n] || []); };
// hand edits in a tab refresh the screens that read it
var TAB_SRC = {
  Tax_Rates: ['tax'], Dining_Tables: ['tables', 'floor'], Menu_Categories: ['menu'], Menu_Items: ['menu'], Guests: ['guests'], Reservations: ['res', 'floor'],
  Business_Days: ['day', 'floor'], Cash_Moves: ['day'], Orders: ['orders', 'floor'], Order_Items: ['orders', 'floor', 'kds'], Kitchen_Tickets: ['kds', 'floor'], Bills: ['bills', 'floor'],
  Offers: ['coupons'], Coupons: ['coupons', 'guests']
};

// restaurant clock: Settings timezone beats the manifest, so a buyer abroad never runs on the template's zone
var tz_ = function () { return _m.tz || (_m.tz = cfgAll_().timezone || Session.getScriptTimeZone()); };
// plain yyyy-MM-dd passes through, anything else is formatted in the restaurant timezone
var day_ = function (v) { var s = String(v || ''); if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s; var d = v instanceof Date ? v : new Date(v); return isNaN(d) ? s.slice(0, 10) : Utilities.formatDate(d, tz_(), 'yyyy-MM-dd'); };
var today_ = function () { return day_(new Date()); };
var addDays_ = function (d, n) { return day_(new Date(Date.parse(day_(d) + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10)); };
var str_ = function (v, n) { return String(v == null ? '' : v).trim().slice(0, n || 200); };
var props_ = function () { return _m.props || (_m.props = PropertiesService.getScriptProperties()); };
// money: half-up in whole minor units, so 1.005 can't fall to 1.00. dp defaults to the currency
var round_ = function (n, dp) { n = Number(n) || 0; var f = Math.pow(10, dp == null ? cfgN_('currency_decimals') : dp), s = n < 0 ? -1 : 1; return s * Math.round(Math.abs(n) * f + 1e-6) / f; };
var fmtNum_ = function (n) { var dp = cfgN_('currency_decimals'), p = Math.abs(round_(n)).toFixed(dp).split('.'); return (n < 0 ? '−' : '') + p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (p[1] ? '.' + p[1] : ''); };
var fmtMoney_ = function (n) { return cfg_('currency_code') + ' ' + fmtNum_(n); };
// Settings date_format -> formatDate pattern; time = '' | 12h | 24h from Settings
var DATE_PAT = { 'DD/MM/YYYY': 'dd/MM/yyyy', 'MM/DD/YYYY': 'MM/dd/yyyy', 'YYYY-MM-DD': 'yyyy-MM-dd', 'DD MMM YYYY': 'dd MMM yyyy' };
var timePat_ = function () { return cfg_('time_format') === '24h' ? 'HH:mm' : 'h:mm a'; };
var fmtDate_ = function (v, withTime) {
  var d = /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? new Date(v + 'T12:00:00Z') : new Date(v); if (isNaN(d)) return String(v || '');
  return Utilities.formatDate(d, /T12:00:00Z$/.test(String(v)) || /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? 'UTC' : tz_(), (DATE_PAT[cfg_('date_format')] || 'dd MMM yyyy') + (withTime ? ' ' + timePat_() : ''));
};
var fmtTime_ = function (v) { return Utilities.formatDate(new Date(v), tz_(), timePat_()); };
// one form for every phone: spaces out, + stays, 00 -> +, leading 0 -> dial code, else dial code in front. 8–15 digits or ''. pure: printed for the screens
function phoneE164_(typed, dial) {
  var t = String(typed == null ? '' : typed).replace(/[\s().-]/g, ''); if (!t) return '';
  var code = String(dial || '').replace(/[^\d+]/g, ''), out = t.charAt(0) === '+' ? t : t.indexOf('00') === 0 ? '+' + t.slice(2) : t.charAt(0) === '0' ? code + t.slice(1) : code + t;
  return /^\+\d{8,15}$/.test(out) ? out : '';
}
// wall clock in the restaurant zone -> instant. the offset is read at that moment, so daylight saving can't shift a booking
function wallToIso_(date, time) {
  var off = function (d) { var z = Utilities.formatDate(d, tz_(), 'Z'), m = Number(z.slice(1, 3)) * 60 + Number(z.slice(3, 5)); return (z.charAt(0) === '-' ? -m : m) * 60000; };
  var utc = Date.parse(date + 'T' + time + ':00Z'), t = utc - off(new Date(utc));
  return new Date(utc - off(new Date(t))).toISOString();
}
// doc numbers come out of the save lock only; a number is never reused
function seqNext_(doc, year, pad) {
  var key = 'SEQ_' + doc + '_' + year, n = (parseInt(props_().getProperty(key) || '0', 10) || 0) + 1;
  props_().setProperty(key, String(n)); return doc + '-' + year + '-' + ('0000000' + n).slice(-pad);
}
// kitchen tickets restart each business day: short numbers a chef can call out
function ticketNext_(date) {
  var cur = String(props_().getProperty('SEQ_K') || '').split('|'), n = (cur[0] === date ? parseInt(cur[1], 10) || 0 : 0) + 1;
  props_().setProperty('SEQ_K', date + '|' + n); return 'K-' + ('00' + n).slice(-3);
}

// one record per row. the header names every field, so a read needs no unpacking and a hand edit is just a cell.
// writes are lock-free on purpose: a posting touches several tabs, so the caller holds ONE withLock_ around all of it.
// reads stay date-scoped: `created` says which rows belong to a day, and only the requested rows leave the sheet.
var JDB = {
  // header, column positions and one descriptor per row — built once per request, then reused by every read below
  meta: function (n) { return jdbMeta_(n); },
  idx: function (n) { return jdbMeta_(n).rows; },
  // a range is answered in two steps: a cheap UTC-date window (the descriptor already holds it), then the exact
  // local day for the few rows that window let through. a full-tab read never formats a date at all.
  rows: function (n, from, to) {
    var meta = jdbMeta_(n), lo = from ? addDays_(from, -1) : '', hi = to ? addDays_(to, 1) : '';
    var cand = meta.rows.filter(function (r) { return (!lo || r.date >= lo) && (!hi || r.date <= hi); });
    if (from || to) cand = cand.filter(function (r) { var d = jdbDayOf_(r, meta.days); return (!from || d >= from) && (!to || d <= to); });
    return jdbLoad_(meta, cand);
  },
  all: function (n, from, to) {
    var out = [];
    this.rows(n, from, to).forEach(function (r) { if (r.rec && !r.rec.deleted) out.push(r.rec); });
    return out;
  },
  map: function (n, from, to) { var m = {}; this.all(n, from, to).forEach(function (x) { m[x.id] = x; }); return m; },
  // a day hint keeps a hot lookup on a few rows; a miss (row moved, timezone changed) falls back to the whole tab
  rowOf_: function (n, id, day) {
    var sid = String(id), seek = function (rs) { for (var i = 0; i < rs.length; i++) if (rs[i].rec && String(rs[i].rec.id) === sid) return { r: rs[i], x: rs[i].rec }; return null; }, hit;
    if (day) { hit = seek(this.rows(n, addDays_(day, -1), addDays_(day, 1))); if (hit) return hit; }
    return seek(this.rows(n));
  },
  byId: function (n, id, day) { var h = this.rowOf_(n, id, day); return h && !h.x.deleted ? h.x : null; },
  nextIds: function (n, k) {
    var key = 'JID_' + n, id = parseInt(props_().getProperty(key) || '0', 10) || 0;
    if (!id) this.rows(n).forEach(function (r) { if (r.rec && r.rec.id > id) id = r.rec.id; });
    props_().setProperty(key, String(id + k)); return id + 1;
  },
  insert: function (n, rec) { return this.insertMany(n, [rec])[0]; },
  // one append for the whole batch; a field the tab has never seen gets its own column at the end
  insertMany: function (n, recs) {
    if (!recs.length) return recs;
    var meta = jdbMeta_(n), sh = meta.sh, now = nowIso_(), id = this.nextIds(n, recs.length), keys = {};
    recs.forEach(function (r, i) { r.id = id + i; r.created = r.created || now; r.updated = now; r.deleted = r.deleted || 0; Object.keys(r).forEach(function (k) { if (!(k in meta.pos)) keys[k] = 1; }); });
    jdbGrow_(meta, Object.keys(keys));
    jdbRoom_(sh, recs.length);
    var at = sh.getLastRow() + 1;
    sh.getRange(at, 1, recs.length, meta.cols.length).setValues(recs.map(function (r) { return jdbRowValues_(meta, r); }));
    recs.forEach(function (r, i) { var s = jdbIso_(r.created); meta.rows.push({ row: at + i, iso: s, date: s.slice(0, 10), day: '', rec: r }); });
    return recs;
  },
  update: function (n, id, patch, day) {
    var h = this.rowOf_(n, id, day); if (!h) return null;
    var meta = jdbMeta_(n), keys = Object.keys(patch || {});
    jdbGrow_(meta, keys.filter(function (k) { return !(k in meta.pos); }));
    keys.forEach(function (k) { h.x[k] = patch[k]; }); h.x.updated = nowIso_();
    meta.sh.getRange(h.r.row, 1, 1, meta.cols.length).setValues([jdbRowValues_(meta, h.x)]);
    return h.x;
  },
  // N records, written back one span of adjacent rows at a time. patch may be a function(rec) -> fields. from / to keep it on the hot days
  patchMany: function (n, ids, patch, from, to) {
    var meta = jdbMeta_(n), set = {}, now = nowIso_(), hit = [], c = 0, keys = {};
    (ids || []).forEach(function (i) { set[String(i)] = 1; });
    this.rows(n, from, to).forEach(function (r) {
      if (!r.rec || !set[String(r.rec.id)]) return;
      var p = typeof patch === 'function' ? patch(r.rec) : patch; if (!p) return;
      Object.keys(p).forEach(function (k) { r.rec[k] = p[k]; if (!(k in meta.pos)) keys[k] = 1; });
      r.rec.updated = now; hit.push(r); c++;
    });
    if (!hit.length) return c;
    jdbGrow_(meta, Object.keys(keys));
    var i = 0;
    while (i < hit.length) {
      var a = i; while (i + 1 < hit.length && hit[i + 1].row === hit[i].row + 1) i++;
      meta.sh.getRange(hit[a].row, 1, hit[i].row - hit[a].row + 1, meta.cols.length).setValues(hit.slice(a, i + 1).map(function (r) { return jdbRowValues_(meta, r.rec); }));
      i++;
    }
    return c;
  },
  remove: function (n, id, day) { return this.update(n, id, { deleted: 1 }, day); }
};

// descriptors carry no data until a read needs it, so a date-scoped read costs one column, not the tab
var jdbLoad_ = function (meta, want) {
  var need = want.filter(function (r) { return r.rec === null; }), i = 0;
  while (i < need.length) {
    var a = i, from = need[i].row;
    while (i + 1 < need.length && need[i + 1].row === need[i].row + 1) i++;
    var v = meta.sh.getRange(from, 1, need[i].row - from + 1, meta.cols.length).getValues();
    for (var k = 0; k < v.length; k++) jdbFill_(meta, need[a + k], v[k]);
    i++;
  }
  return want;
};
var jdbFill_ = function (meta, d, v) {
  var o = {};
  for (var i = 0; i < meta.cols.length; i++) o[meta.cols[i]] = jdbValue_(v[i], jdbType_(meta.cols[i]));
  d.rec = o;
  return o;
};
var jdbRowValues_ = function (meta, rec) {
  var out = new Array(meta.cols.length);
  for (var i = 0; i < meta.cols.length; i++) out[i] = jdbCell_(rec[meta.cols[i]], jdbType_(meta.cols[i]));
  return out;
};
// a cell keeps its type: numbers stay numbers, flags stay 0/1, arrays/objects become JSON text in one cell
var jdbCell_ = function (v, t) {
  if (v == null) return '';
  if (t === 'j') return typeof v === 'string' ? v : JSON.stringify(v);
  if (t === 'b') return Number(v) ? 1 : 0;
  if (t === 'n') { if (v === '') return ''; var n = Number(v); return isFinite(n) ? n : ''; }
  if (v instanceof Date) return v.toISOString();
  if (typeof v === 'object') return JSON.stringify(v);   // a field nobody declared yet must not flatten to "[object Object]"
  return String(v);
};
var jdbValue_ = function (v, t) {
  if (v instanceof Date) return v.toISOString();
  if (t === 'j') { if (v == null || v === '') return []; if (typeof v !== 'string') return v; var p = safeParse_(v, null); return p == null ? [] : p; }
  if (v == null || v === '') return '';
  if (t === 'b') return Number(v) ? 1 : 0;
  if (t === 'n') { var n = Number(v); return isFinite(n) ? n : String(v); }
  if (typeof v === 'string' && (v.charAt(0) === '[' || v.charAt(0) === '{')) { var q = safeParse_(v, null); if (q !== null) return q; }
  return v;
};
// created -> the day a date-scoped read groups by. only the rows a range actually asks about pay for the format
var jdbIso_ = function (v) { return v instanceof Date ? v.toISOString() : String(v == null ? '' : v); };
var jdbDayOf_ = function (d, memo) {
  if (d.day) return d.day;
  var s = d.iso;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return (d.day = s);
  return (d.day = memo[s] || (memo[s] = day_(s)));
};
// a field the tab has never seen gets its own column at the end; an existing column never shifts
var jdbGrow_ = function (meta, keys) {
  if (!keys || !keys.length) return;
  var sh = meta.sh, at = meta.cols.length + 1, need = at + keys.length - 1, max = sh.getMaxColumns();
  if (max < need) sh.insertColumnsAfter(max, need - max);
  jdbAddCols_(sh, at, keys);
  keys.forEach(function (k) { meta.pos[k] = meta.cols.length; meta.cols.push(k); });
};
var jdbAddCols_ = function (sh, at, keys) {
  sh.getRange(1, at, 1, keys.length).setValues([keys]).setBackground('#001f3f').setFontColor('white').setFontWeight('bold');
};
// one record per row grows down; make room before appending
var jdbRoom_ = function (sh, extra) {
  var free = sh.getMaxRows() - sh.getLastRow();
  if (free < extra) sh.insertRowsAfter(sh.getMaxRows(), extra - free + 20);
};
// the tab's header and rows, built once. a missing tab is created and an old Date|Data tab is converted on the way in
var jdbMeta_ = function (n) {
  var c = _m.jdb || (_m.jdb = {});
  if (c[n]) return c[n];
  var sh = sh_(n);
  if (!sh) { sh = newTab_(n, jdbHead_(n)); _m.sh[n] = sh; }
  var last = sh.getLastColumn(), cur = last > 0 ? sh.getRange(1, 1, 1, last).getValues()[0].map(function (x) { return String(x); }) : [];
  if (cur.length >= 2 && cur[0] === 'Date' && cur[1] === 'Data') {
    jdbMigrate_(n, sh); c = _m.jdb || (_m.jdb = {});
    last = sh.getLastColumn(); cur = last > 0 ? sh.getRange(1, 1, 1, last).getValues()[0].map(function (x) { return String(x); }) : [];
  }
  var have = {}, cols = [], add = [];
  cur.forEach(function (k) { if (k && !have[k]) { have[k] = 1; cols.push(k); } });
  jdbHead_(n).forEach(function (k) { if (!have[k]) { have[k] = 1; add.push(k); } });
  if (add.length) {
    var at = cols.length + 1, max = sh.getMaxColumns(), need = at + add.length - 1;
    if (max < need) sh.insertColumnsAfter(max, need - max);
    jdbAddCols_(sh, at, add); cols = cols.concat(add);
  }
  var meta = { n: n, sh: sh, cols: cols, pos: {}, rows: [], days: {} };
  cols.forEach(function (k, i) { meta.pos[k] = i; });
  meta.rows = jdbScan_(meta);
  return (c[n] = meta);
};
var jdbScan_ = function (meta) {
  var last = meta.sh.getLastRow(), at = meta.pos.created, out = [];
  if (last < 2 || at == null) return out;
  var v = meta.sh.getRange(2, at + 1, last - 1, 1).getValues();
  for (var i = 0; i < v.length; i++) {
    var s = jdbIso_(v[i][0]), head = s.slice(0, 10), ok = /^\d{4}-\d{2}-\d{2}$/.test(head);
    out.push({ row: i + 2, iso: s, date: ok ? head : '', day: ok ? '' : day_(s), rec: null });   // date is the UTC day: only a coarse window
  }
  return out;
};

// a Date|Data tab is converted once, the first time the columnar code touches it. the raw old rows are
// copied to _jdb_backup first, so a conversion that went wrong can be undone by hand instead of re-keyed.
var JDB_BACKUP = '_jdb_backup', JDB_BACKUP_HEAD = ['migrated_at', 'tab', 'date', 'data'];
var jdbLegacy_ = function (r) { return String(r[0]) === 'Date' && String(r[1]) === 'Data'; };
var jdbBackup_ = function () {
  var sh = sh_(JDB_BACKUP);
  if (!sh) { sh = newTab_(JDB_BACKUP, JDB_BACKUP_HEAD); _m.sh[JDB_BACKUP] = sh; }
  return sh;
};
function jdbMigrate_(n, sh) {
  if (_m.locked) return jdbConvert_(n, sh);             // called from inside withLock_: the lock is ours already
  return withLock_(function () { return jdbLegacy_(sh.getRange(1, 1, 1, 2).getValues()[0]) ? jdbConvert_(n, sh) : null; });
}
function jdbConvert_(n, sh) {
  var v = sh.getDataRange().getValues(); v.shift();
  var recs = [], back = [], bad = 0;
  v.forEach(function (r) {
    var raw = String(r[1] == null ? '' : r[1]);
    back.push([nowIso_(), n, r[0] instanceof Date ? r[0].toISOString() : String(r[0] == null ? '' : r[0]), raw]);
    if (!raw) return;
    var a = safeParse_(raw, null);
    if (Object.prototype.toString.call(a) !== '[object Array]') { bad++; return; }
    Array.prototype.push.apply(recs, a);
  });
  if (back.length) { var bk = jdbBackup_(); jdbRoom_(bk, back.length); bk.getRange(bk.getLastRow() + 1, 1, back.length, JDB_BACKUP_HEAD.length).setValues(back); }
  var cols = jdbHead_(n), have = {};
  cols.forEach(function (k) { have[k] = 1; });
  recs.forEach(function (r) { Object.keys(r).forEach(function (k) { if (!have[k]) { have[k] = 1; cols.push(k); } }); });
  sh.clearContents();
  var max = sh.getMaxColumns(); if (max < cols.length) sh.insertColumnsAfter(max, cols.length - max);
  head_(sh, cols);
  jdbRoom_(sh, recs.length);   // after the header is back: lastRow is 1, so the room check counts the header
  sh.getRange(1, 1, Math.min(sh.getMaxRows(), recs.length + 200), cols.length).setNumberFormat('@');   // text cells: a leading zero or a phone number survives a hand edit
  if (recs.length) sh.getRange(2, 1, recs.length, cols.length).setValues(recs.map(function (r) { return cols.map(function (k) { return jdbCell_(r[k], jdbType_(k)); }); }));
  var wrote = sh.getLastRow() - 1;
  if (wrote !== recs.length) throw new Error('JDB convert ' + n + ': wrote ' + wrote + ' of ' + recs.length + ' records');
  console.log('JDB convert ' + n + ': ' + v.length + ' day row(s) -> ' + recs.length + ' record(s), ' + cols.length + ' column(s)' + (bad ? ' · ' + bad + ' unreadable cell(s) left only in ' + JDB_BACKUP : ''));
  return cols;
}

// tabs repair themselves at boot, so an update that adds a tab never needs a wipe
var newTab_ = function (n, cols) {
  var sh = ss_().insertSheet(n), max = sh.getMaxColumns();
  if (max < cols.length) sh.insertColumnsAfter(max, cols.length - max);
  head_(sh, cols); sh.getRange(1, 1, sh.getMaxRows(), cols.length).setNumberFormat('@'); sh.setFrozenRows(1);
  return sh;
};
function ensureSheets_() {
  var have = {}, add = false; ss_().getSheets().forEach(function (s) { have[s.getName()] = 1; });
  var make = function (n, cols) { if (have[n]) return; try { newTab_(n, cols); add = true; } catch (e) { } };   // a second tab racing us is fine
  JDB_TABS.forEach(function (n) { make(n, jdbHead_(n)); });
  make(SETTINGS_SHEET, SETTINGS_HEAD);
  make(IDEM_SHEET, IDEM_HEAD);
  if (add) _m.sh = {};
  ensureOffers_();
}
// narrow write idempotency: appended only after a successful write, read under the caller's withLock_.
// Keys are namespaced by action + user, so one client key can never replay another action or account.
var IDEM_SHEET = '_idempotency', IDEM_HEAD = ['key', 'ts', 'user', 'action', 'result'];
var idemSheet_ = function () {
  var c = _m.sh || (_m.sh = {}), sh = (IDEM_SHEET in c) ? c[IDEM_SHEET] : sh_(IDEM_SHEET);
  if (!sh) { sh = newTab_(IDEM_SHEET, IDEM_HEAD); c[IDEM_SHEET] = sh; }
  return sh;
};
var idemKey_ = function (me, action, raw) {
  var s = String(raw == null ? '' : raw).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80);
  return s ? action + '|' + encodeURIComponent(me.u) + '|' + s : '';
};
var idemGet_ = function (key) {
  if (!key) return null;
  try {
    var sh = idemSheet_(), last = sh.getLastRow(); if (last < 2) return null;
    var v = sh.getRange(2, 1, last - 1, 5).getValues();
    for (var i = v.length - 1; i >= 0; i--) {
      if (String(v[i][0]) === key) {
        var hit = safeParse_(String(v[i][4] == null ? '' : v[i][4]), null);
        if (hit && typeof hit === 'object') { hit.idempotent = 1; return hit; }
      }
    }
  } catch (e) { console.error('idempotency read: ' + ((e && e.message) || e)); }
  return null;
};
var idemPut_ = function (key, me, action, result) {
  if (!key || !result || result.success !== true) return;
  try {
    idemSheet_().appendRow([key, nowIso_(), me.u, action, JSON.stringify(result)]);
  } catch (e) { console.error('idempotency write: ' + ((e && e.message) || e)); }
};
// the starter catalog: an empty Offers tab gets the default welcome/return offers; a filled one is left alone
function ensureOffers_() {
  try { if (JDB.idx(TB.OFFER).length > 0) return; seedOffers_(); } catch (e) { }
}

// settings: Key | Value, written as plain text. no secrets here: manager PINs live on Users and never reach a client
var CFG_DEFAULTS = {
  restaurant_name: 'La Brigade Royale', restaurant_address: '120 Wellington St W, Toronto, ON M5J 2H7, Canada', restaurant_phone: '+1 416-555-0188', restaurant_email: 'info@labrigaderoyale.com',
  tax_id_label: 'Tax No', tax_id: '', bill_title: 'Receipt', bill_footer: 'Thank you for dining with us', bill_prefix: 'BILL', receipt_size: '80mm', auto_print_receipt: '1', hold_paid_table: '1', bill_show_local_name: '0',
  region_preset: 'INTL', currency_code: 'USD', currency_decimals: '2', number_locale: 'en-US', date_format: 'DD MMM YYYY', time_format: '12h', timezone: '', dial_code: '+1',
  price_mode: 'exclusive', service_charge_rate: '10', service_charge_label: 'Service charge', service_charge_min_party: '6', service_charge_base: 'after_discount', service_charge_taxable: '1', service_charge_removable: '1',
  tips_enabled: '1', tip_percents: '10,15,20', tip_base: 'after_discount', rounding_step: '0', rounding_scope: 'cash_only', pay_label_cash: 'Cash', pay_label_card: 'Card', pay_label_online: 'Online', cashier_discount_limit: '10',
  discount_reasons: 'Regular guest,Manager offer,Staff meal,Senior citizen,Complaint', void_reasons: 'Customer changed mind,Wrong entry,Long wait,Kitchen error', comp_reasons: 'Spilled,Quality complaint,Kitchen error,Staff meal,Goodwill',
  quick_notes: 'No spice,Less spice,Extra cheese,No onion,No garlic,Well done,Allergy',
  open_time: '11:00', close_time: '23:00', slot_minutes: '30', turn_minutes_2: '60', turn_minutes_4: '90', turn_minutes_large: '120', table_buffer_minutes: '15', hold_before_minutes: '60', grace_minutes: '15', max_days_ahead: '60', no_show_flag_count: '2',
  kds_poll_seconds: '5', floor_poll_seconds: '10', kds_warn_percent: '75', kds_sound: '1', kds_recall_count: '20', kds_cancel_show_minutes: '3', session_hours: '6', kds_session_hours: '16', sold_out_reset: '1', opening_float_default: '200', over_short_alert: '5',
  menu_slots: 'Starter,Main,Smoothie,Dessert,Side',
  notify_user_added: '1', notify_user_status: '1', notify_account_updated: '1',
  notify_food_ready: '1', notify_calendar: '1', notify_pin_tries: '1', notify_day_close: '1',
  gcal_sync: '0', gcal_calendar_id: '', theme_lock: '0',
  coupon_auto_issue: '1', coupon_welcome_offer: 'welcome10', coupon_expiry_days: '60', coupon_approval_amount: '25', coupon_approval_percent: '20'
};
var CFG_KEY = 'cfg_v1', CFG_NUM = ['service_charge_rate', 'service_charge_min_party', 'rounding_step', 'cashier_discount_limit', 'slot_minutes', 'turn_minutes_2', 'turn_minutes_4', 'turn_minutes_large', 'table_buffer_minutes', 'hold_before_minutes', 'grace_minutes', 'max_days_ahead', 'no_show_flag_count', 'kds_poll_seconds', 'floor_poll_seconds', 'kds_warn_percent', 'kds_recall_count', 'kds_cancel_show_minutes', 'session_hours', 'kds_session_hours', 'opening_float_default', 'over_short_alert', 'coupon_expiry_days', 'coupon_approval_amount', 'coupon_approval_percent'];
function cfgAll_() {
  if (_m.cfg) return _m.cfg;
  var hit = safeParse_(CACHE_.get(CFG_KEY), null), out = {};
  if (!hit) { hit = {}; var s = sh_(SETTINGS_SHEET); if (s) s.getDataRange().getValues().slice(1).forEach(function (r) { if (r[0]) hit[r[0]] = String(r[1]); }); cachePut_(CFG_KEY, hit, CACHE_TTL); }
  Object.keys(CFG_DEFAULTS).forEach(function (k) { out[k] = hit[k] != null && hit[k] !== '' ? hit[k] : CFG_DEFAULTS[k]; });
  return (_m.cfg = out);
}
var cfg_ = function (k) { return cfgAll_()[k]; }, cfgN_ = function (k) { return Number(cfgAll_()[k]) || 0; };
function cfgWrite_(all) {
  var s = sh_(SETTINGS_SHEET) || (_m.sh[SETTINGS_SHEET] = newTab_(SETTINGS_SHEET, SETTINGS_HEAD)), keys = Object.keys(all), last = s.getLastRow();
  if (last > 1) s.getRange(2, 1, last - 1, 2).clearContent();
  s.getRange(2, 1, keys.length, 2).setNumberFormat('@').setValues(keys.map(function (k) { return [k, String(all[k])]; }));
  CACHE_.remove(CFG_KEY); _m.cfg = null; _m.tz = null; bump_('cfg', 'floor', 'kds');
}
// every setting is safe for a signed-in screen; timezone always resolved, so the client never guesses
var appPublic_ = function () {
  var a = cfgAll_(), o = {}; Object.keys(a).forEach(function (k) { o[k] = a[k]; }); o.timezone = tz_();
  o.tax_rows = taxRows_().map(function (t) { return { tax_name: t.tax_name, rate_percent: t.rate_percent, tax_group: t.tax_group, payment_method: t.payment_method }; }); return o;
};
var tzOk_ = function (z) { try { Utilities.formatDate(new Date(), z, 'yyyy'); return /^[A-Za-z_]+(\/[A-Za-z0-9_+-]+)+$|^UTC$/.test(z); } catch (e) { return false; } };
var hasBills_ = function () { return JDB.idx(TB.BILL).length > 0; };
function cfgCheck_(next, cur) {
  if (['0', '2', '3'].indexOf(next.currency_decimals) === -1) return 'Choose 0, 2 or 3 decimals.';
  if (!/^[A-Za-z]{3}$/.test(next.currency_code)) return 'Use a 3-letter currency code like USD.';
  if ((next.currency_code !== cur.currency_code || next.currency_decimals !== cur.currency_decimals) && hasBills_()) return 'Bills already exist in ' + cur.currency_code + '. The currency can\'t change now.';
  if (next.timezone && !tzOk_(next.timezone)) return 'That timezone isn\'t recognised. Example: America/New_York.';
  if (Number(next.kds_poll_seconds) < 3 || Number(next.floor_poll_seconds) < 3) return 'Use 3 seconds or more.';
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(next.open_time) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(next.close_time)) return 'Use 24-hour time, like 18:30.';
  if (Number(next.rounding_step) < 0) return 'The rounding step can\'t be negative.';
  if (Number(next.service_charge_rate) < 0 || Number(next.service_charge_rate) > 100) return 'Enter a rate from 0 to 100.';
  if (!(Number(next.session_hours) >= 1)) return 'Sessions need at least 1 hour.';
  if (!(Number(next.coupon_expiry_days) >= 1)) return 'Coupons need at least 1 day to be used.';
  if (Number(next.coupon_approval_percent) < 0 || Number(next.coupon_approval_percent) > 100) return 'The coupon PIN percent must be 0 to 100.';
  if (Number(next.coupon_approval_amount) < 0) return 'The coupon PIN amount can\'t be negative.';
  if (CFG_NUM.some(function (k) { return isNaN(Number(next[k])); })) return 'Numbers only in the number fields.';
  return '';
}
function getAppSettings(tok) { return api_(tok, null, null, function () { return ok_({ data: appPublic_() }); }); }
function saveAppSettings(tok, patch) {
  return api_(tok, 'settings', 'e', function (me) {
    patch = patch || {}; var cur = cfgAll_(), next = {}, moved = [];
    if (patch.theme_lock != null && !hasCap_(me.role, 'settings.appearance')) return err_('Access denied');   // the appearance lock is for appearance editors only
    Object.keys(CFG_DEFAULTS).forEach(function (k) { next[k] = patch[k] != null ? str_(patch[k], 400) : cur[k]; if (next[k] !== cur[k]) moved.push(k + ': ' + cur[k] + ' → ' + next[k]); });
    next.currency_code = next.currency_code.toUpperCase();
    if ((next.gcal_sync !== cur.gcal_sync || next.gcal_calendar_id !== cur.gcal_calendar_id) && !hasCap_(me.role, 'settings.integrations')) return err_('Access denied');   // calendar sync is an integration switch
    var bad = cfgCheck_(next, cur); if (bad) return err_(bad);
    if (!moved.length) return ok_({ message: 'Nothing to save', data: appPublic_() });
    var cal = next.gcal_sync !== cur.gcal_sync || next.gcal_calendar_id !== cur.gcal_calendar_id, on = next.gcal_sync === '1';
    var res = withLock_(function () { cfgWrite_(next); addLog_(me.u, 'Settings Updated', moved.join(' · ').slice(0, 400)); var g = cal ? gcalSetup_(on) : null; return g && g.bad ? g.bad : ok_({ message: 'Settings saved.' + (g && g.note ? ' ' + g.note : '') }); });
    if (res.success && cal && on) { var first = gcalRun_(me.u); res.message += ' ' + first.note; }                // the first pass, outside the lock
    if (res.success) res.data = appPublic_();
    return res;
  });
}

// ============== Bill maths ==============
// ONE home for every money figure on a bill. pure: no sheet, no closures, so doGet can print this text for the bill screen.
// lines = [{amount, tax_group, is_comp}] · o = {cfg, taxes, party, method, discount_type, discount_value, is_tax_exempt, is_service_removed, tip_amount, tip_percent, amount_tendered}
function billMath_(lines, o) {
  var c = o.cfg, dp = Number(c.currency_decimals) || 0, f = Math.pow(10, dp), method = o.method || 'cash', inside = c.price_mode === 'inclusive', exempt = !!Number(o.is_tax_exempt);
  var R = function (n) { n = Number(n) || 0; var s = n < 0 ? -1 : 1; return s * Math.round(Math.abs(n) * f + 1e-6) / f; };
  // split a total over groups by weight; the largest group takes the remainder so the shares add up exactly
  var share = function (tot, w, sum) {
    var ks = Object.keys(w), out = {}, used = 0, big = ks[0];
    ks.forEach(function (k) { if (w[k] > w[big]) big = k; });
    ks.forEach(function (k) { if (k !== big) { out[k] = sum ? R(tot * w[k] / sum) : 0; used += out[k]; } });
    if (ks.length) out[big] = R(tot - used);
    return out;
  };
  // 1 subtotal + group subtotals
  var G = {}; lines.forEach(function (l) { var g = l.tax_group || 'standard'; G[g] = R((G[g] || 0) + (l.is_comp ? 0 : Number(l.amount != null ? l.amount : l.line_amount) || 0)); });
  var subtotal = R(Object.keys(G).reduce(function (a, g) { return a + G[g]; }, 0));
  // 2 rows that apply to this payment method
  var rows = (o.taxes || []).filter(function (t) { return t.payment_method === 'any' || !t.payment_method || t.payment_method === method; });
  var Rg = function (g) { return rows.reduce(function (a, t) { return a + ((t.tax_group || 'standard') === g ? Number(t.rate_percent) || 0 : 0); }, 0); };
  // 3 tax-exempt bill: take the tax out of tax-inside prices
  var base = {}; Object.keys(G).forEach(function (g) { base[g] = exempt && inside && g !== 'none' ? R(G[g] * 100 / (100 + Rg(g))) : G[g]; });
  var b = R(Object.keys(base).reduce(function (a, g) { return a + base[g]; }, 0)), removed = R(subtotal - b);
  // 4 discount, never above the base
  var dv = Number(o.discount_value) || 0, disc = o.discount_type === 'percent' ? R(b * dv / 100) : o.discount_type === 'fixed' ? R(dv) : 0; if (disc > b) disc = b;
  // 5 discounted + group shares
  var discounted = R(b - disc), ds = share(disc, base, b), D = {}; Object.keys(base).forEach(function (g) { D[g] = R(base[g] - ds[g]); });
  // 6 service charge
  var rate = Number(c.service_charge_rate) || 0, on = rate > 0 && (Number(o.party) || 0) >= (Number(c.service_charge_min_party) || 0) && !Number(o.is_service_removed);
  var service = on ? R((c.service_charge_base === 'before_discount' ? b : discounted) * rate / 100) : 0, ss = share(service, D, discounted);
  // 7 tax, each line rounded alone; same name + rate merge into one entry
  var taxable = String(c.service_charge_taxable) === '1', tl = [], taxTotal = 0;
  if (!exempt) Object.keys(D).forEach(function (g) {
    if (g === 'none') return;
    var T = R(D[g] + (taxable ? ss[g] : 0)), sum = Rg(g);
    rows.forEach(function (t) {
      if ((t.tax_group || 'standard') !== g) return;
      var r = Number(t.rate_percent) || 0, a = R(inside ? T * r / (100 + sum) : T * r / 100), hit = tl.filter(function (x) { return x.tax_name === t.tax_name && x.rate_percent === r; })[0];
      if (hit) { hit.base_amount = R(hit.base_amount + T); hit.tax_amount = R(hit.tax_amount + a); } else tl.push({ tax_name: t.tax_name, rate_percent: r, base_amount: T, tax_amount: a });
      taxTotal = R(taxTotal + a);
    });
  });
  // 8 total · 9 rounding · 10 grand total
  var total = R(discounted + service + (inside ? 0 : taxTotal)), step = Number(c.rounding_step) || 0;
  var rounding = step > 0 && (c.rounding_scope === 'all' || method === 'cash') ? R(Math.round(total / step + 1e-9) * step - total) : 0, grand = R(total + rounding);
  // 11 tip · 12 amount paid
  var tipBase = c.tip_base === 'subtotal' ? subtotal : discounted, tip = String(c.tips_enabled) !== '1' ? 0 : o.tip_percent != null && o.tip_percent !== '' ? R(tipBase * Number(o.tip_percent) / 100) : R(o.tip_amount);
  var paid = R(grand + tip), tendered = Number(o.amount_tendered) || 0;
  return {
    subtotal_amount: subtotal, exempt_removed_amount: removed, discount_amount: disc, discounted_amount: discounted, service_rate: on ? rate : 0, service_amount: service, tax_lines: tl, tax_total: taxTotal,
    total_amount: total, rounding_amount: rounding, grand_total: grand, tip_amount: tip, amount_paid: paid, change_amount: tendered ? R(tendered - paid) : 0
  };
}

// ============== Taxes ==============
var TAX_KEY = 'tax_v1', TAX_GROUPS = ['standard', 'special'], TAX_METHODS = ['any', 'cash', 'card', 'online'];
// active rows, cached: billMath_ and every signed-in screen read them
function taxRows_() {
  if (_m.tax) return _m.tax;
  var hit = safeParse_(CACHE_.get(TAX_KEY), null); if (hit) return (_m.tax = hit);
  var out = sh_(TB.TAX) ? JDB.all(TB.TAX).filter(function (t) { return Number(t.is_active); }).sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); }) : [];
  cachePut_(TAX_KEY, out, CACHE_TTL); return (_m.tax = out);
}
var bustTax_ = function () { CACHE_.remove(TAX_KEY); _m.tax = null; bump_('tax', 'cfg'); };
// a method-specific rate with no row for another method leaves that method untaxed: say so, don't block
function taxGap_() {
  var rows = taxRows_(), gap = [];
  TAX_GROUPS.forEach(function (g) {
    var r = rows.filter(function (t) { return t.tax_group === g; }); if (!r.length || r.some(function (t) { return t.payment_method === 'any'; })) return;
    ['cash', 'card', 'online'].forEach(function (m) { if (!r.some(function (t) { return t.payment_method === m; })) gap.push(cfg_('pay_label_' + m)); });
  });
  return gap.length ? 'Bills paid by ' + gap.join(', ') + ' will carry no tax.' : '';
}
var taxOut_ = function (t) { return { id: t.id, tax_name: t.tax_name, rate_percent: t.rate_percent, tax_group: t.tax_group, payment_method: t.payment_method, sort_order: t.sort_order || 0, is_active: Number(t.is_active) ? 1 : 0, status: Number(t.is_active) ? 'Active' : 'Hidden' }; };
function getTaxRates(tok) { return api_(tok, 'taxes', 'v', function () { return ok_({ data: JDB.all(TB.TAX).map(taxOut_) }); }); }
function saveTaxRate(tok, d) {
  d = d || {}; var id = Number(d.id) || 0;
  return api_(tok, 'taxes', id ? 'e' : 'a', function (me) {
    var name = str_(d.tax_name, 40), rate = round_(d.rate_percent, 3), grp = pick_(d.tax_group, TAX_GROUPS), pm = pick_(d.payment_method, TAX_METHODS);
    if (!name) return err_('Enter a tax name.');
    if (!(Number(d.rate_percent) >= 0 && Number(d.rate_percent) <= 100)) return err_('Enter a rate from 0 to 100.');
    return withLock_(function () {
      var all = JDB.all(TB.TAX), old = id ? all.filter(function (t) { return t.id === id; })[0] : null;
      if (id && !old) return err_('This tax no longer exists.');
      if (all.some(function (t) { return t.id !== id && t.tax_name.toLowerCase() === name.toLowerCase() && t.tax_group === grp && t.payment_method === pm; })) return err_('This tax already exists for that payment type.');
      var fields = { tax_name: name, rate_percent: rate, tax_group: grp, payment_method: pm };
      if (id) JDB.update(TB.TAX, id, fields); else { fields.sort_order = all.length; fields.is_active = 1; fields.created_by = me.u; JDB.insert(TB.TAX, fields); }
      bustTax_(); addLog_(me.u, 'tax.change', old ? old.tax_name + ' ' + old.rate_percent + '% → ' + name + ' ' + rate + '%' : 'Added ' + name + ' ' + rate + '%');
      return ok_({ message: 'Tax saved.', warn: taxGap_(), app: appPublic_() });
    });
  });
}
function setTaxActive(tok, ids, on) {
  return api_(tok, 'taxes', 'e', function (me) {
    ids = [].concat(ids || []); if (!ids.length) return err_('Nothing selected');
    return withLock_(function () {
      var n = JDB.patchMany(TB.TAX, ids, { is_active: on ? 1 : 0 });
      bustTax_(); addLog_(me.u, 'tax.change', (on ? 'Shown ' : 'Hidden ') + n + ' tax row(s)');
      return ok_({ message: n + (on ? ' shown.' : ' hidden.'), warn: taxGap_(), app: appPublic_() });
    });
  });
}

// ============== Region presets ==============
// a starting point, not advice. last checked 2026-11-06. service = [rate, min party, taxed, removable] · rounding = [step, scope] · taxes = [name, rate, group, method]
var REGION_PRESETS = {
  INTL: { name: 'Neutral (default)', currency_code: 'USD', currency_decimals: '2', number_locale: 'en-US', price_mode: 'exclusive', taxes: [['Sales Tax', 8]], service: [10, 6, 1, 1], tips: '10,15,20', rounding: [0, 'cash_only'], date_format: 'DD MMM YYYY', time_format: '12h', dial_code: '+1', note: 'Demo values. Replace them with your own.' },
  US: { name: 'United States', currency_code: 'USD', currency_decimals: '2', number_locale: 'en-US', price_mode: 'exclusive', taxes: [['Sales Tax', 8]], service: [18, 6, 1, 1], tips: '18,20,22', rounding: [0, 'cash_only'], date_format: 'MM/DD/YYYY', time_format: '12h', dial_code: '+1', note: 'The rate is per state and city, 8 is only a placeholder. A mandatory large-party charge is a service charge, not a tip, under IRS rules. Whether it is sales-taxed differs by state.' },
  'CA-ON': { name: 'Canada, Ontario', currency_code: 'CAD', currency_decimals: '2', number_locale: 'en-US', price_mode: 'exclusive', taxes: [['HST', 13]], service: [0, 0, 1, 1], tips: '15,18,20', rounding: [0.05, 'cash_only'], date_format: 'YYYY-MM-DD', time_format: '12h', dial_code: '+1', note: 'Other provinces differ. Edit the rows.' },
  'CA-QC': { name: 'Canada, Quebec', currency_code: 'CAD', currency_decimals: '2', number_locale: 'en-US', price_mode: 'exclusive', taxes: [['GST', 5], ['QST', 9.975]], service: [0, 0, 1, 1], tips: '15,18,20', rounding: [0.05, 'cash_only'], date_format: 'YYYY-MM-DD', time_format: '24h', dial_code: '+1', note: 'Other provinces differ. Edit the rows.' },
  UK: { name: 'United Kingdom', currency_code: 'GBP', currency_decimals: '2', number_locale: 'en-US', price_mode: 'inclusive', taxes: [['VAT', 20]], service: [12.5, 0, 0, 1], tips: '', rounding: [0, 'cash_only'], date_format: 'DD/MM/YYYY', time_format: '24h', dial_code: '+44', note: 'A service charge stays outside VAT only when it is genuinely optional. Turn taxed on for a compulsory charge. VAT-inclusive menu prices are general knowledge here, no source confirmed the rule.' },
  IN: { name: 'India', currency_code: 'INR', currency_decimals: '2', number_locale: 'en-IN', price_mode: 'exclusive', taxes: [['CGST', 2.5], ['SGST', 2.5]], service: [0, 0, 1, 1], tips: '', rounding: [1, 'all'], date_format: 'DD/MM/YYYY', time_format: '12h', dial_code: '+91', note: '5% suits standalone restaurants. Restaurants in hotels above the room-tariff line charge 18%. A service charge must be voluntary and removable if used.' },
  'PK-PB': { name: 'Pakistan, Punjab', currency_code: 'PKR', currency_decimals: '2', number_locale: 'en-US', price_mode: 'exclusive', taxes: [['Sales Tax', 16, 'standard', 'cash'], ['Sales Tax', 8, 'standard', 'card'], ['Sales Tax', 8, 'standard', 'online']], service: [0, 0, 1, 1], tips: '', rounding: [1, 'all'], date_format: 'DD/MM/YYYY', time_format: '12h', dial_code: '+92', note: 'The card rate rose from 5% to 8% on 2026-07-01 per Geo and Zameen, while one report still calls it a proposal. Other provinces set their own rates.' },
  AE: { name: 'United Arab Emirates', currency_code: 'AED', currency_decimals: '2', number_locale: 'en-US', price_mode: 'inclusive', taxes: [['VAT', 5]], service: [10, 0, 1, 1], tips: '', rounding: [0, 'cash_only'], date_format: 'DD/MM/YYYY', time_format: '12h', dial_code: '+971', note: 'No source confirmed the inside-the-price rule, and sources disagree on Dubai\'s municipality fee. Add it as a row if your emirate charges it.' },
  SA: { name: 'Saudi Arabia', currency_code: 'SAR', currency_decimals: '2', number_locale: 'en-US', price_mode: 'inclusive', taxes: [['VAT', 15]], service: [0, 0, 1, 1], tips: '', rounding: [0, 'cash_only'], date_format: 'DD/MM/YYYY', time_format: '12h', dial_code: '+966', note: 'No source confirmed the inside-the-price rule. This app does not produce the ZATCA QR.' },
  PH: { name: 'Philippines', currency_code: 'PHP', currency_decimals: '2', number_locale: 'en-US', price_mode: 'inclusive', taxes: [['VAT', 12]], service: [0, 0, 1, 1], tips: '', rounding: [0, 'cash_only'], date_format: 'MM/DD/YYYY', time_format: '12h', dial_code: '+63', note: 'For senior and PWD guests use a tax-exempt bill with a 20% discount on their own share, split by item. No source settled how a service charge fits this.' },
  ID: { name: 'Indonesia', currency_code: 'IDR', currency_decimals: '0', number_locale: 'id-ID', price_mode: 'exclusive', taxes: [['PB1', 10]], service: [5, 0, 1, 1], tips: '', rounding: [0, 'cash_only'], date_format: 'DD/MM/YYYY', time_format: '24h', dial_code: '+62', note: '10% is the legal maximum and each city sets its own rate. Sources disagree on whether service is taxed.' },
  NG: { name: 'Nigeria', currency_code: 'NGN', currency_decimals: '2', number_locale: 'en-US', price_mode: 'exclusive', taxes: [['VAT', 7.5]], service: [0, 0, 1, 1], tips: '', rounding: [0, 'cash_only'], date_format: 'DD/MM/YYYY', time_format: '12h', dial_code: '+234', note: 'The Lagos 5% consumption tax is unclear after a 2022 Court of Appeal ruling. Add a row only on advice.' },
  GH: { name: 'Ghana', currency_code: 'GHS', currency_decimals: '2', number_locale: 'en-US', price_mode: 'exclusive', taxes: [['VAT', 15], ['NHIL', 2.5], ['GETFund', 2.5]], service: [0, 0, 1, 1], tips: '', rounding: [0, 'cash_only'], date_format: 'DD/MM/YYYY', time_format: '12h', dial_code: '+233', note: 'Secondary sources. Check with GRA.' },
  BD: { name: 'Bangladesh', currency_code: 'BDT', currency_decimals: '2', number_locale: 'en-IN', price_mode: 'exclusive', taxes: [['VAT', 5]], service: [0, 0, 1, 1], tips: '', rounding: [0, 'cash_only'], date_format: 'DD/MM/YYYY', time_format: '12h', dial_code: '+880', note: 'Sources conflict, and restaurants in 3-star-plus hotels pay 15%. Check the current NBR order.' },
  KW: { name: 'Kuwait', currency_code: 'KWD', currency_decimals: '3', number_locale: 'en-US', price_mode: 'exclusive', taxes: [], service: [0, 0, 1, 1], tips: '', rounding: [0, 'cash_only'], date_format: 'DD/MM/YYYY', time_format: '12h', dial_code: '+965', note: 'No source confirmed zero VAT.' },
  CO: { name: 'Colombia', currency_code: 'COP', currency_decimals: '0', number_locale: 'es-CO', price_mode: 'exclusive', taxes: [['INC', 8]], service: [0, 0, 1, 1], tips: '10', rounding: [0, 'cash_only'], date_format: 'DD/MM/YYYY', time_format: '12h', dial_code: '+57', note: 'The guest must be asked about the tip, and a suggested tip may not exceed 10%. Franchises charge 19% IVA instead of INC. No source settled whether menu prices include INC.' }
};
function getRegionPresets(tok) { return api_(tok, 'settings', 'v', function () { return ok_({ data: REGION_PRESETS }); }); }
// old bills never change: they froze their own tax lines. rows not in the preset are hidden, never removed
function taxReplace_(list, by) {
  var all = JDB.all(TB.TAX), keep = {}, add = [];
  list.forEach(function (t, i) {
    var grp = t[2] || 'standard', pm = t[3] || 'any', hit = all.filter(function (x) { return x.tax_name.toLowerCase() === t[0].toLowerCase() && x.tax_group === grp && x.payment_method === pm; })[0];
    if (hit) { keep[hit.id] = { rate_percent: t[1], is_active: 1, sort_order: i }; } else add.push({ tax_name: t[0], rate_percent: t[1], tax_group: grp, payment_method: pm, sort_order: i, is_active: 1, created_by: by });
  });
  JDB.patchMany(TB.TAX, all.map(function (x) { return x.id; }), function (x) { return keep[x.id] || { is_active: 0 }; });
  JDB.insertMany(TB.TAX, add);
}
function applyRegionPreset(tok, key) {
  return api_(tok, 'settings', 'e', function (me) {
    var p = REGION_PRESETS.hasOwnProperty(key) ? REGION_PRESETS[key] : null; if (!p) return err_('Pick a preset.');
    return withLock_(function () {
      var cur = cfgAll_(), next = {}; Object.keys(cur).forEach(function (k) { next[k] = cur[k]; });
      ['currency_code', 'currency_decimals', 'number_locale', 'price_mode', 'date_format', 'time_format', 'dial_code'].forEach(function (k) { next[k] = p[k]; });
      next.region_preset = key; next.service_charge_rate = String(p.service[0]); next.service_charge_min_party = String(p.service[1]); next.service_charge_taxable = p.service[2] ? '1' : '0'; next.service_charge_removable = p.service[3] ? '1' : '0';
      next.tips_enabled = p.tips ? '1' : '0'; if (p.tips) next.tip_percents = p.tips; next.rounding_step = String(p.rounding[0]); next.rounding_scope = p.rounding[1];
      var bad = cfgCheck_(next, cur); if (bad) return err_(bad);
      cfgWrite_(next); taxReplace_(p.taxes, me.u); bustTax_();
      addLog_(me.u, 'settings.region', cur.region_preset + ' → ' + key);
      return ok_({ message: 'Preset saved: ' + p.name + '.', data: appPublic_() });
    });
  });
}

// ============== Dining tables ==============
// status is never stored here: floorBoard_ derives it, so a table can't drift from what is really on it
var tablesOf_ = function (r) { return [Number(r.table_id)].concat((r.joined_table_ids || []).map(Number)); };
// live orders, tickets and unpaid bills can't be older than the open day: Close Day refuses while any remain
var activeFrom_ = function () { var d = dayOpen_(); return d ? d.business_date : addDays_(today_(), -1); };
// a booking for today was made within the booking window, so that window bounds the read
var resWindow_ = function () { return JDB.all(TB.RES, addDays_(today_(), -(cfgN_('max_days_ahead') + 1))); };
// guests an order brought in: a second order by the same paid table brings nobody new
var coversOf_ = function (o) { return o.is_again ? 0 : Number(o.party_size) || 0; };
// guests are on the table: the order is running, or it is paid and the table was not cleared yet
var onTable_ = function (o) { return isLive_(o) || (o.status === 'paid' && !o.is_table_released); };
var isLive_ = function (o) { return (o.status === 'open' || o.status === 'billed') && !o.is_table_released; };
var tableOut_ = function (t, n) { return { id: t.id, table_no: t.table_no, table_label: t.table_label, seats: t.seats, area: t.area, sort_order: t.sort_order || 0, pos_x: t.pos_x === '' || t.pos_x == null ? '' : Number(t.pos_x), pos_y: t.pos_y === '' || t.pos_y == null ? '' : Number(t.pos_y), is_active: Number(t.is_active) ? 1 : 0, status: Number(t.is_active) ? 'Active' : 'Hidden', bookings_today: n || 0 }; };
function tablesActive_() { return JDB.all(TB.TBL).filter(function (t) { return Number(t.is_active); }).sort(function (a, b) { return a.table_no - b.table_no; }); }
function getTables(tok) {
  return api_(tok, 'tables', 'v', function () {
    var t = today_(), n = {};
    resWindow_().forEach(function (r) { if (r.reservation_date === t && r.status !== 'cancelled') tablesOf_(r).forEach(function (id) { n[id] = (n[id] || 0) + 1; }); });
    return ok_({ data: JDB.all(TB.TBL).map(function (x) { return tableOut_(x, n[x.id]); }) });
  });
}
// the reason these tables can't go, as a guided refusal, or null
function tableBusy_(ids) {
  var set = {}; ids.forEach(function (i) { set[i] = 1; });
  var hit = function (r) { return tablesOf_(r).some(function (i) { return set[i]; }); }, t = today_();
  var o = JDB.all(TB.ORD, activeFrom_()).filter(function (x) { return onTable_(x) && hit(x); })[0];
  if (o) return { success: false, message: o.table_label + ' has guests on it right now.', help: { steps: ['Finish or move the order first', 'Then hide the table'], acts: [{ label: 'Open Orders', icon: 'fa-clipboard-list', fn: 'rsGo', arg: 'orders' }] } };
  var r = resWindow_().filter(function (x) { return x.status === 'booked' && x.reservation_date >= t && hit(x); }).sort(function (a, b) { return a.reservation_date < b.reservation_date ? -1 : 1; })[0];
  if (r) { var tb = JDB.byId(TB.TBL, r.table_id); return { success: false, message: (tb ? tb.table_label : 'This table') + ' has a booking on ' + fmtDate_(r.reservation_date) + '. Move it first.', help: { steps: ['Open the booking', 'Pick another table or cancel it'], acts: [{ label: 'Open booking', icon: 'fa-calendar-check', fn: 'rsGo', arg: { page: 'reservations', seed: { search: r.reservation_no } } }] } }; }
  return null;
}
var tableFields_ = function (d) {
  var no = parseInt(d.table_no, 10), seats = parseInt(d.seats, 10), area = str_(d.area, 40);
  if (!(no >= 1)) return { bad: 'Enter a table number.' };
  if (!(seats >= 1)) return { bad: 'A table needs at least 1 seat.' };
  if (seats > 30) return { bad: 'A table can have up to 30 seats.' };
  if (!area) return { bad: 'Choose an area.' };
  return { table_no: no, table_label: str_(d.table_label, 20) || 'Table ' + no, seats: seats, area: area };
};
function saveTable(tok, d) {
  d = d || {}; var id = Number(d.id) || 0;
  return api_(tok, 'tables', id ? 'e' : 'a', function (me) {
    var f = tableFields_(d); if (f.bad) return err_(f.bad);
    return withLock_(function () {
      var all = JDB.all(TB.TBL);
      if (id && !all.some(function (t) { return t.id === id; })) return err_('This table no longer exists.');
      if (all.some(function (t) { return t.id !== id && t.table_no === f.table_no; })) return err_('Table ' + f.table_no + ' already exists.');
      if (id) JDB.update(TB.TBL, id, f); else { f.sort_order = f.table_no; f.is_active = 1; f.created_by = me.u; JDB.insert(TB.TBL, f); }
      bump_('tables', 'floor'); addLog_(me.u, id ? 'table.update' : 'table.add', f.table_label + ' · ' + f.seats + ' seats · ' + f.area + (id ? ' [t:' + id + ']' : ''));
      return ok_({ message: 'Table saved.' });
    });
  });
}
// the floor plan: one position per table, saved together so a drag session is one write
function saveTableLayout(tok, list) {
  return api_(tok, 'tables', 'e', function (me) {
    list = [].concat(list || []);
    if (!list.length) return err_('Nothing to save.');
    if (list.length > 200) return err_('Too many tables.');
    return withLock_(function () {
      var tb = JDB.map(TB.TBL), saved = 0;
      list.forEach(function (r) {
        var t = tb[Number(r && r.id)];
        if (!t || !Number(t.is_active)) return;
        var x = r && r.pos_x, y = r && r.pos_y;
        if (x === '' || x == null || y === '' || y == null) return;
        x = Math.round(Number(x)); y = Math.round(Number(y));
        if (!isFinite(x) || !isFinite(y)) return;
        x = Math.max(0, Math.min(PUBLIC_PLAN_W - PUBLIC_PLAN_TILE_W, x));
        y = Math.max(0, Math.min(PUBLIC_PLAN_H - PUBLIC_PLAN_TILE_H, y));
        JDB.update(TB.TBL, t.id, { pos_x: x, pos_y: y }); saved++;
      });
      if (!saved) return err_('No table positions were saved.');
      bump_('tables', 'floor'); addLog_(me.u, 'table.layout', saved + ' table position(s)');
      return ok_({ message: 'Floor plan saved.', saved: saved });
    });
  });
}
function setTableActive(tok, ids, on) {
  return api_(tok, 'tables', 'e', function (me) {
    ids = [].concat(ids || []).map(Number); if (!ids.length) return err_('Nothing selected');
    return withLock_(function () {
      if (!on) { var busy = tableBusy_(ids); if (busy) return busy; }
      var n = JDB.patchMany(TB.TBL, ids, { is_active: on ? 1 : 0 });
      bump_('tables', 'floor'); addLog_(me.u, on ? 'table.show' : 'table.hide', n + ' table(s)');
      return ok_({ message: n + (on ? ' shown.' : ' hidden.') });
    });
  });
}
function bulkImportTables(tok, rows) {
  return api_(tok, 'tables', 'a', function (me) {
    return withLock_(function () {
      var have = {}, add = [], errs = []; JDB.all(TB.TBL).forEach(function (t) { have[t.table_no] = 1; });
      [].concat(rows || []).forEach(function (r, i) {
        var f = tableFields_(r), n = 'Row ' + (i + 2) + ': ';
        if (f.bad) return errs.push(n + f.bad);
        if (have[f.table_no]) return errs.push(n + 'Table ' + f.table_no + ' already exists');
        have[f.table_no] = 1; f.sort_order = f.table_no; f.is_active = 1; f.created_by = me.u; add.push(f);
      });
      JDB.insertMany(TB.TBL, add); if (add.length) bump_('tables', 'floor');
      addLog_(me.u, 'Bulk Import', 'Tables: ' + add.length + ' imported, ' + errs.length + ' skipped');
      return ok_({ count: add.length, errors: errs });
    });
  });
}

// ============== Menu ==============
// one cached payload: opening a table costs no sheet read. every menu write busts it
var MENU_KEY = 'menu_v1', STATIONS = ['kitchen', 'bar'], TAX_CLASSES = ['standard', 'special', 'none'];
var byOrder_ = function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0) || a.id - b.id; };
function menuAll_() {
  if (_m.menu) return _m.menu;
  var hit = safeParse_(CACHE_.get(MENU_KEY), null); if (hit) return (_m.menu = hit);
  var cats = JDB.all(TB.CAT).sort(byOrder_), by = {}, n = {};
  cats.forEach(function (c) { by[c.id] = c; });
  var items = JDB.all(TB.ITEM).sort(byOrder_).map(function (i) {
    var c = by[i.category_id] || {}; n[i.category_id] = (n[i.category_id] || 0) + 1;
    return {
      id: i.id, item_code: i.item_code || '', item_name: i.item_name, local_name: i.local_name || '', category_id: i.category_id, category_name: c.category_name || '', station: c.station || 'kitchen', tax_group: c.tax_group || 'standard', price_amount: i.price_amount, prep_minutes: i.prep_minutes, image_url: i.image_url || '', slot: i.slot || '', required_slots: i.required_slots || {},
      is_sold_out: Number(i.is_sold_out) ? 1 : 0, sold_word: Number(i.is_sold_out) ? 'Sold out' : 'On sale', is_active: Number(i.is_active) ? 1 : 0, status: Number(i.is_active) ? 'Active' : 'Hidden', sort_order: i.sort_order || 0
    };
  });
  var out = { cats: cats.map(function (c) { return { id: c.id, category_name: c.category_name, station: c.station, tax_group: c.tax_group, image_url: c.image_url || '', sort_order: c.sort_order || 0, is_active: Number(c.is_active) ? 1 : 0, status: Number(c.is_active) ? 'Active' : 'Hidden', items: n[c.id] || 0 }; }), items: items };
  cachePut_(MENU_KEY, out, CACHE_TTL); return (_m.menu = out);
}
var bustMenu_ = function () { CACHE_.remove(MENU_KEY); _m.menu = null; bump_('menu', 'floor', 'kds'); };
function getMenu(tok) { return api_(tok, null, null, function (me) { return hasPerm_(me.role, 'menu', 'v') || hasPerm_(me.role, 'pos', 'v') ? ok_({ data: menuAll_() }) : err_('Access denied'); }); }
function saveCategory(tok, d) {
  d = d || {}; var id = Number(d.id) || 0;
  return api_(tok, 'menu', id ? 'e' : 'a', function (me) {
    var name = str_(d.category_name, 60); if (!name) return err_('Enter a category name.');
    var img = d.image_data ? itemImage_(d.image_data) : null; if (img && img.bad) return img.bad;
    return withLock_(function () {
      var all = JDB.all(TB.CAT);
      if (id && !all.some(function (c) { return c.id === id; })) return err_('This category no longer exists.');
      if (all.some(function (c) { return c.id !== id && c.category_name.toLowerCase() === name.toLowerCase(); })) return err_('This category already exists.');
      var f = { category_name: name, station: pick_(d.station, STATIONS), tax_group: pick_(d.tax_group, TAX_CLASSES) }, rec;
      if (img) f.image_url = img.url; else if (Number(d.image_clear)) f.image_url = '';
      if (id) rec = JDB.update(TB.CAT, id, f); else { f.sort_order = all.length; f.is_active = 1; f.created_by = me.u; rec = JDB.insert(TB.CAT, f); }
      bustMenu_(); addLog_(me.u, id ? 'category.update' : 'category.add', name);
      return ok_({ message: 'Category saved.', id: rec.id });
    });
  });
}
function setCategoryActive(tok, ids, on) {
  return api_(tok, 'menu', 'e', function (me) {
    ids = [].concat(ids || []).map(Number); if (!ids.length) return err_('Nothing selected');
    return withLock_(function () { var n = JDB.patchMany(TB.CAT, ids, { is_active: on ? 1 : 0 }); bustMenu_(); addLog_(me.u, on ? 'category.show' : 'category.hide', n + ' categories'); return ok_({ message: n + (on ? ' shown.' : ' hidden.') }); });
  });
}
function deleteCategory(tok, id) {
  return api_(tok, 'menu', 'd', function (me) {
    id = Number(id);
    return withLock_(function () {
      var c = JDB.byId(TB.CAT, id); if (!c) return err_('This category no longer exists.');
      var n = JDB.all(TB.ITEM).filter(function (i) { return i.category_id === id; }).length;
      if (n) return { success: false, message: c.category_name + ' has ' + n + ' item' + (n === 1 ? '' : 's') + '. Hide it instead.', help: { steps: ['Press **Hide** on this row', 'It leaves the order screen, and past orders keep it'], acts: [] } };
      JDB.remove(TB.CAT, id); bustMenu_(); addLog_(me.u, 'category.delete', c.category_name);
      return ok_({ message: 'Category deleted.' });
    });
  });
}
// the slot vocabulary: the names the menu tags its choices with.
// add and delete ride as the full list (a delete is refused while items still use it);
// a rename propagates to every tagged choice and required slot in one lock
function saveMenuSlots(tok, d) {
  d = d || {};
  var rn = d.rename || {}, from = String(rn.from || '').trim(), to = String(rn.to || '').trim();
  var list;
  if (from || to) {
    if (!from || !to) return err_('Enter both the current and the new name to rename a slot.');
    if (from.length > 40 || to.length > 40) return err_('Slot names are 40 characters max.');
  } else {
    list = [].concat(d.slots == null ? [] : d.slots).map(function (s) { return String(s == null ? '' : s).trim(); }).filter(function (s) { return s && s.length <= 40; });
    var uniq = {}; list = list.filter(function (s) { var k = s.toLowerCase(); if (uniq[k]) return false; uniq[k] = 1; return true; });
    if (!list.length) return err_('Keep at least one slot.');
    if (list.length > 12) return err_('Keep the vocabulary to 12 slots or fewer.');
  }
  return api_(tok, 'menu', 'e', function (me) {
    return withLock_(function () {
      var vocab = String(cfg_('menu_slots')).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      var low = function (s) { return String(s == null ? '' : s).toLowerCase(); };
      var all = JDB.all(TB.ITEM), used = {};
      all.forEach(function (i) {
        if (i.slot) used[low(i.slot)] = (used[low(i.slot)] || 0) + 1;
        if (i.required_slots) Object.keys(i.required_slots).forEach(function (s) { used[low(s)] = (used[low(s)] || 0) + 1; });
      });
      var cfg = cfgAll_();
      if (from && to) {
        if (!vocab.some(function (s) { return low(s) === low(from); })) return err_('That slot is not in the vocabulary.');
        if (vocab.some(function (s) { return low(s) === low(to); })) return err_('\'' + to + '\'' + ' is already a slot.');
        var n = 0;
        all.forEach(function (i) {
          var p = {};
          if (low(i.slot) === low(from)) p.slot = to;
          if (i.required_slots && Object.keys(i.required_slots).some(function (k) { return low(k) === low(from); })) {
            var rq = {}; Object.keys(i.required_slots).forEach(function (k) { rq[low(k) === low(from) ? to : k] = i.required_slots[k]; });
            p.required_slots = rq;
          }
          if (p.slot != null || p.required_slots) { JDB.update(TB.ITEM, i.id, p); n++; }
        });
        cfg.menu_slots = vocab.map(function (s) { return low(s) === low(from) ? to : s; }).join(',');
        cfgWrite_(cfg); bustMenu_();   // items changed: the cached menu payload must go
        addLog_(me.u, 'menu.slots_rename', from + ' → ' + to + ' · ' + n + ' item(s) updated');
        return ok_({ message: from + ' is now ' + to + '.' + (n ? ' ' + n + ' item(s) updated.' : ''), app: appPublic_() });
      }
      var gone = '';
      vocab.forEach(function (s) { if (!gone && !list.some(function (x) { return low(x) === low(s); }) && used[low(s)]) gone = s; });
      if (gone) return err_('"' + gone + '" is used on ' + used[low(gone)] + ' item(s). Rename it, or reassign those items first.');
      cfg.menu_slots = list.join(',');
      cfgWrite_(cfg); bump_('menu');
      addLog_(me.u, 'menu.slots', list.join(' · '));
      return ok_({ message: 'Slots saved.', app: appPublic_() });
    });
  });
}
var itemFields_ = function (d, cats) {
  var name = str_(d.item_name, 100), code = str_(d.item_code, 20), price = Number(d.price_amount), prep = parseInt(d.prep_minutes == null || d.prep_minutes === '' ? 10 : d.prep_minutes, 10), cat = cats[Number(d.category_id)];
  if (!name) return { bad: 'Enter an item name.' };
  if (!cat) return { bad: 'Choose a category.' };
  if (d.price_amount === '' || d.price_amount == null || isNaN(price)) return { bad: 'Enter a price.' };
  if (price < 0) return { bad: 'Price can\'t be negative.' };
  if (!(prep >= 1)) return { bad: 'Target minutes must be 1 or more.' };
  // required_slots = {slot: how many per guest}; a menu with none is a regular item
  var rq = d.required_slots; if (typeof rq === 'string') { try { rq = JSON.parse(rq); } catch (e) { rq = null; } }
  var req = {}; if (rq && typeof rq === 'object') { var seen = {}; Object.keys(rq).forEach(function (k) { if (seen[k]) return; var n = parseInt(rq[k], 10); if (k && k.length <= 40 && n >= 1 && n <= 99) { req[k] = n; seen[k] = 1; } }); }
  return { item_code: code, item_name: name, local_name: str_(d.local_name, 100), category_id: cat.id, price_amount: round_(price), prep_minutes: prep, slot: str_(d.slot, 40), required_slots: req };
};
var itemDup_ = function (all, f, id) {
  return all.some(function (i) { return i.id !== id && i.category_id === f.category_id && i.item_name.toLowerCase() === f.item_name.toLowerCase(); }) ? 'This item already exists in that category.'
    : f.item_code && all.some(function (i) { return i.id !== id && i.item_code === f.item_code; }) ? 'Code ' + f.item_code + ' is already used.' : '';
};
// a menu photo: checked, saved in the app's Drive folder, shown through its lh3 link. the screen sends it already shrunk
function itemImage_(dataUrl) {
  var m = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(String(dataUrl || '')); if (!m) return { bad: err_('That file is not a JPG, PNG or WebP image.') };
  if (m[2].length > 2800000) return { bad: err_('Image too large. 2 MB max.') };                                  // base64 ~4/3 of bytes
  var file = getAssetsFolder_().createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), 'image/' + m[1], 'menu_' + Date.now() + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]))).setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { url: 'https://lh3.google.com/u/0/d/' + file.getId() };
}
function saveMenuItem(tok, d) {
  d = d || {}; var id = Number(d.id) || 0;
  return api_(tok, 'menu', id ? 'e' : 'a', function (me) {
    // the photo goes to Drive before the lock, and only once the fields would pass
    var pre = d.image_data ? itemFields_(d, JDB.map(TB.CAT)) : null; if (pre && pre.bad) return err_(pre.bad);
    var img = d.image_data ? itemImage_(d.image_data) : null; if (img && img.bad) return img.bad;
    return withLock_(function () {
      var f = itemFields_(d, JDB.map(TB.CAT)); if (f.bad) return err_(f.bad);
      if (img) f.image_url = img.url; else if (Number(d.image_clear)) f.image_url = '';
      var all = JDB.all(TB.ITEM), old = id ? all.filter(function (i) { return i.id === id; })[0] : null, dup = itemDup_(all, f, id);
      if (id && !old) return err_('This item no longer exists.');
      if (dup) return err_(dup);
      if (id) JDB.update(TB.ITEM, id, f); else { f.is_sold_out = 0; f.sort_order = all.length; f.is_active = 1; f.created_by = me.u; JDB.insert(TB.ITEM, f); }
      bustMenu_(); addLog_(me.u, id ? 'item.update' : 'item.add', f.item_name + (old && old.price_amount !== f.price_amount ? ' · price ' + old.price_amount + ' → ' + f.price_amount : '') + (id ? ' [i:' + id + ']' : ''));
      return ok_({ message: 'Item saved.' });
    });
  });
}
// inline edit: price + target only, same checks as the form
function saveItemCell(tok, id, field, value) {
  return api_(tok, 'menu', 'e', function (me) {
    if (field !== 'price_amount' && field !== 'prep_minutes') return err_('This field can\'t be edited here.');
    var v = Number(value); if (isNaN(v) || v < 0 || (field === 'prep_minutes' && !(v >= 1))) return err_(field === 'prep_minutes' ? 'Target minutes must be 1 or more.' : 'Price can\'t be negative.');
    return withLock_(function () {
      var old = JDB.byId(TB.ITEM, id); if (!old) return err_('This item no longer exists.');
      var p = {}; p[field] = field === 'price_amount' ? round_(v) : Math.round(v); JDB.update(TB.ITEM, id, p);
      bustMenu_(); addLog_(me.u, 'item.update', old.item_name + ' · ' + field + ' ' + old[field] + ' → ' + p[field] + ' [i:' + id + ']');
      return ok_({ message: 'Saved.' });
    });
  });
}
function setItemActive(tok, ids, on) {
  return api_(tok, 'menu', 'e', function (me) {
    ids = [].concat(ids || []).map(Number); if (!ids.length) return err_('Nothing selected');
    return withLock_(function () { var n = JDB.patchMany(TB.ITEM, ids, { is_active: on ? 1 : 0 }); bustMenu_(); addLog_(me.u, on ? 'item.show' : 'item.hide', n + ' item(s)'); return ok_({ message: n + (on ? ' shown.' : ' hidden.') }); });
  });
}
// the kitchen may flip this and nothing else on the menu
function setSoldOut(tok, ids, on) {
  return api_(tok, null, null, function (me) {
    if (!hasPerm_(me.role, 'menu', 'e') && !hasCap_(me.role, 'kds.soldout')) return err_('Access denied');
    ids = [].concat(ids || []).map(Number); if (!ids.length) return err_('Nothing selected');
    return withLock_(function () { var n = JDB.patchMany(TB.ITEM, ids, { is_sold_out: on ? 1 : 0 }); bustMenu_(); addLog_(me.u, 'menu.sold_out', n + ' item(s) ' + (on ? 'sold out' : 'back on sale')); return ok_({ message: on ? 'Marked sold out.' : 'Back on sale.' }); });
  });
}
function bulkImportMenuItems(tok, rows) {
  return api_(tok, 'menu', 'a', function (me) {
    return withLock_(function () {
      var cats = JDB.map(TB.CAT), byName = {}, all = JDB.all(TB.ITEM), add = [], errs = [];
      Object.keys(cats).forEach(function (k) { byName[cats[k].category_name.toLowerCase()] = cats[k]; });
      [].concat(rows || []).forEach(function (r, i) {
        var c = byName[str_(r.category, 60).toLowerCase()], n = 'Row ' + (i + 2) + ': ';
        if (!c) return errs.push(n + 'no category called ' + str_(r.category, 60));
        var f = itemFields_({ item_code: r.item_code, item_name: r.item_name, local_name: r.local_name, category_id: c.id, price_amount: r.price_amount, prep_minutes: r.prep_minutes, slot: r.slot }, cats); if (f.bad) return errs.push(n + f.bad);
        var dup = itemDup_(all.concat(add), f, 0); if (dup) return errs.push(n + dup);
        f.is_sold_out = 0; f.sort_order = all.length + add.length; f.is_active = 1; f.created_by = me.u; add.push(f);
      });
      JDB.insertMany(TB.ITEM, add); if (add.length) bustMenu_();
      addLog_(me.u, 'Bulk Import', 'Menu items: ' + add.length + ' imported, ' + errs.length + ' skipped');
      return ok_({ count: add.length, errors: errs });
    });
  });
}

// ============== 360 helpers ==============
// a log line carries [tag] when it belongs to one record; a 360's Activity tab reads only tags its page allows
var TAG_PAGE = { g: 'guests', t: 'tables', i: 'menu', r: 'reservations', o: 'orders', b: 'bills', d: 'day_close' };
function getActivity(tok, tag) {
  return api_(tok, null, null, function (me) {
    var pg = TAG_PAGE[String(tag).split(':')[0]]; if (!pg || !hasPerm_(me.role, pg, 'v')) return err_('Access denied');
    var t = '[' + String(tag) + ']';
    return ok_({ data: logTail_(LOGS_VIEW_MAX).filter(function (l) { return String(l.Details).indexOf(t) !== -1 && (seeMoney_(me) || !/^(bill|pos)\./.test(l.Action)); }).map(function (l, i) { return { id: i + 1, when: l.Timestamp, who: l.User, action: l.Action, details: String(l.Details).replace(t, '').trim() }; }) });
  });
}
var yearAgo_ = function () { return addDays_(today_(), -400); };
var net_ = function (b) { return round_(b.grand_total - b.tax_total - b.rounding_amount); };

// ============== Guests ==============
var guestOut_ = function (g, due) {
  return {
    due_amount: due || 0, address: g.address || '', birthday: g.birthday || '', id: g.id, guest_name: g.guest_name, phone_e164: g.phone_e164 || '', email: g.email || '', tags: g.tags || '', notes: g.notes || '', visit_count: g.visit_count || 0, no_show_count: g.no_show_count || 0, total_spent_amount: g.total_spent_amount || 0,
    last_visit_at: g.last_visit_at || '', is_erased: g.is_erased ? 1 : 0, created: g.created, created_by: g.created_by || ''
  };
};
// unpaid bills by guest. only an open day can hold one, so the hot days are enough
var guestDue_ = function () { var by = {}; JDB.all(TB.BILL, activeFrom_()).forEach(function (b) { if (b.status === 'unpaid' && b.guest_id) by[b.guest_id] = round_((by[b.guest_id] || 0) + b.grand_total); }); return by; };
function getGuests(tok) { return api_(tok, 'guests', 'v', function (me) { var $ = seeGuestMoney_(me), due = $ ? guestDue_() : {}; return ok_({ data: JDB.all(TB.GUEST).map(function (g) { return noMoney_(guestOut_(g, due[g.id]), $); }) }); }); }
var noMoney_ = function (o, ok) { if (!ok) { o.due_amount = 0; o.total_spent_amount = 0; } return o; };   // a host books people, the till is not their business
// the saved guests a booking, check-in or counter sale can pick from, latest first. the same roles already see these names and contact details on bookings
function getGuestPick(tok) {
  return api_(tok, null, null, function (me) {
    if (!['guests', 'reservations', 'floor', 'pos'].some(function (p) { return hasPerm_(me.role, p, 'v'); })) return err_('Access denied');
    var seen = function (g) { return String(g.last_visit_at || g.created || ''); };
    var ph = seePhones_(me); return ok_({
      data: JDB.all(TB.GUEST).filter(function (g) { return !g.is_erased && (g.phone_e164 || g.email || g.guest_name !== 'Walk-in guest'); }).sort(function (a, b) { return seen(a) < seen(b) ? 1 : -1; }).slice(0, 3000)
        .map(function (g) { return { id: g.id, guest_name: g.guest_name, phone_e164: ph ? g.phone_e164 || '' : '', phone_hint: ph ? '' : maskPhone_(g.phone_e164), email: ph ? g.email || '' : '', visit_count: g.visit_count || 0, no_show_count: g.no_show_count || 0, tags: g.tags || '', notes: g.notes || '', last_visit_at: g.last_visit_at || '' }; })
    });
  });
}
var guestFields_ = function (d) {
  var name = str_(d.guest_name, 100), typed = str_(d.phone, 24), ph = phoneE164_(typed, cfg_('dial_code')), mail = str_(d.email, 120);
  if (!name) return { bad: 'Enter the guest\'s name.' };
  if (typed && !ph) return { bad: 'Check the phone number. Include the country code if it\'s from abroad.' };
  if (mail && !EMAIL_RX.test(mail)) return { bad: 'Enter a valid email.' };
  return { guest_name: name, phone_e164: ph, email: mail, tags: str_(d.tags, 200), notes: str_(d.notes, 1000), address: str_(d.address, 200), birthday: /^\d{4}-\d{2}-\d{2}$/.test(String(d.birthday || '')) ? d.birthday : '' };
};
function saveGuest(tok, d) {
  d = d || {}; var id = Number(d.id) || 0;
  return api_(tok, 'guests', id ? 'e' : 'a', function (me) {
    var f = guestFields_(d); if (f.bad) return err_(f.bad);
    return withLock_(function () {
      var all = JDB.all(TB.GUEST), old = id ? all.filter(function (g) { return g.id === id; })[0] : null;
      if (id && !old) return err_('This guest no longer exists.');
      if (old && old.is_erased) return err_('This guest was erased and can\'t be edited.');
      var dup = f.phone_e164 && all.filter(function (g) { return g.id !== id && g.phone_e164 === f.phone_e164; })[0];
      if (dup) return { success: false, message: dup.guest_name + ' already has this number.', help: { steps: ['Open that guest', 'Edit their details there'], acts: [{ label: 'Open guest', icon: 'fa-address-book', fn: 'rsGuest360', arg: dup.id }] } };
      var rec; if (id) rec = JDB.update(TB.GUEST, id, f); else { f.visit_count = 0; f.no_show_count = 0; f.total_spent_amount = 0; f.last_visit_at = ''; f.is_erased = 0; f.created_by = me.u; rec = JDB.insert(TB.GUEST, f); }
      bump_('guests'); addLog_(me.u, id ? 'guest.update' : 'guest.add', f.guest_name + ' [g:' + rec.id + ']');
      return ok_({ message: 'Guest saved.', data: guestOut_(rec) });
    });
  });
}
function bulkImportGuests(tok, rows) {
  return api_(tok, 'guests', 'a', function (me) {
    if (!seeSales_(me)) return err_('Access denied');                                // a whole guest list in or out is a manager's job
    return withLock_(function () {
      var have = {}, add = [], errs = []; JDB.all(TB.GUEST).forEach(function (g) { if (g.phone_e164) have[g.phone_e164] = 1; });
      [].concat(rows || []).forEach(function (r, i) {
        var f = guestFields_(r), n = 'Row ' + (i + 2) + ': ';
        if (f.bad) return errs.push(n + f.bad);
        if (f.phone_e164 && have[f.phone_e164]) return errs.push(n + 'duplicate phone ' + f.phone_e164);
        if (f.phone_e164) have[f.phone_e164] = 1;
        f.visit_count = 0; f.no_show_count = 0; f.total_spent_amount = 0; f.last_visit_at = ''; f.is_erased = 0; f.created_by = me.u; add.push(f);
      });
      JDB.insertMany(TB.GUEST, add); if (add.length) bump_('guests');
      addLog_(me.u, 'Bulk Import', 'Guests: ' + add.length + ' imported, ' + errs.length + ' skipped');
      return ok_({ count: add.length, errors: errs });
    });
  });
}
// the person goes, the amounts stay: name, phone, email, tags and notes cleared here and on everything that copied them
function eraseGuest(tok, id) {
  return api_(tok, 'guests', 'd', function (me) {
    id = Number(id);
    return withLock_(function () {
      var g = JDB.byId(TB.GUEST, id); if (!g) return err_('This guest no longer exists.');
      if (g.is_erased) return err_('This guest is already erased.');
      var mine = function (n) { return JDB.all(n).filter(function (x) { return x.guest_id === id; }).map(function (x) { return x.id; }); }, name = 'Erased guest';
      JDB.update(TB.GUEST, id, { guest_name: name, phone_e164: '', email: '', tags: '', notes: '', address: '', birthday: '', is_erased: 1 });
      JDB.patchMany(TB.RES, mine(TB.RES), { guest_name: name, phone_e164: '', note: '' });
      JDB.patchMany(TB.ORD, mine(TB.ORD), { guest_name: name });
      JDB.patchMany(TB.BILL, mine(TB.BILL), { guest_name: name });
      bump_('guests', 'res', 'orders', 'bills', 'floor'); addLog_(me.u, 'guest.erase', 'Guest erased [g:' + id + ']');
      return ok_({ message: 'Guest erased.' });
    });
  });
}
// the counters on guests are a cache: this rebuilds them from the rows
// a visit is one completed seating (its reservation row) or one order with no seating reservation that was ever paid
// (a counter sale, or a table order opened without a booking). a bill paid then voided still marks its order as visited
var looseVisit_ = function (o, seat, paid) { return !!(o.guest_id && !(o.reservation_id && seat[o.reservation_id]) && paid[o.id]); };
function rebuildGuests_() {
  var res = JDB.all(TB.RES), bills = JDB.all(TB.BILL), by = {}, seat = {}, paid = {};
  var rec = function (id) { return by[id] || (by[id] = { visit_count: 0, no_show_count: 0, total_spent_amount: 0, last_visit_at: '' }); };
  res.forEach(function (r) { seat[r.id] = 1; var o = rec(r.guest_id); if (r.status === 'completed') { o.visit_count++; if ((r.completed_at || '') > o.last_visit_at) o.last_visit_at = r.completed_at; } else if (r.status === 'no_show') o.no_show_count++; });
  bills.forEach(function (b) { if (b.status === 'paid' || b.paid_at) paid[b.order_id] = 1; if (b.status === 'paid') { var o = rec(b.guest_id); o.total_spent_amount = round_(o.total_spent_amount + b.grand_total); } });
  JDB.all(TB.ORD).forEach(function (x) { if (!looseVisit_(x, seat, paid)) return; var o = rec(x.guest_id), at = x.paid_at || x.created; o.visit_count++; if (at > o.last_visit_at) o.last_visit_at = at; });
  return JDB.patchMany(TB.GUEST, JDB.all(TB.GUEST).map(function (g) { return g.id; }), function (g) { return by[g.id] || { visit_count: 0, no_show_count: 0, total_spent_amount: 0, last_visit_at: '' }; });
}
function rebuildGuestCounts(tok) {
  return api_(tok, 'guests', 'd', function (me) { return withLock_(function () { var n = rebuildGuests_(); bump_('guests'); addLog_(me.u, 'guest.rebuild', n + ' guests recounted'); return ok_({ message: n + ' guests recounted.' }); }); });
}
// derived on read, never stored: Late moves with the clock
var resState_ = function (r) { var now = Date.now(), late = r.status === 'booked' ? Math.floor((now - Date.parse(r.start_at)) / 60000) : 0, g = cfgN_('grace_minutes'); return { is_late: r.status === 'booked' && late >= g, late_minutes: Math.max(0, late) }; };
var resOut_ = function (r, tables, guests) {
  var ids = tablesOf_(r), st = resState_(r), gm = guests || JDB.map(TB.GUEST); return {
    email: (gm[r.guest_id] || {}).email || '', id: r.id, created: r.created, reservation_no: r.reservation_no, source: r.source, guest_id: r.guest_id, guest_name: r.guest_name, phone_e164: r.phone_e164 || '', party_size: r.party_size, reservation_date: r.reservation_date, slot_time: r.slot_time, start_at: r.start_at, end_at: r.end_at,
    duration_minutes: r.duration_minutes, table_id: r.table_id, joined_table_ids: r.joined_table_ids || [], table_label: ids.map(function (i) { return (tables[i] || {}).table_label || ''; }).filter(Boolean).join(' + '), note: r.note || '', status: r.status, confirm_status: r.confirm_status || 'pending', order_id: r.order_id || null, is_late: st.is_late, late_minutes: st.late_minutes, closed_reason: r.closed_reason || ''
  };
};
var billOut_ = function (b) { return { id: b.id, created: b.created, bill_no: b.bill_no, business_date: b.business_date, table_label: b.table_label, guest_name: b.guest_name, grand_total: b.grand_total, payment_method: b.payment_method, status: b.status }; };
var ordOut_ = function (o) { return { id: o.id, created: o.created, order_no: o.order_no, business_date: o.business_date, table_label: o.table_label, guest_name: o.guest_name, party_size: o.party_size, waiter: o.waiter, status: o.status }; };
function getGuest360(tok, id) {
  return api_(tok, 'guests', 'v', function (me) {
    var g = JDB.byId(TB.GUEST, id); if (!g) return err_('This guest no longer exists.');
    var $ = seeGuestMoney_(me), from = yearAgo_(), n = function (t) { return JDB.all(t, from).filter(function (x) { return x.guest_id === g.id; }).length; };
    return ok_({ record: noMoney_(guestOut_(g, $ ? guestDue_()[g.id] : 0), $), counts: { res: n(TB.RES), bills: $ ? n(TB.BILL) : 0 }, open: openCoupons_(g.id).length });
  });
}
function getGuestReservations(tok, id) { return api_(tok, 'guests', 'v', function (me) { if (!hasPerm_(me.role, 'reservations', 'v')) return err_('Access denied'); id = Number(id); var t = JDB.map(TB.TBL), ph = seePhones_(me); return ok_({ data: JDB.all(TB.RES, yearAgo_()).filter(function (r) { return r.guest_id === id; }).map(function (r) { return noPhone_(resOut_(r, t), ph); }).reverse() }); }); }
function getGuestBills(tok, id) { return api_(tok, 'guests', 'v', function (me) { if (!seeGuestMoney_(me)) return err_('Access denied'); id = Number(id); return ok_({ data: JDB.all(TB.BILL, yearAgo_()).filter(function (b) { return b.guest_id === id; }).map(billOut_).reverse() }); }); }
// ============== Guest ledger ==============
// a bill that stands is a charge when it is made, a paid bill is a payment when it is paid. a void bill never counts: its replacement does
function ledgerRows_(id) {
  var rows = [];
  JDB.all(TB.BILL).forEach(function (b) {
    if (b.guest_id !== id || b.status === 'void') return;
    var paid = b.status === 'paid', amt = paid ? b.amount_paid : b.grand_total, o = { bill_id: b.id, created: b.created, bill_no: b.bill_no, date: b.business_date, table_label: b.table_label };
    var row = function (k, at, c, p) { var r = {}; Object.keys(o).forEach(function (x) { r[x] = o[x]; }); r.id = b.id * 2 + (k === 'payment' ? 1 : 0); r.kind = k; r.at = at; r.charge = c; r.paid = p; r.method = k === 'payment' ? b.payment_method : ''; rows.push(r); };
    row('bill', b.created, amt, 0); if (paid) row('payment', b.paid_at > b.created ? b.paid_at : b.created, 0, amt);
  });
  return rows.sort(function (a, b) { return a.at === b.at ? a.id - b.id : a.at < b.at ? -1 : 1; });
}
function getGuestLedger(tok, id, from, to) {
  return api_(tok, 'guests', 'v', function (me) {
    if (!seeGuestMoney_(me)) return err_('Access denied');
    var g = JDB.byId(TB.GUEST, Number(id)); if (!g) return err_('This guest no longer exists.');
    var a = from ? day_(from) : '', z = to ? day_(to) : '', t = { opening: 0, charged: 0, paid: 0, balance: 0 }, bal = 0, out = [];
    ledgerRows_(g.id).forEach(function (r) {
      if (z && r.date > z) return; bal = round_(bal + r.charge - r.paid);
      if (a && r.date < a) { t.opening = bal; return; }
      r.balance = bal; t.charged = round_(t.charged + r.charge); t.paid = round_(t.paid + r.paid); out.push(r);
    });
    t.balance = bal;
    return ok_({ data: out, totals: t, guest: guestOut_(g) });
  });
}
// every guest with a bill in the range, what they were charged, what they paid, what is still due
function getLedger(tok, from, to) {
  return api_(tok, 'guests', 'v', function (me) {
    if (!seeGuestMoney_(me)) return err_('Access denied');
    var z = day_(to || today_()), a = from ? day_(from) : '', by = {}, gs = JDB.map(TB.GUEST);
    JDB.all(TB.BILL, a || null, addDays_(z, 1)).forEach(function (b) {
      if (!b.guest_id || !gs[b.guest_id] || b.status === 'void' || (a && b.business_date < a) || b.business_date > z) return;
      var g = gs[b.guest_id], o = by[b.guest_id] || (by[b.guest_id] = { id: g.id, guest_name: g.guest_name, phone_e164: g.phone_e164 || '', tags: g.tags || '', bills: 0, charged: 0, paid: 0, due: 0, last: '' }), paid = b.status === 'paid';
      o.bills++; o.charged = round_(o.charged + (paid ? b.amount_paid : b.grand_total)); if (paid) o.paid = round_(o.paid + b.amount_paid); else o.due = round_(o.due + b.grand_total); if (b.business_date > o.last) o.last = b.business_date;
    });
    return ok_({ data: Object.keys(by).map(function (k) { return by[k]; }) });
  });
}
// ============== Coupons (welcome & return) ==============
// A guest-tied goodwill offer: issued at or after a visit, redeemed at a FUTURE visit as a free item (comp line) or a
// bill discount. Offers = the predefined catalog staff issue from. A guest may hold any number of open coupons (no per-guest
// cap); one coupon per bill. Every issue/void/redeem/release is logged with the staff user, guest and code so misuse is
// traceable and actionable; the report groups activity by staff.
var COUPON_REASONS = ['welcome', 'apology', 'vip', 'promo', 'birthday', 'complaint', 'loyalty', 'other'];
var COUPON_KINDS = ['item', 'percent', 'fixed'], COUPON_TYPES = ['welcome', 'return', 'visit'];
var COUPON_CODE_A = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';   // no 0/O, 1/I — a code a guest can recite
function couponCode_() { var out = ''; for (var i = 0; i < 6; i++) out += COUPON_CODE_A.charAt(Math.floor(Math.random() * COUPON_CODE_A.length)); return 'CPN-' + out; }
var couponOut_ = function (c) {
  return {
    id: c.id, created: c.created, guest_id: c.guest_id, offer_key: c.offer_key || '', offer_type: c.offer_type || 'return', kind: c.kind || 'item',
    item_id: c.item_id || 0, item_name: c.item_name || '', category_id: c.category_id || 0, value: c.value || 0, value_amount: c.value_amount || 0,
    code: c.code || '', reason: c.reason || '', status: couponState_(c), issued_at: c.issued_at || '', issued_by: c.issued_by || '',
    issued_bill_id: c.issued_bill_id || 0, expires_at: c.expires_at || '', redeemed_at: c.redeemed_at || '', redeemed_by: c.redeemed_by || '', redeemed_bill_id: c.redeemed_bill_id || 0, substitute_item: c.substitute_item || ''
  };
};
var couponWord_ = { item: 'Free item', percent: '% off', fixed: 'Off' };
// the status a coupon reads as right now: a stored 'open' past its expiry reads 'expired'. never mutates the row
function couponState_(c, today) {
  var s = String((c && c.status) || 'open'), t = today || today_();
  if (s === 'open' && c.expires_at && String(c.expires_at) < t) return 'expired';
  return s;
}
// what the catalog shows and what the approval threshold compares: % for percent, money otherwise
function offerValue_(o) { return o.kind === 'percent' || o.kind === 'fixed' ? (Number(o.value) || 0) : (Number(o.value_amount) || 0); }
function offersAll_() {
  if (_m.offers) return _m.offers;
  var all = JDB.all(TB.OFFER).sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0) || (String(a.offer_key) < String(b.offer_key) ? -1 : 1); });
  return (_m.offers = all);
}
function bustOffers_() { _m.offers = null; bump_('coupons'); }
function openCoupons_(guestId) {
  var t = today_();
  return JDB.all(TB.COUPON).filter(function (c) { return c.guest_id === guestId && couponState_(c, t) === 'open'; });
}
// what a receipt needs: this bill's open issues, the guest's whole open wallet (reminder page), and what this bill used.
// the wallet puts coupons earned on this bill first, then the soonest expiry.
function billCoupons_(b) {
  var t = today_(), cs = JDB.all(TB.COUPON), isOpen = function (c) { return couponState_(c, t) === 'open'; };
  var issued = cs.filter(function (c) { return c.issued_bill_id === b.id && isOpen(c); }).map(couponOut_);
  var open = b.guest_id ? cs.filter(function (c) { return c.guest_id === b.guest_id && isOpen(c); }).map(couponOut_) : [];
  open.sort(function (x, y) {
    var nx = Number(x.issued_bill_id) === b.id ? 0 : 1, ny = Number(y.issued_bill_id) === b.id ? 0 : 1;
    return nx - ny || String(x.expires_at).localeCompare(String(y.expires_at)) || x.id - y.id;
  });
  var redeemed = cs.filter(function (c) { return c.redeemed_bill_id === b.id && couponState_(c, t) === 'redeemed'; }).map(couponOut_);
  return { issued: issued, open: open, redeemed: redeemed };
}
function seedOffers_() {
  var ex = JDB.all(TB.OFFER), have = {}; ex.forEach(function (o) { have[o.offer_key] = 1; });
  var days = cfgN_('coupon_expiry_days') || 60;
  // an item offer must name a section so the redemption picker can only offer that section's items.
  // a fresh install with no menu yet skips item seeds rather than seeding an uncapped "any item" offer
  var catId = function (rx) { var c = JDB.all(TB.CAT).filter(function (x) { return rx.test(String(x.category_name || '')); })[0]; return c ? c.id : 0; };
  var drink = catId(/drink|beverage|bar|smoothie|juice/i), side = catId(/side|starter|appet/i);
  var visit = drink
    ? { offer_key: 'visit5', label: 'Free drink after 5 visits', offer_type: 'visit', kind: 'item', category_id: drink, value: 0, value_amount: 0, expires_days: days, visit_count: 5, is_active: 1 }
    : { offer_key: 'visit5', label: '10% off after 5 visits', offer_type: 'visit', kind: 'percent', category_id: 0, value: 10, value_amount: 0, expires_days: days, visit_count: 5, is_active: 1 };
  var def = [
    { offer_key: 'welcome10', label: '10% off your next visit', offer_type: 'welcome', kind: 'percent', category_id: 0, value: 10, value_amount: 0, expires_days: days, is_active: 1 },
    { offer_key: 'free_drink', label: 'Free drink', offer_type: 'welcome', kind: 'item', category_id: drink, value: 0, value_amount: 0, expires_days: days, is_active: 1 },
    { offer_key: 'free_side', label: 'Free side', offer_type: 'return', kind: 'item', category_id: side, value: 0, value_amount: 0, expires_days: days, is_active: 1 },
    { offer_key: 'off15', label: '15% off next bill', offer_type: 'return', kind: 'percent', category_id: 0, value: 15, value_amount: 0, expires_days: days, is_active: 1 },
    visit
  ];
  var add = def.filter(function (o) { return !have[o.offer_key] && (o.kind !== 'item' || o.category_id > 0); });
  if (!add.length) return;
  add.forEach(function (o, i) { o.sort_order = ex.length + i; o.created_by = 'system'; });
  JDB.insertMany(TB.OFFER, add); bustOffers_();
}
// ---- catalog ----
function getOffers(tok) {
  return api_(tok, null, null, function (me) {
    if (!hasCap_(me.role, 'coupons.issue') && !hasCap_(me.role, 'coupons.manage')) return err_('Access denied');
    var cats = JDB.map(TB.CAT);
    return ok_({ data: offersAll_().map(function (o) {
      return { id: o.id, offer_key: o.offer_key, label: o.label, offer_type: o.offer_type, kind: o.kind, category_id: o.category_id || 0, category_name: (cats[o.category_id] || {}).category_name || '', value: o.value || 0, value_amount: o.value_amount || 0, expires_days: o.expires_days || 0, visit_count: Number(o.visit_count) || 0, is_active: Number(o.is_active) ? 1 : 0 };
    }) });
  });
}
function saveOffer(tok, d) {
  d = d || {}; var id = Number(d.id) || 0;
  return api_(tok, null, null, function (me) {
    if (!hasCap_(me.role, 'coupons.manage')) return err_('Access denied');
    var key = str_(d.offer_key, 40), label = str_(d.label, 60), type = pick_(d.offer_type, COUPON_TYPES), kind = pick_(d.kind, COUPON_KINDS);
    var value = Number(d.value) || 0, cap = Number(d.value_amount) || 0, days = Math.max(1, Math.min(730, parseInt(d.expires_days, 10) || cfgN_('coupon_expiry_days') || 60));
    var visits = type === 'visit' ? Math.max(0, Math.min(999, parseInt(d.visit_count, 10) || 0)) : 0;
    var catId = kind === 'item' ? (Number(d.category_id) || 0) : 0;
    if (!label) return err_('Enter a name.');
    if (type === 'visit' && visits < 1) return err_('Enter how many visits earn this offer.');
    if (kind === 'item') {
      if (!catId) return err_('Choose the section this free item comes from.');
      if (!JDB.byId(TB.CAT, catId)) return err_('That section no longer exists.');
      if (cap < 0) return err_('The cap can\'t be negative.');
    } else if (!(value > 0)) return err_('Enter the ' + (kind === 'percent' ? 'percent' : 'amount') + '.');
    if (id) {
      return withLock_(function () {
        var all = JDB.all(TB.OFFER), o = all.filter(function (x) { return x.id === id; })[0]; if (!o) return err_('This offer no longer exists.');
        if (key && key !== o.offer_key && all.some(function (x) { return x.offer_key === key; })) return err_('That code is already used.');
        var f = { label: label, offer_type: type, kind: kind, category_id: catId, value: kind === 'item' ? 0 : value, value_amount: kind === 'item' ? cap : 0, expires_days: days, visit_count: visits };
        if (key) f.offer_key = key; JDB.update(TB.OFFER, id, f); bustOffers_(); addLog_(me.u, 'offer.update', label + ' · ' + kind + ' · ' + (kind === 'item' ? 'section ' + catId + (cap ? ' ≤ ' + cap : '') : value) + (type === 'visit' ? ' · after ' + visits + ' visits' : '') + ' [o:' + id + ']');
        return ok_({ message: 'Offer saved.' });
      });
    }
    if (!key) return err_('Enter a code.');
    return withLock_(function () {
      var all = JDB.all(TB.OFFER);
      if (all.some(function (x) { return x.offer_key === key; })) return err_('That code is already used.');
      var f = { offer_key: key, label: label, offer_type: type, kind: kind, category_id: catId, value: kind === 'item' ? 0 : value, value_amount: kind === 'item' ? cap : 0, expires_days: days, visit_count: visits, is_active: 1, sort_order: all.length, created_by: me.u };
      JDB.insert(TB.OFFER, f); bustOffers_(); addLog_(me.u, 'offer.add', label + ' · ' + kind + ' · ' + (kind === 'item' ? 'section ' + catId + (cap ? ' ≤ ' + cap : '') : value) + (type === 'visit' ? ' · after ' + visits + ' visits' : ''));
      return ok_({ message: 'Offer added.' });
    });
  });
}
function deleteOffer(tok, id) {
  return api_(tok, null, null, function (me) {
    if (!hasCap_(me.role, 'coupons.manage')) return err_('Access denied');
    id = Number(id);
    return withLock_(function () {
      var o = JDB.byId(TB.OFFER, id); if (!o) return err_('This offer no longer exists.');
      var used = JDB.all(TB.COUPON).filter(function (c) { return c.offer_key === o.offer_key; }).length;
      JDB.remove(TB.OFFER, id); bustOffers_(); addLog_(me.u, 'offer.delete', o.label + (used ? ' · ' + used + ' coupon(s) keep their snapshot' : ''));
      return ok_({ message: 'Offer removed. Coupons already issued keep it.' });
    });
  });
}
// ---- issue ----
// d = { guest_id, reason, offer_key, item_id?, pin?, bill_id? }
function issueCoupon(tok, d) {
  d = d || {};
  return api_(tok, null, null, function (me) {
    if (!hasCap_(me.role, 'coupons.issue')) return err_('Access denied');
    var guestId = Number(d.guest_id) || 0; if (!guestId) return err_('Choose a guest first.');
    var reason = str_(d.reason, 60); if (!reason) return err_('Choose a reason.');
    return withLock_(function () {
      var g = JDB.byId(TB.GUEST, guestId); if (!g) return err_('This guest no longer exists.');
      if (g.is_erased) return err_('This guest has been erased.');
      var key = str_(d.offer_key, 40); if (!key) return err_('Choose an offer from the catalog.');
      var off = offersAll_().filter(function (o) { return o.offer_key === key; })[0];
      if (!off) return err_('That offer is no longer in the catalog.');
      var now = nowIso_(), kind = off.kind, value = 0, cap = 0, itemId = 0, itemName = '', categoryId = off.category_id || 0, days = off.expires_days || (cfgN_('coupon_expiry_days') || 60);
      if (kind === 'item') {
        if (!categoryId) return err_('This offer has no section set. Edit it in the catalog first.');
        cap = Number(off.value_amount) || 0;
        if (Number(d.item_id)) {
          var it = JDB.byId(TB.ITEM, Number(d.item_id)); if (!it) return err_('Choose the item this coupon covers.');
          if (it.category_id !== categoryId) { var catN = (JDB.byId(TB.CAT, categoryId) || {}).category_name || ('section ' + categoryId); return err_('That item is not in ' + catN + '. Pick one from the right section.'); }
          if (cap > 0 && (Number(it.price_amount) || 0) > cap) return err_('That item is over the coupon\'s cap.');
          itemId = it.id; itemName = it.item_name; categoryId = it.category_id;
        }
      } else value = Number(off.value) || 0;
      // the goodwill value that trips the approval threshold: % for percent, money otherwise (an item's price or cap)
      var worth = kind === 'item' ? (itemId ? (Number((JDB.byId(TB.ITEM, itemId) || {}).price_amount) || 0) : cap) : value;
      var needPin = (kind === 'percent' ? worth > (cfgN_('coupon_approval_percent') || 0) : worth > (cfgN_('coupon_approval_amount') || 0)), who = '';
      if (needPin) { var a = approveBy_(me, d.pin, 'a high-value coupon', 'approvals.coupon'); if (a.bad) return a.bad; who = a.by; }
      var c = JDB.insert(TB.COUPON, {
        guest_id: guestId, offer_key: off.offer_key, offer_type: off.offer_type, kind: kind, item_id: itemId, item_name: itemName, category_id: categoryId,
        value: kind === 'item' ? 0 : value, value_amount: kind === 'item' ? cap : 0, code: couponCode_(), reason: reason, status: 'open',
        issued_at: now, issued_by: me.u, issued_bill_id: Number(d.bill_id) || 0, expires_at: addDays_(today_(), days)
      });
      bump_('coupons', 'guests');
      addLog_(me.u, 'coupon.issue', c.code + ' · ' + off.label + ' · ' + g.guest_name + ' [g:' + guestId + '] · ' + reason + (who && who !== me.u ? ' · approved by ' + who : '') + ' [c:' + c.id + ']');
      return ok_({ message: 'Coupon issued: ' + off.label + '.', coupon: couponOut_(c), code: c.code, reason_list: COUPON_REASONS });
    });
  });
}
function voidCoupon(tok, id, reason, pin) {
  return api_(tok, null, null, function (me) {
    if (!hasCap_(me.role, 'coupons.issue') && !hasCap_(me.role, 'coupons.manage')) return err_('Access denied');
    id = Number(id);
    return withLock_(function () {
      var c = JDB.byId(TB.COUPON, id); if (!c) return err_('This coupon no longer exists.');
      if (couponState_(c) !== 'open') return err_('Only an unused coupon can be voided.');
      JDB.update(TB.COUPON, id, { status: 'void' });
      bump_('coupons', 'guests'); addLog_(me.u, 'coupon.void', (c.code || '#' + c.id) + ' · ' + str_(reason, 80) + ' [g:' + c.guest_id + '] [c:' + c.id + ']');
      return ok_({ message: 'Coupon voided.' });
    });
  });
}
// ---- coupon owns the bill's discount: one writer each way ----
// put the coupon's terms on the bill: item = a comp line, percent/fixed = the discount. coupon_id marks the bill.
function couponBill_(b, c, me, itemName, itemPrice) {
  var q = { payment_method: b.payment_method, discount_type: 'none', discount_value: 0, is_tax_exempt: b.is_tax_exempt, is_service_removed: b.is_service_removed };
  var lines = b.lines || [], f;
  if (c.kind === 'item') {
    lines = lines.concat([{ qty: 1, item_name: itemName, local_name: '', unit_price: Number(itemPrice) || 0, line_amount: 0, tax_group: 'standard', is_comp: 1, coupon_line: 1, share: '' }]);
    f = billFig_(mathOf_(lines, b.party_size, q)); f.lines = lines;
    f.discount_type = 'none'; f.discount_value = 0; f.discount_reason = ''; f.discount_approved_by = '';
  } else {
    var dt = c.kind === 'percent' ? 'percent' : 'fixed', dv = Number(c.value) || 0;
    q.discount_type = dt; q.discount_value = dv;
    f = billFig_(mathOf_(lines, b.party_size, q));
    f.discount_type = dt; f.discount_value = dv; f.discount_reason = 'Coupon ' + (c.code || c.id); f.discount_approved_by = me.u;
  }
  f.coupon_id = c.id;
  return f;
}
// take the coupon's terms back off the bill; the caller returns the coupon to open
function releaseCouponBill_(b, c) {
  var lines = (b.lines || []).filter(function (l) {
    if (!Number(l.is_comp)) return true;
    if (Number(l.coupon_line)) return false;
    return !(c && c.kind === 'item' && l.item_name === (c.substitute_item || c.item_name) && !Number(l.line_amount));
  });
  var q = { payment_method: b.payment_method, discount_type: 'none', discount_value: 0, is_tax_exempt: b.is_tax_exempt, is_service_removed: b.is_service_removed };
  var f = billFig_(mathOf_(lines, b.party_size, q));
  f.lines = lines; f.discount_type = 'none'; f.discount_value = 0; f.discount_reason = ''; f.discount_approved_by = ''; f.coupon_id = 0;
  return f;
}
// ---- redeem ----
// d = { bill_id, day, coupon_id? | code?, item_id?, pin? }
function redeemCoupon(tok, d) {
  d = d || {};
  return api_(tok, null, null, function (me) {
    if (!hasCap_(me.role, 'coupons.redeem')) return err_('Access denied');
    var billId = Number(d.bill_id) || 0, day = String(d.day || '');
    return withLock_(function () {
      if (!dayOpen_()) return needDay_(me.role);
      var b = JDB.byId(TB.BILL, billId, day); if (!b) return err_('This bill no longer exists.');
      if (!ownBillEdit_(me, b)) return err_('Access denied');
      if (b.status !== 'unpaid') return err_('Only an unpaid bill can use a coupon.');
      if (!b.guest_id) return err_('This bill has no saved guest to match a coupon to.');
      if (b.coupon_id) return err_('This bill already carries a coupon. Release it first.');
      // an exact code match only: a mistyped code must not quietly spend the guest's other coupon
      var c;
      if (d.coupon_id) c = JDB.byId(TB.COUPON, Number(d.coupon_id));
      else if (d.code) c = JDB.all(TB.COUPON).filter(function (x) { return String(x.code).toUpperCase() === String(d.code).trim().toUpperCase(); })[0];
      if (!c) return err_(d.code ? 'That coupon code was not found.' : 'Choose a coupon to apply.');
      if (c.guest_id !== b.guest_id) return err_('That coupon belongs to a different guest.');
      var st = couponState_(c);
      if (st === 'expired') return err_('This coupon expired on ' + fmtDate_(c.expires_at) + '.');
      if (st !== 'open') return err_('This coupon is already used or void.');
      var now = nowIso_(), itemName = '', itemPrice = 0;
      if (c.kind === 'item') {
        var it = null, pickId = Number(d.item_id) || 0;
        if (pickId) {
          it = JDB.byId(TB.ITEM, pickId);
          if (!it) return err_('That item is no longer on the menu.');
          if (c.item_id && pickId !== c.item_id) return err_('This coupon covers ' + c.item_name + ' only.');
          if (!c.item_id) {
            if (c.category_id && it.category_id !== c.category_id) { var catN = (JDB.byId(TB.CAT, c.category_id) || {}).category_name || ('section ' + c.category_id); return err_('That item is not in ' + catN + '.'); }
            if ((Number(c.value_amount) || 0) > 0 && (Number(it.price_amount) || 0) > Number(c.value_amount)) return err_('That item is over the coupon\'s cap of ' + fmtMoney_(Number(c.value_amount)) + '.');
          }
        } else if (c.item_id) {
          it = JDB.byId(TB.ITEM, c.item_id);
          if (!it) { if (!c.item_name) return err_('The item this coupon covered left the menu. Pick another from its section.'); it = { id: 0, item_name: c.item_name, price_amount: 0 }; }
        }
        if (!it && c.item_name) it = { id: 0, item_name: c.item_name, price_amount: 0 };
        if (!it) return err_('Choose the item this coupon covers.');
        itemName = it.item_name; itemPrice = Number(it.price_amount) || 0;
      }
      // % for percent, money otherwise: an item coupon trips the threshold on the item it actually covers
      var worth = offerValue_(c), needPin = (c.kind === 'percent' ? worth > (cfgN_('coupon_approval_percent') || 0) : (c.kind === 'item' ? itemPrice : worth) > (cfgN_('coupon_approval_amount') || 0)), apWho = '';
      if (needPin) { var ap = approveBy_(me, d.pin, 'redeeming a high-value coupon', 'approvals.coupon'); if (ap.bad) return ap.bad; apWho = ap.by; }
      JDB.update(TB.BILL, b.id, couponBill_(b, c, me, itemName, itemPrice), b.created);
      JDB.update(TB.COUPON, c.id, { status: 'redeemed', redeemed_at: now, redeemed_by: me.u, redeemed_bill_id: b.id, substitute_item: itemName }, c.created);
      bump_('coupons', 'bills', 'guests', 'floor');
      var desc = c.kind === 'item' ? itemName + ' (free)' : (c.kind === 'percent' ? c.value + '% off' : fmtNum_(c.value) + ' off');
      addLog_(me.u, 'coupon.redeem', (c.code || '#' + c.id) + ' · ' + desc + ' · ' + b.bill_no + ' [g:' + b.guest_id + ']' + (apWho && apWho !== me.u ? ' · approved by ' + apWho : '') + ' [b:' + b.id + '] [c:' + c.id + ']');
      return ok_({ message: 'Coupon applied: ' + desc + '.', coupon: couponOut_(JDB.byId(TB.COUPON, c.id)), bill: JDB.byId(TB.BILL, b.id, b.created) });
    });
  });
}
// ---- release ----
// take an applied coupon off an unpaid bill and open it again; the coupon's terms leave with it
function releaseCoupon(tok, id, day) {
  return api_(tok, 'bills', 'e', function (me) {
    return withLock_(function () {
      var b = JDB.byId(TB.BILL, id, day); if (!b) return err_('This bill no longer exists.');
      if (!ownBillEdit_(me, b)) return err_('Access denied');
      if (b.status !== 'unpaid') return err_('Only an unpaid bill can release a coupon.');
      if (!b.coupon_id) return err_('This bill has no coupon to release.');
      var c = JDB.byId(TB.COUPON, b.coupon_id);
      if (c) {
        var st = couponState_(c);
        if (st !== 'redeemed') return err_('The coupon on this bill can\'t be released (it is ' + st + ').');
        if (Number(c.redeemed_bill_id) !== b.id) return err_('The coupon on this bill points at another bill.');
      }
      JDB.update(TB.BILL, b.id, releaseCouponBill_(b, c), b.created);
      if (c) JDB.update(TB.COUPON, c.id, { status: 'open', redeemed_at: '', redeemed_by: '', redeemed_bill_id: 0, substitute_item: '' }, c.created);
      bump_('coupons', 'bills', 'guests', 'floor');
      addLog_(me.u, 'coupon.release', (c ? c.code : '#' + b.coupon_id) + ' · ' + b.bill_no + ' [g:' + b.guest_id + '] [b:' + b.id + ']' + (c ? ' [c:' + c.id + ']' : ''));
      return ok_({ message: 'Coupon released. It is open for the guest again.', bill: JDB.byId(TB.BILL, b.id, b.created) });
    });
  });
}
// ---- reads ----
// every read derives the status through couponState_ instead of writing an expiry sweep
function getGuestCoupons(tok, id) {
  return api_(tok, null, null, function (me) {
    if (!hasCap_(me.role, 'coupons.issue') && !hasCap_(me.role, 'coupons.redeem') && !hasPerm_(me.role, 'guests', 'v')) return err_('Access denied');
    id = Number(id);
    var g = JDB.byId(TB.GUEST, id); if (!g) return err_('This guest no longer exists.');
    var out = JDB.all(TB.COUPON).filter(function (c) { return c.guest_id === id; }).map(couponOut_);
    out.sort(function (a, b) { return String(b.issued_at) < String(a.issued_at) ? 1 : -1; });
    return ok_({ data: out, open: out.filter(function (c) { return c.status === 'open'; }).length });
  });
}
function getCoupons(tok, from, to) {
  return api_(tok, null, null, function (me) {
    if (!hasCap_(me.role, 'coupons.report') && !hasCap_(me.role, 'coupons.manage')) return err_('Access denied');
    var a = from ? day_(from) : '', z = to ? day_(to) : '';
    var all = JDB.all(TB.COUPON);
    if (a || z) all = all.filter(function (c) { var d = day_(c.issued_at); return (!a || d >= a) && (!z || d <= z); });
    all.sort(function (x, y) { return String(y.issued_at) < String(x.issued_at) ? 1 : -1; });
    var gs = JDB.map(TB.GUEST);
    return ok_({ data: all.map(function (c) { var o = couponOut_(c); o.guest_name = (gs[c.guest_id] || {}).guest_name || ''; return o; }) });
  });
}
// issued / redeemed / expired + redemption rate, split by offer type and reason; plus did-the-guest-come-back
function getCouponReport(tok, from, to) {
  return api_(tok, null, null, function (me) {
    if (!hasCap_(me.role, 'coupons.report')) return err_('Access denied');
    var a = from ? day_(from) : '', z = to ? day_(to) : '', t = today_();
    var all = JDB.all(TB.COUPON);
    if (a || z) all = all.filter(function (c) { var d = day_(c.issued_at); return (!a || d >= a) && (!z || d <= z); });
    var lastAct = {};
    JDB.all(TB.BILL).forEach(function (b) { var at = String(b.paid_at || b.created); if (b.guest_id && at > (lastAct[b.guest_id] || '')) lastAct[b.guest_id] = at; });
    var byType = {}, byReason = {}, byIssuer = {}, byRedeemer = {}, byOffer = {}, issued = 0, redeemed = 0, expired = 0, cameBack = 0;
    // a deleted offer keeps its key as the label: issued coupons still point at it
    var offerLabel = {}; offersAll_().forEach(function (o) { offerLabel[o.offer_key] = o.label; });
    var tally = function (map, who, wasRedeemed) { var k = who || 'unknown', o = map[k] || (map[k] = { issued: 0, redeemed: 0 }); o.issued++; if (wasRedeemed) o.redeemed++; };
    all.forEach(function (c) {
      var st = couponState_(c, t), isR = st === 'redeemed';
      issued++;
      if (isR) redeemed++; else if (st === 'expired') expired++;
      var ty = byType[c.offer_type || 'return'] || (byType[c.offer_type || 'return'] = { issued: 0, redeemed: 0 });
      ty.issued++; if (isR) ty.redeemed++;
      var rz = byReason[c.reason || 'other'] || (byReason[c.reason || 'other'] = { issued: 0, redeemed: 0 });
      rz.issued++; if (isR) rz.redeemed++;
      // per catalog offer: which milestone actually earns a return, and which just sits unused
      var okey = c.offer_key || 'other', of = byOffer[okey] || (byOffer[okey] = { label: offerLabel[okey] || okey, offer_type: c.offer_type || 'return', issued: 0, redeemed: 0, expired: 0 });
      of.issued++; if (isR) of.redeemed++; else if (st === 'expired') of.expired++;
      // who issued it (system = auto welcome/milestone) and who redeemed it — lets managers review staff activity
      tally(byIssuer, c.issued_by || 'system', isR);
      if (isR) tally(byRedeemer, c.redeemed_by, true);
      // did the guest come back at all (any bill after this one was issued)?
      if (isR || (c.guest_id && lastAct[c.guest_id] > String(c.issued_at))) cameBack++;
    });
    var rate = issued ? Math.round(redeemed / issued * 100) : 0, ret = issued ? Math.round(cameBack / issued * 100) : 0;
    return ok_({ issued: issued, redeemed: redeemed, expired: expired, rate: rate, came_back: cameBack, return_rate: ret, by_type: byType, by_reason: byReason, by_issuer: byIssuer, by_redeemer: byRedeemer, by_offer: byOffer });
  });
}
// a known guest's paid visit earns the default welcome offer, with no staff action, once per guest ever.
// any earlier non-voided welcome coupon blocks another; a void frees it again. other open coupons do not block it
function welcomeCoupon_(me, b) {
  if (cfg_('coupon_auto_issue') !== '1') return null;
  if (!b.guest_id) return null;
  var g = JDB.byId(TB.GUEST, b.guest_id);
  if (!g || g.is_erased) return null;
  // once per guest ever: any welcome coupon already issued (open, redeemed or expired) blocks another; only a void frees it again
  if (JDB.all(TB.COUPON).some(function (c) { return c.guest_id === b.guest_id && c.reason === 'welcome' && c.status !== 'void'; })) return null;
  var key = cfg_('coupon_welcome_offer'); if (!key) return null;
  var off = offersAll_().filter(function (x) { return x.offer_key === key; })[0]; if (!off || !Number(off.is_active)) return null;
  var days = off.expires_days || (cfgN_('coupon_expiry_days') || 60);
  var c = JDB.insert(TB.COUPON, {
    guest_id: b.guest_id, offer_key: off.offer_key, offer_type: 'welcome', kind: off.kind, item_id: 0, item_name: '', category_id: off.category_id || 0,
    value: off.kind === 'item' ? 0 : (Number(off.value) || 0), value_amount: off.kind === 'item' ? (Number(off.value_amount) || 0) : 0,
    code: couponCode_(), reason: 'welcome', status: 'open', issued_at: nowIso_(), issued_by: 'system', issued_bill_id: b.id, expires_at: addDays_(today_(), days)
  });
  bump_('coupons', 'guests');
  addLog_('system', 'coupon.welcome', c.code + ' · ' + off.label + ' · ' + g.guest_name + ' [g:' + b.guest_id + '] [c:' + c.id + ']');
  return c;
}
// a visit-milestone offer (offer_type 'visit') is earned once the guest's paid-visit count reaches its visit_count.
// issued once per guest per offer; other open coupons do not block it
function milestoneCoupon_(b) {
  if (cfg_('coupon_auto_issue') !== '1') return null;
  if (!b || !b.guest_id) return null;
  var g = JDB.byId(TB.GUEST, b.guest_id);
  if (!g || g.is_erased) return null;
  var n = Number(g.visit_count) || 0; if (n < 1) return null;
  var offers = offersAll_().filter(function (o) { return Number(o.is_active) && o.offer_type === 'visit' && (Number(o.visit_count) || 0) >= 1 && (Number(o.visit_count) || 0) <= n; })
    .sort(function (a, z) { return (Number(a.visit_count) || 0) - (Number(z.visit_count) || 0) || (a.sort_order || 0) - (z.sort_order || 0); });
  if (!offers.length) return null;
  var mine = JDB.all(TB.COUPON).filter(function (c) { return c.guest_id === b.guest_id; }), have = {};
  mine.forEach(function (c) { if (c.offer_key) have[c.offer_key] = 1; });
  var off = null;
  for (var i = 0; i < offers.length; i++) if (!have[offers[i].offer_key]) { off = offers[i]; break; }
  if (!off) return null;
  var days = off.expires_days || (cfgN_('coupon_expiry_days') || 60);
  var c = JDB.insert(TB.COUPON, {
    guest_id: b.guest_id, offer_key: off.offer_key, offer_type: 'visit', kind: off.kind, item_id: 0, item_name: '', category_id: off.category_id || 0,
    value: off.kind === 'item' ? 0 : (Number(off.value) || 0), value_amount: off.kind === 'item' ? (Number(off.value_amount) || 0) : 0,
    code: couponCode_(), reason: 'loyalty', status: 'open', issued_at: nowIso_(), issued_by: 'system', issued_bill_id: b.id, expires_at: addDays_(today_(), days)
  });
  bump_('coupons', 'guests');
  addLog_('system', 'coupon.milestone', c.code + ' · ' + off.label + ' · ' + g.guest_name + ' [g:' + b.guest_id + '] · visit ' + n + ' [c:' + c.id + ']');
  return c;
}
function tableStats_(id) {
  var t = today_(), from = addDays_(t, -31), orders = JDB.all(TB.ORD, from).filter(function (o) { return tablesOf_(o).indexOf(id) !== -1 && o.status !== 'cancelled'; }), ids = {}, covers = 0, turn = 0, n = 0, sales = 0;
  orders.forEach(function (o) { ids[o.id] = 1; if (o.business_date === t) covers += coversOf_(o); if (o.paid_at) { turn += (Date.parse(o.paid_at) - Date.parse(o.opened_at)) / 60000; n++; } });
  JDB.all(TB.BILL, addDays_(t, -2)).forEach(function (b) { if (ids[b.order_id] && b.status === 'paid' && b.business_date === t) sales = round_(sales + net_(b)); });
  var next = resWindow_().filter(function (r) { return r.status === 'booked' && r.start_at >= nowIso_() && tablesOf_(r).indexOf(id) !== -1; }).sort(function (a, b) { return a.start_at < b.start_at ? -1 : 1; })[0];
  return { covers_today: covers, sales_today: sales, avg_turn: n ? Math.round(turn / n) : 0, next_booking: next ? next.start_at : '' };
}
function getTable360(tok, id) {
  return api_(tok, 'tables', 'v', function () {
    id = Number(id); var x = JDB.byId(TB.TBL, id); if (!x) return err_('This table no longer exists.');
    var from = yearAgo_(), mine = function (r) { return tablesOf_(r).indexOf(id) !== -1; }, o = tableOut_(x); o.created = x.created;
    return ok_({ record: o, stats: tableStats_(id), counts: { res: JDB.all(TB.RES, from).filter(mine).length, orders: JDB.all(TB.ORD, from).filter(mine).length } });
  });
}
function getTableReservations(tok, id) { return api_(tok, 'tables', 'v', function (me) { id = Number(id); var t = JDB.map(TB.TBL), ph = seePhones_(me); return ok_({ data: JDB.all(TB.RES, yearAgo_()).filter(function (r) { return tablesOf_(r).indexOf(id) !== -1; }).map(function (r) { return noPhone_(resOut_(r, t), ph); }).reverse() }); }); }
function getTableOrders(tok, id) { return api_(tok, 'tables', 'v', function () { id = Number(id); return ok_({ data: JDB.all(TB.ORD, yearAgo_()).filter(function (o) { return tablesOf_(o).indexOf(id) !== -1; }).map(ordOut_).reverse() }); }); }
function itemLines_(id, from) { return JDB.all(TB.LINE, from).filter(function (l) { return l.menu_item_id === id && l.status === 'sent'; }); }
function getItem360(tok, id) {
  return api_(tok, 'menu', 'v', function (me) {
    id = Number(id); var i = menuAll_().items.filter(function (x) { return x.id === id; })[0]; if (!i) return err_('This item no longer exists.');
    var t = today_(), from = addDays_(t, -31), lines = itemLines_(id, from), sold = 0, today = 0, sales = 0, tk = {}, sec = 0, n = 0;
    lines.forEach(function (l) { sold += l.qty; sales = round_(sales + l.line_amount); if (l.business_date === t) today += l.qty; if (l.ticket_id) tk[l.ticket_id] = 1; });
    JDB.all(TB.TIX, from).forEach(function (k) { if (tk[k.id] && k.prep_seconds) { sec += k.prep_seconds; n++; } });
    return ok_({ record: i, stats: { sold_today: today, sold_30: sold, sales_30: seeSales_(me) ? sales : null, avg_prep: n ? Math.round(sec / n / 60) : 0 } });
  });
}
function getItemSales(tok, id) {
  return api_(tok, 'menu', 'v', function (me) {
    if (!seeSales_(me)) return err_('Access denied'); id = Number(id); var from = addDays_(today_(), -31), ord = JDB.map(TB.ORD, from);
    return ok_({ data: itemLines_(id, from).map(function (l) { return { id: l.id, business_date: l.business_date, order_no: (ord[l.order_id] || {}).order_no || '', qty: l.qty, line_amount: l.line_amount }; }).reverse() });
  });
}

// ============== Reservations ==============
var RES_SOURCES = ['phone', 'in_person', 'whatsapp', 'walk_in', 'calendar', 'website'];
var PUBLIC_RES_MAX = 15, PUBLIC_RES_DEPOSIT = 6;
// the staff floor plan lives in Dining_Tables.pos_x/pos_y on a 1000 x 620 canvas. Public bookings may push
// touching tables together, so the same geometry decides which tables can be joined for a large party.
var PUBLIC_PLAN_W = 1000, PUBLIC_PLAN_H = 620, PUBLIC_PLAN_TILE_W = 104, PUBLIC_PLAN_TILE_H = 92;
var PUBLIC_PLAN_JOIN_GAP = 26, PUBLIC_PLAN_JOIN_MAX = 5;
var turnOf_ = function (party) { return cfgN_(party <= 2 ? 'turn_minutes_2' : party <= 4 ? 'turn_minutes_4' : 'turn_minutes_large'); };
var hm_ = function (t) { var p = String(t).split(':'); return Number(p[0]) * 60 + Number(p[1]); };
var hmStr_ = function (m) { m = ((m % 1440) + 1440) % 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); };
var slotWord_ = function (t) { if (cfg_('time_format') === '24h') return t; var m = hm_(t), h = Math.floor(m / 60); return (h % 12 || 12) + ':' + ('0' + m % 60).slice(-2) + (h < 12 ? ' AM' : ' PM'); };
// open / close in minutes; a close earlier than the open means after midnight
var hours_ = function () { var o = hm_(cfg_('open_time')), c = hm_(cfg_('close_time')); return { o: o, c: c <= o ? c + 1440 : c }; };
// a slot past midnight belongs to the service day but happens on the next calendar day
var startOf_ = function (date, slot) { var h = hours_(), past = h.c > 1440 && hm_(slot) < h.o; return wallToIso_(past ? addDays_(date, 1) : date, slot); };
// times a guest can still book: today's list starts now
var slotsFrom_ = function (date, party) { var l = slotList_(party); return date !== today_() ? l : l.filter(function (x) { return Date.parse(startOf_(date, x)) >= Date.now() - 60000; }); };
function slotList_(party) { var h = hours_(), step = Math.max(5, cfgN_('slot_minutes')), turn = turnOf_(party), out = []; for (var t = h.o; t + turn <= h.c; t += step) out.push(hmStr_(t)); return out; }
// a and b need the table at the same time, gap included
var conflict_ = function (a, b) { var gap = cfgN_('table_buffer_minutes') * 60000, as = Date.parse(a.start_at), ae = Date.parse(a.end_at), bs = Date.parse(b.start_at), be = Date.parse(b.end_at); return as < be + gap && bs < ae + gap; };
var holders_ = function (exceptId) { var from = addDays_(today_(), -1); return resWindow_().filter(function (r) { return (r.status === 'booked' || r.status === 'seated') && r.reservation_date >= from && r.id !== exceptId; }); };
// tables that fit this window, best fit first; busy ones come back with what is in the way
function freeTables_(w, party, exceptId) {
  var hold = holders_(exceptId), out = [];
  tablesActive_().forEach(function (t) {
    var clash = hold.filter(function (r) { return tablesOf_(r).indexOf(t.id) !== -1 && conflict_(w, r); })[0];
    out.push({
      id: t.id, table_no: t.table_no, table_label: t.table_label, seats: t.seats, area: t.area,
      sort_order: t.sort_order || 0, pos_x: t.pos_x === '' || t.pos_x == null ? '' : Number(t.pos_x), pos_y: t.pos_y === '' || t.pos_y == null ? '' : Number(t.pos_y),
      free: !clash, fits: t.seats >= party, until: clash ? clash.end_at : ''
    });
  });
  return out.sort(function (a, b) { return (b.free - a.free) || (b.fits - a.fits) || (a.seats - b.seats) || a.id - b.id; });
}
// the plan position of a table, or null when it has never been placed
var pubPlanPos_ = function (t) {
  var x = t && t.pos_x, y = t && t.pos_y;
  if (x === '' || x == null || y === '' || y == null) return null;
  x = Number(x); y = Number(y);
  return isFinite(x) && isFinite(y) ? { x: x, y: y } : null;
};
// the grid the floor plan draws for tables nobody has placed yet. must match planAuto in JavaScript.html:
// margin 24, cells a gap apart (26 first, then tighter), skipping cells a placed table already covers
var pubPlanAuto_ = function (list) {
  var m = 24, used = [], open = [], i;
  list.forEach(function (t) { var p = pubPlanPos_(t); if (p) used.push(p); else open.push(t); });
  var build = function (gap) {
    var cw = PUBLIC_PLAN_TILE_W + gap, ch = PUBLIC_PLAN_TILE_H + gap, cells = [], x, y;
    for (y = m; y + PUBLIC_PLAN_TILE_H <= PUBLIC_PLAN_H - m; y += ch)
      for (x = m; x + PUBLIC_PLAN_TILE_W <= PUBLIC_PLAN_W - m; x += cw)
        if (!used.some(function (p) { return Math.abs(p.x - x) < PUBLIC_PLAN_TILE_W * 0.75 && Math.abs(p.y - y) < PUBLIC_PLAN_TILE_H * 0.75; })) cells.push({ x: x, y: y });
    return cells;
  };
  var gaps = [PUBLIC_PLAN_JOIN_GAP, 16, 4], cells = [];
  for (i = 0; i < gaps.length; i++) { cells = build(gaps[i]); if (cells.length >= open.length) break; }
  var out = {};
  open.forEach(function (t, n) { out[t.id] = cells[n] || { x: m + (n % 6) * (PUBLIC_PLAN_TILE_W + 4), y: PUBLIC_PLAN_H - PUBLIC_PLAN_TILE_H - m }; });
  return out;
};
// where every active table sits on its floor: saved positions first, the drawn grid for the rest
var pubPlanMap_ = function () {
  if (_m.pubPlan) return _m.pubPlan;
  var areas = {}, out = {};
  tablesActive_().forEach(function (t) { (areas[t.area] = areas[t.area] || []).push(t); });
  Object.keys(areas).forEach(function (area) {
    var list = areas[area], auto = pubPlanAuto_(list);
    list.forEach(function (t) { var p = pubPlanPos_(t) || auto[t.id]; if (p) out[t.id] = p; });
  });
  return (_m.pubPlan = out);
};
// touching on the plan means the two tables can be pushed together. a gap or a diagonal corner does not count
var pubPlanNear_ = function (a, b, pos) {
  if (String(a.area) !== String(b.area)) return false;
  var map = pos || pubPlanMap_(), A = map[a.id], B = map[b.id];
  if (!A || !B) return false;
  var gapX = Math.max(0, Math.max(A.x, B.x) - Math.min(A.x + PUBLIC_PLAN_TILE_W, B.x + PUBLIC_PLAN_TILE_W));
  var gapY = Math.max(0, Math.max(A.y, B.y) - Math.min(A.y + PUBLIC_PLAN_TILE_H, B.y + PUBLIC_PLAN_TILE_H));
  var ovX = Math.min(A.x + PUBLIC_PLAN_TILE_W, B.x + PUBLIC_PLAN_TILE_W) - Math.max(A.x, B.x);
  var ovY = Math.min(A.y + PUBLIC_PLAN_TILE_H, B.y + PUBLIC_PLAN_TILE_H) - Math.max(A.y, B.y);
  return (gapX <= PUBLIC_PLAN_JOIN_GAP && ovY >= PUBLIC_PLAN_TILE_H * 0.35) || (gapY <= PUBLIC_PLAN_JOIN_GAP && ovX >= PUBLIC_PLAN_TILE_W * 0.35);
};
var pubPlanSpread_ = function (set, pos) {
  var map = pos || pubPlanMap_(), sum = 0, i, j, A, B;
  for (i = 0; i < set.length; i++) for (j = i + 1; j < set.length; j++) {
    A = map[set[i].id]; B = map[set[j].id];
    if (A && B) sum += Math.abs(A.x - B.x) + Math.abs(A.y - B.y);
  }
  return sum;
};
// the best way to seat a party: one table if one fits, otherwise the smallest group of touching tables.
// fewest tables first, then the least wasted seats, then the tightest group. Returns table objects or null.
// opt.except ignores one booking (an edit); opt.busy marks tables an open order already holds (seat now)
function pubSeatSet_(w, party, opt) {
  opt = opt || {};
  var except = Number(opt.except) || 0, busy = opt.busy || null, maxK = Math.min(PUBLIC_PLAN_JOIN_MAX, Number(opt.max) || PUBLIC_PLAN_JOIN_MAX);
  var free = freeTables_(w, 1, except).filter(function (t) { return t.free && !(busy && busy[t.id]); }), areas = {}, single = null;
  free.forEach(function (t) { (areas[t.area] = areas[t.area] || []).push(t); });
  Object.keys(areas).forEach(function (area) {
    areas[area].forEach(function (t) {
      if (t.seats < party) return;
      if (!single || t.seats < single.seats || (t.seats === single.seats && ((t.sort_order || 0) < (single.sort_order || 0) || ((t.sort_order || 0) === (single.sort_order || 0) && t.id < single.id)))) single = t;
    });
  });
  if (single) return [single];
  var best = null;
  Object.keys(areas).forEach(function (area) {
    var list = areas[area].slice().sort(function (a, b) { return (b.seats - a.seats) || ((a.sort_order || 0) - (b.sort_order || 0)) || (a.id - b.id); });
    var cap = Math.min(maxK, list.length), suffix = [], pre = [], sum = 0, i;
    for (i = list.length - 1; i >= 0; i--) { sum += list[i].seats; suffix[i] = sum; }
    sum = 0; for (i = 0; i < list.length; i++) { sum += list[i].seats; pre[i] = sum; }
    for (var k = 2; k <= cap; k++) {
      if (pre[k - 1] < party) continue;   // even the k biggest free tables can't seat the party
      var found = null;
      (function walk(start, set, seats) {
        if (set.length === k) {
          if (seats < party) return;
          var spread = pubPlanSpread_(set);
          if (!found || seats < found.seats || (seats === found.seats && spread < found.spread)) found = { set: set.slice(), seats: seats, spread: spread };
          return;
        }
        var need = k - set.length;
        for (var i2 = start; i2 <= list.length - need; i2++) {
          var t = list[i2];
          if (seats + suffix[i2] < party) break;   // sorted by seats: every later table adds less
          if (set.length && !set.some(function (x) { return pubPlanNear_(x, t); })) continue;
          set.push(t); walk(i2 + 1, set, seats + t.seats); set.pop();
        }
      })(0, [], 0);
      if (found) {
        if (!best || k < best.set.length || (k === best.set.length && (found.seats < best.seats || (found.seats === best.seats && found.spread < best.spread)))) best = found;
        break;
      }
    }
  });
  return best ? best.set : null;
}
var windowOf_ = function (date, slot, dur) { var s = startOf_(date, slot); return { start_at: s, end_at: new Date(Date.parse(s) + dur * 60000).toISOString() }; };
function getFreeTables(tok, q) {
  return api_(tok, null, null, function (me) {
    if (!hasPerm_(me.role, 'reservations', 'v') && !hasPerm_(me.role, 'floor', 'v')) return err_('Access denied');
    q = q || {}; var party = Math.max(1, parseInt(q.party, 10) || 1), date = day_(q.date || today_()), dur = Math.max(15, parseInt(q.duration, 10) || turnOf_(party)), o = { slots: slotsFrom_(date, party), turn: turnOf_(party), tables: [], waiters: waiters_() };
    if (q.now) {
      var st = new Date(), busy = {}; JDB.all(TB.ORD, activeFrom_()).forEach(function (x) { if (onTable_(x)) tablesOf_(x).forEach(function (i) { busy[i] = 1; }); });
      o.tables = freeTables_({ start_at: st.toISOString(), end_at: new Date(st.getTime() + dur * 60000).toISOString() }, party, Number(q.except) || 0).map(function (t) { t.soon = !t.free; t.free = !busy[t.id]; return t; }).sort(function (a, b) { return (b.free - a.free) || (b.fits - a.fits) || (a.seats - b.seats) || a.id - b.id; });
    }
    else if (q.slot) o.tables = freeTables_(windowOf_(date, str_(q.slot, 5), dur), party, Number(q.except) || 0);
    return ok_(o);
  });
}
// staff: let the app pick the tables for a party, using the same best-fit rules the public page books by
function suggestTable(tok, q) {
  return api_(tok, null, null, function (me) {
    if (!hasPerm_(me.role, 'reservations', 'v') && !hasPerm_(me.role, 'floor', 'v')) return err_('Access denied');
    q = q || {};
    var party = Math.max(1, parseInt(q.party, 10) || 1), date = day_(q.date || today_()), dur = Math.max(15, parseInt(q.duration_minutes, 10) || turnOf_(party)), w, busy = null;
    if (q.now) {
      var st = new Date(); w = { start_at: st.toISOString(), end_at: new Date(st.getTime() + dur * 60000).toISOString() };
      busy = {}; JDB.all(TB.ORD, activeFrom_()).forEach(function (x) { if (onTable_(x)) tablesOf_(x).forEach(function (i) { busy[i] = 1; }); });
    }
    else {
      var slot = str_(q.slot_time, 5);
      if (!/^\d{2}:\d{2}$/.test(slot)) return err_('Pick a time first.');
      w = windowOf_(date, slot, dur);
    }
    var set = pubSeatSet_(w, party, { except: Number(q.except) || 0, busy: busy });
    if (!set) return err_('No free table or joinable group seats ' + party + (q.now ? ' right now.' : ' at that time.'));
    var seats = set.reduce(function (a, t) { return a + t.seats; }, 0);
    return ok_({
      message: set.map(function (t) { return t.table_label; }).join(' + ') + ' selected · ' + seats + ' seats.',
      table_id: set[0].id, joined_table_ids: set.slice(1).map(function (t) { return t.id; }),
      tables: set.map(function (t) { return { id: t.id, table_label: t.table_label, seats: t.seats, area: t.area }; })
    });
  });
}
// who can be handed a table
var isWaiter_ = function (u) { var r = uix_()[u]; return !!r && r[0] === 'Waiter'; };
var waiters_ = function () { var ix = uix_(); return Object.keys(ix).filter(function (n) { return ix[n][0] === 'Waiter' && ix[n][1] === 'Active'; }).sort(); };
// the host types a phone: who is this?
function lookupGuest(tok, phone) {
  return api_(tok, null, null, function (me) {
    if (!hasPerm_(me.role, 'reservations', 'v') && !hasPerm_(me.role, 'floor', 'v')) return err_('Access denied');
    var e = phoneE164_(phone, cfg_('dial_code')), g = e ? JDB.all(TB.GUEST).filter(function (x) { return x.phone_e164 === e; })[0] : null;
    return ok_({ guest: g ? { id: g.id, guest_name: g.guest_name, phone_e164: g.phone_e164, visit_count: g.visit_count || 0, no_show_count: g.no_show_count || 0, notes: g.notes || '', tags: g.tags || '' } : null });
  });
}
// the public page identifies a guest by email first, then first + last name, then phone
var guestNameKey_ = function (v) {
  var p = String(v || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!p.length) return '';
  // a one-word name is its own key, so "Cher" never matches "Cher Cher"
  return p.length === 1 ? '\u0001' + p[0] : p[0] + '\u0000' + p[p.length - 1];
};
// inside the caller's lock. a guest picked in staff still wins, unless the phone typed belongs to someone else,
// or the email does when no phone was typed (the POS identifies guests by email)
function guestFor_(d, by) {
  var name = str_(d.guest_name, 100) || 'Walk-in guest', phone = phoneE164_(d.phone, cfg_('dial_code')), email = String(d.email || '').trim().toLowerCase(), all = JDB.all(TB.GUEST);
  var live = all.filter(function (g) { return !g.is_erased; }), key = guestNameKey_(name);
  var emailHit = email ? live.filter(function (g) { return String(g.email || '').trim().toLowerCase() === email; })[0] : null;
  var nameHit = key ? live.filter(function (g) { return guestNameKey_(g.guest_name) === key; })[0] : null;
  var phoneHit = phone ? live.filter(function (g) { return g.phone_e164 === phone; })[0] : null;
  var hit = emailHit || nameHit || phoneHit;
  // a guest picked from the list wins, unless the phone typed after belongs to someone else
  var pick = Number(d.guest_id) ? live.filter(function (g) { return g.id === Number(d.guest_id); })[0] : null;
  var emailClash = !!(pick && !phone && email && emailHit && emailHit.id !== pick.id);
  if (pick && (!phone || pick.phone_e164 === phone) && !emailClash) {
    if (email && !String(pick.email || '').trim()) { bump_('guests'); return JDB.update(TB.GUEST, pick.id, { email: email }); }
    return pick;
  }
  if (pick && phone && !pick.phone_e164 && !phoneHit) { bump_('guests'); return JDB.update(TB.GUEST, pick.id, { phone_e164: phone, email: email || pick.email || '' }); }
  if (pick && phone && pick.phone_e164 !== phone && phoneHit) hit = phoneHit;
  if (hit) {
    var patch = {};
    if (email && !String(hit.email || '').trim()) patch.email = email;
    if (phone && !hit.phone_e164) patch.phone_e164 = phone;
    if (Object.keys(patch).length) { bump_('guests'); return JDB.update(TB.GUEST, hit.id, patch); }
    return hit;
  }
  var rec = JDB.insert(TB.GUEST, { guest_name: name, phone_e164: phone, email: email, tags: '', notes: '', visit_count: 0, no_show_count: 0, total_spent_amount: 0, last_visit_at: '', is_erased: 0, created_by: by });
  bump_('guests'); return rec;
}
// every check a booking must pass, in the order a person would fix them; the same rules on add and edit
function resCheck_(d, exceptId) {
  var party = parseInt(d.party_size, 10), date = day_(d.reservation_date), slot = str_(d.slot_time, 5), dur = Math.max(15, parseInt(d.duration_minutes, 10) || turnOf_(party)), t = today_(), ids = [Number(d.table_id)].concat([].concat(d.joined_table_ids || []).map(Number));
  if (!str_(d.guest_name, 100)) return { bad: err_('Enter the guest\'s name.') };
  if (str_(d.phone, 24) && !phoneE164_(d.phone, cfg_('dial_code'))) return { bad: err_('Check the phone number. Include the country code if it\'s from abroad.') };
  if (str_(d.email, 120) && !EMAIL_RX.test(str_(d.email, 120).toLowerCase())) return { bad: err_('Enter a valid email address.') };
  if (!(party >= 1)) return { bad: err_('Party size must be at least 1.') };
  if (!/^\d{2}:\d{2}$/.test(slot)) return { bad: err_('Choose a time.') };
  if (!ids[0]) return { bad: err_('Choose a table.') };
  var w = windowOf_(date, slot, dur), h = hours_(), m = hm_(slot), mm = m < h.o ? m + 1440 : m;
  if (Date.parse(w.start_at) < Date.now() - 60000) return { bad: err_('That time has passed.') };
  if (date > addDays_(t, cfgN_('max_days_ahead'))) return { bad: err_('Bookings open ' + cfgN_('max_days_ahead') + ' days ahead.') };
  if (mm < h.o || mm + dur > h.c + 60) return { bad: err_('We\'re closed at that time.') };
  var tb = JDB.map(TB.TBL), set = ids.map(function (i) { return tb[i]; });
  if (set.some(function (x) { return !x || !Number(x.is_active); })) return { bad: err_('That table is no longer available.') };
  var seats = set.reduce(function (a, x) { return a + x.seats; }, 0);
  if (party > seats) return { bad: { success: false, message: set[0].table_label + ' seats ' + seats + '. Join a table or pick a bigger one.', help: { steps: ['Press **Join tables** in the form', 'Or pick a bigger table'], acts: [] } } };
  var hold = holders_(exceptId), clash = null;
  ids.some(function (i) { clash = hold.filter(function (r) { return tablesOf_(r).indexOf(i) !== -1 && conflict_(w, r); })[0]; if (clash) { clash._t = tb[i]; return true; } });
  if (clash) {
    var free = new Date(Date.parse(clash.end_at) + cfgN_('table_buffer_minutes') * 60000);
    return { bad: { success: false, message: clash._t.table_label + ' is booked until ' + fmtTime_(clash.end_at) + '. Free from ' + fmtTime_(free) + '.', help: { steps: ['Pick one of the free tables in the form', 'Or choose a later time'], acts: [] } } };
  }
  return { party: party, date: date, slot: slot, dur: dur, w: w, ids: ids, set: set };
}
// one booking saved: the form and Google Calendar both come through here, so the rules can't differ. inside the caller's lock
function resPut_(d, id, by) {
  var old = id ? JDB.byId(TB.RES, id, d.created) : null;
  if (id && !old) return err_('This booking no longer exists.');
  if (old && old.status !== 'booked') return err_('Only a booking that is still Reserved can be changed.');
  var c = resCheck_(d, id); if (c.bad) return c.bad;
  var g = guestFor_(d, by), f = { source: pick_(d.source, RES_SOURCES), guest_id: g.id, guest_name: str_(d.guest_name, 100), phone_e164: phoneE164_(d.phone, cfg_('dial_code')) || (Number(d.guest_id) === g.id ? g.phone_e164 || '' : ''), party_size: c.party, reservation_date: c.date, slot_time: c.slot, start_at: c.w.start_at, end_at: c.w.end_at, duration_minutes: c.dur, table_id: c.ids[0], joined_table_ids: c.ids.slice(1), note: str_(d.note, 255) }, rec;
  if (id) { f.updated_by = by; rec = JDB.update(TB.RES, id, f, d.created); }
  else { f.reservation_no = seqNext_('RES', today_().slice(0, 4), 4); f.status = 'booked'; f.confirm_status = 'pending'; f.seated_at = ''; f.completed_at = ''; f.closed_reason = ''; f.order_id = null; f.created_by = by; rec = JDB.insert(TB.RES, f); }
  bump_('res', 'floor'); addLog_(by, id ? 'reservation.update' : 'reservation.book', rec.reservation_no + ' · ' + f.guest_name + ' · party ' + c.party + ' [r:' + rec.id + '] [g:' + g.id + ']');
  return ok_({ message: c.set[0].table_label + ' reserved for ' + f.guest_name + ' at ' + slotWord_(c.slot) + '.', warn: f.phone_e164 ? '' : 'Add a phone so you can reach them.', id: rec.id, reservation_no: rec.reservation_no, reservation_date: f.reservation_date, slot_time: f.slot_time, party_size: f.party_size, guest_name: f.guest_name, table_label: c.set[0].table_label });
}
function saveReservation(tok, d) {
  d = d || {}; var id = Number(d.id) || 0;
  return api_(tok, 'reservations', id ? 'e' : 'a', function (me) { return withLock_(function () { return resPut_(d, id, me.u); }); });
}

function pubNote_(d) {
  var parts = [];
  var occ = str_(d.occasion, 80), req = str_(d.requests, 120);
  if ((parseInt(d.party_size, 10) || 0) >= PUBLIC_RES_DEPOSIT) parts.push('[Deposit] simulated (card captured client-side)');   // first, so the 255-char cut can never eat it
  if (occ) parts.push('[Occasion] ' + occ);
  if (req) parts.push('[Requests] ' + req);
  return parts.join(' ').slice(0, 255);
}
function pubLimit_(key, max, sec) {
  var n = Number(CACHE_.get(key)) || 0;
  if (n >= max) return err_('Too many booking attempts right now. Please try again in a few minutes or call us.');
  CACHE_.put(key, String(n + 1), sec);
  return null;
}
// the public form sends first + last separately; collapse whitespace and keep one full name for the sheets
function pubNamePart_(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
function pubFullName_(first, last, fallback) {
  var a = pubNamePart_(first), b = pubNamePart_(last);
  return a ? a + (b ? ' ' + b : '') : pubNamePart_(fallback);
}
function publicGetAvailability(q) {
  try {
    q = q || {};
    var party = parseInt(q.party, 10), raw = String(q.date || ''), t = today_(), maxD = addDays_(t, cfgN_('max_days_ahead') || 60);
    if (!(party >= 1)) return err_('Party size must be at least 1.');
    if (party > PUBLIC_RES_MAX) return ok_({ ok: false, call: 1, max: PUBLIC_RES_MAX, today: t, message: 'For parties larger than ' + PUBLIC_RES_MAX + ', please call us to book.' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return err_('Choose a valid date.');
    if (raw > maxD) return ok_({ ok: false, far: 1, today: t, max_date: maxD, message: 'Bookings open ' + (cfgN_('max_days_ahead') || 60) + ' days ahead.' });
    var date = raw, dur = turnOf_(party), slots = raw < t ? [] : slotsFrom_(date, party), out = [];
    slots.forEach(function (slot) { if (pubSeatSet_(windowOf_(date, slot, dur), party)) out.push(slot); });
    return ok_({ ok: true, date: date, party: party, duration: dur, slots: out, deposit: party >= PUBLIC_RES_DEPOSIT, max: PUBLIC_RES_MAX, today: t, max_date: maxD });
  } catch (e) { console.error('publicGetAvailability: ' + ((e && e.stack) || e)); return err_('Error: ' + ((e && e.message) || e)); }
}
function publicCreateReservation(d) {
  try {
    d = d || {};
    var name = str_(pubFullName_(d.first_name, d.last_name, d.guest_name), 100), email = String(d.email || '').trim().toLowerCase(), phone = String(d.phone || '').trim();
    var party = parseInt(d.party_size, 10), rawDate = String(d.reservation_date || ''), date = day_(rawDate), slot = str_(d.slot_time, 5), key = str_(d.nonce, 80);
    if (d.website) return err_('Could not submit booking.'); // honeypot
    if (!key) return err_('Please refresh the page and try again.');
    var seen = 'prk_' + key; if (CACHE_.get(seen)) return err_('This booking was already submitted. If you need help, please call us.');
    if (!name) return err_('Enter your name.');
    if (!EMAIL_RX.test(email)) return err_('Enter a valid email address.');
    if (phone && !phoneE164_(phone, cfg_('dial_code'))) return err_('Check the phone number. Include the country code if it\'s from abroad.');
    if (!(party >= 1)) return err_('Party size must be at least 1.');
    if (party > PUBLIC_RES_MAX) return err_('For parties larger than ' + PUBLIC_RES_MAX + ', please call us to book.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) return err_('Choose a date.');
    if (rawDate < today_()) return err_('That date has passed. Please pick another date.');
    if (rawDate > addDays_(today_(), cfgN_('max_days_ahead') || 60)) return err_('Bookings open ' + (cfgN_('max_days_ahead') || 60) + ' days ahead.');
    if (!/^\d{2}:\d{2}$/.test(slot)) return err_('Choose a time.');
    if (party >= PUBLIC_RES_DEPOSIT && !d.deposit_ack) return err_('Please confirm the deposit hold to reserve a table for ' + party + ' guests.');
    var lim = pubLimit_('pr_h', 40, 3600) || pubLimit_('pr_e_' + email.replace(/[^\w.@-]/g, '').slice(0, 80), 6, 3600);
    if (lim) return lim;
    var avail = publicGetAvailability({ date: date, party: party }); if (!avail || !avail.success) return avail || err_('Could not check availability.');
    if (!avail.ok) return err_(avail.message || 'Please call us to book.');
    if (avail.slots.indexOf(slot) === -1) return err_('That time is no longer available. Please pick another time.');
    return withLock_(function () {
      if (CACHE_.get(seen)) return err_('This booking was already submitted. If you need help, please call us.');
      var fresh = publicGetAvailability({ date: date, party: party });
      if (!fresh || !fresh.success || !fresh.ok || fresh.slots.indexOf(slot) === -1) return err_('That time was just taken. Please pick another time.');
      var dur = Math.max(15, parseInt(fresh.duration, 10) || turnOf_(party));
      var seat = pubSeatSet_(windowOf_(date, slot, dur), party);
      if (!seat) return err_('That time was just taken. Please pick another time.');
      var rec = resPut_({ guest_name: name, email: email, phone: phone, party_size: party, reservation_date: date, slot_time: slot, duration_minutes: dur, note: pubNote_(d), source: 'website', table_id: seat[0].id, joined_table_ids: seat.slice(1).map(function (t) { return t.id; }) }, 0, 'Website');
      if (rec && rec.success) CACHE_.put(seen, '1', 21600);
      return rec;
    });
  } catch (e) { console.error('publicCreateReservation: ' + ((e && e.stack) || e)); return err_('Error: ' + ((e && e.message) || e)); }
}
function cancelReservation(tok, id, day, reason) {
  return api_(tok, 'reservations', 'd', function (me) {
    return withLock_(function () {
      var r = JDB.byId(TB.RES, id, day); if (!r) return err_('This booking no longer exists.');
      if (r.status !== 'booked') return err_('Only a booking that is still Reserved can be cancelled.');
      JDB.update(TB.RES, r.id, { status: 'cancelled', closed_reason: str_(reason, 120), updated_by: me.u }, r.created);
      bump_('res', 'floor'); addLog_(me.u, 'reservation.cancel', r.reservation_no + (reason ? ' · ' + str_(reason, 120) : '') + ' [r:' + r.id + '] [g:' + r.guest_id + ']');
      return ok_({ message: 'Booking cancelled.' });
    });
  });
}
// bookings the host must act on: due within the hour or already late. clears as they are seated, cancelled or marked no-show
function resAlert_() {
  var now = Date.now(), soon = now + 3600000, due = 0, late = 0, g = cfgN_('grace_minutes') * 60000;
  resWindow_().forEach(function (r) { if (r.status !== 'booked') return; var s = Date.parse(r.start_at); if (s <= soon) due++; if (now >= s + g) late++; });
  return { due: due, late: late };
}
function markNoShow(tok, id, day) {
  return api_(tok, 'reservations', 'd', function (me) {
    return withLock_(function () {
      var r = JDB.byId(TB.RES, id, day); if (!r) return err_('This booking no longer exists.');
      if (r.status !== 'booked') return err_('Only a booking that is still Reserved can be marked.');
      if (Date.now() < Date.parse(r.start_at) + cfgN_('grace_minutes') * 60000) return err_('The grace period isn\'t over yet.');
      var g = JDB.byId(TB.GUEST, r.guest_id);
      JDB.update(TB.RES, r.id, { status: 'no_show', updated_by: me.u }, r.created);
      if (g) JDB.update(TB.GUEST, g.id, { no_show_count: (g.no_show_count || 0) + 1 });
      bump_('res', 'floor', 'guests'); addLog_(me.u, 'reservation.no_show', r.reservation_no + ' · ' + r.guest_name + ' [r:' + r.id + '] [g:' + r.guest_id + ']');
      return ok_({ message: 'Marked no-show. The table is free.' });
    });
  });
}
function undoNoShow(tok, id, day) {
  return api_(tok, 'reservations', 'd', function (me) {
    if (!hasCap_(me.role, 'approvals.no_show')) return err_('Ask a manager to undo a no-show.');
    return withLock_(function () {
      var r = JDB.byId(TB.RES, id, day); if (!r) return err_('This booking no longer exists.');
      if (r.status !== 'no_show') return err_('This booking is not a no-show.');
      if (r.reservation_date !== today_()) return err_('A no-show can only be undone the same day.');
      var hold = holders_(r.id), clash = hold.filter(function (x) { return tablesOf_(x).some(function (i) { return tablesOf_(r).indexOf(i) !== -1; }) && conflict_(r, x); })[0];
      if (clash) return err_('That table is taken now by ' + clash.guest_name + '. Make a new booking.');
      var g = JDB.byId(TB.GUEST, r.guest_id);
      JDB.update(TB.RES, r.id, { status: 'booked', updated_by: me.u }, r.created);
      if (g) JDB.update(TB.GUEST, g.id, { no_show_count: Math.max(0, (g.no_show_count || 0) - 1) });
      bump_('res', 'floor', 'guests'); addLog_(me.u, 'reservation.undo_no_show', r.reservation_no + ' [r:' + r.id + '] [g:' + r.guest_id + ']');
      return ok_({ message: 'No-show undone.' });
    });
  });
}
// the host reaches the guest and records the outcome; the app sends nothing itself
function setConfirmStatus(tok, id, day, status) {
  return api_(tok, 'reservations', 'e', function (me) {
    if (status !== 'confirmed' && status !== 'no_response' && status !== 'pending') return err_('Pick confirmed or no response.');
    return withLock_(function () {
      var r = JDB.byId(TB.RES, id, day); if (!r) return err_('This booking no longer exists.');
      JDB.update(TB.RES, r.id, { confirm_status: status, updated_by: me.u }, r.created);
      bump_('res'); addLog_(me.u, 'reservation.confirm', r.reservation_no + ' ' + status + ' by ' + me.u + ' [r:' + r.id + ']');
      return ok_({ message: status === 'confirmed' ? 'Marked confirmed.' : status === 'no_response' ? 'Marked no response.' : 'Cleared confirmation.' });
    });
  });
}
// bookings for a date range. home row = the day it was made, so reach back by the booking window
var noPhone_ = function (o, ok) { if (!ok && o) { o.phone_e164 = maskPhone_(o.phone_e164); o.email = ''; } return o; };
function getReservations(tok, from, to) {
  return api_(tok, 'reservations', 'v', function (me) {
    var t = today_(), a = day_(from || t), b = day_(to || a), tb = JDB.map(TB.TBL), gm = JDB.map(TB.GUEST), ph = seePhones_(me);
    return ok_({ data: JDB.all(TB.RES, addDays_(a, -(cfgN_('max_days_ahead') + 1))).filter(function (r) { return r.reservation_date >= a && r.reservation_date <= b; }).map(function (r) { return noPhone_(resOut_(r, tb, gm), ph); }) });
  });
}
function getReservation360(tok, id, day) {
  return api_(tok, 'reservations', 'v', function (me) {
    var r = JDB.byId(TB.RES, id, day); if (!r) return err_('This booking no longer exists.');
    var g = JDB.byId(TB.GUEST, r.guest_id) || {}, o = resOut_(r, JDB.map(TB.TBL));
    o.visit_count = g.visit_count || 0; o.no_show_count = g.no_show_count || 0; noPhone_(o, seePhones_(me));
    return ok_({ record: o, counts: { order: r.order_id ? 1 : 0 } });
  });
}
function getResOrder(tok, id, day) {
  return api_(tok, 'reservations', 'v', function () { var r = JDB.byId(TB.RES, id, day), o = r && r.order_id ? JDB.byId(TB.ORD, r.order_id, r.reservation_date) : null; return ok_({ data: o ? [ordOut_(o)] : [] }); });
}

// ============== Business day ==============
// one open day at a time. business_date is that day's date, so a bill paid at 00:40 stays on the evening that started it
var DAY_KEY = 'day_open_v1';
function dayOpen_() {
  if (_m.dayOk) return _m.day;
  var hit = CACHE_.get(DAY_KEY), row;
  if (hit != null) row = safeParse_(hit, null);
  else { row = JDB.all(TB.DAY).filter(function (d) { return d.status === 'open'; })[0] || null; CACHE_.put(DAY_KEY, JSON.stringify(row), CACHE_TTL); }
  _m.dayOk = 1; return (_m.day = row);
}
var bustDay_ = function () { CACHE_.remove(DAY_KEY); _m.dayOk = 0; _m.day = null; bump_('day', 'floor'); };
// guided refusal: those who may start the day get the button, the rest are told who can
var needDay_ = function (role) {
  var can = hasPerm_(role, 'day_close', 'a');
  return { success: false, message: 'The day hasn\'t started. Start Day first.', help: { steps: can ? ['Press **Start Day**', 'Count the cash in the drawer', 'Then try again'] : ['Ask the cashier or manager to press Start Day', 'Then try again'], acts: can ? [{ label: 'Start Day', icon: 'fa-play', fn: 'rsStartDay' }] : [] } };
};
var lastClose_ = function () { return JDB.all(TB.DAY).filter(function (d) { return d.status === 'closed'; }).sort(function (a, b) { return a.business_date < b.business_date ? 1 : -1; })[0] || null; };
function getDayState(tok) {
  return api_(tok, null, null, function (me) {
    var d = dayOpen_(), l = lastClose_(), $ = hasPerm_(me.role, 'day_close', 'v');
    return ok_({ open: d ? { business_date: d.business_date, opened_at: d.opened_at, opened_by: d.opened_by, opening_float_amount: $ ? d.opening_float_amount : 0 } : null, today: today_(), float_default: !$ ? 0 : l ? l.float_left_amount : cfgN_('opening_float_default') });
  });
}
function startDay(tok, amount) {
  return api_(tok, 'day_close', 'a', function (me) {
    var f = Number(amount); if (amount === '' || amount == null || isNaN(f) || f < 0) return err_('Enter the cash in the drawer.');
    return withLock_(function () {
      var all = JDB.all(TB.DAY), t = today_(), open = all.filter(function (d) { return d.status === 'open'; })[0];
      if (open) return err_(open.business_date === t ? 'The day is already open.' : 'Close ' + fmtDate_(open.business_date) + ' first.');
      if (all.some(function (d) { return d.business_date === t; })) return err_('Today was already closed. An Admin can reopen it.');
      JDB.insert(TB.DAY, { business_date: t, status: 'open', opened_at: nowIso_(), opened_by: me.u, opening_float_amount: round_(f), closed_at: '', closed_by: '' });
      if (cfg_('sold_out_reset') === '1') { var so = JDB.all(TB.ITEM).filter(function (i) { return Number(i.is_sold_out); }).map(function (i) { return i.id; }); if (so.length) { JDB.patchMany(TB.ITEM, so, { is_sold_out: 0 }); bustMenu_(); } }
      bustDay_(); addLog_(me.u, 'day.start', fmtDate_(t) + ' · float ' + fmtMoney_(f) + ' [d:' + t + ']');
      return ok_({ message: 'Day started. Float ' + fmtMoney_(f) + '.' });
    });
  });
}
// what the drawer should hold now; Day Close freezes the same figure
function drawerNow_(day) {
  var d = day.business_date, from = addDays_(d, -1), cash = 0, ins = 0, outs = 0;
  JDB.all(TB.BILL, from).forEach(function (b) { if (b.business_date === d && b.status === 'paid' && b.payment_method === 'cash') cash = round_(cash + b.amount_paid); });
  JDB.all(TB.CASH, from).forEach(function (c) { if (c.business_date === d && !c.is_void) { if (c.move_type === 'paid_in') ins = round_(ins + c.amount); else outs = round_(outs + c.amount); } });
  return { cash: cash, ins: ins, outs: outs, expected: round_(day.opening_float_amount + cash + ins - outs) };
}
var cashOut_ = function (c) { return { id: c.id, created: c.created, business_date: c.business_date, move_type: c.move_type, amount: c.amount, reason: c.reason, created_by: c.created_by, is_void: c.is_void ? 1 : 0, void_reason: c.void_reason || '', status: c.is_void ? 'Void' : 'Posted' }; };
function getCashMoves(tok, from, to) {
  return api_(tok, 'day_close', 'v', function () { var a = day_(from || today_()), b = day_(to || a); return ok_({ data: JDB.all(TB.CASH, addDays_(a, -1)).filter(function (c) { return c.business_date >= a && c.business_date <= b; }).map(cashOut_) }); });
}
function saveCashMove(tok, d) {
  d = d || {};
  return api_(tok, 'day_close', 'a', function (me) {
    var amt = Number(d.amount), type = pick_(d.move_type, ['paid_out', 'paid_in']), why = str_(d.reason, 120);
    if (!(amt > 0)) return err_('Enter an amount above 0.');
    if (!why) return err_('Say what the cash was for.');
    return withLock_(function () {
      var day = dayOpen_(); if (!day) return needDay_(me.role);
      var warn = type === 'paid_out' && round_(amt) > drawerNow_(day).expected ? 'This is more than the drawer should hold.' : '';
      JDB.insert(TB.CASH, { business_date: day.business_date, move_type: type, amount: round_(amt), reason: why, is_void: 0, void_reason: '', created_by: me.u });
      bump_('day'); addLog_(me.u, type === 'paid_in' ? 'cash.in' : 'cash.out', fmtMoney_(amt) + ' · ' + why + ' [d:' + day.business_date + ']');
      return ok_({ message: (type === 'paid_in' ? 'Cash in' : 'Cash out') + ' recorded.', warn: warn });
    });
  });
}
function voidCashMove(tok, id, day, reason) {
  return api_(tok, 'day_close', 'd', function (me) {
    var why = str_(reason, 120); if (!why) return err_('Say why this is being voided.');
    return withLock_(function () {
      var c = JDB.byId(TB.CASH, id, day), open = dayOpen_(); if (!c) return err_('This record no longer exists.');
      if (c.is_void) return err_('This is already void.');
      if (!open || c.business_date !== open.business_date) return err_('That day is closed, so this can\'t change.');
      JDB.update(TB.CASH, c.id, { is_void: 1, void_reason: why }, c.created);
      bump_('day'); addLog_(me.u, 'cash.void', fmtMoney_(c.amount) + ' · ' + why + ' [d:' + c.business_date + ']');
      return ok_({ message: 'Voided.' });
    });
  });
}

// ============== Google Calendar: bookings both ways ==============
// every booking made ahead is one event in ONE calendar. the app pushes right after a booking changes; a 10-minute tick and Sync now pull what people changed in Google.
// Google side: move an event = the booking moves when the booking rules allow it, else the event goes back · delete an event = the booking is cancelled · a new event = a new booking on the best free table
var GCAL_TAG = 'rtb_res', GCAL_FN = 'gcalTick', GCAL_BY = 'Google Calendar', GCAL_MAX = 40;
var gcalOn_ = function () { return cfg_('gcal_sync') === '1'; };
var gcalState_ = function (o) { if (o) props_().setProperty('GCAL_STATE', JSON.stringify(o)); return safeParse_(props_().getProperty('GCAL_STATE'), {}); };
var gcalWhenOf_ = function (s, e) { return new Date(s).toISOString() + '|' + new Date(e).toISOString(); };
// walk-ins are not bookings: they never reach the calendar
var gcalLive_ = function (r) { return (r.status === 'booked' || r.status === 'seated') && r.source !== 'walk_in'; };
var gcalText_ = function (r, tb) {
  var tabs = tablesOf_(r).map(function (i) { return (tb[i] || {}).table_label || ''; }).filter(Boolean).join(' + ');
  return { title: r.guest_name + ' · ' + r.party_size + (r.party_size === 1 ? ' guest' : ' guests') + (tabs ? ' · ' + tabs : ''), desc: ['Booking ' + r.reservation_no, 'Guests: ' + r.party_size, r.phone_e164 ? 'Phone: ' + r.phone_e164 : '', r.note ? 'Note: ' + r.note : ''].filter(Boolean).join('\n') };
};
// an instant -> the booking's service day and time. a time after midnight belongs to the evening before
var gcalSlot_ = function (d) { var tz = tz_(), day = Utilities.formatDate(d, tz, 'yyyy-MM-dd'), slot = Utilities.formatDate(d, tz, 'HH:mm'), h = hours_(); return { date: h.c > 1440 && hm_(slot) < h.o ? addDays_(day, -1) : day, slot: slot }; };
// the calendar in Settings. make = no id yet, so the app makes its own and remembers it (inside the caller's lock)
function gcalCal_(make) {
  var id = cfg_('gcal_calendar_id'), cal = id ? CalendarApp.getCalendarById(id) : null;
  if (cal || id || !make) return cal;
  cal = CalendarApp.createCalendar(cfg_('restaurant_name') + ' Bookings', { timeZone: tz_() });
  var all = cfgAll_(), next = {}; Object.keys(all).forEach(function (k) { next[k] = all[k]; }); next.gcal_calendar_id = cal.getId(); cfgWrite_(next);
  return cal;
}
// switched on: the calendar must open (or is made) and the 10-minute pull starts. switched off: the pull stops, events stay where they are
function gcalSetup_(on) {
  var off = function () { var all = cfgAll_(), next = {}; Object.keys(all).forEach(function (k) { next[k] = all[k]; }); next.gcal_sync = '0'; cfgWrite_(next); };
  try {
    ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === GCAL_FN) ScriptApp.deleteTrigger(t); });
    if (!on) return { note: 'Calendar sync is off.' };
    var cal = gcalCal_(1);
    if (!cal) { off(); return { bad: { success: false, message: 'That calendar could not be opened.', help: { steps: ['Check the **Calendar ID** (Google Calendar › Settings › Integrate calendar)', 'Or leave it empty and the app makes a calendar for bookings'], acts: [] } } }; }
    ScriptApp.newTrigger(GCAL_FN).timeBased().everyMinutes(10).create();
    return { note: 'Bookings now sync with "' + cal.getName() + '".' };
  } catch (e) { off(); console.error('gcal setup: ' + ((e && e.stack) || e)); return { bad: err_('Google Calendar did not answer: ' + ((e && e.message) || e)) }; }
}
// app -> Google for the bookings handed in. answers with what each booking must remember. a booking already in step costs no calendar call
function gcalPush_(cal, list, tb) {
  var out = {}, n = 0;
  list.forEach(function (r) {
    var live = gcalLive_(r), keep = live || (r.status === 'completed' && r.source !== 'walk_in'), tx = gcalText_(r, tb), sig = [r.start_at, r.end_at, tx.title, tx.desc].join('|');
    if (keep ? r.gcal_event_id && r.gcal_sig === sig : !r.gcal_event_id) return;
    if (++n > GCAL_MAX) return;                                                      // the rest follow on the next pass
    var ev = null; if (r.gcal_event_id) { try { ev = cal.getEventById(r.gcal_event_id); } catch (e) { } }
    if (!keep) { try { if (ev) ev.deleteEvent(); } catch (e) { } out[r.id] = { gcal_event_id: '', gcal_sig: '', gcal_when: '' }; return; }
    try { if (!ev) throw 0; ev.setTime(new Date(r.start_at), new Date(r.end_at)); ev.setTitle(tx.title); ev.setDescription(tx.desc); }
    catch (e) { if (!live) return; ev = cal.createEvent(tx.title, new Date(r.start_at), new Date(r.end_at), { description: tx.desc }); }
    ev.setTag(GCAL_TAG, String(r.id));
    out[r.id] = { gcal_event_id: ev.getId(), gcal_sig: sig, gcal_when: gcalWhenOf_(r.start_at, r.end_at) };
  });
  return out;
}
var gcalKeep_ = function (up) { var ids = Object.keys(up).map(Number); if (ids.length) withLock_(function () { JDB.patchMany(TB.RES, ids, function (r) { return up[r.id]; }, addDays_(today_(), -(cfgN_('max_days_ahead') + 2))); }); return ids.length; };
// Google -> app. events are read with no lock, booking changes go through the booking rules under ONE lock, calendar fix-ups come after it
function gcalPull_(cal, by) {
  var t = today_(), from = addDays_(t, -1), lo = new Date(wallToIso_(from, '00:00')), hi = new Date(wallToIso_(addDays_(t, cfgN_('max_days_ahead') + 31), '00:00')), now = Date.now();
  var evs = cal.getEvents(lo, hi).filter(function (e) { return !e.isAllDayEvent(); }).map(function (e) { return { e: e, id: e.getId(), tag: String(e.getTag(GCAL_TAG) || ''), s: e.getStartTime(), x: e.getEndTime(), title: String(e.getTitle() || ''), desc: String(e.getDescription() || '') }; });
  var seen = {}, n = { made: 0, moved: 0, cancelled: 0, refused: 0, restored: 0, cleared: 0 }, fix = [], said = [], mins = function (v) { return Math.max(15, Math.round((v.x.getTime() - v.s.getTime()) / 60000)); };
  evs.forEach(function (v) { seen[v.id] = v; });
  withLock_(function () {
    var linked = resWindow_().filter(function (r) { var st = Date.parse(r.start_at); return r.gcal_event_id && r.gcal_when && r.status === 'booked' && r.reservation_date >= from && st >= lo.getTime() && st < hi.getTime(); });
    var lost = linked.filter(function (r) { return !seen[r.gcal_event_id]; }), wipe = lost.length > 3 && lost.length * 2 > linked.length;   // most events gone at once is an accident, not a decision
    linked.forEach(function (r) {
      var v = seen[r.gcal_event_id];
      if (!v) {
        if (wipe) { JDB.update(TB.RES, r.id, { gcal_event_id: '', gcal_sig: '', gcal_when: '' }, r.created); n.restored++; return; }       // the push puts the event back
        JDB.update(TB.RES, r.id, { status: 'cancelled', closed_reason: 'Removed in Google Calendar', updated_by: by, gcal_event_id: '', gcal_sig: '', gcal_when: '' }, r.created);
        addLog_(by, 'reservation.cancel', r.reservation_no + ' · removed in Google Calendar [r:' + r.id + '] [g:' + r.guest_id + ']'); n.cancelled++; said.push(r.guest_name + ' (' + r.reservation_no + ') was cancelled'); return;
      }
      if (gcalWhenOf_(v.s, v.x) === r.gcal_when) return;
      var w = gcalSlot_(v.s), was = [new Date(r.start_at), new Date(r.end_at)], name = r.guest_name;
      var out = resPut_({ id: r.id, created: r.created, guest_name: r.guest_name, phone: r.phone_e164, party_size: r.party_size, reservation_date: w.date, slot_time: w.slot, duration_minutes: mins(v), table_id: r.table_id, joined_table_ids: r.joined_table_ids || [], note: r.note, source: r.source }, r.id, by);
      if (out.success) { n.moved++; said.push(name + ' moved to ' + fmtDate_(w.date) + ' ' + slotWord_(w.slot)); }
      else { n.refused++; fix.push({ e: v.e, back: was }); said.push(name + ' was not moved: ' + out.message); }
    });
    if (wipe) said.push(lost.length + ' events were missing in Google at once, so they were put back instead of cancelling the bookings');
    // an event that carries a booking number nobody holds: its own booking not written down yet takes it, anything else is a leftover and goes
    var own = {}, byId = {}; resWindow_().forEach(function (r) { byId[r.id] = r; if (r.gcal_event_id) own[r.gcal_event_id] = r; });
    evs.forEach(function (v) {
      if (!/^\d+$/.test(v.tag) || own[v.id]) return; var r = byId[Number(v.tag)];
      if (r && !r.gcal_event_id && gcalLive_(r)) { JDB.update(TB.RES, r.id, { gcal_event_id: v.id, gcal_sig: '', gcal_when: '' }, r.created); own[v.id] = r; } else { fix.push({ e: v.e, del: 1 }); n.cleared++; }
    });
    evs.forEach(function (v) {
      var when = gcalWhenOf_(v.s, v.x); if (/^\d+$/.test(v.tag) || v.tag === 'no:' + when || v.s.getTime() < now) return;
      var text = v.title.replace(/^\[Not booked\]\s*/, '') || 'Calendar guest', all = text + '\n' + v.desc, pm = /guests?\s*[:=]\s*(\d{1,2})/i.exec(all) || /(\d{1,2})\s*(?:guests?|people|persons?|pax)\b/i.exec(all), party = Math.max(1, parseInt(pm && pm[1], 10) || 2);
      var ph = (/\+?\d[\d\s().-]{6,}\d/.exec(v.desc) || [''])[0], w = gcalSlot_(v.s), tab = freeTables_({ start_at: v.s.toISOString(), end_at: v.x.toISOString() }, party, 0).filter(function (x) { return x.free && x.fits; })[0];
      var out = tab ? resPut_({ guest_name: str_(text.split(' · ')[0], 100), phone: phoneE164_(ph, cfg_('dial_code')) ? ph : '', party_size: party, reservation_date: w.date, slot_time: w.slot, duration_minutes: mins(v), table_id: tab.id, joined_table_ids: [], note: '', source: 'calendar' }, 0, by) : err_('No free table fits ' + party + ' at that time.');
      if (out.success) { n.made++; JDB.update(TB.RES, out.id, { gcal_event_id: v.id, gcal_when: when }, nowIso_()); fix.push({ e: v.e, tag: String(out.id) }); said.push(text + ' was booked from the calendar'); }
      else { n.refused++; fix.push({ e: v.e, tag: 'no:' + when, title: '[Not booked] ' + text }); said.push(text + ' was not booked: ' + out.message); }
    });
    if (n.cancelled) bump_('res', 'floor');
  });
  fix.forEach(function (f) { try { if (f.del) return f.e.deleteEvent(); if (f.back) f.e.setTime(f.back[0], f.back[1]); if (f.tag) f.e.setTag(GCAL_TAG, f.tag); if (f.title) f.e.setTitle(f.title); } catch (e) { } });
  if (said.length) notify_(approvers_('reservations.edit'), 'info', 'Google Calendar', said.slice(0, 4).join(' · ').slice(0, 300), null, 'calendar');
  return n;
}
// the whole two-way pass, Google first so an edit made there is never overwritten. one pass at a time
function gcalRun_(by) {
  if (!gcalOn_()) return { ok: 0, note: 'Calendar sync is off.' };
  if (CACHE_.get('gcal_busy')) return { ok: 0, note: 'A sync is already running. Try again in a minute.' };
  CACHE_.put('gcal_busy', '1', 180);
  try {
    var cal = gcalCal_(); if (!cal) throw new Error('The calendar in Settings could not be opened.');
    var n = gcalPull_(cal, by), from = addDays_(today_(), -1), sent = gcalKeep_(gcalPush_(cal, resWindow_().filter(function (r) { return r.reservation_date >= from; }), JDB.map(TB.TBL)));
    var bits = [sent && sent + ' sent to Google', n.made && n.made + ' new from Google', n.moved && n.moved + ' moved', n.cancelled && n.cancelled + ' cancelled', n.refused && n.refused + ' refused', n.restored && n.restored + ' put back', n.cleared && n.cleared + ' leftover events removed'].filter(Boolean), note = bits.length ? bits.join(' · ') : 'Everything was already in step.';
    gcalState_({ at: nowIso_(), ok: 1, note: note, by: by }); _m.gcal = 0;
    return { ok: 1, note: note };
  } catch (e) { var msg = String((e && e.message) || e).slice(0, 200); console.error('gcal: ' + ((e && e.stack) || e)); gcalState_({ at: nowIso_(), ok: 0, note: msg, by: by }); return { ok: 0, note: 'Google Calendar: ' + msg }; }
  finally { CACHE_.remove('gcal_busy'); }
}
// right after a booking changed in the app: its event follows at once. only bookings touched in the last two minutes are looked at
function gcalAfter_() {
  _m.gcal = 0; if (!gcalOn_()) return;
  try {
    var cal = gcalCal_(); if (!cal) return;
    var since = Date.now() - 120000, list = resWindow_().filter(function (r) { return Date.parse(r.updated || r.created) >= since; });
    if (list.length) gcalKeep_(gcalPush_(cal, list, JDB.map(TB.TBL)));
  } catch (e) { console.error('gcal push: ' + ((e && e.stack) || e)); }
}
// the 10-minute pull. the trigger runs it as the owner: a visitor's browser can't set it off
function gcalTick() { if (ownerOnly_() && gcalOn_()) gcalRun_(GCAL_BY); }
function getCalendarSync(tok) {
  return api_(tok, 'settings', 'v', function () {
    var on = gcalOn_(), name = ''; try { var cal = on ? gcalCal_() : null; name = cal ? cal.getName() : ''; } catch (e) { }
    return ok_({ on: on ? 1 : 0, calendar: name, last: gcalState_() });
  });
}
function syncCalendar(tok) {
  return api_(tok, 'settings.integrations', null, function (me) { if (!gcalOn_()) return err_('Switch the sync on and save first.'); var r = gcalRun_(me.u); return r.ok ? ok_({ message: r.note, last: gcalState_() }) : err_(r.note); });
}

// ============== Floor ==============
// the ONE home of table status. nothing stores it, so it can't drift from what is really on the table:
// occupied = a live order · reserved = a booking inside its hold window · otherwise available
function floorBoard_() {
  var now = Date.now(), hold = cfgN_('hold_before_minutes') * 60000, grace = cfgN_('grace_minutes'), byT = {}, booked = {}, ready = {}, from = activeFrom_(), gm = JDB.map(TB.GUEST);
  JDB.all(TB.TIX, from).forEach(function (k) { if (k.status === 'ready') ready[k.order_id] = (ready[k.order_id] || 0) + 1; });
  JDB.all(TB.ORD, from).forEach(function (o) { if (onTable_(o)) tablesOf_(o).forEach(function (i) { byT[i] = o; }); });
  resWindow_().forEach(function (r) { if (r.status === 'booked') tablesOf_(r).forEach(function (i) { (booked[i] = booked[i] || []).push(r); }); });
  var rv = function (r) { var late = Math.floor((now - Date.parse(r.start_at)) / 60000), o = resMini_(r); o.email = (gm[r.guest_id] || {}).email || ''; o.is_late = late >= grace; o.late_minutes = Math.max(0, late); return o; };
  var counts = { available: 0, reserved: 0, occupied: 0 }, tables = tablesActive_().map(function (t) {
    var o = byT[t.id], list = (booked[t.id] || []).sort(function (a, b) { return a.start_at < b.start_at ? -1 : 1; }), first = list[0], c = { id: t.id, table_no: t.table_no, table_label: t.table_label, seats: t.seats, area: t.area, sort_order: t.sort_order || 0, pos_x: t.pos_x === '' || t.pos_x == null ? '' : Number(t.pos_x), pos_y: t.pos_y === '' || t.pos_y == null ? '' : Number(t.pos_y) };
    if (o) { c.status = 'occupied'; c.order = { id: o.id, created: o.created, order_no: o.order_no, guest_name: o.guest_name, email: (gm[o.guest_id] || {}).email || '', party_size: o.party_size, waiter: o.waiter, status: o.status, opened_at: o.opened_at, ready: ready[o.id] || 0, joined: tablesOf_(o).length > 1 }; }
    else if (first && Date.parse(first.start_at) - hold <= now) { c.status = 'reserved'; c.res = rv(first); }
    else { c.status = 'available'; if (first && first.reservation_date === today_()) c.next = rv(first); }
    counts[c.status]++; return c;
  });
  return { tables: tables, counts: counts };
}
// the booking a table card carries
var resMini_ = function (r) { return { id: r.id, created: r.created, reservation_no: r.reservation_no, guest_name: r.guest_name, phone_e164: r.phone_e164 || '', party_size: r.party_size, reservation_date: r.reservation_date, slot_time: r.slot_time, start_at: r.start_at, status: r.status, email: '' }; };
// another day, or a chosen time: a table is booked when a booking needs it then. with a time it is the same clash rule a new booking must pass
function floorPlan_(date, slot, party) {
  var hold = holders_(0), w = slot ? windowOf_(date, slot, turnOf_(party)) : null, counts = { available: 0, reserved: 0, occupied: 0 }, gm = JDB.map(TB.GUEST);
  var tables = tablesActive_().map(function (t) {
    var list = hold.filter(function (r) { return tablesOf_(r).indexOf(t.id) !== -1 && (w ? conflict_(w, r) : r.reservation_date === date); }).sort(function (a, b) { return a.start_at < b.start_at ? -1 : 1; });
    var c = { id: t.id, table_no: t.table_no, table_label: t.table_label, seats: t.seats, area: t.area, sort_order: t.sort_order || 0, pos_x: t.pos_x === '' || t.pos_x == null ? '' : Number(t.pos_x), pos_y: t.pos_y === '' || t.pos_y == null ? '' : Number(t.pos_y), status: list.length ? 'reserved' : 'available' };
    if (list.length) { c.res = resMini_(list[0]); c.res.email = (gm[list[0].guest_id] || {}).email || ''; c.more = list.length - 1; }
    counts[c.status]++; return c;
  });
  return { tables: tables, counts: counts, plan: 1 };
}
// q empty = the live board. q.date / q.slot / q.party = the plan for that day or time, inside the booking window only
function getFloorBoard(tok, q) {
  return api_(tok, 'floor', 'v', function (me) {
    q = q || {}; var today = today_(), last = addDays_(today, cfgN_('max_days_ahead')), qd = String(q.date || ''), date = /^\d{4}-\d{2}-\d{2}$/.test(qd) && qd >= today && qd <= last ? qd : today;
    var party = Math.max(1, parseInt(q.party, 10) || 2), slots = slotsFrom_(date, party), slot = slots.indexOf(String(q.slot || '')) !== -1 ? String(q.slot) : '', plan = date !== today || !!slot;
    var v = vers_(['floor', 'day', 'tick']), k = 'fb_' + [v.floor, v.day, v.tick].concat(plan ? [date, slot, party] : []).join('.'), o = safeParse_(CACHE_.get(k), null);
    if (!o) { o = plan ? floorPlan_(date, slot, party) : floorBoard_(); cachePut_(k, o, 180); }
    var now = Date.now(); o.server_now = now; o.today = today; o.last = last; o.date = date; o.slot = slot;
    // the canvas the staff plan draws on is the one the public booking uses for adjacency: same numbers
    o.geo = { w: PUBLIC_PLAN_W, h: PUBLIC_PLAN_H, tw: PUBLIC_PLAN_TILE_W, th: PUBLIC_PLAN_TILE_H, gap: PUBLIC_PLAN_JOIN_GAP };
    o.slots = date === today ? slots.filter(function (s) { return Date.parse(startOf_(date, s)) > now; }) : slots;
    if (!seePhones_(me)) o.tables.forEach(function (t) { if (t.order) t.order.email = ''; noPhone_(t.res, 0); noPhone_(t.next, 0); });
    return ok_({ data: o });
  });
}
// the first order on any of these tables, or nothing
var liveOn_ = function (ids) { return JDB.all(TB.ORD, activeFrom_()).filter(function (o) { return onTable_(o) && tablesOf_(o).some(function (i) { return ids.indexOf(i) !== -1; }); })[0] || null; };
// F2: a booking or a walk-in sits down, from the floor or the counter. reservation + order move together, inside the caller's lock
function seatPut_(d, me, day) {
  var rid = Number(d.reservation_id) || 0, r = rid ? JDB.byId(TB.RES, rid, d.created) : null, ids, party, guest, name, em = str_(d.email, 120).toLowerCase(), now = new Date(), tb = JDB.map(TB.TBL), y = today_().slice(0, 4);
  if (rid && !r) return { bad: err_('This booking no longer exists.') };
  if (r && r.status !== 'booked') return { bad: err_('This booking was already handled.') };
  if (r) { ids = tablesOf_(r); party = r.party_size; guest = JDB.byId(TB.GUEST, r.guest_id); name = r.guest_name; }
  else {
    ids = [Number(d.table_id)].concat([].concat(d.joined_table_ids || []).map(Number)); party = parseInt(d.party_size, 10); name = str_(d.guest_name, 100) || 'Walk-in guest';
    if (!ids[0]) return { bad: err_('Choose a table.') };
    if (!(party >= 1)) return { bad: err_('Party size must be at least 1.') };
    if (str_(d.phone, 24) && !phoneE164_(d.phone, cfg_('dial_code'))) return { bad: err_('Check the phone number. Include the country code if it\'s from abroad.') };
    if (str_(d.email, 120) && !EMAIL_RX.test(em)) return { bad: err_('Enter a valid email address.') };
    if (em && !str_(d.guest_name, 100) && !Number(d.guest_id) && !JDB.all(TB.GUEST).some(function (g) { return !g.is_erased && String(g.email || '').trim().toLowerCase() === em; })) return { bad: err_('Enter the guest\'s name too.') };
  }
  var set = ids.map(function (i) { return tb[i]; }); if (set.some(function (t) { return !t || !Number(t.is_active); })) return { bad: err_('That table is no longer available.') };
  var taken = liveOn_(ids); if (taken) return { bad: err_(taken.table_label + ' already has guests.') };
  if (!r) {
    var seats = set.reduce(function (a, t) { return a + t.seats; }, 0); if (party > seats) return { bad: { success: false, message: set[0].table_label + ' seats ' + seats + '. Join a table or pick a bigger one.', help: { steps: ['Press **Join tables** in the form', 'Or pick a bigger table'], acts: [] } } };
    var dur0 = Math.max(15, parseInt(d.duration_minutes, 10) || turnOf_(party)), w = { start_at: now.toISOString(), end_at: new Date(now.getTime() + dur0 * 60000).toISOString() };
    var clash = holders_(0).filter(function (x) { return x.status === 'booked' && tablesOf_(x).some(function (i) { return ids.indexOf(i) !== -1; }) && conflict_(w, x); })[0];
    if (clash && !d.force) return { bad: { success: false, need_ok: 1, message: tb[clash.table_id].table_label + ' is booked at ' + fmtTime_(clash.start_at) + '. This party would need it until ' + fmtTime_(w.end_at) + '.' } };
    guest = guestFor_(d, me.u); if (!str_(d.guest_name, 100)) name = guest.guest_name;
    r = JDB.insert(TB.RES, { reservation_no: seqNext_('RES', y, 4), source: 'walk_in', guest_id: guest.id, guest_name: name, phone_e164: phoneE164_(d.phone, cfg_('dial_code')) || guest.phone_e164 || '', party_size: party, reservation_date: today_(), slot_time: Utilities.formatDate(now, tz_(), 'HH:mm'), start_at: w.start_at, end_at: w.end_at, duration_minutes: dur0, table_id: ids[0], joined_table_ids: ids.slice(1), note: str_(d.note, 255), status: 'seated', confirm_status: 'pending', seated_at: w.start_at, completed_at: '', closed_reason: '', order_id: null, created_by: me.u });
  }
  var ix = uix_(), want = str_(d.waiter, 50), waiter = !hasCap_(me.role, 'orders.assign_waiter') ? me.u : (want && ix[want] ? want : me.u);
  var o = JDB.insert(TB.ORD, { order_no: seqNext_('ORD', y, 4), business_date: day.business_date, reservation_id: r.id, guest_id: r.guest_id, guest_name: name, party_size: party, table_id: ids[0], table_label: set.map(function (t) { return t.table_label; }).join(' + '), joined_table_ids: ids.slice(1), waiter: waiter, order_note: str_(r.note, 255), status: 'open', is_table_released: 0, opened_at: nowIso_(), billed_at: '', paid_at: '', cancel_reason: '', created_by: me.u, updated_by: '' });
  JDB.update(TB.RES, r.id, { status: 'seated', seated_at: nowIso_(), order_id: o.id }, r.created);
  bump_('res', 'floor', 'orders'); addLog_(me.u, 'reservation.seat', r.reservation_no + ' · ' + name + ' at ' + o.table_label + ' [r:' + r.id + '] [o:' + o.id + '] [g:' + r.guest_id + '] [t:' + ids[0] + ']');
  return { o: o, r: r, walkin: !rid };
}
function seatGuests(tok, d) {
  d = d || {};
  return api_(tok, 'floor', 'e', function (me) {
    return withLock_(function () {
      var day = dayOpen_(); if (!day) return needDay_(me.role);
      var x = seatPut_(d, me, day); if (x.bad) return x.bad;
      return ok_({ message: 'Seated at ' + x.o.table_label + '.', order: { id: x.o.id, created: x.o.created } });
    });
  });
}

// ============== Orders ==============
var LIVE_LINE = { sent: 1, comp: 1 };
// one home for what an order adds up to: lines + tickets read once, then a pass per order
function orderTotals_(orders, from, to) {
  var by = {}, ready = {}; orders.forEach(function (o) { by[o.id] = { items: 0, subtotal: 0, drafts: 0 }; });
  JDB.all(TB.LINE, from, to).forEach(function (l) { var t = by[l.order_id]; if (!t || l.status === 'void') return; t.items += l.qty; if (l.status === 'sent') t.subtotal = round_(t.subtotal + l.line_amount); if (l.status === 'draft') t.drafts += 1; });
  JDB.all(TB.TIX, from, to).forEach(function (k) { if (k.status === 'ready' && by[k.order_id]) ready[k.order_id] = (ready[k.order_id] || 0) + 1; });
  orders.forEach(function (o) { by[o.id].ready = ready[o.id] || 0; });
  return by;
}
var ordList_ = function (o, t) { var end = o.paid_at ? Date.parse(o.paid_at) : Date.now(), out = ordOut_(o); t = t || {}; out.items = t.items || 0; out.subtotal = t.subtotal || 0; out.ready = t.ready || 0; out.minutes_seated = Math.max(0, Math.round((end - Date.parse(o.opened_at)) / 60000)); out.order_note = o.order_note || ''; out.reservation_id = o.reservation_id; out.guest_id = o.guest_id; out.opened_at = o.opened_at; out.table_id = o.table_id; out.joined_table_ids = o.joined_table_ids || []; return out; };
function getOrders(tok, from, to) {
  return api_(tok, 'orders', 'v', function (me) {
    var a = day_(from || today_()), b = day_(to || a), hi = addDays_(b, 1), list = JDB.all(TB.ORD, a, hi).filter(function (o) { return o.business_date >= a && o.business_date <= b && ownOrder_(me, o); }), tt = orderTotals_(list, a, hi);
    return ok_({ data: list.map(function (o) { return ordList_(o, tt[o.id]); }) });
  });
}
function getOrder360(tok, id, day) {
  return api_(tok, 'orders', 'v', function (me) {
    var o = JDB.byId(TB.ORD, id, day); if (!o) return err_('This order no longer exists.');
    if (!ownOrder_(me, o)) return err_('Access denied');
    var d = day_(o.created), lo = addDays_(d, -1), hi = addDays_(d, 2), tt = orderTotals_([o], lo, hi), n = function (t) { return JDB.all(t, lo, hi).filter(function (x) { return x.order_id === o.id; }).length; }, rec = ordList_(o, tt[o.id]);
    rec.joined_table_ids = o.joined_table_ids || []; rec.table_id = o.table_id; rec.billed_at = o.billed_at || ''; rec.paid_at = o.paid_at || ''; rec.cancel_reason = o.cancel_reason || ''; rec.is_table_released = o.is_table_released ? 1 : 0;
    return ok_({ record: rec, counts: { items: n(TB.LINE), tickets: n(TB.TIX), bills: n(TB.BILL) } });
  });
}
var lineOut_ = function (l) { return { id: l.id, created: l.created, order_id: l.order_id, menu_item_id: l.menu_item_id, item_name: l.item_name, local_name: l.local_name || '', category_name: l.category_name || '', station: l.station, qty: l.qty, unit_price: l.unit_price, line_amount: l.line_amount, tax_group: l.tax_group, note: l.note || '', status: l.status, ticket_id: l.ticket_id || null, round_no: l.round_no || 0, adjust_reason: l.adjust_reason || '', adjusted_by: l.adjusted_by || '', approved_by: l.approved_by || '' }; };
var tixOut_ = function (k) { return { id: k.id, created: k.created, ticket_no: k.ticket_no, order_id: k.order_id, order_no: k.order_no, table_label: k.table_label, waiter: k.waiter, station: k.station, round_no: k.round_no, target_minutes: k.target_minutes, status: k.status, sent_at: k.sent_at, ready_at: k.ready_at || '', served_at: k.served_at || '', prep_seconds: k.prep_seconds || 0, recall_count: k.recall_count || 0 }; };
var orderDays_ = function (day) { var d = day_(day || today_()); return [addDays_(d, -1), addDays_(d, 2)]; };
function getOrderItems(tok, id, day) { return api_(tok, 'orders', 'v', function (me) { id = Number(id); var o = JDB.byId(TB.ORD, id, day); if (o && !ownOrder_(me, o)) return err_('Access denied'); var w = orderDays_(day); return ok_({ data: JDB.all(TB.LINE, w[0], w[1]).filter(function (l) { return l.order_id === id; }).map(lineOut_) }); }); }
function getOrderTickets(tok, id, day) { return api_(tok, 'orders', 'v', function (me) { id = Number(id); var o = JDB.byId(TB.ORD, id, day); if (o && !ownOrder_(me, o)) return err_('Access denied'); var w = orderDays_(day); return ok_({ data: JDB.all(TB.TIX, w[0], w[1]).filter(function (k) { return k.order_id === id; }).map(tixOut_) }); }); }
function getOrderBills(tok, id, day) { return api_(tok, 'orders', 'v', function (me) { if (!seeMoney_(me)) return err_('Access denied'); id = Number(id); var o = JDB.byId(TB.ORD, id, day); if (o && !ownOrder_(me, o)) return err_('Access denied'); var w = orderDays_(day); return ok_({ data: JDB.all(TB.BILL, w[0], w[1]).filter(function (b) { return b.order_id === id; }).map(billOut_) }); }); }
// the order screen in one read: header, every line, the tickets they sit on
function getOrderScreen(tok, id, day) {
  return api_(tok, 'orders', 'v', function (me) {
    var o = JDB.byId(TB.ORD, id, day); if (!o) return err_('This order no longer exists.');
    if (!ownOrder_(me, o)) return err_('Access denied');
    var w = orderDays_(o.created), mine = function (x) { return x.order_id === o.id; }, g = JDB.byId(TB.GUEST, o.guest_id) || {}, rec = ordList_(o, null);
    rec.guest_notes = g.notes || ''; rec.guest_tags = g.tags || '';
    var bills = JDB.all(TB.BILL, w[0], w[1]).filter(mine);
    return ok_({ order: rec, lines: JDB.all(TB.LINE, w[0], w[1]).filter(mine).map(lineOut_), tickets: JDB.all(TB.TIX, w[0], w[1]).filter(mine).map(tixOut_), paid_bills: bills.filter(function (b) { return b.status === 'paid'; }).length, unpaid: bills.filter(function (b) { return b.status === 'unpaid'; }).map(function (b) { return { id: b.id, created: b.created, bill_no: b.bill_no }; }) });
  });
}
// a line built from the live menu; Send freezes it, a draft keeps following price changes
var lineFrom_ = function (o, it, qty, note, by) { return { order_id: o.id, business_date: o.business_date, menu_item_id: it.id, item_name: it.item_name, local_name: it.local_name, category_name: it.category_name, station: it.station, tax_group: it.tax_group, prep_minutes: it.prep_minutes, qty: qty, unit_price: it.price_amount, line_amount: round_(qty * it.price_amount), note: note, round_no: 0, ticket_id: null, status: 'draft', adjust_reason: '', adjusted_by: '', approved_by: '', adjusted_at: '', created_by: by }; };
// the order can take new items only while it is open and nothing has been paid
function orderOpen_(o, me) {
  if (o.status === 'billed' && billsOf_(o).some(function (b) { return b.status === 'paid'; })) return err_('Part of this bill is paid. Add extra items once this table has paid.');
  if (o.status === 'billed') { var can = hasPerm_(me.role, 'orders', 'e') && hasPerm_(me.role, 'bills', 'e'); return { success: false, message: 'This table\'s bill is out. Ask the cashier to reopen it.', help: { steps: can ? ['Open the bill', 'Press **Reopen order**'] : ['Ask the cashier to reopen the bill', 'Then add the items'], acts: [] } }; }
  if (o.status !== 'open') return err_('This order is closed.');
  return null;
}
// make the sheet's draft lines match the list the screen holds: known ids update, new keys insert, the rest go. inside the caller's lock
function syncDraft_(o, lines, by) {
  var w = orderDays_(o.created), all = JDB.all(TB.LINE, w[0], w[1]).filter(function (l) { return l.order_id === o.id; }), st = {}, have = all.filter(function (l) { return l.status === 'draft'; }), menu = {}, keep = {}, patch = {}, add = [], keys = [];
  all.forEach(function (l) { st[l.id] = l.status; });
  menuAll_().items.forEach(function (i) { menu[i.id] = i; });
  for (var i = 0; i < lines.length; i++) {
    var l = lines[i], it = menu[Number(l.menu_item_id)], qty = parseInt(l.qty, 10), note = str_(l.note, 160);
    if (!it) return { bad: err_('An item on this order left the menu.') };
    if (!(qty >= 1)) return { bad: err_('Quantity must be at least 1.') };
    if (l.id) { if (st[Number(l.id)] === 'draft') { keep[l.id] = 1; patch[l.id] = { qty: qty, note: note, unit_price: it.price_amount, line_amount: round_(qty * it.price_amount) }; keys.push({ key: l.key, id: Number(l.id) }); } }   // a line already with the kitchen is never re-touched by a resend
    else { var rec = lineFrom_(o, it, qty, note, by); add.push(rec); keys.push({ key: l.key, rec: rec }); }
  }
  var gone = have.filter(function (x) { return !keep[x.id]; }).map(function (x) { return x.id; }), ids = Object.keys(patch).map(Number);
  if (ids.length) JDB.patchMany(TB.LINE, ids, function (x) { return patch[x.id]; }, w[0], w[1]);
  if (gone.length) JDB.patchMany(TB.LINE, gone, { deleted: 1 }, w[0], w[1]);
  JDB.insertMany(TB.LINE, add);
  return { keys: keys.map(function (k) { return { key: k.key, id: k.id || k.rec.id }; }) };
}
// autosave of the Not sent list: the screen hands over the whole list
function saveDraft(tok, id, day, lines) {
  return api_(tok, 'orders', 'a', function (me) {
    return withLock_(function () {
      var o = JDB.byId(TB.ORD, id, day); if (!o) return err_('This order no longer exists.');
      if (!ownOrderEdit_(me, o)) return err_('Access denied');
      var stop = orderOpen_(o, me); if (stop) return stop;
      var r = syncDraft_(o, [].concat(lines || []), me.u); if (r.bad) return r.bad;
      bump_('orders'); return ok_({ data: r.keys });
    });
  });
}
// ============== Slot check ==============
// a priced menu (bundle) is complete only when its required_slots are filled: per slot, N × count of tagged
// live lines in the same category. live = the sent + comp lines, plus the lines being sent now; voids never count.
// both directions are flagged: missing picks (short) and extra picks (over) — a double-tapped starter, say.
// slots that are tagged but never required (sides) are never flagged. the check is a warning the screen can
// override (need_ok), not a hard block
var slotGap_ = function (live, incoming, items) {
  var have = {}, need = {}, menu = {}, name = {};
  var addHave = function (line, it) {
    if (!it || !it.slot) return;
    var k = it.category_id + '\u0000' + String(it.slot).toLowerCase();
    have[k] = (have[k] || 0) + (parseInt(line.qty, 10) || 0);
    if (!name[k]) name[k] = String(it.slot);
  };
  // a bundle line's requirement stands wherever that line sits — already sent (live) or going out now (incoming)
  var eachLine = function (l) {
    var it = items[Number(l.menu_item_id)];
    if (!it) return;
    addHave(l, it);
    if (it.required_slots) {
      var q = parseInt(l.qty, 10) || 0;
      Object.keys(it.required_slots).forEach(function (s) {
        var k = it.category_id + '\u0000' + String(s).toLowerCase();
        need[k] = (need[k] || 0) + q * (parseInt(it.required_slots[s], 10) || 1);
        if (!menu[k]) menu[k] = it.item_name;
        if (!name[k]) name[k] = String(s);
      });
    }
  };
  (live || []).forEach(eachLine);
  (incoming || []).forEach(eachLine);
  var gaps = [];
  Object.keys(need).forEach(function (k) {
    var n = need[k], h = have[k] || 0, slot = name[k] || String(k.split('\u0000')[1]);
    if (h < n) gaps.push({ menu: menu[k], slot: slot, need: n, have: h, short: n - h });
    else if (h > n) gaps.push({ menu: menu[k], slot: slot, need: n, have: h, over: h - n });
  });
  return gaps;
};
var slotMsg_ = function (gaps) {
  return gaps.map(function (g) {
    if (g.over) return g.menu + ': ' + g.over + ' extra ' + g.slot + (g.over === 1 ? '' : 's') + ' (' + g.have + ' of ' + g.need + ')';
    return g.menu + ': ' + g.short + ' ' + g.slot + (g.short === 1 ? '' : 's') + ' not chosen (' + g.have + ' of ' + g.need + ')';
  }).join('; ');
};
// one head + one advice per direction, so the warning reads right whichever way the menu is off
var slotWarn_ = function (gaps) {
  var sh = gaps.some(function (g) { return g.short; }), ov = gaps.some(function (g) { return g.over; });
  if (sh && ov) return { head: 'Menu needs fixing: ', advice: 'Fix the picks' };
  if (ov) return { head: 'Menu has extras: ', advice: 'Remove the extras' };
  return { head: 'Menu not complete: ', advice: 'Pick the missing choices' };
};

// F3: every draft line freezes and lands on a ticket, one ticket per station. the screen's own list goes with the call, so nothing waits for autosave
// the screen's key makes a retry after a dropped reply answer "already sent" instead of double-sending
function sendToKitchen(tok, id, day, lines, ck, override) {
  ck = str_(ck, 40);
  return api_(tok, 'orders', 'a', function (me) {
    lines = [].concat(lines || []); if (!lines.length) return err_('Add an item first.');
    return withLock_(function () {
      if (!dayOpen_()) return needDay_(me.role);
      var o = JDB.byId(TB.ORD, id, day); if (!o) return err_('This order no longer exists.');
      if (!ownOrderEdit_(me, o)) return err_('Access denied');
      if (ck) {
        var seen = safeParse_(CACHE_.get('osend_' + ck), null);
        if (seen && String(seen.o) === String(o.id)) return ok_({ message: 'Already sent' + (seen.n ? ': ' + seen.n : '') + '.', already: 1 });
        if (String(o.send_key || '') === ck) {
          var wn = orderDays_(o.created), nos0 = JDB.all(TB.TIX, wn[0], wn[1]).filter(function (t) { return String(t.order_id) === String(o.id) && (t.round_no || 0) === Number(o.send_round); }).map(function (t) { return t.ticket_no; }).join(', ');
          return ok_({ message: 'Already sent' + (nos0 ? ': ' + nos0 : '') + '.', already: 1 });
        }
      }
      var stop = orderOpen_(o, me); if (stop) return stop;
      // fresh from the sheet, not the cache: the kitchen may have flipped Sold out a second ago
      var items = JDB.map(TB.ITEM), cats = JDB.map(TB.CAT);
      for (var i = 0; i < lines.length; i++) {
        var it0 = items[Number(lines[i].menu_item_id)];
        if (!it0 || !Number(it0.is_active)) return err_('An item on this order left the menu.');
        if (Number(it0.is_sold_out)) return { success: false, message: it0.item_name + ' just sold out. Remove it to send the rest.', sold: it0.id, help: { steps: ['Tap the line under Not sent', 'Press **Remove**, then send again'], acts: [] } };
      }
      if (!override) {
        var dw = orderDays_(o.created);
        var gaps = slotGap_(JDB.all(TB.LINE, dw[0], dw[1]).filter(function (l) { return l.order_id === o.id && LIVE_LINE[l.status]; }), lines, items);
        if (gaps.length) { var sw = slotWarn_(gaps); return { success: false, need_ok: 1, message: sw.head + slotMsg_(gaps) + ' ' + sw.advice + ', or send anyway.', gaps: gaps, help: { steps: ['Open the order', sw.advice + ', then send again'], acts: [] } }; }
      }
      // seated by the host or the counter: the first waiter to send items takes the table
      if (!hasCap_(me.role, 'orders.assign_waiter') && !isWaiter_(o.waiter)) o = JDB.update(TB.ORD, o.id, { waiter: me.u }, o.created);
      var r = syncDraft_(o, lines, me.u); if (r.bad) return r.bad;
      var w = orderDays_(o.created), all = JDB.all(TB.LINE, w[0], w[1]).filter(function (l) { return l.order_id === o.id; }), drafts = all.filter(function (l) { return l.status === 'draft'; }), round = all.reduce(function (m, l) { return Math.max(m, l.round_no || 0); }, 0) + 1, by = {}, now = nowIso_();
      if (!drafts.length) return err_('Add an item first.');
      var froz = {}; drafts.forEach(function (l) {
        var it = items[l.menu_item_id], c = cats[it.category_id] || {}, st = c.station || 'kitchen';
        froz[l.id] = { item_name: it.item_name, local_name: it.local_name || '', category_name: c.category_name || '', station: st, tax_group: c.tax_group || 'standard', prep_minutes: it.prep_minutes, unit_price: it.price_amount, line_amount: round_(l.qty * it.price_amount), round_no: round, status: 'sent' }; (by[st] = by[st] || []).push(l.id);
      });
      var tix = JDB.insertMany(TB.TIX, Object.keys(by).map(function (st) { return { ticket_no: ticketNext_(o.business_date), business_date: o.business_date, order_id: o.id, order_no: o.order_no, table_label: o.table_label, waiter: o.waiter, station: st, round_no: round, target_minutes: by[st].reduce(function (m, id2) { return Math.max(m, froz[id2].prep_minutes); }, 1), status: 'new', sent_at: now, ready_at: '', served_at: '', prep_seconds: 0, recall_count: 0, created_by: me.u }; }));
      tix.forEach(function (k) { by[k.station].forEach(function (id2) { froz[id2].ticket_id = k.id; }); });
      try { JDB.patchMany(TB.LINE, drafts.map(function (l) { return l.id; }), function (l) { return froz[l.id]; }, w[0], w[1]); }
      catch (e) { JDB.patchMany(TB.TIX, tix.map(function (k) { return k.id; }), { deleted: 1 }, w[0], w[1]); throw e; }   // lines stayed draft: no ticket may survive them
      var nos = tix.map(function (k) { return k.ticket_no; }).join(', ');
      if (ck) { JDB.update(TB.ORD, o.id, { send_key: ck, send_round: round }, o.created); CACHE_.put('osend_' + ck, JSON.stringify({ o: o.id, n: nos }), 21600); }   // the key outlives the reply, so a retry can't double-send
      bump_('orders', 'kds', 'floor'); addLog_(me.u, 'order.send', o.order_no + ' · ' + nos + ' · ' + drafts.length + ' line(s) [o:' + o.id + ']');
      return ok_({ message: 'Sent to kitchen: ' + nos + '.' });
    });
  });
}
function saveOrderNote(tok, id, day, note) {
  return api_(tok, 'orders', 'e', function (me) {
    return withLock_(function () {
      var o = JDB.byId(TB.ORD, id, day); if (!o) return err_('This order no longer exists.');
      if (!ownOrderEdit_(me, o)) return err_('Access denied');
      JDB.update(TB.ORD, o.id, { order_note: str_(note, 255), updated_by: me.u }, o.created); bump_('orders', 'kds');
      return ok_({ message: 'Note saved.' });
    });
  });
}
// nothing was served: the table frees and no visit is counted
function cancelOrder(tok, id, day, reason) {
  return api_(tok, 'orders', 'd', function (me) {
    var why = str_(reason, 120); if (!why) return err_('Say why this order is cancelled.');
    return withLock_(function () {
      var o = JDB.byId(TB.ORD, id, day); if (!o) return err_('This order no longer exists.');
      if (!ownOrderEdit_(me, o)) return err_('Access denied');
      if (o.status !== 'open') return err_('Only an open order can be cancelled.');
      var w = orderDays_(o.created), mine = JDB.all(TB.LINE, w[0], w[1]).filter(function (l) { return l.order_id === o.id; });
      if (mine.some(function (l) { return LIVE_LINE[l.status]; })) return { success: false, message: 'This table has items with the kitchen.', help: { steps: ['Void the items that were not made', 'Bill the rest, or mark them on the house'], acts: [] } };
      JDB.patchMany(TB.LINE, mine.filter(function (l) { return l.status === 'draft'; }).map(function (l) { return l.id; }), { deleted: 1 }, w[0], w[1]);
      JDB.update(TB.ORD, o.id, { status: 'cancelled', cancel_reason: why, updated_by: me.u }, o.created);
      JDB.update(TB.RES, o.reservation_id, { status: 'cancelled', closed_reason: why, updated_by: me.u }, o.business_date);
      bump_('orders', 'floor', 'res'); addLog_(me.u, 'order.cancel', o.order_no + ' · ' + why + ' [o:' + o.id + '] [r:' + o.reservation_id + ']');
      return ok_({ message: 'Order cancelled. ' + o.table_label + ' is free.' });
    });
  });
}

// ============== Kitchen Display ==============
// what the kitchen must see: live tickets oldest first, plus cancelled ones for a moment so a void can't pass unnoticed
function kdsBoard_() {
  var from = activeFrom_(), now = Date.now(), keep = cfgN_('kds_cancel_show_minutes') * 60000, ords = {}, lines = {}, all = JDB.all(TB.TIX, from), day = dayOpen_(), made = {};
  var show = all.filter(function (k) { return k.status === 'new' || k.status === 'ready' || (k.status === 'cancelled' && now - Date.parse(k.updated) < keep); });
  // tickets finished today, per station: the strip's Made today and its average
  all.forEach(function (k) { if ((k.status !== 'ready' && k.status !== 'served') || (day && k.business_date !== day.business_date)) return; var m = made[k.station] || (made[k.station] = { n: 0, sec: 0 }); m.n++; m.sec += k.prep_seconds || 0; });
  show.forEach(function (k) { lines[k.id] = []; });
  JDB.all(TB.LINE, from).forEach(function (l) { if (lines[l.ticket_id]) lines[l.ticket_id].push({ id: l.id, qty: l.qty, item_name: l.item_name, local_name: l.local_name || '', note: l.note || '', status: l.status }); });
  JDB.all(TB.ORD, from).forEach(function (o) { ords[o.id] = o; });
  return {
    made: made, tickets: show.sort(function (a, b) { return a.sent_at < b.sent_at ? -1 : 1; }).map(function (k) {
      var o = tixOut_(k), x = ords[k.order_id] || {}; o.lines = lines[k.id]; o.order_note = x.order_note || '';
      // a counter order has no table to call: it is called by name
      o.counter = x.table_id === 0 ? 1 : 0; o.guest = o.counter && x.guest_name !== 'Counter guest' ? x.guest_name || '' : ''; o.party = o.counter ? 0 : x.party_size || 0; return o;
    })
  };
}
function getKdsBoard(tok) {
  return api_(tok, 'kds', 'v', function () {
    var v = vers_(['kds', 'tick']), k = 'kb_' + v.kds + '.' + v.tick, o = safeParse_(CACHE_.get(k), null);
    if (!o) { o = kdsBoard_(); cachePut_(k, o, 120); }
    o.server_now = Date.now(); return ok_({ data: o });   // screens time from this, not from their own clock
  });
}
// one pass over the live tickets feeds the kitchen badge, the waiters' Ready badge and Needs attention
function kdsCounts_() {
  var now = Date.now(), o = { fresh: 0, late: 0, ready: 0, ready_by: {} };
  JDB.all(TB.TIX, activeFrom_()).forEach(function (k) {
    if (k.status === 'new') { o.fresh++; if (now - Date.parse(k.sent_at) >= k.target_minutes * 60000) o.late++; }
    else if (k.status === 'ready') { o.ready++; o.ready_by[k.waiter] = (o.ready_by[k.waiter] || 0) + 1; }
  });
  return o;
}
// the only way a ticket moves. ready · served · recall; anything else is refused here, whatever the screen sent
// kds.advance may be limited to some stations ({stations:['kitchen']}); a bare grant covers every station
var canKds_ = function (me, st) { return hasCap_(me.role, 'kds.advance') && stationOk_(me.role, 'kds.advance', st); };
var canServe_ = function (me, st) { return hasCap_(me.role, 'orders.serve') || (hasCap_(me.role, 'kds.serve') && (st ? stationOk_(me.role, 'kds.serve', st) : true)); };
var served_ = function (k, at) { var ready = k.ready_at || at; return { status: 'served', ready_at: ready, served_at: at, prep_seconds: k.prep_seconds || Math.round((Date.parse(ready) - Date.parse(k.sent_at)) / 1000) }; };
function markTicket(tok, id, day, to) {
  return api_(tok, null, null, function (me) {
    if (['ready', 'served', 'recall'].indexOf(to) === -1) return err_('That move is not allowed.');
    return withLock_(function () {
      var k = JDB.byId(TB.TIX, id, day); if (!k) return err_('This ticket no longer exists.');
      var o = JDB.byId(TB.ORD, k.order_id, k.created), now = nowIso_(), p = null, act = 'ticket.' + to, stale = function (w) { return { success: false, stale: 1, message: 'Already marked ' + w + ' by another screen.' }; };
      if (k.status === 'cancelled') return stale('Cancelled');
      if (to === 'ready') {
        if (!canKds_(me, k.station)) return err_('Access denied'); if (k.status !== 'new') return stale(k.status === 'served' ? 'Served' : 'Ready');
        p = { status: 'ready', ready_at: now, prep_seconds: Math.round((Date.now() - Date.parse(k.sent_at)) / 1000) };
      }
      else if (to === 'served') { if (k.status === 'served') return stale('Served'); if (k.status === 'new' ? !canKds_(me, k.station) : !canServe_(me, k.station)) return err_('Access denied'); p = served_(k, now); }
      else {
        if (o && o.status === 'paid' && o.is_table_released && o.source !== 'pos') return err_('This table has already paid.');
        if (k.status === 'ready') { if (!canKds_(me, k.station)) return err_('Access denied'); p = { status: 'new', ready_at: '', prep_seconds: 0, recall_count: (k.recall_count || 0) + 1 }; }
        else if (k.status === 'served') { if (!canServe_(me, k.station)) return err_('Access denied'); var open = dayOpen_(); if (!open || k.business_date !== open.business_date) return err_('A ticket can be recalled the same business day only.'); p = { status: 'ready', served_at: '', recall_count: (k.recall_count || 0) + 1 }; }
        else return stale('New');
      }
      JDB.update(TB.TIX, k.id, p, k.created);
      if (to === 'ready') notify_(isWaiter_(k.waiter) ? k.waiter : waiters_().concat(k.waiter), 'info', 'Food ready', k.table_label + ': ticket ' + k.ticket_no + ' is ready to serve.', null, 'food_ready');
      bump_('kds', 'floor', 'orders'); addLog_(me.u, act, k.ticket_no + ' · ' + k.table_label + ' [o:' + k.order_id + ']');
      return ok_({ message: to === 'ready' ? 'Marked Ready.' : to === 'served' ? 'Marked Served.' : 'Recalled.' });
    });
  });
}
// the waiter's one tap: everything Ready for this table goes out
function markOrderServed(tok, id, day) {
  return api_(tok, null, null, function (me) {
    if (!canServe_(me)) return err_('Access denied');
    return withLock_(function () {
      var o = JDB.byId(TB.ORD, id, day); if (!o) return err_('This order no longer exists.');
      var w = orderDays_(o.created), now = nowIso_(), list = JDB.all(TB.TIX, w[0], w[1]).filter(function (k) { return k.order_id === o.id && k.status === 'ready'; });
      if (!list.length) return { success: false, stale: 1, message: 'Nothing is waiting for this table.' };
      JDB.patchMany(TB.TIX, list.map(function (k) { return k.id; }), function (k) { return served_(k, now); }, w[0], w[1]);
      bump_('kds', 'floor', 'orders'); addLog_(me.u, 'ticket.served', list.map(function (k) { return k.ticket_no; }).join(', ') + ' · ' + o.table_label + ' [o:' + o.id + ']');
      return ok_({ message: 'Marked Served.' });
    });
  });
}
// the last tickets bumped off the screen, newest first
function getRecallTickets(tok) {
  return api_(tok, 'kds', 'v', function () {
    // the same rule markTicket follows: gone home = paid and the table cleared, a counter sale is paid from the start
    var from = activeFrom_(), gone = {}, who = {}, items = {}; JDB.all(TB.ORD, from).forEach(function (o) { if (o.status === 'paid' && o.is_table_released && o.source !== 'pos') gone[o.id] = 1; who[o.id] = o.table_id === 0 && o.guest_name !== 'Counter guest' ? o.guest_name : ''; });
    var list = JDB.all(TB.TIX, from).filter(function (k) { return (k.status === 'ready' || k.status === 'served') && !gone[k.order_id]; }).sort(function (a, b) { return (a.served_at || a.ready_at || '') < (b.served_at || b.ready_at || '') ? 1 : -1; }).slice(0, cfgN_('kds_recall_count') || 20);
    list.forEach(function (k) { items[k.id] = []; });
    JDB.all(TB.LINE, from).forEach(function (l) { if (items[l.ticket_id] && l.status !== 'void') items[l.ticket_id].push(l.qty + ' × ' + l.item_name); });
    return ok_({ data: list.map(function (k) { var o = tixOut_(k); o.items = items[k.id].join(', '); o.guest = who[k.order_id] || ''; return o; }) });
  });
}
// a wall screen stays signed in past the normal session, but never past kds_session_hours from sign-in
function renewKdsSession(tok) {
  return api_(tok, 'kds', 'v', function (me) {
    var k = 's0_' + tok, t0 = Number(CACHE_.get(k)) || Date.now();
    if (Date.now() - t0 >= cfgN_('kds_session_hours') * 3600000) return ok_({ renewed: false });
    CACHE_.put('s_' + tok, me.u, 21600); CACHE_.put(k, String(t0), 21600);
    if (CACHE_.get('su_' + me.u) === tok) CACHE_.put('su_' + me.u, tok, 21600);
    return ok_({ renewed: true });
  });
}

// ============== Move and join tables ==============
// F11: the order, its booking, live tickets and any unpaid bill follow the guests. paid bills keep the label they printed
function setOrderTables_(o, ids, by) {
  var tb = JDB.map(TB.TBL), label = ids.map(function (i) { return tb[i].table_label; }).join(' + '), w = orderDays_(o.created), f = { table_id: ids[0], joined_table_ids: ids.slice(1) };
  JDB.update(TB.ORD, o.id, { table_id: f.table_id, joined_table_ids: f.joined_table_ids, table_label: label, updated_by: by }, o.created);
  JDB.update(TB.RES, o.reservation_id, f, o.business_date);
  JDB.patchMany(TB.TIX, JDB.all(TB.TIX, w[0], w[1]).filter(function (k) { return k.order_id === o.id && (k.status === 'new' || k.status === 'ready'); }).map(function (k) { return k.id; }), { table_label: label }, w[0], w[1]);
  JDB.patchMany(TB.BILL, billsOf_(o).filter(function (b) { return b.status === 'unpaid'; }).map(function (b) { return b.id; }), { table_label: label }, w[0], w[1]);
  bump_('floor', 'orders', 'kds', 'res', 'bills');
  return label;
}
// checks shared by move and join: the order is live, and every new table is really free
function tablesMove_(id, day, want, me) {
  var o = JDB.byId(TB.ORD, id, day); if (!o) return { bad: err_('This order no longer exists.') }; if (!ownOrderEdit_(me, o)) return { bad: err_('Access denied') };
  if (!isLive_(o)) return { bad: err_('This table is already closed.') };
  var tb = JDB.map(TB.TBL), bad = want.filter(function (i) { return !tb[i] || !Number(tb[i].is_active); })[0]; if (bad != null) return { bad: err_('That table is no longer available.') };
  var mine = tablesOf_(o), taken = JDB.all(TB.ORD, activeFrom_()).filter(function (x) { return x.id !== o.id && onTable_(x) && tablesOf_(x).some(function (i) { return want.indexOf(i) !== -1; }); })[0];
  if (taken) return { bad: err_(want.map(function (i) { return tb[i].table_label; }).join(', ') + ' is taken.') };
  return { o: o, mine: mine, tb: tb };
}
var seatsOf_ = function (ids, tb) { return ids.reduce(function (a, i) { return a + (tb[i] ? tb[i].seats : 0); }, 0); };
function moveOrder(tok, id, day, tableId) {
  return api_(tok, 'floor', 'e', function (me) {
    tableId = Number(tableId); if (!tableId) return err_('Choose a table.');
    return withLock_(function () {
      var c = tablesMove_(id, day, [tableId], me); if (c.bad) return c.bad;
      var ids = [tableId].concat(c.mine.slice(1).filter(function (i) { return i !== tableId; })), from = c.o.table_label, label = setOrderTables_(c.o, ids, me.u);
      addLog_(me.u, 'order.move', c.o.order_no + ' · ' + from + ' → ' + label + ' [o:' + c.o.id + '] [t:' + tableId + ']');
      return ok_({ message: 'Moved to ' + label + '.', warn: c.o.party_size > seatsOf_(ids, c.tb) ? label + ' seats ' + seatsOf_(ids, c.tb) + '. Join another table.' : '' });
    });
  });
}
function joinTables(tok, id, day, tableIds) {
  return api_(tok, 'floor', 'e', function (me) {
    var want = [].concat(tableIds || []).map(Number).filter(Boolean); if (!want.length) return err_('Choose a table to join.');
    return withLock_(function () {
      var c = tablesMove_(id, day, want, me); if (c.bad) return c.bad;
      var ids = c.mine.concat(want.filter(function (i) { return c.mine.indexOf(i) === -1; })), label = setOrderTables_(c.o, ids, me.u);
      addLog_(me.u, 'order.join', c.o.order_no + ' · ' + label + ' [o:' + c.o.id + ']');
      return ok_({ message: 'Joined: ' + label + '.' });
    });
  });
}
// a joined table goes back to the floor; the main table always stays
function splitTables(tok, id, day, tableId) {
  return api_(tok, 'floor', 'e', function (me) {
    tableId = Number(tableId);
    return withLock_(function () {
      var c = tablesMove_(id, day, [], me); if (c.bad) return c.bad;
      if (c.mine.indexOf(tableId) < 1) return err_('That table isn\'t joined to this order.');
      var ids = c.mine.filter(function (i) { return i !== tableId; }), label = setOrderTables_(c.o, ids, me.u);
      addLog_(me.u, 'order.join', c.o.order_no + ' · separated, now ' + label + ' [o:' + c.o.id + ']');
      return ok_({ message: 'Separated. Now ' + label + '.', warn: c.o.party_size > seatsOf_(ids, c.tb) ? label + ' seats ' + seatsOf_(ids, c.tb) + '.' : '' });
    });
  });
}

// ============== Approvals ==============
// every protected action has its own approval capability. a holder acts alone; anyone else borrows a
// holder's PIN, and the record names who approved. the PIN itself is never logged or returned.
var PIN_MAX = 5, PIN_LOCK = 600;
var approvers_ = function (cap) {
  var ix = uix_();
  return Object.keys(ix).filter(function (n) { return ix[n][1] === 'Active' && hasCap_(ix[n][0], cap); });
};
function pinCheck_(pin, u, self) {
  var p = str_(pin, 12); if (!p) return '';
  if (!/^\d{4,6}$/.test(p)) return 'A PIN is 4 to 6 digits.';
  for (var i = 1; i < u.data.length; i++) if (i !== self && String(u.data[i][U.PIN]) === p && u.data[i][U.STATUS] === 'Active') return 'Choose a different PIN.';
  return '';
}
function approveBy_(me, pin, what, cap, mustReauth) {
  var own = hasCap_(me.role, cap), action = String(cap || 'approval'), label = what || 'an approval';
  if (own && !mustReauth) return { by: me.u };
  // throttle each user separately for each approval type, so a coupon failure doesn't spend the void budget
  var k = 'pinf_' + String(me.u) + '_' + action, fails = Number(CACHE_.get(k)) || 0;
  if (fails >= PIN_MAX) return { bad: err_('Too many tries. Ask a manager to come over.') };
  var p = String(pin == null ? '' : pin), narrow = p.trim().slice(0, 12), u, i, r, hit = null;
  if (!narrow) return { bad: { success: false, need_pin: 1, message: own ? 'Enter your PIN (or your login password) to confirm.' : 'This needs a manager\'s approval.' } };
  u = userRows_();
  for (i = 1; i < u.data.length; i++) { r = u.data[i]; if (r[U.STATUS] === 'Active' && r[U.PIN] && String(r[U.PIN]) === narrow && hasCap_(r[U.ROLE], cap)) { hit = r[U.NAME]; break; } }
  if (!hit && own) {                                     // a capability holder can re-auth with their own login password too
    i = uRow_(u, me.u); r = i === -1 ? null : u.data[i];
    if (r && r[U.STATUS] === 'Active' && p.length <= 200 && pwdVerify_(p, r[U.PWD])) hit = me.u;
  }
  if (hit) {
    CACHE_.remove(k);
    if (hit === me.u) addLog_(me.u, 'approval.reauth', label + ' - re-authenticated by ' + hit + ' [' + action + ']');
    else addLog_(me.u, 'approval.pin', label + ' - approved by ' + hit + ' [' + action + ']');
    return { by: String(hit) };
  }
  var n = fails + 1; CACHE_.put(k, String(n), PIN_LOCK);
  addLog_(me.u, 'approval.pin_failed', label + ' - wrong PIN (' + n + '/' + PIN_MAX + ') [' + action + ']');
  if (n >= PIN_MAX) { notify_(approvers_(cap), 'warning', 'PIN tries', me.u + ' entered a wrong PIN ' + PIN_MAX + ' times for ' + label + '.', null, 'pin_tries'); return { bad: err_('Too many tries. Ask a manager to come over.') }; }
  return { bad: { success: false, need_pin: 1, message: 'That PIN isn\'t right.' } };
}

// ============== Voids and comps ==============
var reasonsOf_ = function (k) { return String(cfg_(k) || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); };
var billsOf_ = function (o) { var w = orderDays_(o.created); return JDB.all(TB.BILL, w[0], w[1]).filter(function (b) { return b.order_id === o.id; }); };
// items changed under an unpaid bill: it can't stand. it keeps its number as void, the order goes back to open.
// any coupon applied to the dropped bill returns to open (the bill never happened, so the guest keeps it)
function dropUnpaid_(o, why, by) {
  var w = orderDays_(o.created), bills = billsOf_(o).filter(function (b) { return b.status === 'unpaid'; }), ids = bills.map(function (b) { return b.id; }), released = 0;
  if (ids.length) {
    JDB.patchMany(TB.BILL, ids, { status: 'void', void_reason: why, voided_by: by, voided_at: nowIso_() }, w[0], w[1]);
    bills.forEach(function (b) {
      if (!b.coupon_id) return;
      var c = JDB.byId(TB.COUPON, b.coupon_id, b.created);
      if (!c || couponState_(c) !== 'redeemed') return;
      JDB.update(TB.COUPON, c.id, { status: 'open', redeemed_at: '', redeemed_by: '', redeemed_bill_id: 0, substitute_item: '' }, c.created);
      addLog_(by, 'coupon.release', (c.code || '#' + c.id) + ' · ' + b.bill_no + ' voided [b:' + b.id + '] [c:' + c.id + ']'); released++;
    });
  }
  JDB.update(TB.ORD, o.id, { status: 'open', billed_at: '', updated_by: by }, o.created);
  bump_('bills', 'orders', 'floor'); if (released) bump_('coupons', 'guests'); return ids.length;
}
// F5: void = not made, not charged. comp = made, not charged. part of a line splits it first, so the rest stays sent
function adjustLine(tok, id, day, d) {
  d = d || {};
  return api_(tok, 'orders', 'e', function (me) {
    var kind = d.kind === 'comp' ? 'comp' : 'void', why = str_(d.reason, 120); if (!why) return err_('Choose a reason.');
    return withLock_(function () {
      var l = JDB.byId(TB.LINE, id, day); if (!l) return err_('This line no longer exists.');
      if (l.status !== 'sent') return err_('Only an item sent to the kitchen can be changed here.');
      var o = JDB.byId(TB.ORD, l.order_id, day); if (!o) return err_('This order no longer exists.');
      if (!ownOrderEdit_(me, o)) return err_('Access denied');
      if (o.status !== 'open' && o.status !== 'billed') return err_('This order is closed.');
      if (billsOf_(o).some(function (b) { return b.status === 'paid'; })) return err_('Part of this bill is paid, so its items can\'t change.');
      var qty = d.qty == null || d.qty === '' ? l.qty : parseInt(d.qty, 10); if (!(qty >= 1) || qty > l.qty) return err_('Choose 1 to ' + l.qty + '.');
      var a = approveBy_(me, d.pin, kind + ' of ' + l.item_name, 'approvals.' + kind, true); if (a.bad) return a.bad;
      var stamp = { status: kind, adjust_reason: why, adjusted_by: me.u, approved_by: a.by === me.u ? '' : a.by, adjusted_at: nowIso_() }, w = orderDays_(o.created);
      if (qty === l.qty) JDB.update(TB.LINE, l.id, stamp, l.created);
      else {
        var part = {}; Object.keys(l).forEach(function (k) { if (['id', 'created', 'updated', 'deleted'].indexOf(k) === -1) part[k] = l[k]; }); Object.keys(stamp).forEach(function (k) { part[k] = stamp[k]; }); part.qty = qty; part.line_amount = round_(qty * l.unit_price); part.created = l.created;
        JDB.update(TB.LINE, l.id, { qty: l.qty - qty, line_amount: round_((l.qty - qty) * l.unit_price) }, l.created); JDB.insert(TB.LINE, part);
      }
      // a ticket with nothing left to make leaves the kitchen, loudly
      if (kind === 'void' && l.ticket_id) {
        var k = JDB.byId(TB.TIX, l.ticket_id, day), left = JDB.all(TB.LINE, w[0], w[1]).filter(function (x) { return x.ticket_id === l.ticket_id && x.status !== 'void'; });
        if (k && !left.length && (k.status === 'new' || k.status === 'ready')) JDB.update(TB.TIX, k.id, { status: 'cancelled' }, k.created);
      }
      var dropped = o.status === 'billed' ? dropUnpaid_(o, 'Items changed', me.u) : 0;
      bump_('orders', 'kds', 'floor', 'bills');
      addLog_(me.u, 'item.' + kind, qty + ' × ' + l.item_name + ' · ' + why + (a.by !== me.u ? ' · approved by ' + a.by : '') + ' [o:' + o.id + ']');
      return ok_({ message: (kind === 'void' ? 'Voided ' : 'On the house: ') + qty + ' × ' + l.item_name + '.', warn: dropped ? 'The bill was removed because its items changed. Make a new one.' : '' });
    });
  });
}

// ============== Bills ==============
var BILL_METHODS = ['cash', 'card', 'online'], DISC_TYPES = ['none', 'percent', 'fixed'];
function billCounts_() { var n = 0; JDB.all(TB.BILL, activeFrom_()).forEach(function (b) { if (b.status === 'unpaid') n++; }); return { unpaid: n }; }
// what an order can charge: sent lines at their frozen price, comps at zero
function billLines_(o) {
  var w = orderDays_(o.created);
  return JDB.all(TB.LINE, w[0], w[1]).filter(function (l) { return l.order_id === o.id && LIVE_LINE[l.status]; }).map(function (l) { return { item_name: l.item_name, local_name: l.local_name || '', qty: l.qty, unit_price: l.unit_price, line_amount: l.line_amount, tax_group: l.tax_group, is_comp: l.status === 'comp' ? 1 : 0, share: '' }; });
}
var mathOf_ = function (lines, party, p) { return billMath_(lines, { cfg: cfgAll_(), taxes: taxRows_(), party: party, method: p.payment_method, discount_type: p.discount_type, discount_value: p.discount_value, is_tax_exempt: p.is_tax_exempt, is_service_removed: p.is_service_removed, tip_amount: p.tip_amount, tip_percent: p.tip_percent, amount_tendered: p.amount_tendered }); };
// the figures a bill stores, straight from billMath_
var billFig_ = function (m) { return { subtotal_amount: m.subtotal_amount, exempt_removed_amount: m.exempt_removed_amount, discount_amount: m.discount_amount, discounted_amount: m.discounted_amount, service_rate: m.service_rate, service_amount: m.service_amount, tax_lines: m.tax_lines, tax_total: m.tax_total, total_amount: m.total_amount, rounding_amount: m.rounding_amount, grand_total: m.grand_total, tip_amount: m.tip_amount, amount_paid: m.amount_paid, change_amount: m.change_amount }; };
function billNew_(o, lines, split, by) {
  var p = { payment_method: 'cash', discount_type: 'none', discount_value: 0, is_tax_exempt: 0, is_service_removed: 0 }, c = cfgAll_(), f = billFig_(mathOf_(lines, o.party_size, p)), y = today_().slice(0, 4);
  var b = { bill_no: seqNext_(c.bill_prefix, y, 5), order_id: o.id, order_no: o.order_no, business_date: o.business_date, table_label: o.table_label, guest_id: o.guest_id, guest_name: o.guest_name, party_size: o.party_size, waiter: o.waiter, split_mode: (split || {}).mode || 'none', split_index: (split || {}).index || 1, split_count: (split || {}).count || 1, lines: lines, price_mode: c.price_mode, currency_code: c.currency_code, currency_decimals: Number(c.currency_decimals), is_tax_exempt: 0, exempt_ref: '', discount_type: 'none', discount_value: 0, discount_reason: '', discount_approved_by: '', service_label: c.service_charge_label, is_service_removed: 0, payment_method: 'cash', payment_ref: '', amount_tendered: 0, status: 'unpaid', paid_at: '', paid_by: '', void_reason: '', voided_by: '', void_approved_by: '', voided_at: '', replaces_bill_id: (split || {}).replaces || null, print_count: 0, created_by: by };
  Object.keys(f).forEach(function (k) { b[k] = f[k]; }); return b;
}
// F6: one click. draft lines stop it, unserved food only asks first
function generateBill(tok, id, day, force, ikey) {
  return api_(tok, 'bills', 'a', function (me) {
    return withLock_(function () {
      var ik = idemKey_(me, 'generateBill', ikey), dup = idemGet_(ik); if (dup) return dup;
      if (!dayOpen_()) return needDay_(me.role);
      var o = JDB.byId(TB.ORD, id, day); if (!o) return err_('This order no longer exists.');
      var open = billsOf_(o).filter(function (b) { return b.status === 'unpaid'; })[0]; if (open) return ok_({ message: 'This bill is already out.', bill: { id: open.id, created: open.created } });
      if (o.status !== 'open') return err_('This order is closed.');
      var w = orderDays_(o.created), lines = JDB.all(TB.LINE, w[0], w[1]).filter(function (l) { return l.order_id === o.id; }), drafts = lines.filter(function (l) { return l.status === 'draft'; }).reduce(function (a, l) { return a + l.qty; }, 0);
      if (drafts) return { success: false, message: drafts + ' item' + (drafts === 1 ? ' hasn\'t' : 's haven\'t') + ' gone to the kitchen. Send or remove them.', help: { steps: ['Open the order', 'Press **Send to kitchen**, or remove the lines'], acts: [] } };
      if (!lines.some(function (l) { return LIVE_LINE[l.status]; })) return err_('This order has nothing to bill.');
      var waiting = JDB.all(TB.TIX, w[0], w[1]).filter(function (k) { return k.order_id === o.id && (k.status === 'new' || k.status === 'ready'); }).map(function (k) { return k.id; }), n = lines.filter(function (l) { return l.status === 'sent' && waiting.indexOf(l.ticket_id) !== -1; }).reduce(function (a, l) { return a + l.qty; }, 0);
      if (!force) {
        var gaps = slotGap_(lines.filter(function (l) { return LIVE_LINE[l.status]; }), null, JDB.map(TB.ITEM));
        if (n || gaps.length) {
          var warn = [];
          if (n) warn.push(n + ' item' + (n === 1 ? ' isn\'t' : 's aren\'t') + ' served yet');
          if (gaps.length) { var sw = slotWarn_(gaps); warn.push(sw.head.toLowerCase() + slotMsg_(gaps) + ' ' + sw.advice); }
          return { success: false, need_ok: 1, message: warn.join('. ') + ' Bill anyway?', help: { steps: ['Open the order', 'Complete the menu and serve the food, or press **Bill anyway**'], acts: [] } };
        }
      }
      var b = JDB.insert(TB.BILL, billNew_(o, billLines_(o), null, me.u));
      JDB.update(TB.ORD, o.id, { status: 'billed', billed_at: nowIso_(), updated_by: me.u }, o.created);
      bump_('bills', 'orders', 'floor'); addLog_(me.u, 'bill.generate', b.bill_no + ' · ' + o.table_label + ' · ' + fmtMoney_(b.grand_total) + ' [b:' + b.id + '] [o:' + o.id + ']');
      var out = ok_({ message: 'Bill ' + b.bill_no + ' is ready.', bill: { id: b.id, created: b.created } });
      idemPut_(ik, me, 'generateBill', out);
      return out;
    });
  });
}
var billListOut_ = function (b) { return { id: b.id, created: b.created, bill_no: b.bill_no, business_date: b.business_date, table_label: b.table_label, guest_id: b.guest_id, guest_name: b.guest_name, waiter: b.waiter, subtotal_amount: b.subtotal_amount, discount_amount: b.discount_amount, service_amount: b.service_amount, tax_total: b.tax_total, grand_total: b.grand_total, tip_amount: b.tip_amount, amount_paid: b.amount_paid, payment_method: b.payment_method, status: b.status, paid_at: b.paid_at || '', order_id: b.order_id, split_index: b.split_index, split_count: b.split_count }; };
function getBills(tok, from, to) {
  return api_(tok, 'bills', 'v', function (me) { var a = day_(from || today_()), b = day_(to || a); return ok_({ data: JDB.all(TB.BILL, a, addDays_(b, 1)).filter(function (x) { return x.business_date >= a && x.business_date <= b && ownBill_(me, x); }).map(billListOut_) }); });
}
function getBill(tok, id, day) {
  return api_(tok, 'bills', 'v', function (me) {
    var b = JDB.byId(TB.BILL, id, day); if (!b) return err_('This bill no longer exists.'); if (!ownBill_(me, b)) return err_('Access denied');
    var sib = billsOf_({ id: b.order_id, created: b.created }).filter(function (x) { return x.status !== 'void'; }).sort(function (x, y) { return (x.split_index || 1) - (y.split_index || 1); }).map(function (x) { return { id: x.id, created: x.created, bill_no: x.bill_no, status: x.status, grand_total: x.grand_total, split_index: x.split_index || 1, split_count: x.split_count || 1 }; });
    // the print renderers read b.coupons: the guest's open wallet is the receipt reminder page
    b.coupons = billCoupons_(b);
    return ok_({ record: b, siblings: sib, coupons: b.coupons });
  });
}
function getReplacedBills(tok, id, day) {
  return api_(tok, 'bills', 'v', function (me) { var b = JDB.byId(TB.BILL, id, day); if (!b || !ownBill_(me, b)) return ok_({ data: [] }); return ok_({ data: billsOf_(JDB.byId(TB.ORD, b.order_id, day) || { id: b.order_id, created: b.created }).filter(function (x) { return x.id !== b.id && (x.replaces_bill_id === b.id || x.id === b.replaces_bill_id); }).map(billOut_) }); });
}
// method, discount, service and exempt, checked here whatever the screen allowed. the screen's figures are ignored: billMath_ recomputes
function billApply_(b, p, me) {
  var q = { payment_method: pick_(p.payment_method, BILL_METHODS), discount_type: DISC_TYPES.indexOf(p.discount_type) === -1 ? 'none' : p.discount_type, discount_value: Number(p.discount_value) || 0, is_tax_exempt: Number(p.is_tax_exempt) ? 1 : 0, is_service_removed: Number(p.is_service_removed) ? 1 : 0, tip_amount: p.tip_amount, tip_percent: p.tip_percent, amount_tendered: p.amount_tendered };
  if (q.discount_type === 'none') q.discount_value = 0;
  if (q.discount_value < 0) return { bad: err_('A discount can\'t be negative.') };
  if (q.discount_type === 'percent' && q.discount_value > 100) return { bad: err_('The discount is more than the bill.') };
  var m = mathOf_(b.lines, b.party_size, q), base = m.subtotal_amount - m.exempt_removed_amount, why = str_(p.discount_reason, 120), ref = str_(p.exempt_ref, 60);
  if (q.discount_type === 'fixed' && q.discount_value > base) return { bad: err_('The discount is more than the bill.') };
  if (m.discount_amount > 0 && !why) return { bad: err_('Choose a reason for the discount.') };
  if (q.is_tax_exempt && !ref) return { bad: err_('Enter the ID or certificate number.') };
  var moved = q.discount_type !== b.discount_type || q.discount_value !== b.discount_value, pct = base ? m.discount_amount / base * 100 : 0, limit = maxPercent_(me.role, 'bills.discount');
  var over = moved && m.discount_amount > 0 && pct > limit, exempt = q.is_tax_exempt !== (b.is_tax_exempt ? 1 : 0) && q.is_tax_exempt, svc = q.is_service_removed && !b.is_service_removed && cfg_('service_charge_removable') !== '1', who = b.discount_approved_by || '', a;
  if (over) { a = approveBy_(me, p.pin, 'a discount above the limit', 'approvals.discount'); if (a.bad) return { bad: a.bad }; who = a.by === me.u ? '' : a.by; }
  else if (moved) who = '';
  if (exempt) { a = approveBy_(me, p.pin, 'a tax-exempt bill', 'approvals.tax_exempt'); if (a.bad) return { bad: a.bad }; }
  if (svc) { a = approveBy_(me, p.pin, 'removing the service charge', 'approvals.service_remove'); if (a.bad) return { bad: a.bad }; }
  var f = billFig_(m); Object.keys(q).forEach(function (k) { if (k !== 'tip_amount' && k !== 'tip_percent' && k !== 'amount_tendered') f[k] = q[k]; }); f.discount_reason = m.discount_amount ? why : ''; f.discount_approved_by = m.discount_amount ? who : ''; f.exempt_ref = q.is_tax_exempt ? ref : ''; f.price_mode = cfg_('price_mode'); f.service_label = cfg_('service_charge_label');
  return { f: f, m: m, q: q, moved: moved };
}
// a coupon owns the bill's discount: any other discount edit is refused until the coupon is released
function couponDiscountLocked_(b, p) {
  if (!b.coupon_id) return false;
  var dt = DISC_TYPES.indexOf(p.discount_type) === -1 ? 'none' : p.discount_type, dv = dt === 'none' ? 0 : (Number(p.discount_value) || 0);
  return dt !== (b.discount_type || 'none') || dv !== (Number(b.discount_value) || 0) || (str_(p.discount_reason, 120) !== String(b.discount_reason || ''));
}
function updateBill(tok, id, day, p) {
  p = p || {};
  return api_(tok, 'bills', 'e', function (me) {
    return withLock_(function () {
      var ik = idemKey_(me, 'updateBill', p.idem_key), dup = idemGet_(ik); if (dup) return dup;
      var b = JDB.byId(TB.BILL, id, day); if (!b) return err_('This bill no longer exists.');
      if (!ownBillEdit_(me, b)) return err_('Access denied');
      if (b.status !== 'unpaid') return err_('Only an unpaid bill can change.');
      if (couponDiscountLocked_(b, p)) return err_('This bill carries a coupon. Release the coupon to change the discount.');
      var r = billApply_(b, p, me); if (r.bad) return r.bad;
      JDB.update(TB.BILL, b.id, r.f, b.created); bump_('bills', 'floor');
      if (r.moved) addLog_(me.u, 'bill.discount', b.bill_no + ' · ' + fmtMoney_(r.f.discount_amount) + ' · ' + r.f.discount_reason + (r.f.discount_approved_by ? ' · approved by ' + r.f.discount_approved_by : '') + ' [b:' + b.id + ']');
      if (r.f.is_service_removed && !b.is_service_removed) addLog_(me.u, 'bill.service_removed', b.bill_no + ' [b:' + b.id + ']');
      if (r.f.is_tax_exempt && !b.is_tax_exempt) addLog_(me.u, 'bill.exempt', b.bill_no + ' · ' + r.f.exempt_ref + ' [b:' + b.id + ']');
      var out = ok_({ message: 'Bill updated.', record: JDB.byId(TB.BILL, b.id, b.created) });
      idemPut_(ik, me, 'updateBill', out);
      return out;
    });
  });
}

// ============== Payment ==============
// paid before the food came out: the guests are still there, so the table waits for Clear Table
function foodDue_(o) { if (cfg_('hold_paid_table') !== '1') return false; var w = orderDays_(o.created); return JDB.all(TB.TIX, w[0], w[1]).some(function (k) { return k.order_id === o.id && (k.status === 'new' || k.status === 'ready'); }); }
// the guest's spend, and on the order's last bill: order closed, booking completed, visit counted, table free unless food is on the way. inside the caller's lock
function paidOrder_(o, b, spent, last, at, by) {
  var g = JDB.byId(TB.GUEST, b.guest_id), gp = g ? { total_spent_amount: round_((g.total_spent_amount || 0) + spent) } : null, stay = false, counted = false;
  if (last) {
    stay = !o.is_table_released && foodDue_(o);
    JDB.update(TB.ORD, o.id, { status: 'paid', is_table_released: stay ? 0 : 1, paid_at: at, updated_by: by }, o.created);
    // a visit is a seating session (its reservation row, completed once) or an order that has no seating reservation of its own.
    // a replacement bill for a bill that was already paid (voided then paid again) does not count the visit twice
    var rs = o.reservation_id ? JDB.byId(TB.RES, o.reservation_id, o.business_date) : null, rep = b.replaces_bill_id ? JDB.byId(TB.BILL, b.replaces_bill_id, b.business_date) : null;
    if (rs) {
      if (rs.status !== 'completed') { JDB.update(TB.RES, rs.id, { status: 'completed', completed_at: at }, rs.created); if (gp) { gp.visit_count = (g.visit_count || 0) + 1; gp.last_visit_at = at; counted = true; } }
    } else if (gp && !(rep && rep.paid_at)) { gp.visit_count = (g.visit_count || 0) + 1; gp.last_visit_at = at; counted = true; }
  }
  if (gp) JDB.update(TB.GUEST, g.id, gp);
  return { stay: stay, counted: counted };
}
function clearTable(tok, id, day) {
  return api_(tok, null, null, function (me) {
    if (!hasPerm_(me.role, 'floor', 'e') && !hasPerm_(me.role, 'bills', 'e') && !hasPerm_(me.role, 'pos', 'a')) return err_('Access denied');
    return withLock_(function () {
      var o = JDB.byId(TB.ORD, id, day); if (!o) return err_('This order no longer exists.');
      if (o.status !== 'paid') return err_('This table has not paid yet.');
      if (!o.is_table_released) { JDB.update(TB.ORD, o.id, { is_table_released: 1, updated_by: me.u }, o.created); bump_('floor', 'orders'); addLog_(me.u, 'table.clear', o.table_label + ' [o:' + o.id + ']' + (o.table_id ? ' [t:' + o.table_id + ']' : '')); }
      return ok_({ message: o.table_label + ' is free.' });
    });
  });
}
// F8: bill paid, and when it is the order's last, the order closes, the booking completes, the guest is counted and the table is free. one lock
function takePayment(tok, id, day, p) {
  p = p || {};
  return api_(tok, 'bills', 'e', function (me) {
    if ((Number(p.tip_amount) || 0) < 0) return err_('A tip can\'t be negative.');
    return withLock_(function () {
      var ik = idemKey_(me, 'takePayment', p.idem_key), dup = idemGet_(ik); if (dup) return dup;
      if (!dayOpen_()) return needDay_(me.role);
      var b = JDB.byId(TB.BILL, id, day); if (!b) return err_('This bill no longer exists.');
      if (!ownBillEdit_(me, b)) return err_('Access denied');
      if (b.status !== 'unpaid') return err_('This bill was already handled.');
      if (couponDiscountLocked_(b, p)) return err_('This bill carries a coupon. Release the coupon to change the discount.');
      var r = billApply_(b, p, me); if (r.bad) return r.bad;
      var f = r.f, due = r.m.amount_paid, cash = r.q.payment_method === 'cash', tender = cash ? round_(p.amount_tendered) : due;
      if (cash && tender < due) return err_('Cash is ' + fmtNum_(due - tender) + ' short.');
      f.amount_tendered = tender; f.change_amount = cash ? round_(tender - due) : 0; f.payment_ref = str_(p.payment_ref, 60); f.status = 'paid'; f.paid_at = nowIso_(); f.paid_by = me.u;
      JDB.update(TB.BILL, b.id, f, b.created);
      var o = JDB.byId(TB.ORD, b.order_id, b.created), left = billsOf_(o).filter(function (x) { return x.status === 'unpaid'; }).length, po = paidOrder_(o, b, f.grand_total, !left, f.paid_at, me.u), stay = po.stay;
      // one coupon decision per counted visit: welcome first (once per guest ever), else the earliest milestone
      var wc = po.counted ? welcomeCoupon_(me, b) : null;
      var mc = (po.counted && !wc) ? milestoneCoupon_(b) : null;
      bump_('bills', 'orders', 'floor', 'res', 'guests', 'day');
      addLog_(me.u, 'bill.pay', b.bill_no + ' · ' + fmtMoney_(due) + ' · ' + cfg_('pay_label_' + r.q.payment_method) + (f.tip_amount ? ' · tip ' + fmtNum_(f.tip_amount) : '') + ' [b:' + b.id + '] [o:' + o.id + ']');
      var msg = left ? 'Paid. ' + left + ' bill' + (left === 1 ? '' : 's') + ' left on this table.' : stay ? 'Paid. ' + o.table_label + ' stays taken until you clear it, food is still on the way.' : 'Paid. ' + o.table_label + ' is free.';
      var ac = wc || mc, an = ac ? (JDB.byId(TB.GUEST, b.guest_id) || {}).guest_name : '';
      if (wc) msg += ' A welcome coupon is on the receipt for ' + an + '.';
      else if (mc) msg += ' A milestone coupon is on the receipt for ' + an + '.';
      var out = ok_({ message: msg, change: f.change_amount, coupon: ac ? couponOut_(ac) : null, code: ac ? ac.code : '' });
      idemPut_(ik, me, 'takePayment', out);
      return out;
    });
  });
}
// F7: the bill goes void as Split, N new ones take over. equal shares: last bill takes the rounding remainder, so subtotals always add up
function splitLines_(lines, mode, n, map) {
  var out = []; for (var i = 0; i < n; i++) out.push([]);
  var copy = function (l, p) { var c = {}; Object.keys(l).forEach(function (k) { c[k] = l[k]; }); Object.keys(p).forEach(function (k) { c[k] = p[k]; }); return c; };
  lines.forEach(function (l, i) {
    if (mode === 'by_item') { out[map[i] - 1].push(copy(l, {})); return; }
    var each = round_(l.line_amount / n), used = 0;
    for (var k = 0; k < n; k++) { var a = k < n - 1 ? each : round_(l.line_amount - used); used = round_(used + a); out[k].push(copy(l, { line_amount: a, share: (k + 1) + '/' + n })); }
  });
  return out;
}
function splitBill(tok, id, day, d) {
  d = d || {};
  return api_(tok, 'bills', 'e', function (me) {
    var mode = d.mode === 'by_item' ? 'by_item' : 'equal', n = parseInt(d.count, 10), map = [].concat(d.map || []).map(Number);
    if (!(n >= 2 && n <= 12)) return err_('Split into 2 to 12 bills.');
    return withLock_(function () {
      var b = JDB.byId(TB.BILL, id, day); if (!b) return err_('This bill no longer exists.');
      if (!ownBillEdit_(me, b)) return err_('Access denied');
      if (b.status !== 'unpaid') return err_('Only an unpaid bill can be split.');
      if (b.coupon_id) return err_('This bill carries a coupon. Release the coupon before splitting it.');
      var o = JDB.byId(TB.ORD, b.order_id, b.created);
      if (billsOf_(o).some(function (x) { return x.id !== b.id && x.status !== 'void'; })) return err_('This table already has several bills. Reopen the order to split it another way.');
      if (mode === 'by_item') {
        if (map.length !== b.lines.length || map.some(function (x) { return !(x >= 1 && x <= n); })) return err_('Give every item a bill.');
        for (var k = 1; k <= n; k++) if (map.indexOf(k) === -1) return err_('Every bill needs at least one item.');
      }
      var w = orderDays_(o.created), recs = splitLines_(b.lines, mode, n, map).map(function (ls, i) { return billNew_(o, ls, { mode: mode, index: i + 1, count: n, replaces: b.id }, me.u); });
      JDB.update(TB.BILL, b.id, { status: 'void', void_reason: 'Split', voided_by: me.u, voided_at: nowIso_() }, b.created);
      JDB.insertMany(TB.BILL, recs); bump_('bills', 'floor', 'orders');
      addLog_(me.u, 'bill.split', b.bill_no + ' → ' + recs.map(function (x) { return x.bill_no; }).join(', ') + ' [b:' + b.id + '] [o:' + o.id + ']');
      return ok_({ message: 'Split into ' + n + ' bills.', bills: recs.map(function (x) { return { id: x.id, created: x.created }; }) });
    });
  });
}
function reopenOrder(tok, id, day) {
  return api_(tok, 'bills', 'e', function (me) {
    if (!hasCap_(me.role, 'bills.reopen') || !hasPerm_(me.role, 'orders', 'e')) return err_('Access denied');
    return withLock_(function () {
      var o = JDB.byId(TB.ORD, id, day); if (!o) return err_('This order no longer exists.');
      if (!ownOrderEdit_(me, o)) return err_('Access denied');
      if (o.status !== 'billed') return err_('This order has no bill out.');
      if (o.is_table_released) return err_('These guests have left. Bill this order as it stands.');
      if (billsOf_(o).some(function (b) { return b.status === 'paid'; })) return err_('Part of this bill is paid, so the order can\'t be reopened.');
      var n = dropUnpaid_(o, 'Reopened', me.u); addLog_(me.u, 'bill.reopen', o.order_no + ' · ' + n + ' bill(s) voided [o:' + o.id + ']');
      return ok_({ message: o.table_label + ' is open again.' });
    });
  });
}
// F9: same business day only. the table stays free, the guest spend reverses, a new unpaid bill takes over
function voidBill(tok, id, day, d) {
  d = d || {};
  return api_(tok, 'bills', 'e', function (me) {
    if (!hasCap_(me.role, 'bills.void')) return err_('Access denied');
    var why = str_(d.reason, 120); if (!why) return err_('Say why this bill is voided.');
    return withLock_(function () {
      var b = JDB.byId(TB.BILL, id, day); if (!b) return err_('This bill no longer exists.');
      if (!ownBillEdit_(me, b)) return err_('Access denied');
      if (b.status !== 'paid') return err_('Only a paid bill can be voided here.');
      var open = dayOpen_(); if (!open || b.business_date !== open.business_date) return { success: false, message: 'That day is closed, so this bill can\'t change.', help: { steps: ['Open **Day Close**, tab Cash In and Out', 'Record the money back as a Cash out', 'Put the bill number in the reason'], acts: [{ label: 'Open Day Close', icon: 'fa-cash-register', fn: 'rsGo', arg: 'day_close' }] } };
      var a = approveBy_(me, d.pin, 'voiding a paid bill', 'approvals.void', true); if (a.bad) return a.bad;
      var o = JDB.byId(TB.ORD, b.order_id, b.created), g = JDB.byId(TB.GUEST, b.guest_id);
      JDB.update(TB.BILL, b.id, { status: 'void', void_reason: why, voided_by: me.u, void_approved_by: a.by === me.u ? '' : a.by, voided_at: nowIso_() }, b.created);
      if (o.status === 'paid') JDB.update(TB.ORD, o.id, { status: 'billed', paid_at: '', updated_by: me.u }, o.created);
      if (g) JDB.update(TB.GUEST, g.id, { total_spent_amount: Math.max(0, round_((g.total_spent_amount || 0) - b.grand_total)) });
      var nb = billNew_(o, b.lines, { mode: b.split_mode, index: b.split_index, count: b.split_count, replaces: b.id }, me.u);
      // the replacement carries the coupon its bill carried, with the discount re-derived from the coupon's own terms
      var cc = b.coupon_id ? JDB.byId(TB.COUPON, b.coupon_id) : null;
      if (cc) {
        if (cc.kind === 'item') nb.coupon_id = cc.id;   // the lines already carry the comp line
        else { var cf = couponBill_(nb, cc, me, '', 0); if (b.discount_approved_by) cf.discount_approved_by = b.discount_approved_by; Object.keys(cf).forEach(function (k) { nb[k] = cf[k]; }); }
      }
      var n = JDB.insert(TB.BILL, nb);
      if (cc) JDB.update(TB.COUPON, cc.id, { redeemed_bill_id: n.id }, cc.created);
      bump_('coupons', 'bills', 'orders', 'floor', 'guests', 'day');
      addLog_(me.u, 'bill.void', b.bill_no + ' · ' + why + (a.by !== me.u ? ' · approved by ' + a.by : '') + ' → ' + n.bill_no + ' [b:' + b.id + '] [o:' + o.id + ']');
      return ok_({ message: 'Bill voided. Take payment on ' + n.bill_no + '.', bill: { id: n.id, created: n.created } });
    });
  });
}
// printing is a read for the person; the count is what lets a reprint say COPY
function markBillPrinted(tok, id, day) {
  return api_(tok, null, null, function (me) {
    if (!hasPerm_(me.role, 'bills', 'v') && !hasPerm_(me.role, 'pos', 'a')) return err_('Access denied');
    return withLock_(function () {
      var b = JDB.byId(TB.BILL, id, day); if (!b) return err_('This bill no longer exists.');
      if (!ownBill_(me, b) && !hasPerm_(me.role, 'pos', 'a')) return err_('Access denied');
      var n = (b.print_count || 0) + 1; JDB.update(TB.BILL, b.id, { print_count: n }, b.created); bump_('bills');
      addLog_(me.u, 'bill.print', b.bill_no + ' · print ' + n + ' [b:' + b.id + ']');
      return ok_({ print_count: n });
    });
  });
}

// ============== Point of sale ==============
// a counter sale is ONE posting: order, kitchen tickets, bill and payment land together under one lock.
// the screen shows the sale as done before this answers, so a refusal must be something the cashier can fix, and a retry must never post twice
var POS_TYPES = ['takeaway', 'dine_in'], POS_LABEL = { takeaway: 'Takeaway', dine_in: 'Dine in' };
var posReply_ = function (o, b) { b.coupons = billCoupons_(b); return ok_({ message: 'Sale ' + b.bill_no + ' saved.', order: { id: o.id, created: o.created, order_no: o.order_no }, record: b, change: b.change_amount, total: b.amount_paid }); };
// the cart against the sheet, not the cache: price, Sold out and Hidden as they are this second
function posItems_(lines) {
  var items = JDB.map(TB.ITEM), cats = JDB.map(TB.CAT), want = [];
  for (var i = 0; i < lines.length; i++) {
    var it = items[Number(lines[i].menu_item_id)], qty = parseInt(lines[i].qty, 10);
    if (!it || !Number(it.is_active)) return { bad: { success: false, changed: 1, message: 'An item in this sale left the menu. Put the sale back in the cart and remove it.' } };
    if (Number(it.is_sold_out)) return { bad: { success: false, changed: 1, message: it.item_name + ' just sold out. Put the sale back in the cart and remove it.' } };
    if (!(qty >= 1)) return { bad: err_('Quantity must be at least 1.') };
    var c = cats[it.category_id] || {};
    want.push({ it: { id: it.id, item_name: it.item_name, local_name: it.local_name || '', category_name: c.category_name || '', station: c.station || 'kitchen', tax_group: c.tax_group || 'standard', prep_minutes: it.prep_minutes, price_amount: it.price_amount }, qty: qty, note: str_(lines[i].note, 160) });
  }
  return { want: want };
}
var posBill_ = function (want) { return want.map(function (x) { return { item_name: x.it.item_name, local_name: x.it.local_name, qty: x.qty, unit_price: x.it.price_amount, line_amount: round_(x.qty * x.it.price_amount), tax_group: x.it.tax_group, is_comp: 0, share: '' }; }); };
// lines land sent, one ticket per station. made = what to take back if a later step fails
function posSend_(o, want, round, by, made) {
  var st = {}, now = nowIso_(), recs = want.map(function (x) { var rec = lineFrom_(o, x.it, x.qty, x.note, by); rec.round_no = round; rec.status = 'sent'; (st[x.it.station] = st[x.it.station] || []).push(rec); return rec; });
  var tix = JDB.insertMany(TB.TIX, Object.keys(st).map(function (k) { return { ticket_no: ticketNext_(o.business_date), business_date: o.business_date, order_id: o.id, order_no: o.order_no, table_label: o.table_label, waiter: o.waiter, station: k, round_no: round, target_minutes: st[k].reduce(function (m, x) { return Math.max(m, x.prep_minutes); }, 1), status: 'new', sent_at: now, ready_at: '', served_at: '', prep_seconds: 0, recall_count: 0, created_by: by }; }));
  made.push([TB.TIX, tix.map(function (k) { return k.id; })]);
  tix.forEach(function (k) { st[k.station].forEach(function (x) { x.ticket_id = k.id; }); });
  made.push([TB.LINE, JDB.insertMany(TB.LINE, recs).map(function (l) { return l.id; })]);
  return tix.map(function (k) { return k.ticket_no; }).join(', ');
}
// dine in from the counter. mode kitchen = the items go to the table's order, pay later; pay = the whole table is settled now.
// a free table seats the guest, a held one seats its booking, a running one gets the items, a paid one that was not cleared starts a new order for the same guests
function posTable(tok, d) {
  d = d || {}; var pay = d.mode === 'pay';
  return api_(tok, 'pos', 'a', function (me) {
    var lines = [].concat(d.lines || []), key = str_(d.key, 40), tid = Number(d.table_id) || 0, rid = Number(d.reservation_id) || 0;
    if (!key) return err_('This sale has no key. Reload the page and ring it up again.');
    if (!tid) return err_('Choose a table.');
    if (!lines.length && !pay) return err_('Add an item first.');
    if (str_(d.email, 120) && !EMAIL_RX.test(str_(d.email, 120).toLowerCase())) return err_('Enter a valid email address.');
    return withLock_(function () {
      var day = dayOpen_(); if (!day) return needDay_(me.role);
      var moved = function (m) { return { success: false, changed: 1, message: m + ' Put the sale back in the cart and pick the table again.' }; }, sent = function (o, nos) { return ok_({ message: 'Sent to kitchen' + (nos ? ': ' + nos : '') + '.', order: { id: o.id, created: o.created, order_no: o.order_no }, sent: 1 }); };
      // a posting that already landed answers with itself
      var seen = safeParse_(CACHE_.get('pos_' + key), null), old = seen ? JDB.byId(TB.ORD, seen.o, seen.c) : d.retry ? JDB.all(TB.ORD, day.business_date).filter(function (x) { return (x.pos_keys || []).indexOf(key) !== -1; })[0] : null;
      if (old) { var ob = billsOf_(old).filter(function (b) { return b.pos_key === key; })[0]; return ob ? posReply_(old, ob) : sent(old, ''); }
      var x = posItems_(lines); if (x.bad) return x.bad;
      var cur = liveOn_([tid]), run = cur && isLive_(cur) ? cur : null, rs = !cur && rid ? JDB.byId(TB.RES, rid, d.res_created) : null;
      if ((Number(d.order_id) || 0) !== (cur ? cur.id : 0)) return moved(cur ? cur.table_label + ' was just taken by ' + cur.guest_name + '.' : 'That table was just cleared.');
      if (run && run.status === 'billed') return { success: false, changed: 1, message: run.table_label + '\'s bill is already out. Take its payment from Bills, or reopen it to add items.' };
      var w = run ? orderDays_(run.created) : null, mine = run ? JDB.all(TB.LINE, w[0], w[1]).filter(function (l) { return l.order_id === run.id; }) : [], drafts = mine.filter(function (l) { return l.status === 'draft'; }).length;
      if (pay && drafts) return { success: false, changed: 1, message: 'The waiter has items on ' + run.table_label + ' that are not sent yet. Send or remove them first.' };
      if (!d.override) {
        var gaps = slotGap_(mine.filter(function (l) { return LIVE_LINE[l.status]; }), lines, JDB.map(TB.ITEM));
        if (gaps.length) { var sw = slotWarn_(gaps); return { success: false, need_ok: 1, message: sw.head + slotMsg_(gaps) + ' ' + sw.advice + ', or charge anyway.', gaps: gaps, help: { steps: [sw.advice + '.', 'Or press **Charge anyway**'], acts: [] } }; }
      }
      var party = run ? run.party_size : cur ? cur.party_size : rs ? rs.party_size : parseInt(d.party_size, 10), all = (run ? billLines_(run) : []).concat(posBill_(x.want)), r, due, cash, tender;
      if (pay) {
        if (!all.length) return err_('This table has nothing to pay yet.');
        r = billApply_({ lines: all, party_size: party, discount_type: 'none', discount_value: 0, is_tax_exempt: 0, is_service_removed: 0, discount_approved_by: '' }, { payment_method: d.payment_method, amount_tendered: d.amount_tendered }, me); if (r.bad) return r.bad;
        due = r.m.amount_paid; cash = r.q.payment_method === 'cash'; tender = cash ? round_(d.amount_tendered) : due;
        if (d.expect != null && Math.abs(due - Number(d.expect)) > 0.005) return { success: false, changed: 1, message: 'The total is now ' + fmtMoney_(due) + ', something on this table changed. Put the sale back in the cart and charge again.' };
        if (cash && tender < due) return err_('Cash is ' + fmtNum_(due - tender) + ' short.');
      }
      var made = [], undo = [], o = run, b = null, nos = '', stay = false, counted = false, now = nowIso_(), y = today_().slice(0, 4);
      try {
        if (!run && cur) {
          JDB.update(TB.ORD, cur.id, { is_table_released: 1 }, cur.created); undo.push(function () { JDB.update(TB.ORD, cur.id, { is_table_released: 0 }, cur.created); });
          o = JDB.insert(TB.ORD, { order_no: seqNext_('ORD', y, 4), business_date: day.business_date, reservation_id: null, guest_id: cur.guest_id, guest_name: cur.guest_name, party_size: cur.party_size, table_id: cur.table_id, table_label: cur.table_label, joined_table_ids: cur.joined_table_ids || [], waiter: cur.waiter, order_note: str_(d.note, 255), status: 'open', is_table_released: 0, opened_at: now, billed_at: '', paid_at: '', cancel_reason: '', is_again: 1, created_by: me.u, updated_by: '' });
          made.push([TB.ORD, [o.id]]);
        } else if (!run) {
          var seat = seatPut_({ table_id: tid, reservation_id: rid, created: d.res_created, party_size: d.party_size, guest_id: d.guest_id, guest_name: d.guest_name, email: d.email, note: d.note, force: 1 }, me, day); if (seat.bad) return seat.bad;
          o = seat.o; made.push([TB.ORD, [o.id]]);
          if (seat.walkin) made.push([TB.RES, [seat.r.id]]); else undo.push(function () { JDB.update(TB.RES, seat.r.id, { status: 'booked', seated_at: '', order_id: null }, seat.r.created); });
        } else if (str_(d.note, 255)) JDB.update(TB.ORD, o.id, { order_note: str_([o.order_note, d.note].filter(Boolean).join(' · '), 255) }, o.created);
        if (x.want.length) nos = posSend_(o, x.want, mine.reduce(function (m, l) { return Math.max(m, l.round_no || 0); }, 0) + 1, me.u, made);
        JDB.update(TB.ORD, o.id, { pos_keys: (o.pos_keys || []).concat(key) }, o.created);
        if (pay) {
          b = billNew_(o, all, null, me.u); Object.keys(r.f).forEach(function (k) { b[k] = r.f[k]; });
          b.amount_tendered = tender; b.change_amount = cash ? round_(tender - due) : 0; b.payment_ref = str_(d.payment_ref, 60); b.status = 'paid'; b.paid_at = now; b.paid_by = me.u; b.pos_key = key;
          b = JDB.insert(TB.BILL, b); made.push([TB.BILL, [b.id]]);
          if (run) undo.push(function () { JDB.update(TB.ORD, run.id, { status: 'open', is_table_released: 0, billed_at: '', paid_at: '' }, run.created); });
          JDB.update(TB.ORD, o.id, { billed_at: now }, o.created);
          var pt = paidOrder_(o, b, b.grand_total, true, now, me.u); stay = pt.stay; counted = pt.counted;
        }
      } catch (e) { var wd = orderDays_(now); made.forEach(function (m) { JDB.patchMany(m[0], m[1], { deleted: 1 }, wd[0], wd[1]); }); undo.reverse().forEach(function (u) { u(); }); throw e; }
      var wc = (pay && b && counted) ? welcomeCoupon_(me, b) : null;
      var mc = (pay && b && counted && !wc) ? milestoneCoupon_(b) : null;
      cachePut_('pos_' + key, { o: o.id, c: o.created }, 21600);
      bump_('orders', 'kds', 'bills', 'day', 'floor', 'guests', 'res');
      addLog_(me.u, pay ? 'pos.table_pay' : 'pos.table_send', o.table_label + ' · ' + o.guest_name + (nos ? ' · ' + nos : '') + (pay ? ' · ' + b.bill_no + ' · ' + fmtMoney_(due) + ' · ' + cfg_('pay_label_' + r.q.payment_method) + ' [b:' + b.id + ']' : '') + ' [o:' + o.id + '] [t:' + tid + ']' + (o.guest_id ? ' [g:' + o.guest_id + ']' : ''));
      if (!pay) return sent(o, nos);
      var out = posReply_(o, b); out.message = stay ? 'Paid. ' + o.table_label + ' stays taken until you clear it.' : 'Paid. ' + o.table_label + ' is free.'; out.stay = stay ? 1 : 0;
      var uc = wc || mc;
      if (uc) { var uco = couponOut_(uc); out.coupon = uco; out.code = uc.code; out.message += ' A ' + (wc ? 'welcome' : 'milestone') + ' coupon is on the receipt for ' + ((JDB.byId(TB.GUEST, b.guest_id) || {}).guest_name || o.guest_name) + '.'; }
      return out;
    });
  });
}
function posSale(tok, d) {
  d = d || {};
  return api_(tok, 'pos', 'a', function (me) {
    var lines = [].concat(d.lines || []), key = str_(d.key, 40);
    if (!lines.length) return err_('Add an item first.');
    if (!key) return err_('This sale has no key. Reload the page and ring it up again.');
    var em = str_(d.email, 120).toLowerCase(); if (em && !EMAIL_RX.test(em)) return err_('Enter a valid email address.');
    return withLock_(function () {
      var day = dayOpen_(); if (!day) return needDay_(me.role);
      if (em && !Number(d.guest_id) && !str_(d.guest_name, 100) && !JDB.all(TB.GUEST).some(function (x) { return !x.is_erased && String(x.email || '').trim().toLowerCase() === em; })) return err_('Enter the guest\'s name too.');
      // a sale that already landed answers with itself: the reply was lost, not the sale
      var seen = safeParse_(CACHE_.get('pos_' + key), null), old = seen ? JDB.byId(TB.ORD, seen.o, seen.c) : d.retry ? JDB.all(TB.ORD, day.business_date).filter(function (x) { return x.pos_key === key; })[0] : null;
      if (old) { var ob = billsOf_(old).filter(function (x) { return x.status !== 'void'; })[0]; if (ob) return posReply_(old, ob); }
      var x = posItems_(lines); if (x.bad) return x.bad;
      if (!d.override) {
        var gaps = slotGap_(null, lines, JDB.map(TB.ITEM));
        if (gaps.length) { var sw = slotWarn_(gaps); return { success: false, need_ok: 1, message: sw.head + slotMsg_(gaps) + ' ' + sw.advice + ', or charge anyway.', gaps: gaps, help: { steps: [sw.advice + '.', 'Or press **Charge anyway**'], acts: [] } }; }
      }
      var want = x.want, bl = posBill_(want);
      // the money is worked out here, whatever the screen showed. a counter sale is a party of 1 for the service charge rule
      var r = billApply_({ lines: bl, party_size: 1, discount_type: 'none', discount_value: 0, is_tax_exempt: 0, is_service_removed: 0, discount_approved_by: '' }, { payment_method: d.payment_method, amount_tendered: d.amount_tendered }, me); if (r.bad) return r.bad;
      var due = r.m.amount_paid, cash = r.q.payment_method === 'cash', tender = cash ? round_(d.amount_tendered) : due;
      if (d.expect != null && Math.abs(due - Number(d.expect)) > 0.005) return { success: false, changed: 1, message: 'A price or tax changed after this sale was rung up. The total is now ' + fmtMoney_(due) + '. Put the sale back in the cart and charge again.' };
      if (cash && tender < due) return err_('Cash is ' + fmtNum_(due - tender) + ' short.');
      var y = today_().slice(0, 4), now = nowIso_(), type = pick_(d.order_type, POS_TYPES), made = [], o, b, g = null;
      try {
        if (Number(d.guest_id) || em) g = guestFor_(d, me.u);                     // a picked guest, or an email to know them by. a bare name stays on the bill only
        o = JDB.insert(TB.ORD, { order_no: seqNext_('ORD', y, 4), business_date: day.business_date, reservation_id: null, guest_id: g ? g.id : null, guest_name: g ? g.guest_name : str_(d.guest_name, 100) || 'Counter guest', party_size: 1, table_id: 0, table_label: POS_LABEL[type], joined_table_ids: [], waiter: me.u, order_note: str_(d.note, 255), status: 'paid', is_table_released: 1, opened_at: now, billed_at: now, paid_at: now, cancel_reason: '', created_by: me.u, updated_by: '', source: 'pos', order_type: type, pos_key: key });
        made.push([TB.ORD, [o.id]]);
        posSend_(o, want, 1, me.u, made);
        b = billNew_(o, bl, null, me.u); Object.keys(r.f).forEach(function (k) { b[k] = r.f[k]; });
        b.amount_tendered = tender; b.change_amount = cash ? round_(tender - due) : 0; b.payment_ref = str_(d.payment_ref, 60); b.status = 'paid'; b.paid_at = now; b.paid_by = me.u; b.source = 'pos';
        b = JDB.insert(TB.BILL, b); made.push([TB.BILL, [b.id]]);
        if (g) JDB.update(TB.GUEST, g.id, { total_spent_amount: round_((g.total_spent_amount || 0) + b.grand_total), visit_count: (g.visit_count || 0) + 1, last_visit_at: now });
      } catch (e) { var w = orderDays_(now); made.forEach(function (m) { JDB.patchMany(m[0], m[1], { deleted: 1 }, w[0], w[1]); }); throw e; }   // half a sale must not stay behind
      var wc = g ? welcomeCoupon_(me, b) : null;
      var mc = (g && !wc) ? milestoneCoupon_(b) : null;
      cachePut_('pos_' + key, { o: o.id, c: o.created }, 21600);
      bump_('orders', 'kds', 'bills', 'day', 'floor', 'guests');
      addLog_(me.u, 'pos.sale', b.bill_no + ' · ' + o.table_label + (g ? ' · ' + g.guest_name : '') + ' · ' + fmtMoney_(due) + ' · ' + cfg_('pay_label_' + r.q.payment_method) + ' [b:' + b.id + '] [o:' + o.id + ']' + (g ? ' [g:' + g.id + ']' : ''));
      var out = posReply_(o, b);
      var uc = wc || mc;
      if (uc) { var uco = couponOut_(uc); out.coupon = uco; out.code = uc.code; out.message += ' A ' + (wc ? 'welcome' : 'milestone') + ' coupon is on the receipt for ' + g.guest_name + '.'; }
      return out;
    });
  });
}

// ============== Sales: one home for every money total ==============
var inRange_ = function (d, a, b) { return d >= a && d <= b; };
// paid bills of a business-day range. a day row can sit one calendar day past its business date, hence the +1
function paidBills_(a, b) { return JDB.all(TB.BILL, a, addDays_(b, 1)).filter(function (x) { return x.status === 'paid' && inRange_(x.business_date, a, b); }); }
function salesOf_(a, b) {
  var t = { bills: 0, covers: 0, orders: 0, gross: 0, discounts: 0, service: 0, tax: 0, rounding: 0, net: 0, tips: 0, collected: 0, cash: 0, card: 0, online: 0 }, days = {};
  var row = function (d) { return days[d] || (days[d] = { date: d, bills: 0, covers: 0, gross: 0, discounts: 0, service: 0, tax: 0, rounding: 0, net: 0, tips: 0 }); };
  var add = function (o, k, v) { o[k] = round_(o[k] + v); };
  paidBills_(a, b).forEach(function (x) {
    var r = row(x.business_date), n = net_(x); r.bills++; t.bills++;
    [r, t].forEach(function (o) { add(o, 'gross', x.subtotal_amount); add(o, 'discounts', x.discount_amount); add(o, 'service', x.service_amount); add(o, 'tax', x.tax_total); add(o, 'rounding', x.rounding_amount); add(o, 'net', n); add(o, 'tips', x.tip_amount); });
    add(t, 'collected', x.amount_paid); add(t, x.payment_method, x.amount_paid);
  });
  JDB.all(TB.ORD, a, addDays_(b, 1)).forEach(function (o) { if (o.status !== 'cancelled' && inRange_(o.business_date, a, b)) { var n = coversOf_(o); row(o.business_date).covers += n; t.covers += n; t.orders++; } });
  t.rows = Object.keys(days).sort().map(function (k, i) { days[k].id = i + 1; return days[k]; });
  return t;
}
// a closed day answers from its frozen row; an open day is worked out from the rows
function dayFigures_(d) {
  if (d.status === 'closed') return { net: d.net_sales_amount, tax: d.tax_total_amount, tips: d.tips_total_amount, cash: d.cash_received_amount, card: d.card_received_amount, online: d.online_received_amount, ins: d.paid_in_amount, outs: d.paid_out_amount, expected: d.expected_cash_amount, counted: d.counted_cash_amount, over_short: d.over_short_amount, bills: d.bills_count, covers: d.covers_count };
  var s = salesOf_(d.business_date, d.business_date), w = drawerNow_(d);
  return { net: s.net, tax: s.tax, tips: s.tips, cash: s.cash, card: s.card, online: s.online, ins: w.ins, outs: w.outs, expected: w.expected, counted: null, over_short: null, bills: s.bills, covers: s.covers };
}
function dayAlert_() {
  var d = dayOpen_(), t = today_(), l = lastClose_(), h = hm_(Utilities.formatDate(new Date(), tz_(), 'HH:mm'));
  return { stale: !!(d && d.business_date < t), not_started: !d && h >= hm_(cfg_('open_time')) && !(l && l.business_date === t), over_short: !!(l && Math.abs(l.over_short_amount || 0) >= cfgN_('over_short_alert') && !l.over_short_note), close: l };
}
var mayExpect_ = function (me) { return hasCap_(me.role, 'day.expected.view'); };
// the cashier counts blind: the expected figure stays on the server until a count is typed
function getDayLive(tok) {
  return api_(tok, 'day_close', 'v', function (me) {
    var d = dayOpen_(); if (!d) return ok_({ open: false });
    var f = dayFigures_(d); if (!mayExpect_(me)) f.expected = null;
    return ok_({ open: true, business_date: d.business_date, float: d.opening_float_amount, figures: f });
  });
}
function closeBlock_() {
  var from = activeFrom_(), live = JDB.all(TB.ORD, from).filter(isLive_).length, unpaid = JDB.all(TB.BILL, from).filter(function (b) { return b.status === 'unpaid'; }).length;
  return { orders: live, unpaid: unpaid };
}
function previewClose(tok, counted) {
  return api_(tok, 'day_close', 'e', function (me) {
    var d = dayOpen_(); if (!d) return err_('No day is open.');
    var f = dayFigures_(d), c = round_(counted), b = closeBlock_();
    var os = round_(c - f.expected), big = Math.abs(os) >= cfgN_('over_short_alert');
    // blind: whoever can't approve money learns only that a note is needed, and every count they try is on record
    if (!mayExpect_(me)) { addLog_(me.u, 'day.count', fmtDate_(d.business_date) + ' · counted ' + fmtMoney_(c) + ' [d:' + d.business_date + ']'); return ok_({ block: b, blind: 1, counted: c, need_note: big ? 1 : 0, alert: cfgN_('over_short_alert') }); }
    return ok_({ block: b, expected: f.expected, counted: c, over_short: os, need_note: big ? 1 : 0, alert: cfgN_('over_short_alert') });
  });
}
function closeDay(tok, p) {
  p = p || {};
  return api_(tok, 'day_close', 'e', function (me) {
    if (p.counted === '' || p.counted == null || isNaN(Number(p.counted)) || Number(p.counted) < 0) return err_('Count the cash first.');
    return withLock_(function () {
      var ik = idemKey_(me, 'closeDay', p.idem_key), dup = idemGet_(ik); if (dup) return dup;
      var d = dayOpen_(); if (!d) return err_('No day is open.');
      var b = closeBlock_();
      if (b.orders) return { success: false, message: b.orders + ' table' + (b.orders === 1 ? ' still has an order' : 's still have orders') + '. Close them first.', help: { steps: ['Open **Orders**', 'Bill, pay or cancel each one'], acts: [{ label: 'Open Orders', icon: 'fa-clipboard-list', fn: 'rsGo', arg: 'orders' }] } };
      if (b.unpaid) return { success: false, message: b.unpaid + ' bill' + (b.unpaid === 1 ? ' is' : 's are') + ' still unpaid. Close them first.', help: { steps: ['Open **Bills**', 'Take payment on each one'], acts: [{ label: 'Open Bills', icon: 'fa-file-invoice-dollar', fn: 'rsGo', arg: 'bills' }] } };
      var f = dayFigures_(d), c = round_(p.counted), os = round_(c - f.expected), left = p.float_left === '' || p.float_left == null ? c : round_(p.float_left), note = str_(p.note, 255);
      if (left > c) return err_('The float left can\'t be more than the cash counted.');
      if (Math.abs(os) >= cfgN_('over_short_alert') && !note) return err_('Add a note about the difference.');
      JDB.update(TB.DAY, d.id, { status: 'closed', closed_at: nowIso_(), closed_by: me.u, net_sales_amount: f.net, tax_total_amount: f.tax, tips_total_amount: f.tips, cash_received_amount: f.cash, card_received_amount: f.card, online_received_amount: f.online, paid_in_amount: f.ins, paid_out_amount: f.outs, expected_cash_amount: f.expected, counted_cash_amount: c, over_short_amount: os, over_short_note: note, float_left_amount: left, bank_amount: round_(c - left), bills_count: f.bills, covers_count: f.covers }, d.created);
      var gone = JDB.all(TB.ORD, d.business_date).filter(function (o) { return o.status === 'paid' && !o.is_table_released; }).map(function (o) { return o.id; }); if (gone.length) { JDB.patchMany(TB.ORD, gone, { is_table_released: 1 }, d.business_date); bump_('orders', 'floor'); }   // paid and gone home
      if (!mayExpect_(me)) notify_(approvers_('day.expected.view'), os < 0 ? 'warning' : 'info', 'Day closed by ' + me.u, fmtDate_(d.business_date) + ': counted ' + fmtMoney_(c) + ', ' + (os ? (os < 0 ? 'short ' : 'over ') + fmtMoney_(Math.abs(os)) : 'no difference') + '.', null, 'day_close');
      bustDay_(); bump_('kds'); addLog_(me.u, 'day.close', fmtDate_(d.business_date) + ' · expected ' + fmtMoney_(f.expected) + ' · counted ' + fmtMoney_(c) + ' · over/short ' + fmtNum_(os) + ' [d:' + d.business_date + ']');
      var out = ok_({ message: 'Day closed. Take ' + fmtNum_(c - left) + ' to the bank.' });
      idemPut_(ik, me, 'closeDay', out);
      return out;
    });
  });
}
// a mistake found the same night: Admin only, with a reason, and only if no later day has started
function reopenDay(tok, date, reason) {
  return api_(tok, 'rbac', null, function (me) {
    var why = str_(reason, 120); if (!why) return err_('Say why this day is reopened.');
    return withLock_(function () {
      var all = JDB.all(TB.DAY), d = all.filter(function (x) { return x.business_date === day_(date); })[0]; if (!d) return err_('This day no longer exists.');
      if (d.status !== 'closed') return err_('This day is not closed.');
      if (all.some(function (x) { return x.status === 'open' || x.business_date > d.business_date; })) return err_('A later day has started, so this one stays closed.');
      JDB.update(TB.DAY, d.id, { status: 'open', closed_at: '', closed_by: '' }, d.created); bustDay_(); bump_('kds');
      addLog_(me.u, 'day.reopen', fmtDate_(d.business_date) + ' · ' + why + ' [d:' + d.business_date + ']');
      return ok_({ message: 'Day reopened.' });
    });
  });
}
function saveDayNote(tok, date, note) {
  return api_(tok, 'day_close', 'e', function (me) {
    var n = str_(note, 255); if (!n) return err_('Write the note first.');
    return withLock_(function () { var d = JDB.all(TB.DAY).filter(function (x) { return x.business_date === day_(date); })[0]; if (!d) return err_('This day no longer exists.'); JDB.update(TB.DAY, d.id, { over_short_note: n }, d.created); bump_('day'); addLog_(me.u, 'day.note', n + ' [d:' + d.business_date + ']'); return ok_({ message: 'Note saved.' }); });
  });
}
var dayOut_ = function (d) { return { id: d.id, business_date: d.business_date, status: d.status, opened_by: d.opened_by, closed_by: d.closed_by || '', opening_float_amount: d.opening_float_amount, net_sales_amount: d.net_sales_amount || 0, tax_total_amount: d.tax_total_amount || 0, tips_total_amount: d.tips_total_amount || 0, cash_received_amount: d.cash_received_amount || 0, card_received_amount: d.card_received_amount || 0, online_received_amount: d.online_received_amount || 0, paid_in_amount: d.paid_in_amount || 0, paid_out_amount: d.paid_out_amount || 0, expected_cash_amount: d.expected_cash_amount || 0, counted_cash_amount: d.counted_cash_amount || 0, over_short_amount: d.over_short_amount || 0, over_short_note: d.over_short_note || '', float_left_amount: d.float_left_amount || 0, bank_amount: d.bank_amount || 0, bills_count: d.bills_count || 0, covers_count: d.covers_count || 0 }; };
function getDayHistory(tok, from, to) {
  return api_(tok, 'day_close', 'v', function (me) {
    var a = day_(from || addDays_(today_(), -30)), b = day_(to || today_()), hide = !mayExpect_(me); if (!seeSales_(me) && a < addDays_(today_(), -7)) a = addDays_(today_(), -7);   // the till looks back a week, the books are for management

    return ok_({ data: JDB.all(TB.DAY).filter(function (d) { return inRange_(d.business_date, a, b); }).sort(function (x, y) { return x.business_date < y.business_date ? 1 : -1; }).map(function (d) { var o = dayOut_(d); if (d.status === 'open') { var f = dayFigures_(d); o.net_sales_amount = f.net; o.tax_total_amount = f.tax; o.tips_total_amount = f.tips; o.cash_received_amount = f.cash; o.card_received_amount = f.card; o.online_received_amount = f.online; o.bills_count = f.bills; o.covers_count = f.covers; if (!hide) o.expected_cash_amount = f.expected; } return o; }) });
  });
}
function getDay360(tok, date) {
  return api_(tok, 'day_close', 'v', function (me) {
    var d = JDB.all(TB.DAY).filter(function (x) { return x.business_date === day_(date); })[0]; if (!d) return err_('This day no longer exists.');
    if (!seeSales_(me) && d.business_date < addDays_(today_(), -7)) return err_('Access denied');
    var o = dayOut_(d), f = dayFigures_(d), t = taxReport_(d.business_date, d.business_date), adj = adjustments_(d.business_date, d.business_date); Object.keys(f).forEach(function (k) { o['f_' + k] = f[k]; }); if (d.status === 'open' && !mayExpect_(me)) o.f_expected = null;
    return ok_({ record: o, taxes: t, voids: adj.filter(function (x) { return x.kind === 'void'; }).reduce(function (a, x) { return round_(a + x.amount); }, 0), comps: adj.filter(function (x) { return x.kind === 'comp'; }).reduce(function (a, x) { return round_(a + x.amount); }, 0), discounts: adj.filter(function (x) { return x.kind === 'discount'; }).reduce(function (a, x) { return round_(a + x.amount); }, 0), counts: { bills: paidBills_(d.business_date, d.business_date).length, adjust: adj.length } });
  });
}
function getDayBills(tok, date) { return api_(tok, 'day_close', 'v', function () { var a = day_(date); return ok_({ data: paidBills_(a, a).map(billOut_) }); }); }
function getDayCash(tok, date) { return api_(tok, 'day_close', 'v', function () { var a = day_(date); return ok_({ data: JDB.all(TB.CASH, addDays_(a, -1), addDays_(a, 1)).filter(function (c) { return c.business_date === a; }).map(cashOut_) }); }); }
function getDayAdjust(tok, date) { return api_(tok, 'day_close', 'v', function () { var a = day_(date); return ok_({ data: adjustments_(a, a) }); }); }

// ============== Reports ==============
function taxReport_(a, b) {
  var by = {}; paidBills_(a, b).forEach(function (x) { (x.tax_lines || []).forEach(function (t) { var k = t.tax_name + '|' + t.rate_percent, r = by[k] || (by[k] = { tax_name: t.tax_name, rate_percent: t.rate_percent, base_amount: 0, tax_amount: 0 }); r.base_amount = round_(r.base_amount + t.base_amount); r.tax_amount = round_(r.tax_amount + t.tax_amount); }); });
  return Object.keys(by).sort().map(function (k, i) { by[k].id = i + 1; return by[k]; });
}
function itemSales_(a, b) {
  var by = {}; JDB.all(TB.LINE, a, addDays_(b, 1)).forEach(function (l) {
    if (!inRange_(l.business_date, a, b) || l.status === 'draft') return; var r = by[l.item_name] || (by[l.item_name] = { item_name: l.item_name, category_name: l.category_name, qty: 0, sales: 0, comps: 0, voids: 0 });
    if (l.status === 'sent') { r.qty += l.qty; r.sales = round_(r.sales + l.line_amount); } else if (l.status === 'comp') r.comps = round_(r.comps + l.line_amount); else r.voids = round_(r.voids + l.line_amount);
  });
  return Object.keys(by).map(function (k) { return by[k]; }).sort(function (x, y) { return y.sales - x.sales; }).map(function (r, i) { r.id = i + 1; return r; });
}
function adjustments_(a, b) {
  var out = [];
  JDB.all(TB.LINE, a, addDays_(b, 1)).forEach(function (l) { if (inRange_(l.business_date, a, b) && (l.status === 'void' || l.status === 'comp')) out.push({ date: l.business_date, kind: l.status, reason: l.adjust_reason, what: l.qty + ' × ' + l.item_name, amount: l.line_amount, by: l.adjusted_by, approved_by: l.approved_by || '' }); });
  JDB.all(TB.BILL, a, addDays_(b, 1)).forEach(function (x) {
    if (!inRange_(x.business_date, a, b)) return;
    if (x.status === 'paid' && x.discount_amount) out.push({ date: x.business_date, kind: 'discount', reason: x.discount_reason, what: x.bill_no, amount: x.discount_amount, by: x.paid_by, approved_by: x.discount_approved_by || '' });
    if (x.status === 'void' && x.paid_by) out.push({ date: x.business_date, kind: 'bill_void', reason: x.void_reason, what: x.bill_no, amount: x.grand_total, by: x.voided_by, approved_by: x.void_approved_by || '' });
  });
  return out.sort(function (x, y) { return x.date < y.date ? 1 : -1; }).map(function (r, i) { r.id = i + 1; return r; });
}
function resStats_(a, b) {
  var by = {}, win = JDB.all(TB.RES, addDays_(a, -(cfgN_('max_days_ahead') + 1)));
  win.forEach(function (r) {
    if (!inRange_(r.reservation_date, a, b)) return; var o = by[r.reservation_date] || (by[r.reservation_date] = { date: r.reservation_date, bookings: 0, walk_ins: 0, completed: 0, no_shows: 0, covers: 0 });
    if (r.source === 'walk_in') o.walk_ins++; else o.bookings++; if (r.status === 'completed') { o.completed++; o.covers += r.party_size; } else if (r.status === 'no_show') o.no_shows++; else if (r.status === 'seated') o.covers += r.party_size;
  });
  return Object.keys(by).sort().map(function (k, i) { var o = by[k], base = o.completed + o.no_shows; o.no_show_rate = base ? round_(o.no_shows / base * 100, 1) : 0; o.id = i + 1; return o; });
}
function kitchenStats_(a, b) {
  var hi = addDays_(b, 1), st = {}, tk = {}, items = {};
  JDB.all(TB.TIX, a, hi).forEach(function (k) { if (!inRange_(k.business_date, a, b) || !k.prep_seconds) return; tk[k.id] = k; var o = st[k.station] || (st[k.station] = { station: k.station, tickets: 0, secs: 0, late: 0 }); o.tickets++; o.secs += k.prep_seconds; if (k.prep_seconds >= k.target_minutes * 60) o.late++; });
  JDB.all(TB.LINE, a, hi).forEach(function (l) { var k = tk[l.ticket_id]; if (!k || l.status === 'void') return; var key = k.station + '|' + l.item_name, o = items[key] || (items[key] = { n: 0, s: 0 }); o.n++; o.s += k.prep_seconds; });
  return Object.keys(st).sort().map(function (s, i) { var o = st[s], best = '', top = -1; Object.keys(items).forEach(function (k) { var p = k.split('|'), x = items[k]; if (p[0] === s && x.s / x.n > top) { top = x.s / x.n; best = p[1]; } }); return { id: i + 1, station: s, tickets: o.tickets, avg_minutes: round_(o.secs / o.tickets / 60, 1), late: o.late, late_pct: round_(o.late / o.tickets * 100, 1), slowest: best }; });
}
function tableTurns_(a, b) {
  var hi = addDays_(b, 1), by = {}, sale = {};
  paidBills_(a, b).forEach(function (x) { sale[x.order_id] = round_((sale[x.order_id] || 0) + net_(x)); });
  JDB.all(TB.ORD, a, hi).forEach(function (o) { if (!inRange_(o.business_date, a, b) || o.status !== 'paid') return; var r = by[o.table_label] || (by[o.table_label] = { table_label: o.table_label, parties: 0, mins: 0, sales: 0 }); r.parties++; r.mins += (Date.parse(o.paid_at) - Date.parse(o.opened_at)) / 60000; r.sales = round_(r.sales + (sale[o.id] || 0)); });
  return Object.keys(by).sort().map(function (k, i) { var r = by[k]; return { id: i + 1, table_label: r.table_label, parties: r.parties, avg_minutes: Math.round(r.mins / r.parties), sales: r.sales }; });
}
function serviceTips_(a, b) {
  var by = {}; paidBills_(a, b).forEach(function (x) { var k = x.business_date + '|' + x.waiter, r = by[k] || (by[k] = { date: x.business_date, waiter: x.waiter, service: 0, tips: 0 }); r.service = round_(r.service + x.service_amount); r.tips = round_(r.tips + x.tip_amount); });
  return Object.keys(by).sort().map(function (k, i) { by[k].id = i + 1; return by[k]; });
}
function getReport(tok, kind, from, to) {
  return api_(tok, 'reports', 'v', function (me) {
    if ((kind === 'sales' || kind === 'items') && !seeSales_(me)) return err_('Access denied');
    if ((kind === 'taxes' || kind === 'tips' || kind === 'payments' || kind === 'adjust') && !hasCap_(me.role, 'reports.finance.view')) return err_('Access denied');
    var a = day_(from || today_()), b = day_(to || a), s = kind === 'sales' || kind === 'payments' ? salesOf_(a, b) : null;
    var data = kind === 'sales' ? s.rows : kind === 'items' ? itemSales_(a, b) : kind === 'taxes' ? taxReport_(a, b) : kind === 'tips' ? serviceTips_(a, b) : kind === 'adjust' ? adjustments_(a, b) : kind === 'reservations' ? resStats_(a, b) : kind === 'kitchen' ? kitchenStats_(a, b) : kind === 'tables' ? tableTurns_(a, b) : kind === 'payments' ? ['cash', 'card', 'online'].map(function (m, i) { var bills = paidBills_(a, b).filter(function (x) { return x.payment_method === m; }); return { id: i + 1, method: m, bills: bills.length, collected: s[m] }; }) : [];
    return ok_({ data: data, summary: s ? { gross: s.gross, discounts: s.discounts, tax: s.tax, net: s.net, tips: s.tips, collected: s.collected, bills: s.bills, covers: s.covers } : null });
  });
}

// ============== Dashboard ==============
function ticketAvg_(a, b) { var s = 0, n = 0; JDB.all(TB.TIX, a, addDays_(b, 1)).forEach(function (k) { if (k.prep_seconds && inRange_(k.business_date, a, b)) { s += k.prep_seconds; n++; } }); return n ? Math.round(s / n) : 0; }
function attention_() {
  var live = liveCounts_(), d = dayAlert_(), out = [], one = function (n, ic, a, b, page, seed) { if (n) out.push({ icon: ic, text: n + ' ' + (n === 1 ? a : b), page: page, seed: seed || null }); };
  one(live.late, 'fa-user-clock', 'booking is late', 'bookings are late', 'reservations', { status: 'booked' });
  one(live.kds_late, 'fa-fire-burner', 'ticket is past its target', 'tickets are past their target', 'kds');
  one(live.bills, 'fa-file-invoice-dollar', 'bill is unpaid', 'bills are unpaid', 'bills', { status: 'unpaid' });
  if (d.not_started) out.push({ icon: 'fa-play', text: 'The day has not started', page: 'day_close', seed: null });
  if (d.stale) out.push({ icon: 'fa-lock', text: 'An older day is still open. Close it', page: 'day_close', seed: null });
  if (d.over_short) out.push({ icon: 'fa-scale-balanced', text: 'The last close was over or short by ' + fmtNum_(d.close.over_short_amount) + ' with no note', page: 'day_close', seed: null });
  return out;
}
// dashboard design 1: each block in its own try, a failing block hides one card, never the page
var d1Try_ = function (out, k, fn) { try { out[k] = fn(); } catch (e) { console.error('dash1 ' + k + ': ' + e); } };
var d1Months_ = function (t) { var y = +t.slice(0, 4), m = +t.slice(5, 7) - 1, out = []; for (var i = 5; i >= 0; i--) { var dt = new Date(Date.UTC(y, m - i, 1)); out.push([Utilities.formatDate(dt, 'UTC', 'yyyy-MM'), Utilities.formatDate(dt, 'UTC', 'MMM yy')]); } return out; };
function dash1_(me, t, a, b, s) {
  var out = {}, y = addDays_(t, -1), m0 = t.slice(0, 8) + '01', ms = d1Months_(t), from6 = ms[0][0] + '-01', ahead = cfgN_('max_days_ahead') + 1, memo = {};
  var sales = function (x, z) { var k = x + '|' + z; return memo[k] || (memo[k] = salesOf_(x, z)); }, fb = null, board = function () { return fb || (fb = floorBoard_()); };
  var res = null, allRes = function () { return res || (res = JDB.all(TB.RES, addDays_(from6 < a ? from6 : a, -ahead))); };
  d1Try_(out, 'hero', function () { var sm = sales(m0, t), st = sales(t, t); return { net: sm.net, month: sm.orders, today: st.orders }; });
  d1Try_(out, 'floor', function () { var f = board(), seats = 0, used = 0; f.tables.forEach(function (c) { seats += Number(c.seats) || 0; if (c.status === 'occupied') used += Number(c.seats) || 0; }); return { n: f.tables.length, seats: seats, used: used, available: f.counts.available, reserved: f.counts.reserved, occupied: f.counts.occupied }; });
  d1Try_(out, 'today', function () { var lv = liveCounts_(); return { due: lv.res, late: lv.late, kitchen: lv.kds_new, ready: lv.ready, unpaid: lv.bills }; });
  // 6 months: sales, orders, guests, bookings, minutes a table stays — cached until a bill, order or booking changes
  d1Try_(out, 'months', function () {
    var v = vers_(['bills', 'orders', 'res']), key = 'd1m_' + t + '_' + [v.bills, v.orders, v.res].join('.'), hit = safeParse_(CACHE_.get(key), null); if (hit) return hit;
    var by = {}; ms.forEach(function (m) { by[m[0]] = { month: m[1], net: 0, bills: 0, tips: 0, orders: 0, covers: 0, bookings: 0, mins: 0, turns: 0 }; });
    paidBills_(from6, t).forEach(function (x) { var r = by[String(x.business_date).slice(0, 7)]; if (r) { r.net = round_(r.net + net_(x)); r.bills++; r.tips = round_(r.tips + (Number(x.tip_amount) || 0)); } });
    JDB.all(TB.ORD, from6, addDays_(t, 1)).forEach(function (o) {
      var r = by[String(o.business_date).slice(0, 7)]; if (!r || o.status === 'cancelled') return; r.orders++; r.covers += coversOf_(o);
      var mn = o.status === 'paid' && Number(o.table_id) ? (Date.parse(o.paid_at) - Date.parse(o.opened_at)) / 60000 : 0; if (mn > 0 && mn < 600) { r.mins += mn; r.turns++; }
    });
    allRes().forEach(function (r) { var x = by[String(r.reservation_date).slice(0, 7)]; if (x && r.source !== 'walk_in' && r.status !== 'cancelled') x.bookings++; });
    var list = ms.map(function (m) { var r = by[m[0]]; r.avg = r.bills ? round_(r.net / r.bills) : 0; r.table_min = r.turns ? Math.round(r.mins / r.turns) : null; delete r.mins; return r; });
    cachePut_(key, list, 600); return list;
  });
  d1Try_(out, 'week', function () {
    var w = [], ix = {}; for (var i = 0; i < 7; i++) { ix[addDays_(t, i)] = i; w.push({ day: addDays_(t, i), bookings: 0, covers: 0 }); }
    allRes().forEach(function (r) { var i = ix[r.reservation_date]; if (i == null || r.source === 'walk_in' || r.status === 'cancelled' || r.status === 'no_show') return; w[i].bookings++; w[i].covers += Number(r.party_size) || 0; }); return w;
  });
  // bookings made for the period: how many came
  d1Try_(out, 'show', function () {
    var o = { total: 0, came: 0, no_show: 0, cancelled: 0, waiting: 0 };
    allRes().forEach(function (r) { if (r.source === 'walk_in' || !inRange_(r.reservation_date, a, b)) return; o.total++; if (r.status === 'completed' || r.status === 'seated') o.came++; else if (r.status === 'no_show') o.no_show++; else if (r.status === 'cancelled') o.cancelled++; else o.waiting++; }); return o;
  });
  d1Try_(out, 'staff', function () {
    var by = {}, seen = {}, w = function (n) { return by[n] || (by[n] = { name: n, tables: 0, guests: 0, ready: 0, sales: 0, bills: 0 }); };
    board().tables.forEach(function (c) { var o = c.order; if (!o || !o.waiter || seen[o.id]) return; seen[o.id] = 1; var r = w(o.waiter); r.tables++; r.guests += Number(o.party_size) || 0; r.ready += o.ready || 0; });
    paidBills_(a, b).forEach(function (x) { if (!x.waiter) return; var r = w(x.waiter); r.sales = round_(r.sales + net_(x)); r.bills++; });
    return Object.keys(by).map(function (k) { return by[k]; }).sort(function (x, z) { return z.tables - x.tables || z.sales - x.sales; }).slice(0, 8);
  });
  d1Try_(out, 'dues', function () {
    var l = JDB.all(TB.BILL, activeFrom_()).filter(function (x) { return x.status === 'unpaid'; });
    return { total: round_(l.reduce(function (n, x) { return n + (Number(x.grand_total) || 0); }, 0)), n: l.length, top: l.sort(function (x, z) { return z.grand_total - x.grand_total; }).slice(0, 5).map(function (x) { return { id: x.id, created: x.created, bill_no: x.bill_no, table: x.table_label, guest: x.guest_name || '', waiter: x.waiter || '', amount: x.grand_total }; }) };
  });
  d1Try_(out, 'cash', function () { var st = sales(t, t), sy = sales(y, y); return { today: st.collected, yesterday: sy.collected, methods: ['cash', 'card', 'online'].map(function (k) { return { method: k, today: st[k] || 0, yesterday: sy[k] || 0 }; }) }; });
  d1Try_(out, 'methods', function () { return ['cash', 'card', 'online'].map(function (k) { return [k, s[k] || 0]; }).filter(function (x) { return x[1] > 0; }); });
  d1Try_(out, 'guests', function () {
    return JDB.all(TB.GUEST).filter(function (g) { return Number(g.total_spent_amount) > 0; }).sort(function (x, z) { return z.total_spent_amount - x.total_spent_amount; }).slice(0, 5)
      .map(function (g) { return { id: g.id, name: g.guest_name, spent: g.total_spent_amount, visits: g.visit_count || 0, last: g.last_visit_at || '' }; });
  });
  d1Try_(out, 'recent', function () {
    return JDB.all(TB.BILL, a, addDays_(b, 1)).filter(function (x) { return inRange_(x.business_date, a, b); }).sort(function (x, z) { return String(z.created) > String(x.created) ? 1 : -1; }).slice(0, 10)
      .map(function (x) { return { id: x.id, created: x.created, bill_no: x.bill_no, table: x.table_label, guest: x.guest_name || '', waiter: x.waiter || '', total: x.grand_total, method: x.payment_method, status: x.status, at: x.paid_at || x.created }; });
  });
  d1Try_(out, 'activity', function () {
    var all = isOwnerRole_(me.role) || hasPerm_(me.role, 'logs', 'v');
    return logTail_(60).filter(function (l) { return all || l.User === me.u; }).slice(0, 8).map(function (l) { return { name: l.User, action: l.Action, details: String(l.Details || '').replace(/\s*\[[^\]]*\]\s*$/, ''), at: l.Timestamp }; });
  });
  return out;
}
function getDashboard(tok, from, to) {
  return api_(tok, 'dashboard', 'v', function (me) {
    var open = dayOpen_(), t = open ? open.business_date : today_(), a = day_(from || t), b = day_(to || a), span = Math.round((Date.parse(b) - Date.parse(a)) / 864e5) + 1, pb = addDays_(a, -1), pa = addDays_(a, -span);
    var s = salesOf_(a, b), p = salesOf_(pa, pb), tz = tz_(), hours = {}, cats = {}, sold = {}, oneDay = a === b, came = { bookings: 0, walk_ins: 0, bookings_prev: 0, walk_ins_prev: 0 };
    paidBills_(a, b).forEach(function (x) { var k = oneDay ? Utilities.formatDate(new Date(x.paid_at), tz, 'HH') + ':00' : x.business_date; hours[k] = round_((hours[k] || 0) + net_(x)); });
    // one day draws as a curve, so the quiet hours between the first and the last sale count as 0
    if (oneDay) { var hk = Object.keys(hours).sort(); for (var h = parseInt(hk[0], 10); hk.length && h <= parseInt(hk[hk.length - 1], 10); h++) { var hh = ('0' + h).slice(-2) + ':00'; hours[hh] = hours[hh] || 0; } }
    JDB.all(TB.LINE, a, addDays_(b, 1)).forEach(function (l) {
      if (l.status !== 'sent' || !inRange_(l.business_date, a, b)) return;
      cats[l.category_name] = round_((cats[l.category_name] || 0) + l.line_amount); var it = sold[l.item_name] || (sold[l.item_name] = { n: 0, c: l.category_name, a: 0 }); it.n += Number(l.qty) || 0; it.a = round_(it.a + l.line_amount);
    });
    // parties by how they came: a booking, or a walk-in seated at the door. cancelled ones never came
    JDB.all(TB.RES, addDays_(pa, -(cfgN_('max_days_ahead') + 1))).forEach(function (r) {
      if (r.status === 'cancelled') return; var k = r.source === 'walk_in' ? 'walk_ins' : 'bookings';
      if (inRange_(r.reservation_date, a, b)) came[k]++; else if (inRange_(r.reservation_date, pa, pb)) came[k + '_prev']++;
    });
    var out = menuAll_().items.filter(function (i) { return i.is_sold_out && i.is_active; });
    return ok_({
      data: {
        from: a, to: b, oneDay: oneDay, kpi: { net: s.net, net_prev: p.net, orders: s.orders, orders_prev: p.orders, covers: s.covers, covers_prev: p.covers, avg: s.bills ? round_(s.net / s.bills) : 0, avg_prev: p.bills ? round_(p.net / p.bills) : 0, tips: s.tips, bookings: came.bookings, bookings_prev: came.bookings_prev, walk_ins: came.walk_ins, walk_ins_prev: came.walk_ins_prev },
        trend: Object.keys(hours).sort().map(function (k) { return [k, hours[k]]; }), cats: Object.keys(cats).sort(function (x, y) { return cats[y] - cats[x]; }).map(function (k) { return [k, cats[k]]; }),
        top: Object.keys(sold).sort(function (x, y) { return sold[y].n - sold[x].n || (x < y ? -1 : 1); }).slice(0, 6).map(function (k) { return [k, sold[k].n, sold[k].c, sold[k].a]; }),
        out: out.slice(0, 6).map(function (i) { return [i.item_name, i.category_name]; }), out_n: out.length, d1: dash1_(me, t, a, b, s)
      }
    });
  });
}
// the numbers check themselves: every invariant on the last 45 days. a failure names what to look at
function checkBooks(tok) {
  return api_(tok, 'rbac', null, function () {
    var from = addDays_(today_(), -45), ord = JDB.all(TB.ORD, from), lines = JDB.all(TB.LINE, from), tix = JDB.all(TB.TIX, from), bills = JDB.all(TB.BILL, from), days = JDB.all(TB.DAY), res = resWindow_(), near = function (x, y) { return Math.abs((x || 0) - (y || 0)) < 0.0051; }, out = [], rec = function (id, label, bad) { out.push({ id: id, label: label, ok: !bad.length, bad: bad.slice(0, 5) }); };
    var byO = {}, sent = {}; bills.forEach(function (b) { (byO[b.order_id] = byO[b.order_id] || []).push(b); }); lines.forEach(function (l) { if (l.status === 'sent') sent[l.order_id] = round_((sent[l.order_id] || 0) + l.line_amount); });
    rec('I1', 'Bills add up to their order', ord.filter(function (o) { var l = (byO[o.id] || []).filter(function (b) { return b.status !== 'void'; }); return o.status !== 'cancelled' && l.length && !near(l.reduce(function (a, b) { return a + b.subtotal_amount; }, 0), sent[o.id]); }).map(function (o) { return o.order_no; }));
    rec('I2', 'Line = quantity × price', lines.filter(function (l) { return !near(l.line_amount, l.qty * l.unit_price); }).map(function (l) { return l.item_name; }));
    rec('I3', 'Each bill adds up', bills.filter(function (b) { var inside = b.price_mode === 'inclusive', tot = b.discounted_amount + b.service_amount + (inside ? 0 : b.tax_total); return !near(tot, b.total_amount) || !near(b.total_amount + b.rounding_amount, b.grand_total) || (b.status === 'paid' && !near(b.grand_total + b.tip_amount, b.amount_paid)); }).map(function (b) { return b.bill_no; }));
    var seat = {}, dup = []; ord.forEach(function (o) { if (onTable_(o)) tablesOf_(o).forEach(function (i) { if (seat[i]) dup.push(o.table_label); seat[i] = 1; }); }); rec('I4', 'One live order per table', dup);
    var hold = res.filter(function (r) { return r.status === 'booked' || r.status === 'seated'; }), cl = []; hold.forEach(function (r, i) { hold.slice(i + 1).forEach(function (x) { if (tablesOf_(r).some(function (t) { return tablesOf_(x).indexOf(t) !== -1; }) && conflict_(r, x)) cl.push(r.reservation_no + ' / ' + x.reservation_no); }); }); rec('I5', 'No two bookings clash', cl);
    rec('I6', 'Paid orders have every bill paid', ord.filter(function (o) { if (o.status !== 'paid') return false; var l = (byO[o.id] || []).filter(function (b) { return b.status !== 'void'; }); return !l.length || l.some(function (b) { return b.status !== 'paid'; }); }).map(function (o) { return o.order_no; }));
    rec('I7', 'Lines and tickets match', lines.filter(function (l) { return (l.status === 'draft') === !!l.ticket_id; }).map(function (l) { return l.item_name; }));
    rec('I8', 'Ticket times match their status', tix.filter(function (k) { var r = k.status === 'ready' || k.status === 'served'; return r !== !!k.ready_at && k.status !== 'cancelled' || (k.status === 'served') !== !!k.served_at; }).map(function (k) { return k.ticket_no; }));
    var closed = days.filter(function (d) { return d.status === 'closed'; });
    rec('I9', 'Day Close sums are right', closed.filter(function (d) { return !near(d.opening_float_amount + d.cash_received_amount + d.paid_in_amount - d.paid_out_amount, d.expected_cash_amount) || !near(d.counted_cash_amount - d.expected_cash_amount, d.over_short_amount); }).map(function (d) { return d.business_date; }));
    rec('I10', 'Money by method equals money collected', closed.filter(function (d) { if (d.business_date < from) return false; var p = bills.filter(function (b) { return b.status === 'paid' && b.business_date === d.business_date; }).reduce(function (a, b) { return a + b.amount_paid; }, 0); return !near(d.cash_received_amount + d.card_received_amount + d.online_received_amount, p); }).map(function (d) { return d.business_date; }));
    var vis = {}, ns = {}, sp = {}, seat = {}, paid = {}; JDB.all(TB.RES).forEach(function (r) { seat[r.id] = 1; if (r.status === 'completed') vis[r.guest_id] = (vis[r.guest_id] || 0) + 1; else if (r.status === 'no_show') ns[r.guest_id] = (ns[r.guest_id] || 0) + 1; }); JDB.all(TB.BILL).forEach(function (b) { if (b.status === 'paid' || b.paid_at) paid[b.order_id] = 1; if (b.status === 'paid') sp[b.guest_id] = round_((sp[b.guest_id] || 0) + b.grand_total); });
    JDB.all(TB.ORD).forEach(function (o) { if (looseVisit_(o, seat, paid)) vis[o.guest_id] = (vis[o.guest_id] || 0) + 1; });
    rec('I11', 'Guest counters match their records', JDB.all(TB.GUEST).filter(function (g) { return (g.visit_count || 0) !== (vis[g.id] || 0) || (g.no_show_count || 0) !== (ns[g.id] || 0) || !near(g.total_spent_amount, sp[g.id]); }).map(function (g) { return g.guest_name; }));
    var shut = {}; closed.forEach(function (d) { shut[d.business_date] = d.closed_at; }); rec('I12', 'Closed days stayed closed', bills.filter(function (b) { return shut[b.business_date] && b.updated > shut[b.business_date]; }).map(function (b) { return b.bill_no; }));
    // coupons vs the bills that carry them. read-only: whatever prints here is a work order, nothing gets changed
    var cAll = JDB.all(TB.COUPON), cBills = JDB.all(TB.BILL), cIndex = {}, bIndex = {}, cState = [], cTerms = [], cByBill = {}, td = today_();
    cAll.forEach(function (c) { cIndex[c.id] = c; });
    cBills.forEach(function (b) { bIndex[b.id] = b; });
    cAll.forEach(function (c) {
      var tag = c.code || ('#' + c.id), rb = bIndex[c.redeemed_bill_id], st = couponState_(c, td);
      if (st === 'redeemed') {
        if (!c.redeemed_bill_id) cState.push(tag + ' redeemed, no bill');
        else if (rb && rb.status === 'void') cState.push(tag + ' redeemed on voided ' + rb.bill_no);
        if (c.redeemed_bill_id) (cByBill[c.redeemed_bill_id] = cByBill[c.redeemed_bill_id] || []).push(tag);
      }
      if (c.status === 'void' && (c.redeemed_at || c.redeemed_bill_id)) cState.push(tag + ' void but marked redeemed');
      if (st !== 'redeemed' && cBills.some(function (b) { return b.coupon_id === c.id && b.status !== 'void'; })) cState.push(tag + ' ' + st + ' but on a bill');
      if (c.kind === 'item' && !Number(c.item_id) && !(Number(c.value_amount) > 0) && !Number(c.category_id)) cTerms.push(tag + ' free item, no item, section or cap');
    });
    Object.keys(cByBill).forEach(function (id) { if (cByBill[id].length > 1) cTerms.push('bill #' + id + ': ' + cByBill[id].join(' + ')); });
    cBills.forEach(function (b) {
      if (b.status === 'void' || !b.coupon_id) return;
      var c = cIndex[b.coupon_id]; if (!c) { cTerms.push(b.bill_no + ' missing coupon ' + b.coupon_id); return; }
      if (c.kind === 'item') { if (!(b.lines || []).some(function (l) { return Number(l.is_comp); })) cTerms.push(b.bill_no + ' item coupon, no comp line'); return; }
      var wantT = c.kind === 'percent' ? 'percent' : 'fixed', wantV = Number(c.value) || 0, base = (Number(b.subtotal_amount) || 0) - (Number(b.exempt_removed_amount) || 0);
      if (b.discount_type !== wantT || !near(Number(b.discount_value) || 0, wantV)) cTerms.push(b.bill_no + ' discount edited (' + b.discount_type + ' ' + b.discount_value + ', coupon ' + wantT + ' ' + wantV + ')');
      var allow = c.kind === 'percent' ? round_(base * wantV / 100) : wantV;
      if (Number(b.discount_amount) > allow + 0.005) cTerms.push(b.bill_no + ' discount ' + fmtNum_(b.discount_amount) + ' over coupon ' + fmtNum_(allow));
    });
    rec('I13', 'Coupon status matches its bill', cState);
    rec('I14', 'Coupon discounts stay within their terms', cTerms);
    return ok_({ data: out });
  });
}

// ============== Clean install reset (editor run only) ==============
// Wipes every tab and rebuilds an empty install: default roles, default settings, one surviving owner account
// (the owner whose email matches the runner, else the first owner row) so the person running it can sign in.
// Not reachable from the web app: ownerOnly_() refuses visitors (their active user is blank or someone else).
function resetCleanInstall() {
  if (!ownerOnly_()) throw new Error('Owner only - run resetCleanInstall from the Apps Script editor.');
  var active = String(Session.getActiveUser().getEmail() || '').toLowerCase();
  var r = withLock_(function () {
    var us = sh_(USERS_SHEET), keep = null;
    if (us) {
      var ud = us.getDataRange().getValues();
      for (var i = 1; i < ud.length; i++) {
        if (!isOwnerRole_(String(ud[i][U.ROLE]))) continue;
        if (!keep || String(ud[i][U.EMAIL] || '').toLowerCase() === active) keep = ud[i].slice(0, USER_HEAD.length);
      }
    }
    if (keep) while (keep.length < USER_HEAD.length) keep.push('');
    if (!keep) throw new Error('No owner account to keep - add an owner row in Users first, then run resetCleanInstall.');
    var ss = ss_(), temp = ss.insertSheet('__wipe_' + Date.now());
    ss.getSheets().forEach(function (s) { if (s.getName() !== temp.getName()) ss.deleteSheet(s); });
    _m = { locked: 1, ss: ss, sh: {} };
    ensureSheets_();                                                     // JDB tabs + Settings
    cfgWrite_(CFG_DEFAULTS);                                               // default settings in the tab, not just in memory
    var mk = function (n, cols) { var sh = newTab_(n, cols); _m.sh[n] = sh; return sh; };
    var users = mk(USERS_SHEET, USER_HEAD);
    users.getRange(2, 1, 1, USER_HEAD.length).setValues([keep]);
    mk(LOGS_SHEET, LOG_HEAD);
    mk(NOTIF_SHEET, NOTIF_HEAD);
    seedRoles_(mk(ROLES_SHEET, ROLE_HEAD));
    ss.deleteSheet(temp);
    _m = { locked: 1, ss: ss, sh: {} };
    [ROLES_KEY, UIX_KEY, CFG_KEY].forEach(function (k) { CACHE_.remove(k); });
    var p = PropertiesService.getScriptProperties(), all = p.getProperties();
    ['PERM_V', 'DEMO_AT', 'SIGNUP_OFF'].forEach(function (k) { p.deleteProperty(k); });
    Object.keys(all).forEach(function (k) { if (/^(JID_|SEQ_)/.test(k)) p.deleteProperty(k); });
    bustUsers_(); bustRoles_(); bustMenu_(); bustTax_(); bustDay_();
    bump_('logs', 'notif', 'res', 'orders', 'kds', 'bills', 'floor', 'guests', 'coupons');
    return ok_({ message: 'Clean install rebuilt. Kept owner: ' + keep[U.NAME] + ' (' + keep[U.EMAIL] + ').' });
  });
  console.log(r.message);
  return r;
}

// ============== Dev tools (editor / clasp run only) ==============
// owner only: a web-app visitor's active user is blank (or someone else), so google.script.run can't reach these
function ownerOnly_() { var me = Session.getActiveUser().getEmail(); return !!me && me === Session.getEffectiveUser().getEmail(); }
var DEV_SECRET = /pass|pwd|token|secret|api_?key/i;
// any sheet as objects — Date|Data sheets unpack their JSON day arrays; JSON cells in a columnar tab are unpacked too
var devRows_ = function (sh) {
  var v = sh.getDataRange().getValues(), h = v.shift() || [];
  if (h.length === 2 && h[0] === 'Date' && h[1] === 'Data') return v.reduce(function (a, r) { return a.concat(safeParse_(r[1], [])); }, []);
  return v.map(function (r) {
    var o = {};
    h.forEach(function (k, i) {
      var x = r[i];
      if (x instanceof Date) x = x.toISOString();
      else if (typeof x === 'string' && (x.charAt(0) === '[' || x.charAt(0) === '{')) { var p = safeParse_(x, null); if (p !== null) x = p; }
      o[k] = x;
    });
    return o;
  });
};
var devMask_ = function (o) {
  Object.keys(o).forEach(function (k) { if (DEV_SECRET.test(k) && o[k] !== '' && o[k] != null) o[k] = '***'; });
  if (DEV_SECRET.test(o.Key || o.key || '')) ['Value', 'value'].forEach(function (k) { if (k in o) o[k] = '***'; });   // key|value rows
  return o;
};
function devPing() {
  if (!ownerOnly_()) return err_('Owner only');
  var ss = ss_(); return ok_({ sheet: ss.getName(), url: ss.getUrl(), tz: Session.getScriptTimeZone(), at: new Date().toISOString() });
}
function devCounts() {
  if (!ownerOnly_()) return err_('Owner only');
  var c = {}; ss_().getSheets().forEach(function (sh) { c[sh.getName()] = devRows_(sh).length; });
  return ok_({ counts: c });
}
// q = {limit, id, q, all} — newest last, soft-deleted hidden unless all
function devDump(name, q) {
  if (!ownerOnly_()) return err_('Owner only');
  var sh = ss_().getSheetByName(name); if (!sh) return err_('No sheet: ' + name);
  q = q || {}; var rows = devRows_(sh), total = rows.length, s = String(q.q || '').toLowerCase();
  rows = rows.filter(function (x) { return (q.all || !x.deleted) && (q.id == null || String(x.id != null ? x.id : x.Username) === String(q.id)) && (!s || JSON.stringify(x).toLowerCase().indexOf(s) !== -1); });
  return ok_({ sheet: name, total: total, match: rows.length, rows: rows.slice(-(q.limit || 20)).map(devMask_) });
}
// JDB health. a Date|Data tab gets the dry run: what the conversion would produce, nothing written.
// a columnar tab reports what the live code reads back, including the type of the fields a filter depends on.
function devJdbCheck() {
  if (!ownerOnly_()) return err_('Owner only');
  var out = {};
  JDB_TABS.forEach(function (n) {
    var sh = sh_(n); if (!sh) { out[n] = { sheet: false }; return; }
    var head = sh.getLastColumn() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (x) { return String(x); }) : [];
    if (head.length === 2 && head[0] === 'Date' && head[1] === 'Data') {
      var v = sh.getDataRange().getValues().slice(1), recs = 0, bad = 0, keys = {};
      v.forEach(function (r) {
        var raw = String(r[1] == null ? '' : r[1]); if (!raw) return;
        var a = safeParse_(raw, null);
        if (Object.prototype.toString.call(a) !== '[object Array]') { bad++; return; }
        recs += a.length; a.forEach(function (x) { Object.keys(x).forEach(function (k) { keys[k] = 1; }); });
      });
      var extra = Object.keys(keys).filter(function (k) { return jdbHead_(n).indexOf(k) === -1; }).sort();
      out[n] = { legacy: 1, day_rows: v.length, records: recs, columns: jdbHead_(n).length + extra.length, extra_cols: extra, unreadable: bad };
    } else {
      var m = JDB.meta(n), all = JDB.all(n), s = all[0] || {};
      out[n] = { columns: m.cols.length, rows: m.rows.length, live: all.length, hidden: m.rows.length - all.length, id_type: typeof s.id, created_type: typeof s.created, deleted_type: typeof s.deleted };
    }
  });
  console.log('devJdbCheck ' + JSON.stringify({ tabs: out, at: new Date().toISOString() }));   // also lands in clasp logs
  return ok_({ tabs: out, at: new Date().toISOString() });
}
// force the conversion now instead of waiting for the first request to touch each tab
function migrateJdbSheets() {
  if (!ownerOnly_()) return err_('Owner only');
  var out = {};
  JDB_TABS.forEach(function (n) {
    var sh = sh_(n); if (!sh) { out[n] = 'missing'; return; }
    var h = sh.getLastColumn() >= 2 ? sh.getRange(1, 1, 1, 2).getValues()[0] : [];
    _m.jdb = null;
    JDB.meta(n);
    out[n] = jdbLegacy_(h) ? 'converted' : 'already columnar';
  });
  return ok_({ result: out });
}
// one-time / on-demand: hash plaintext passwords left in Users (also runs automatically on the next sign-in)
function hashStoredPasswords() {
  if (!ownerOnly_()) return err_('Owner only');
  var n = pwdMigrate_();
  console.log('hashStoredPasswords: ' + n + ' migrated');
  return ok_({ migrated: n });
}

