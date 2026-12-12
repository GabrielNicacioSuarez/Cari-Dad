# Inicia el servicio de reportes en una terminal propia, con una base PostGIS ya preparada.
param([int]$Puerto=8080)
$ErrorActionPreference='Stop'
function Read-IncidenciaSecret([string]$Prompt) {
    $value=Read-Host -Prompt $Prompt -AsSecureString
    return [System.Net.NetworkCredential]::new('', $value).Password
}
$previous=@{}
$names='SERVER_PORT','DB_URL','DB_USERNAME','DB_PASSWORD','ADMIN_API_KEY'
foreach($name in $names){$previous[$name]=[Environment]::GetEnvironmentVariable($name,'Process')}
try{
    $service=Join-Path $PSScriptRoot 'servicio-incidencias\backend-spring'
    $jar=Join-Path $service 'target\meteoro-backend-0.1.0-SNAPSHOT.jar'
    if(!(Test-Path -LiteralPath $jar)){
        Push-Location (Join-Path $PSScriptRoot 'backend-spring')
        try{
            & .\mvnw.cmd -B -ntp -f (Join-Path $service 'pom.xml') package
            if($LASTEXITCODE -ne 0){throw 'No se pudo compilar el servicio de incidencias.'}
        }finally{Pop-Location}
    }
    $env:SERVER_PORT="$Puerto"
    $env:DB_URL=$env:INCIDENCIAS_DB_URL
    if(!$env:DB_URL){$env:DB_URL='jdbc:postgresql://127.0.0.1:5432/meteoro_ia'}
    $env:DB_USERNAME=$env:INCIDENCIAS_DB_USERNAME
    if(!$env:DB_USERNAME){$env:DB_USERNAME=Read-Host 'Usuario de la base de incidencias'}
    $env:DB_PASSWORD=$env:INCIDENCIAS_DB_PASSWORD
    if(!$env:DB_PASSWORD){$env:DB_PASSWORD=Read-IncidenciaSecret 'Clave de la base de incidencias'}
    $env:ADMIN_API_KEY=$env:INCIDENCIAS_KEY
    if(!$env:ADMIN_API_KEY){$env:ADMIN_API_KEY=Read-IncidenciaSecret 'Clave privada de enlace entre los dos servicios'}
    if(!$env:DB_USERNAME -or !$env:DB_PASSWORD -or !$env:ADMIN_API_KEY){throw 'Faltan datos de conexión.'}
    $java='java.exe'
    if($env:JAVA_HOME){$java=Join-Path $env:JAVA_HOME 'bin\java.exe'}
    & $java -jar $jar
}finally{
    foreach($name in $names){[Environment]::SetEnvironmentVariable($name,$previous[$name],'Process')}
}
