# Run from PowerShell inside Arco. No desktop config, credentials or application state are touched.
[CmdletBinding()]
param(
    [switch]$Install,
    [ValidatePattern('^dist-[a-zA-Z0-9][a-zA-Z0-9-]*$')]
    [string]$OutputName = 'dist-arco'
)

$ErrorActionPreference = 'Stop'
$revision = '9bb27ecf608bc87096d985f44abdd5e7f2389ac2'
$hostVersion = '0.1.17-nightly.20261216.6329'
$oldVersion = $env:APP_VERSION

Push-Location -LiteralPath $PSScriptRoot
try {
    if (-not (Get-Command vp -ErrorAction SilentlyContinue)) {
        throw 'Vite+ (vp) must be on PATH.'
    }
    if (Get-ChildItem Env: | Where-Object Name -Match '^(?:VITE_|T3CODE_|EXPO_PUBLIC_|VERCEL(?:_|$)|GITHUB_REPOSITORY$)') {
        throw 'Use a clean shell without VITE_, T3CODE_, EXPO_PUBLIC_, VERCEL or GITHUB_REPOSITORY build overrides. The host supplies the endpoint.'
    }
    foreach ($directory in @('.', 'apps\web')) {
        if (Get-ChildItem -LiteralPath $directory -Force -Filter '.env*' | Where-Object Name -Match '^\.env(?:$|\.(?!example$))') {
            throw 'Use a clean checkout without local .env files.'
        }
    }
    if (-not (Test-Path -LiteralPath .git)) {
        throw 'Use this build script inside the prepared T3 Code source checkout.'
    }
    $currentRevision = git rev-parse --verify HEAD
    if ($LASTEXITCODE -ne 0 -or $currentRevision -cne $revision) {
        throw 'Unexpected T3 source revision. Use the exact pinned host commit.'
    }
    git diff --quiet HEAD -- pnpm-lock.yaml pnpm-workspace.yaml package.json apps/web/package.json
    if ($LASTEXITCODE -ne 0) { throw 'The pinned host dependency declarations have changed.' }
    if ($Install) {
        vp i --frozen-lockfile --ignore-scripts --filter '@t3tools/web...' --filter 't3...' --filter '@t3tools/monorepo' --filter '@t3tools/scripts'
        if ($LASTEXITCODE -ne 0) { throw 'The frozen dependency install failed.' }
    }
    if (-not (Test-Path 'apps\web\node_modules\vite-plus')) {
        throw 'Dependencies are missing. Run .\Build-Arco.ps1 -Install.'
    }

    # The upstream version resolver recognizes only stable SemVer tags.
    $env:APP_VERSION = $hostVersion
    Set-Location -LiteralPath 'apps\web'
    $output = Join-Path (Get-Location).Path $OutputName
    if (Get-Item -LiteralPath $output -Force -ErrorAction SilentlyContinue) {
        throw "Output already exists: $output. Choose a new -OutputName to keep existing frontends intact."
    }
    vp build --outDir $OutputName
    if ($LASTEXITCODE -ne 0) { throw 'Arco renderer build failed.' }
    foreach ($asset in @('index.html', 'arco.svg', 'ARCO-NOTICE.txt', 'manifest.webmanifest', 'third-party-licenses.json')) {
        if (-not (Test-Path -LiteralPath (Join-Path $output $asset))) { throw "Missing $asset in $output" }
    }
    if (Get-ChildItem -LiteralPath $output -Recurse -File -Force | Where-Object Name -Match '(?:\.(?:glb|map|pem|key)$|^favicon|^apple-touch-icon|^icon-\d+x|^t3-black|^assetlinks\.json$|^apple-app-site-association(?:\.json)?$)') {
        throw 'Unexpected model, source map, key file, site association or upstream branding in renderer. Do not load this output.'
    }
    Copy-Item -LiteralPath '..\..\LICENSE' -Destination (Join-Path $output 'LICENSE.txt')
    Write-Output "Arco for T3 Code $hostVersion"
    Write-Output (Resolve-Path -LiteralPath $output).Path
} finally {
    $env:APP_VERSION = $oldVersion
    Pop-Location
}
