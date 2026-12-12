param([int]$WebPort=3000,[switch]$ConBaseDeDatos,[int]$DatabasePort=55433)
$ErrorActionPreference='Stop'
# Modo visual por defecto: usa los catálogos de M2 y no inicia PostgreSQL.
# Para datos persistentes y sincronización SENAMHI: -ConBaseDeDatos.
& (Join-Path $PSScriptRoot 'INICIAR-DEMO.ps1') -WebPort $WebPort -DatabasePort $DatabasePort -Snapshot:(-not $ConBaseDeDatos)
