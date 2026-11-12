# Dot-source from the repository root: . ./scripts/local-env.ps1
$projectRoot = Split-Path $PSScriptRoot -Parent
if (-not $env:JAVA_HOME) {
    $projectJdk = Get-ChildItem -LiteralPath (Join-Path $projectRoot '.tools/java') -Directory -Filter 'jdk-*' -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $projectJdk) { throw 'Set JAVA_HOME to a Java 17 JDK before running Spark.' }
    $env:JAVA_HOME = $projectJdk.FullName
}
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
$env:PYSPARK_PYTHON = Join-Path $projectRoot '.venv/Scripts/python.exe'
$env:SPARK_LOCAL_IP = '127.0.0.1'
$env:SPARK_AUTH_SOCKET_TIMEOUT = '120'
