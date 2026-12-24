# Local pre-push gate for La Brigade Royale. Never calls the live /exec endpoint.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
node scripts/perimeter-scan.js
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
node scripts/perimeter-scan.js --self-test
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
node --check code.js
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Host 'Pre-push checks passed.'
