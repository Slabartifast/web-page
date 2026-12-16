param([ValidateSet('quick','balance','insights','reliability','ui','render','systems','economy','combat','runtime','full')][string]$Suite = 'quick')
$ErrorActionPreference = 'Stop'
$checks = @('check-syntax.mjs','run-log-regression-test.cjs','runtime-cost-regression-test.cjs','pathing-regression-test.mjs','pathing-budget-regression-test.cjs','resources-regression-test.cjs','wave-production-regression-test.cjs','storage-regression-test.cjs','input-regression-test.cjs','screen-layout-regression-test.cjs')
if ($Suite -eq 'full') { $checks += @('v104-regression-test.cjs','v103-regression-test.cjs','reliability-regression-test.cjs','run-insights-regression-test.cjs','balance-regression-test.cjs','render-regression-test.cjs','economy-regression-test.cjs','systems-regression-test.cjs','combat-regression-test.cjs','runtime-regression-test.cjs','ui-regression-test.cjs','interface-v98-regression-test.cjs') }
elseif ($Suite -eq 'balance') { $checks += @('balance-regression-test.cjs','v103-regression-test.cjs','v104-regression-test.cjs') }
elseif ($Suite -eq 'insights') { $checks += 'run-insights-regression-test.cjs' }
elseif ($Suite -ne 'quick') { $checks += "$Suite-regression-test.cjs" }
foreach ($check in $checks) {
  $log = Join-Path ([IO.Path]::GetTempPath()) ("td-check-" + [guid]::NewGuid().ToString('N') + '.log')
  & node (Join-Path $PSScriptRoot $check) *> $log
  if ($LASTEXITCODE -ne 0) {
    Get-Content -LiteralPath $log -Tail 35
    Write-Output "FAIL $check; full log: $log"
    exit 1
  }
  Remove-Item -LiteralPath $log
  Write-Output "PASS $check"
}
