param(
  [Parameter(Mandatory = $true)][string]$Message,
  [switch]$SkipBrowserTests,
  [string]$Checkout = (Join-Path $PSScriptRoot '..\.github-sync')
)
$ErrorActionPreference = 'Stop'
$sourceRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$checkoutRoot = (Resolve-Path -LiteralPath $Checkout).Path
function Invoke-Git([string[]]$GitArgs) {
  & git -C $checkoutRoot @GitArgs
  if ($LASTEXITCODE -ne 0) { throw "Git failed: $($GitArgs -join ' ')" }
}
$remote = & git -C $checkoutRoot remote get-url origin
if ($remote -notmatch '^https://github.com/Slabartifast/web-page(?:\.git)?$') { throw 'Unexpected publication repository.' }
$branch = & git -C $checkoutRoot branch --show-current
if ($branch -ne 'main') { throw 'Publication checkout must be on main.' }
$dirty = & git -C $checkoutRoot status --porcelain
if ($dirty) { throw 'Publication checkout contains changes. Review those before publishing.' }
& node (Join-Path $PSScriptRoot 'pathing-regression-test.mjs')
if ($LASTEXITCODE -ne 0) { throw 'Navigation tests failed.' }
& node (Join-Path $PSScriptRoot 'check-syntax.mjs')
if ($LASTEXITCODE -ne 0) { throw 'Syntax or script references failed.' }
foreach ($suite in @('resources-regression-test.cjs', 'storage-regression-test.cjs', 'input-regression-test.cjs')) {
  & node (Join-Path $PSScriptRoot $suite)
  if ($LASTEXITCODE -ne 0) { throw "System suite failed: $suite" }
}
if (-not $SkipBrowserTests) {
  foreach ($suite in @('systems-regression-test.cjs', 'combat-regression-test.cjs', 'runtime-regression-test.cjs', 'ui-regression-test.cjs')) {
    & node (Join-Path $PSScriptRoot $suite)
    if ($LASTEXITCODE -ne 0) { throw "Browser suite failed: $suite" }
  }
}
Invoke-Git -GitArgs @('fetch', 'origin', 'main')
$remoteGameChanges = & git -C $checkoutRoot diff --name-only HEAD origin/main -- 'tower defense'
if ($LASTEXITCODE -ne 0) { throw 'Could not compare remote game changes.' }
if ($remoteGameChanges) { throw 'The game changed on GitHub. Reconcile those changes into the source folder before publishing.' }
Invoke-Git -GitArgs @('merge', '--ff-only', 'origin/main')
$targetRoot = Join-Path $checkoutRoot 'tower defense'
New-Item -ItemType Directory -Force -Path $targetRoot | Out-Null
foreach ($name in @('tower_defense_demo_codex.html', 'README.md', 'AGENTS.md', 'STATUS.md')) {
  Copy-Item -LiteralPath (Join-Path $sourceRoot $name) -Destination (Join-Path $targetRoot $name) -Force
}
foreach ($name in @('scripts', 'styles', 'graphics')) {
  $destination = Join-Path $targetRoot $name
  New-Item -ItemType Directory -Force -Path $destination | Out-Null
  Get-ChildItem -LiteralPath (Join-Path $sourceRoot $name) -File | ForEach-Object {
    if ($name -ne 'graphics' -or $_.Extension -in @('.png', '.jpg', '.jpeg', '.svg', '.webp', '.gif')) {
      Copy-Item -LiteralPath $_.FullName -Destination $destination -Force
    }
  }
}
$workflowRoot = Join-Path $checkoutRoot '.github\workflows'
New-Item -ItemType Directory -Force -Path $workflowRoot | Out-Null
Copy-Item -LiteralPath (Join-Path $sourceRoot '.github\workflows\tower-defense-tests.yml') -Destination $workflowRoot -Force
Invoke-Git -GitArgs @('add', '--sparse', '--', 'tower defense', '.github/workflows/tower-defense-tests.yml')
Invoke-Git -GitArgs @('diff', '--cached', '--check')
& git -C $checkoutRoot diff --cached --quiet
if ($LASTEXITCODE -eq 0) { Write-Output 'GitHub already has the current game files.'; exit 0 }
if ($LASTEXITCODE -ne 1) { throw 'Could not inspect staged changes.' }
Invoke-Git -GitArgs @('commit', '-m', $Message)
Invoke-Git -GitArgs @('push', 'origin', 'main')
Write-Output 'Pushed the tested game files. Check the GitHub Pages deployment before reporting publication complete.'
