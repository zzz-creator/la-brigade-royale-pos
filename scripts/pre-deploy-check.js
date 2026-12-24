// Local pre-deploy gate. Never calls the live /exec endpoint.
// Requires scripts/deploy-evidence.json to contain real, verified evidence (no placeholders).
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const scan = require('./perimeter-scan.js');

const ROOT = path.resolve(__dirname, '..');
const EVIDENCE = path.join(__dirname, 'deploy-evidence.json');
const errors = [];

function git(args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

// 1. Perimeter scan must pass.
try {
  const src = fs.readFileSync(path.join(ROOT, 'code.js'), 'utf8');
  const allowlist = scan.loadAllowlist(path.join(__dirname, 'perimeter-allowlist.json'));
  const r = scan.scan(src, allowlist);
  if (r.errors.length) errors.push('perimeter scan failed: ' + r.errors.join('; '));
} catch (e) { errors.push('perimeter scan could not run: ' + (e.message || e)); }
const st = scan.selfTest();
if (st.length) errors.push('perimeter scanner self-test failed: ' + st.join('; '));

// 2. Commit must exist and match HEAD; working tree must be clean.
let head = '';
try {
  git(['rev-parse', '--is-inside-work-tree']);
  head = git(['rev-parse', '--verify', 'HEAD']);
  const dirty = git(['status', '--porcelain']);
  if (dirty) errors.push('git working tree is not clean; commit the deployable code first');
} catch (e) {
  errors.push('no git commit exists yet (git repository or HEAD missing)');
}

// 3. Evidence file and fields.
let e = null;
if (!fs.existsSync(EVIDENCE)) {
  errors.push('scripts/deploy-evidence.json is missing; copy deploy-evidence.example.json and fill real evidence');
} else {
  try { e = JSON.parse(fs.readFileSync(EVIDENCE, 'utf8')); }
  catch (err) { errors.push('scripts/deploy-evidence.json is not valid JSON: ' + err.message); }
}
const isPlaceholder = (v) => typeof v !== 'string' || !v.trim() || /<fill:|TODO|TBD|PLACEHOLDER|YYYY-MM-DD/i.test(v);
const requiredStrings = ['commit', 'backupVerifiedAt', 'backupEvidence', 'restoreTestedOn', 'restoreEvidence', 'secondKeyHolder', 'breakGlassGoogleAccount', 'backupAlertOwner', 'backupAlertContact', 'backupAlertTestedOn'];
if (e && typeof e === 'object') {
  requiredStrings.forEach((k) => { if (isPlaceholder(e[k])) errors.push('evidence field missing or still a placeholder: ' + k); });
  if (e.breakGlassAccessConfirmed !== true) errors.push('breakGlassAccessConfirmed must be true after confirming access');
  if (!isPlaceholder(e.commit) && head && String(e.commit).toLowerCase() !== head.toLowerCase()) errors.push('evidence commit does not match git HEAD (' + head + ')');
  if (!isPlaceholder(e.commit) && !/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i.test(String(e.commit))) errors.push('evidence commit must be a full git commit SHA (40 or 64 hex characters)');

  const validDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v)) && !isNaN(Date.parse(String(v) + 'T00:00:00Z'));
  const today = new Date().toISOString().slice(0, 10);
  ['restoreTestedOn', 'backupAlertTestedOn'].forEach((k) => {
    if (isPlaceholder(e[k])) return;
    if (!validDate(e[k])) errors.push(k + ' must be a real YYYY-MM-DD date');
    else if (String(e[k]) > today) errors.push(k + ' cannot be in the future');
  });
  if (!isPlaceholder(e.backupVerifiedAt)) {
    const t = Date.parse(String(e.backupVerifiedAt));
    if (isNaN(t)) errors.push('backupVerifiedAt must be a valid ISO timestamp');
    else if (t > Date.now()) errors.push('backupVerifiedAt cannot be in the future');
  }
  const rv = Number(e.rollbackVersion);
  if (isPlaceholder(String(e.rollbackVersion == null ? '' : e.rollbackVersion)) || !Number.isInteger(rv) || rv < 1) errors.push('rollbackVersion must be a positive integer');
  else if (!/^\d+$/.test(String(e.rollbackVersion).trim())) errors.push('rollbackVersion must be a recorded integer version number');
}

if (errors.length) {
  console.error('PRE-DEPLOY CHECK FAILED - DO NOT DEPLOY (' + errors.length + ' blocker' + (errors.length === 1 ? '' : 's') + '):');
  errors.forEach((x) => console.error(' - ' + x));
  process.exit(1);
}
console.log('PRE-DEPLOY CHECK PASSED: commit, verified backup, dated restore, rollback version, second key-holder/break-glass access, and backup-alert owner are recorded.');
