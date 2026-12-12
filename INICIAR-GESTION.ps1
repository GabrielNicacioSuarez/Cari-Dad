# Inicio local para Google y una base PostgreSQL ya creada. No modifica credenciales globales.
param([int]$Puerto=3000,[string]$Jar,[switch]$ConIncidencias)
$ErrorActionPreference='Stop'
function Read-CaridadPrivateValue([string]$Prompt) {
    $value=Read-Host -Prompt $Prompt -AsSecureString
    return [System.Net.NetworkCredential]::new('', $value).Password
}
$names='GOOGLE_CLIENT_ID','GOOGLE_CLIENT_SECRET','CARIDAD_ADMINS','DB_URL','DB_USERNAME','DB_PASSWORD','DATA_MODE','SERVER_ADDRESS','SERVER_PORT','SENAMHI_SYNC','INCIDENCIAS_KEY'
$previous=@{}
foreach($name in $names){$previous[$name]=[Environment]::GetEnvironmentVariable($name,'Process')}
try {
    if($ConIncidencias -and !$env:INCIDENCIAS_KEY){
        $env:INCIDENCIAS_KEY=Read-CaridadPrivateValue "Clave privada de enlace entre los dos servicios"
        if([string]::IsNullOrWhiteSpace($env:INCIDENCIAS_KEY)){throw "Falta la clave de enlace."}
    }
    if(!$Jar){$Jar=Join-Path $PSScriptRoot 'backend-spring\target\prevencion-backend-2.0.0.jar'}
    if(!(Test-Path -LiteralPath $Jar)){throw 'Compila el proyecto o indica -Jar con la ruta a Cari-Dad.jar de la demo v3.'}
    $java='java.exe'
    if($env:JAVA_HOME){$java=Join-Path $env:JAVA_HOME 'bin\java.exe'}
    if(!$env:GOOGLE_CLIENT_ID){$env:GOOGLE_CLIENT_ID=Read-Host 'ID de cliente web de Google'}
    if(!$env:GOOGLE_CLIENT_SECRET){$env:GOOGLE_CLIENT_SECRET=Read-CaridadPrivateValue 'Secreto de cliente de Google'}
    if(!$env:CARIDAD_ADMINS){$env:CARIDAD_ADMINS=Read-Host 'Correos administradores separados por coma'}
    if(!$env:DB_URL){$env:DB_URL=Read-Host 'URL JDBC de una base exclusiva. Ejemplo jdbc:postgresql://127.0.0.1:5432/caridad'}
    if(!$env:DB_USERNAME){$env:DB_USERNAME=Read-Host 'Rol de PostgreSQL'}
    if(!$env:DB_PASSWORD){$env:DB_PASSWORD=Read-CaridadPrivateValue 'Clave de PostgreSQL'}
    foreach($name in $names[0..5]){if([string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($name,'Process'))){throw "Falta $name"}}
    $env:DATA_MODE='postgres'
    $env:SERVER_ADDRESS='127.0.0.1'
    $env:SERVER_PORT="$Puerto"
    $env:SENAMHI_SYNC='false'
    Write-Host "Panel http://localhost:$Puerto/gestion"
    & $java -jar $Jar
} finally {
    foreach($name in $names){[Environment]::SetEnvironmentVariable($name,$previous[$name],'Process')}
}

