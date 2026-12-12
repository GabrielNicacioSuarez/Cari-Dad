param([int]$DatabasePort=55433,[int]$WebPort=3000,[switch]$Snapshot)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot

# JDK 25 o superior. No modifica el PATH ni la configuración global del equipo.
$jdkCandidates=@()
if($env:JAVA_HOME){$jdkCandidates+= $env:JAVA_HOME}
$javaCommand=Get-Command java.exe -ErrorAction SilentlyContinue
if($javaCommand){$jdkCandidates+=Split-Path (Split-Path $javaCommand.Source -Parent) -Parent}
foreach($jdkRoot in @((Join-Path $env:USERPROFILE '.jdks'),'C:\Program Files\Java','C:\Program Files\Eclipse Adoptium','C:\Program Files\Microsoft')){
    if(Test-Path -LiteralPath $jdkRoot){$jdkCandidates+=Get-ChildItem -LiteralPath $jdkRoot -Directory | Sort-Object Name -Descending | Select-Object -ExpandProperty FullName}
}
$selectedJdk=$null
foreach($jdkCandidate in ($jdkCandidates | Select-Object -Unique)){
    $javaFile=Join-Path $jdkCandidate 'bin\java.exe'
    if((Test-Path -LiteralPath $javaFile) -and (Test-Path -LiteralPath (Join-Path $jdkCandidate 'bin\javac.exe'))){
        $versionText=(& $javaFile --version | Out-String)
        if($versionText -match '(?:openjdk|java)\s+(\d+)' -and [int]$Matches[1] -ge 25){$selectedJdk=$jdkCandidate;break}
    }
}
if(-not $selectedJdk){throw 'Instala JDK 25 (o un JDK compatible superior) y configura JAVA_HOME. Consulta README.md.'}
$env:JAVA_HOME=$selectedJdk
Write-Host "Java: $selectedJdk"
if(-not (Get-Command node.exe -ErrorAction SilentlyContinue)){throw 'Instala Node.js 22.22.3+ o 24.15+ y vuelve a abrir VS Code.'}
$nodeVersion=(& node.exe --version).TrimStart('v').Split('.')
$major=[int]$nodeVersion[0];$minor=[int]$nodeVersion[1];$patch=[int]$nodeVersion[2]
if(-not (($major -eq 22 -and ($minor -gt 22 -or ($minor -eq 22 -and $patch -ge 3))) -or ($major -eq 24 -and $minor -ge 15) -or $major -eq 26)){throw 'Angular 22 requiere Node.js 22.22.3+, 24.15+ o 26.x.'}
$runtime=Join-Path $PSScriptRoot '.runtime'
New-Item -ItemType Directory -Force -Path $runtime | Out-Null

# Lee solo enlaces opcionales de la configuración local antigua. Las credenciales
# se pasan mediante variables de entorno y nunca se copian a archivos públicos.
$localEnv=Join-Path $PSScriptRoot '.env'
if(Test-Path -LiteralPath $localEnv){foreach($line in Get-Content -LiteralPath $localEnv){if($line -match '^\s*(M3_URL|M4_URL)=(.*)$' -and -not [Environment]::GetEnvironmentVariable($Matches[1],'Process')){[Environment]::SetEnvironmentVariable($Matches[1],$Matches[2].Trim(),'Process')}}}
if($Snapshot){$env:DATA_MODE='snapshot';$env:SENAMHI_SYNC='false'}
else{
    $pgBin=@('C:\Program Files\PostgreSQL\18\bin','C:\Program Files\PostgreSQL\19\bin') | Where-Object {Test-Path -LiteralPath (Join-Path $_ 'postgres.exe')} | Select-Object -First 1
    if(-not $pgBin){throw 'Instala PostgreSQL 18 o 19, o usa -Snapshot para la copia de demostración.'}
    $pgData=Join-Path $runtime 'pgdata'
    if(-not (Test-Path -LiteralPath (Join-Path $pgData 'PG_VERSION'))){& (Join-Path $pgBin 'initdb.exe') -D $pgData -U postgres -A trust --encoding=UTF8 --locale=C;if($LASTEXITCODE -ne 0){throw 'No se pudo inicializar PostgreSQL.'}}
    & (Join-Path $pgBin 'pg_ctl.exe') -D $pgData status | Out-Null
    if($LASTEXITCODE -eq 0){$pidFile=Join-Path $pgData 'postmaster.pid';$runningPort=[int](Get-Content -LiteralPath $pidFile)[3];if($runningPort -ne $DatabasePort){throw "La base local está activa en $runningPort. Usa -DatabasePort $runningPort o ejecuta DETENER-DEMO.ps1 antes de cambiarlo."}}
    else{& (Join-Path $pgBin 'pg_ctl.exe') -D $pgData -l (Join-Path $runtime 'postgres.log') -o "-p $DatabasePort -h 127.0.0.1" start;if($LASTEXITCODE -ne 0){throw 'No se pudo iniciar PostgreSQL. Comprueba el puerto.'}}
    $env:PGCONNECT_TIMEOUT='5'
    $exists=& (Join-Path $pgBin 'psql.exe') -h 127.0.0.1 -p $DatabasePort -U postgres -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='prevencion'"
    if(($exists -join '').Trim() -ne '1'){& (Join-Path $pgBin 'createdb.exe') -h 127.0.0.1 -p $DatabasePort -U postgres prevencion;if($LASTEXITCODE -ne 0){throw 'No se pudo crear la base.'}}
    $env:DATA_MODE='postgres';$env:DB_URL="jdbc:postgresql://127.0.0.1:$DatabasePort/prevencion";$env:DB_USERNAME='postgres';$env:DB_PASSWORD='';$env:SENAMHI_SYNC='true'
}
$frontend=Join-Path $PSScriptRoot 'frontend-angular'
$lockHash=(Get-FileHash -LiteralPath (Join-Path $frontend 'package-lock.json') -Algorithm SHA256).Hash
$lockStamp=Join-Path $runtime 'angular-lock.hash'
$oldHash=if(Test-Path -LiteralPath $lockStamp){(Get-Content -LiteralPath $lockStamp -Raw).Trim()}else{''}
if(-not (Test-Path -LiteralPath (Join-Path $frontend 'node_modules')) -or $oldHash -ne $lockHash){& npm.cmd ci --prefix $frontend;if($LASTEXITCODE -ne 0){throw 'Falló la instalación de Angular.'};Set-Content -LiteralPath $lockStamp -Value $lockHash}
& npm.cmd run build --prefix $frontend
if($LASTEXITCODE -ne 0){throw 'Falló la compilación de Angular.'}
Push-Location (Join-Path $PSScriptRoot 'backend-spring')
try{& .\mvnw.cmd -B -ntp -DskipTests package;if($LASTEXITCODE -ne 0){throw 'Falló la compilación de Spring Boot.'}}finally{Pop-Location}
$env:SERVER_PORT="$WebPort"
Write-Host "Abre http://localhost:$WebPort/ . Espera a que Tomcat indique que el servidor está iniciado. Ctrl+C detiene la web."
& (Join-Path $selectedJdk 'bin\java.exe') -jar (Join-Path $PSScriptRoot 'backend-spring\target\prevencion-backend-2.0.0.jar')

