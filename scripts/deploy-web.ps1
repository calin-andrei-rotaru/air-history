# Publish only the Next.js source, not local Spark/Python/Java installations.
param([string]$Scope = 'smasher421', [switch]$Preview)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
$projectLink = Join-Path $projectRoot '.vercel/project.json'
if (-not (Test-Path -LiteralPath $projectLink)) {
    throw 'Run vercel link --project air-history from the repository root first.'
}
$stagingRoot = Join-Path $projectRoot ('.tools/deploy/' + [guid]::NewGuid().ToString('N'))
$stagingWeb = Join-Path $stagingRoot 'web'
$stagingLink = Join-Path $stagingRoot '.vercel'
New-Item -ItemType Directory -Path $stagingWeb, $stagingLink -Force | Out-Null
foreach ($directory in @('app', 'lib', 'public')) {
    Copy-Item -LiteralPath (Join-Path $projectRoot "web/$directory") -Destination $stagingWeb -Recurse
}
foreach ($file in @('package.json', 'package-lock.json', 'tsconfig.json', 'next.config.ts', 'next-env.d.ts')) {
    Copy-Item -LiteralPath (Join-Path $projectRoot "web/$file") -Destination $stagingWeb
}
Copy-Item -LiteralPath $projectLink -Destination (Join-Path $stagingLink 'project.json')
Push-Location $stagingRoot
try {
    if ($Preview) {
        & vercel --yes --scope $Scope
    } else {
        & vercel --yes --prod --scope $Scope
    }
    if ($LASTEXITCODE -ne 0) { throw 'Vercel deployment failed; check its build output.' }
} finally {
    Pop-Location
}
