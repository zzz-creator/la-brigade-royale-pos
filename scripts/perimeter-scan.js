// Static perimeter scan for the La Brigade Royale Apps Script web app.
// Runs locally (and from the pre-push hook) only. Never calls the live /exec endpoint.
// It enumerates every top-level function in code.js and requires every public (non-underscore) one to be
// in the reviewed allowlist with the right gate: api_, ownerOnly_(), reviewed public endpoint, trigger, or doGet/doPost.
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const CODE_PATH = path.join(ROOT, 'code.js');
const ALLOWLIST_PATH = path.join(__dirname, 'perimeter-allowlist.json');

// Blank out strings, comments and regex literals while preserving offsets/newlines so braces and identifiers can be checked.
function maskSource(src) {
  const out = src.split('');
  const blank = (a, b) => { for (let k = a; k < b; k++) if (out[k] !== '\n' && out[k] !== '\r') out[k] = ' '; };
  const regexStart = (i) => {
    let j = i - 1; while (j >= 0 && /\s/.test(src[j])) j--;
    if (j < 0) return true;
    const c = src[j];
    if ('(=:[,!&|?;{}'.includes(c)) return true;
    if (c === '>' && src[j - 1] === '=') return true;
    let k = j; while (k >= 0 && /[A-Za-z_$]/.test(src[k])) k--;
    const word = src.slice(k + 1, j + 1);
    return ['return', 'typeof', 'case', 'delete', 'void', 'in', 'of', 'instanceof', 'new', 'do', 'else', 'yield', 'await', 'throw'].includes(word);
  };
  let i = 0;
  while (i < src.length) {
    const ch = src[i], nx = src[i + 1];
    if (ch === '/' && nx === '/') { let j = src.indexOf('\n', i); if (j < 0) j = src.length; blank(i, j); i = j; continue; }
    if (ch === '/' && nx === '*') { let j = src.indexOf('*/', i + 2); j = j < 0 ? src.length : j + 2; blank(i, j); i = j; continue; }
    if (ch === "'" || ch === '"' || ch === '`') {
      let j = i + 1;
      while (j < src.length) { if (src[j] === '\\') { j += 2; continue; } if (src[j] === ch) { j++; break; } j++; }
      blank(i, j); i = j; continue;
    }
    if (ch === '/' && regexStart(i)) {
      let j = i + 1, inClass = false;
      while (j < src.length) {
        const c = src[j];
        if (c === '\\') { j += 2; continue; }
        if (c === '\n') break;
        if (c === '[') inClass = true;
        else if (c === ']') inClass = false;
        else if (c === '/' && !inClass) { j++; while (j < src.length && /[a-z]/i.test(src[j])) j++; break; }
        j++;
      }
      blank(i, j); i = j; continue;
    }
    i++;
  }
  return out.join('');
}

function lineStarts(src) {
  const starts = [0];
  for (let i = 0; i < src.length; i++) if (src[i] === '\n') starts.push(i + 1);
  return starts;
}

function braceClose(masked, open) {
  let depth = 0;
  for (let i = open; i < masked.length; i++) {
    if (masked[i] === '{') depth++;
    else if (masked[i] === '}') { depth--; if (depth === 0) return i; }
  }
  return -1;
}

const DECL = /^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(|^(?:var|let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?function\s*\(|^(?:var|let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>/;

function topLevelFunctions(src) {
  const masked = maskSource(src);
  const starts = lineStarts(src);
  const lines = masked.split(/\r?\n/);
  const out = [];
  lines.forEach((line, idx) => {
    const m = DECL.exec(line);
    if (!m) return;
    const name = m[1] || m[2] || m[3];
    const start = starts[idx];
    const open = masked.indexOf('{', start);
    const close = open === -1 ? -1 : braceClose(masked, open);
    out.push({ name, line: idx + 1, start, end: close === -1 ? start : close + 1, open, close, maskedBody: close === -1 ? '' : masked.slice(start, close + 1) });
  });
  return out;
}

function loadAllowlist(file) {
  const a = JSON.parse(fs.readFileSync(file, 'utf8'));
  const entries = new Map();
  const dupes = [], errors = [];
  const gates = ['webapp', 'trigger', 'public', 'ownerOnly', 'api'];
  gates.forEach((gate) => {
    (a[gate] || []).forEach((name) => {
      if (entries.has(name)) dupes.push(name);
      entries.set(name, gate);
    });
  });
  Object.keys(a).forEach((k) => { if (!gates.includes(k) && !['version', 'reviewedOn', 'notes'].includes(k)) errors.push('unknown allowlist key: ' + k); });
  return { raw: a, entries, dupes, errors };
}

function scan(src, allowlist) {
  const errors = [];
  const byName = new Map();
  const decls = topLevelFunctions(src);
  decls.forEach((d) => {
    if (byName.has(d.name)) errors.push('duplicate top-level function name: ' + d.name + ' (lines ' + byName.get(d.name).line + ' and ' + d.line + ')');
    else byName.set(d.name, d);
  });
  allowlist.dupes.forEach((n) => errors.push('allowlist lists ' + n + ' more than once'));
  allowlist.errors.forEach((e) => errors.push(e));

  const publicDecls = decls.filter((d) => !d.name.endsWith('_') || d.name === 'doGet' || d.name === 'doPost');
  const publicNames = new Set(publicDecls.map((d) => d.name));

  publicDecls.forEach((d) => {
    if (!allowlist.entries.has(d.name)) errors.push('UNREVIEWED public top-level function: ' + d.name + ' (code.js:' + d.line + ')');
  });
  Array.from(allowlist.entries.keys()).forEach((name) => {
    if (!byName.has(name)) errors.push('STALE allowlist entry (no such top-level function): ' + name);
  });

  const gateReport = {};
  publicDecls.forEach((d) => {
    const gate = allowlist.entries.get(d.name);
    if (!gate) return;
    gateReport[gate] = (gateReport[gate] || 0) + 1;
    const b = d.maskedBody;
    if (d.close === -1) { errors.push('cannot find end of function body: ' + d.name + ' (code.js:' + d.line + ')'); return; }
    if (gate === 'api') {
      if (!/\bapi_\s*\(/.test(b)) errors.push('allowlisted as api but does not call api_(): ' + d.name + ' (code.js:' + d.line + ')');
      if (/\bownerOnly_\s*\(/.test(b)) errors.push('api-gated function also references ownerOnly_(): ' + d.name);
    } else if (gate === 'ownerOnly') {
      if (!/\bownerOnly_\s*\(/.test(b)) errors.push('allowlisted as ownerOnly but never calls ownerOnly_(): ' + d.name + ' (code.js:' + d.line + ')');
      const reject = /\bif\s*\(\s*!\s*ownerOnly_\s*\(\s*\)\s*\)\s*(?:return|throw)\b/.test(b);
      const tick = /\bif\s*\(\s*ownerOnly_\s*\(\s*\)\s*&&/.test(b);
      if (!reject && !(d.name === 'gcalTick' && tick)) errors.push('ownerOnly gate is not a fail-closed guard for: ' + d.name + ' (code.js:' + d.line + ')');
    } else if (gate === 'public') {
      if (/\bapi_\s*\(/.test(b)) errors.push('allowlisted as public but calls api_(): ' + d.name);
      if (/\bownerOnly_\s*\(/.test(b)) errors.push('public function references ownerOnly_(): ' + d.name);
      if (['authenticateUser', 'logout', 'publicGetAvailability', 'publicCreateReservation', 'doGet', 'onEdit'].includes(d.name) === false) errors.push('unexpected name in public gate list: ' + d.name);
    } else if (gate === 'webapp') {
      if (d.name !== 'doGet' && d.name !== 'doPost') errors.push('webapp gate only allowed for doGet/doPost: ' + d.name);
    } else if (gate === 'trigger') {
      if (d.name === 'doGet' || d.name === 'doPost') errors.push('web app entry point cannot be trigger-gated: ' + d.name);
      if (!/\bif\s*\(\s*!e\s*(\|\|\s*!e\.range\s*)?\)\s*return\b/.test(b)) errors.push('trigger function lacks event guard (if (!e ...) return): ' + d.name + ' (code.js:' + d.line + ')');
    }
  });

  // Explicit checks for the owner-only tools and the clean-install wipe.
  const ownerHelper = byName.get('ownerOnly_');
  if (!ownerHelper) errors.push('ownerOnly_() helper not found');
  else {
    const hb = ownerHelper.maskedBody;
    if (!/Session\.getActiveUser\(\)\.getEmail\(\)/.test(hb) || !/Session\.getEffectiveUser\(\)\.getEmail\(\)/.test(hb) || !/!!/.test(hb))
      errors.push('ownerOnly_() no longer compares active and effective user emails with a non-empty guard');
  }
  const wipe = byName.get('resetCleanInstall');
  if (!wipe) errors.push('resetCleanInstall() not found');
  else {
    if (allowlist.entries.get('resetCleanInstall') !== 'ownerOnly') errors.push('resetCleanInstall must be allowlisted under ownerOnly');
    const wipeBrace = wipe.maskedBody.indexOf('{'), wipeBody = wipeBrace < 0 ? '' : wipe.maskedBody.slice(wipeBrace + 1);
    if (!/^\s*if\s*\(\s*!\s*ownerOnly_\s*\(\s*\)\s*\)\s*throw\b/.test(wipeBody))
      errors.push('resetCleanInstall must begin with: if (!ownerOnly_()) throw ... (code.js:' + wipe.line + ')');
    // No other public function may call the wipe; editor-only tools are not routed through api_.
    publicDecls.forEach((d) => {
      if (d.name === 'resetCleanInstall') return;
      if (/\bresetCleanInstall\s*\(/.test(d.maskedBody)) errors.push('resetCleanInstall is reachable by reference from: ' + d.name + ' (code.js:' + d.line + ')');
    });
  }
  ['doPost'].forEach((n) => {
    if (byName.has(n) && allowlist.entries.get(n) !== 'webapp') errors.push(n + '() exists but is not reviewed in the webapp allowlist');
  });

  const privateCount = decls.filter((d) => d.name.endsWith('_')).length;
  return { errors, denials: errors.length, publicCount: publicDecls.length, privateCount, gateReport };
}

function selfTest() {
  const failures = [];
  const base = { version: 1, reviewedOn: 'test', webapp: ['doGet'], trigger: [], public: [], ownerOnly: ['resetCleanInstall'], api: [] };
  const mk = (o) => ({ raw: o, entries: new Map([].concat(...['webapp', 'trigger', 'public', 'ownerOnly', 'api'].map((g) => (o[g] || []).map((n) => [n, g])))), dupes: [], errors: [] });
  // 1. An unreviewed public function must fail.
  let r = scan("function sneakyUngated() { return 'x'; }\n", mk(base));
  if (!r.errors.some((e) => /UNREVIEWED public top-level function: sneakyUngated/.test(e))) failures.push('self-test did not catch unreviewed public function');
  // 2. The wipe without its ownerOnly guard must fail.
  r = scan("function resetCleanInstall() { return 'wiped'; }\n", mk(base));
  if (!r.errors.some((e) => /resetCleanInstall must begin with/.test(e))) failures.push('self-test did not catch unguarded resetCleanInstall');
  // 3. A fake api allowlist entry without api_() must fail.
  const a3 = { version: 1, reviewedOn: 'test', webapp: [], trigger: [], public: [], ownerOnly: [], api: ['fakeRead'] };
  r = scan("function fakeRead(tok) { return { success: true }; }\n", mk(a3));
  if (!r.errors.some((e) => /does not call api_\(\)/.test(e))) failures.push('self-test did not catch allowlisted api function without api_()');
  // 4. A minimal valid shape must pass.
  const a4 = { version: 1, reviewedOn: 'test', webapp: ['doGet'], trigger: [], public: [], ownerOnly: ['resetCleanInstall'], api: ['realRead'] };
  r = scan("function doGet() { return 'ok'; }\nfunction ownerOnly_() { var me = Session.getActiveUser().getEmail(); return !!me && me === Session.getEffectiveUser().getEmail(); }\nfunction resetCleanInstall() { if (!ownerOnly_()) throw new Error('owner only'); return 'safe'; }\nfunction realRead(tok) { return api_(tok, 'x', 'v', function () { return ok_({}); }); }\n", mk(a4));
  if (r.errors.length) failures.push('self-test valid fixture failed: ' + r.errors.join('; '));
  return failures;
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) {
    const f = selfTest();
    if (f.length) { console.error('PERIMETER SCAN SELF-TEST FAILED:\n - ' + f.join('\n - ')); process.exit(1); }
    console.log('PERIMETER SCAN SELF-TEST PASS: caught unreviewed function, unguarded resetCleanInstall, and fake api entry; valid fixture passed.');
    return;
  }
  let src, allowlist;
  try {
    src = fs.readFileSync(CODE_PATH, 'utf8');
    allowlist = loadAllowlist(ALLOWLIST_PATH);
  } catch (e) {
    console.error('PERIMETER SCAN FAILED to load inputs: ' + (e && e.message ? e.message : e));
    process.exit(1);
  }
  const r = scan(src, allowlist);
  if (r.errors.length) {
    console.error('PERIMETER SCAN FAIL (' + r.errors.length + ' finding' + (r.errors.length === 1 ? '' : 's') + '):');
    r.errors.forEach((e) => console.error(' - ' + e));
    process.exit(1);
  }
  const gates = Object.keys(r.gateReport).sort().map((k) => k + '=' + r.gateReport[k]).join(', ');
  console.log('PERIMETER SCAN PASS: ' + r.publicCount + ' public top-level functions reviewed (' + gates + '); ' + r.privateCount + ' underscore-private helpers ignored; resetCleanInstall ownerOnly-gated; ownerOnly_ compares active=effective email; no doPost.');
}

if (require.main === module) main();
module.exports = { scan, loadAllowlist, topLevelFunctions, maskSource, selfTest };
