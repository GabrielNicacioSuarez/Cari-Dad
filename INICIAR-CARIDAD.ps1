param([int]$WebPort=3000,[switch]$ConBaseDeDatos,[int]$DatabasePort=55433)
$ErrorActionPreference='Stop'
# Modo visual por defecto: usa los catálogos de M2 y no inicia PostgreSQL.
# Para datos persistentes y sincronización SENAMHI: -ConBaseDeDatos.
$archivoAnterior=$env:CARIDAD_LOCAL_FILE
$anterior=$env:CARIDAD_LOCAL_PASSWORD
try {
if(!$ConBaseDeDatos){$env:CARIDAD_LOCAL_FILE='true';$env:CARIDAD_LOCAL_PASSWORD='12345';Write-Host "Panel /admin - Usuario admin - Clave de prueba $env:CARIDAD_LOCAL_PASSWORD"}
& (Join-Path $PSScriptRoot 'INICIAR-DEMO.ps1') -WebPort $WebPort -DatabasePort $DatabasePort -Snapshot:(-not $ConBaseDeDatos)

} finally { $env:CARIDAD_LOCAL_FILE=$archivoAnterior;$env:CARIDAD_LOCAL_PASSWORD=$anterior }

