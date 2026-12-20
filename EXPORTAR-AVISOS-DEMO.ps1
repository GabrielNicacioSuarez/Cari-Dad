param([ValidateRange(1,65535)][int]$Puerto=3000)

$ErrorActionPreference = 'Stop'
$baseUrl = "http://127.0.0.1:$Puerto"
$health = Invoke-RestMethod "$baseUrl/api/health" -TimeoutSec 10
if ($health.mode -ne 'postgres') {
    throw 'Usa el puerto de Cari-Dad conectado a PostgreSQL.'
}

$senamhi = Invoke-RestMethod "$baseUrl/api/avisos" -TimeoutSec 10
$enfen = Invoke-RestMethod "$baseUrl/api/enfen" -TimeoutSec 10
if ($senamhi.sync.state -ne 'success' -or !$senamhi.sync.lastSuccess) {
    throw 'SENAMHI necesita una consulta exitosa antes de preparar la copia.'
}
if ($enfen.state -ne 'success' -or !$enfen.lastSuccess -or @($enfen.rows).Count -lt 3) {
    throw 'ENFEN necesita una consulta exitosa con tres comunicados antes de preparar la copia.'
}

# Copia pública. El estado de vigencia y los ámbitos filtrados se calculan al abrir la demo.
$notices = @($senamhi.rows | Where-Object {
    $_.id -match '^senamhi-\d{4}-\d+$' -and !$_.historical -and !$_.manual -and
    $_.status -in 'Vigente','Próximo' -and
    $_.source.url -like 'https://observatorio.senamhi.gob.pe/gestion-riesgo-desastres/avisos-meteorologicos/*'
} | Select-Object id,title,number,issuer,start,end,issued,scopes,scope,level,forecastOverview,forecastDays,source)
$communiques = @($enfen.rows | Select-Object -First 3 id,title,issued,url,abstract,license)
if (@($communiques | Where-Object { $_.url -notlike 'https://repositorio.imarpe.gob.pe/items/*' }).Count) {
    throw 'El enlace de un comunicado no corresponde al repositorio oficial del IMARPE.'
}

$copy = [ordered]@{
    senamhi = [ordered]@{lastSuccess = $senamhi.sync.lastSuccess; rows = $notices}
    enfen = [ordered]@{lastSuccess = $enfen.lastSuccess; rows = $communiques}
}
$target = Join-Path $PSScriptRoot 'data\avisos-demo.json'
$temp = Join-Path (Split-Path -Parent $target) ([IO.Path]::GetRandomFileName())
try {
    $json = ($copy | ConvertTo-Json -Depth 16) -replace '\r?\n', "`r`n"
    [IO.File]::WriteAllText($temp, $json + "`r`n", [Text.UTF8Encoding]::new($false))
    if ([IO.File]::Exists($target)) {
        [IO.File]::Replace($temp, $target, [NullString]::Value)
    } else {
        [IO.File]::Move($temp, $target)
    }
} finally {
    if ([IO.File]::Exists($temp)) { Remove-Item -LiteralPath $temp }
}
Write-Host "Copia de demostracion guardada con $($notices.Count) avisos SENAMHI y $($communiques.Count) comunicados ENFEN."
