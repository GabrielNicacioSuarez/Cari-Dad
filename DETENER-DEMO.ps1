$ErrorActionPreference='Stop'
$pgBin=@('C:\Program Files\PostgreSQL\18\bin','C:\Program Files\PostgreSQL\19\bin') | Where-Object {Test-Path -LiteralPath (Join-Path $_ 'pg_ctl.exe')} | Select-Object -First 1
$pgData=Join-Path $PSScriptRoot '.runtime\pgdata'
if($pgBin -and (Test-Path -LiteralPath $pgData)){& (Join-Path $pgBin 'pg_ctl.exe') -D $pgData status | Out-Null;if($LASTEXITCODE -eq 0){& (Join-Path $pgBin 'pg_ctl.exe') -D $pgData -m fast stop}else{Write-Host 'La base local ya está detenida.'}}
