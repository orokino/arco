# Windows PowerShell 5.1+ or PowerShell 7. A new host checkout is the only write target.
[CmdletBinding()]
param(
    [switch]$VerifyOnly,
    [ValidatePattern('^host-[a-zA-Z0-9][a-zA-Z0-9-]*$')]
    [string]$WorkspaceName = 'host-6329'
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$base = '9bb27ecf608bc87096d985f44abdd5e7f2389ac2'
$tag = 'v0.1.17-nightly.20261216.6329'
$lockSha = 'f488551d6e4000653a53f87835b53596b3acb33cfa5598c821300e5fd296e1eb'
$origin = 'https://github.com/pingdotgg/t3code.git'
$manifest = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'source-manifest.json') -Raw | ConvertFrom-Json
if ($manifest.revision -cne $base -or $manifest.tag -cne $tag -or $manifest.lockSha256 -cne $lockSha) {
    throw 'Host pin mismatch. Obtain the matching Arco sources.'
}

function Assert-RealPath([string]$Root, [string]$Relative) {
    $cursor = $Root
    foreach ($segment in $Relative.Split('/')) {
        $cursor = Join-Path $cursor $segment
        $entry = Get-Item -LiteralPath $cursor -Force -ErrorAction SilentlyContinue
        if ($entry -and ($entry.Attributes -band [System.IO.FileAttributes]::ReparsePoint)) {
            throw "Link or junction not allowed: $Relative"
        }
    }
}

$seen = @{}
foreach ($item in $manifest.files) {
    $path = [string]$item.path
    if ($path -cnotmatch '^(?:Build-Arco\.ps1|apps/web/(?:index\.html|vite\.config\.ts|public/(?:arco\.svg|manifest\.webmanifest|ARCO-NOTICE\.txt)|src/(?:[A-Za-z0-9_-]+/)*[A-Za-z0-9_-][A-Za-z0-9._-]*\.(?:ts|tsx|css)))$' -or
        $path.Contains('..') -or $seen.ContainsKey($path)) {
        throw "Unexpected source path: $path"
    }
    $seen[$path] = $true
    Assert-RealPath $PSScriptRoot $path
    $source = Join-Path $PSScriptRoot $path
    if (-not (Test-Path -LiteralPath $source -PathType Leaf) -or
        (Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash -ne $item.sha256) {
        throw "Source digest mismatch: $path. Check out the repository with LF line endings."
    }
}
foreach ($required in @('Build-Arco.ps1', 'apps/web/index.html', 'apps/web/vite.config.ts', 'apps/web/public/arco.svg')) {
    if (-not $seen.ContainsKey($required)) { throw "Required source missing: $required" }
}
Write-Output ("Verified {0} Arco build inputs for {1}" -f $seen.Count, $tag)
if ($VerifyOnly) { return }

if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw 'Git must be on PATH.' }
$workspace = Join-Path $PSScriptRoot $WorkspaceName
if (Get-Item -LiteralPath $workspace -Force -ErrorAction SilentlyContinue) {
    throw "Output exists: $WorkspaceName. Use a fresh -WorkspaceName host-... to avoid overwriting work."
}
git clone --quiet --config core.autocrlf=false --no-checkout --depth 1 --single-branch --branch $tag $origin $workspace
if ($LASTEXITCODE -ne 0) { throw 'Could not clone the official host source.' }
$actual = git -C $workspace rev-parse --verify HEAD
if ($LASTEXITCODE -ne 0 -or $actual -cne $base) { throw 'The downloaded tag does not match the pinned commit.' }
git -C $workspace -c advice.detachedHead=false checkout --detach --quiet $base
if ($LASTEXITCODE -ne 0) { throw 'Could not check out the pinned host source.' }
if ((Get-FileHash -LiteralPath (Join-Path $workspace 'pnpm-lock.yaml') -Algorithm SHA256).Hash -ne $lockSha) {
    throw 'Unexpected lockfile. Do not install dependencies.'
}

foreach ($item in $manifest.files) {
    Assert-RealPath $workspace $item.path
    $target = Join-Path $workspace $item.path
    $source = Join-Path $PSScriptRoot $item.path
    [System.IO.Directory]::CreateDirectory((Split-Path -Parent $target)) | Out-Null
    Copy-Item -LiteralPath $source -Destination $target -Force
    if ((Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash -ne $item.sha256) {
        throw "Staged source mismatch: $($item.path)"
    }
}

Write-Output "Prepared Arco at $workspace"
Write-Output "Next, run .\$WorkspaceName\Build-Arco.ps1 -Install"
