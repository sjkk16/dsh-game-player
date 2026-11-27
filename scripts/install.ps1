[CmdletBinding()]
param([switch]$ForceRuntime)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

function Fail([string]$Message) { throw "dsh-game-player installation failed: $Message" }
function Require-Command([string]$Name, [string]$Hint) {
  if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) { Fail "$Name was not found. $Hint" }
}
function Read-Json([string]$Path) {
  try { return Get-Content -LiteralPath $Path -Raw -Encoding UTF8 | ConvertFrom-Json }
  catch { Fail "Could not read JSON file '$Path': $($_.Exception.Message)" }
}
function Test-PathInside([string]$Root, [string]$Candidate) {
  $rootPath = [System.IO.Path]::GetFullPath($Root).TrimEnd([System.IO.Path]::DirectorySeparatorChar) + [System.IO.Path]::DirectorySeparatorChar
  $candidatePath = [System.IO.Path]::GetFullPath($Candidate)
  return $candidatePath.StartsWith($rootPath, [System.StringComparison]::OrdinalIgnoreCase)
}

$ProjectRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$PackagePath = Join-Path $ProjectRoot 'package.json'
$LockPath = Join-Path $ProjectRoot 'pnpm-lock.yaml'
$IndexPath = Join-Path $ProjectRoot 'index.js'
$ManifestPath = Join-Path $PSScriptRoot 'runtime-release.json'
foreach ($required in @($PackagePath, $LockPath, $IndexPath, $ManifestPath)) {
  if (-not (Test-Path -LiteralPath $required -PathType Leaf)) { Fail "Required source file is missing: $required" }
}
if ($env:OS -ne 'Windows_NT') { Fail 'This installer supports Windows only because the desktop runtime is a Windows executable.' }
Require-Command 'node' 'Install Node.js 20 or newer and restart PowerShell.'
Require-Command 'pnpm' 'Install pnpm and restart PowerShell.'

$Package = Read-Json $PackagePath
$Release = Read-Json $ManifestPath
$Version = [string]$Package.version
if ([string]::IsNullOrWhiteSpace($Version)) { Fail 'package.json has no version.' }
if ([string]$Release.version -ne $Version) { Fail "runtime-release.json targets version $($Release.version), but package.json is $Version." }
$ExpectedRuntime = "runtime/desktop-$Version-performance"
if ([string]$Release.runtimeDirectory -ne $ExpectedRuntime) { Fail 'runtime-release.json runtimeDirectory does not match package version.' }
$Tag = [string]$Release.tag
$Archive = [string]$Release.archive
$Sha256 = ([string]$Release.sha256).ToLowerInvariant()
if ($Sha256 -notmatch '^[a-f0-9]{64}$') { Fail 'runtime-release.json contains an invalid SHA-256.' }
if ($Tag -notmatch '^v[0-9]+\.[0-9]+\.[0-9]+$') { Fail 'runtime-release.json contains an invalid release tag.' }
if ($Archive -notmatch '^dsh-game-player-[0-9]+\.[0-9]+\.[0-9]+\.zip$') { Fail 'runtime-release.json contains an invalid archive name.' }

$RuntimeRoot = Join-Path $ProjectRoot 'runtime'
$RuntimeDirectory = Join-Path $ProjectRoot ($ExpectedRuntime -replace '/', '\')
$RuntimeExecutable = Join-Path $RuntimeDirectory 'GamePlayer.Desktop.exe'
$RuntimeConfig = Join-Path $RuntimeDirectory 'GamePlayer.Desktop.runtimeconfig.json'
$RuntimeWeb = Join-Path $RuntimeDirectory 'web\renderer.js'
$RuntimeLicense = Join-Path $RuntimeDirectory 'licenses'
$RuntimeReady = (Test-Path -LiteralPath $RuntimeExecutable -PathType Leaf) -and (Test-Path -LiteralPath $RuntimeConfig -PathType Leaf) -and (Test-Path -LiteralPath $RuntimeWeb -PathType Leaf) -and (Test-Path -LiteralPath $RuntimeLicense -PathType Container)
if ($ForceRuntime -or -not $RuntimeReady) {
  $TempRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("dsh-game-player-install-" + [guid]::NewGuid().ToString('N'))
  $ArchivePath = Join-Path $TempRoot $Archive
  $ExtractRoot = Join-Path $TempRoot 'extracted'
  try {
    New-Item -ItemType Directory -Path $TempRoot -Force | Out-Null
    $ArchiveUrl = "https://github.com/sjkk16/dsh-game-player/releases/download/$Tag/$Archive"
    Write-Host "Downloading $ArchiveUrl"
    Invoke-WebRequest -Uri $ArchiveUrl -OutFile $ArchivePath -UseBasicParsing
    $ActualSha256 = (Get-FileHash -LiteralPath $ArchivePath -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($ActualSha256 -ne $Sha256) { Fail "SHA-256 mismatch. Expected $Sha256 but received $ActualSha256." }
    Expand-Archive -LiteralPath $ArchivePath -DestinationPath $ExtractRoot -Force
    $ExtractedRuntime = Join-Path $ExtractRoot ($ExpectedRuntime -replace '/', '\')
    if (-not (Test-Path -LiteralPath $ExtractedRuntime -PathType Container)) { $ExtractedRuntime = Join-Path $ExtractRoot (Join-Path 'dsh-game-player' ($ExpectedRuntime -replace '/', '\')) }
    if (-not (Test-Path -LiteralPath $ExtractedRuntime -PathType Container)) { Fail "Release archive does not contain $ExpectedRuntime." }
    foreach ($required in @('GamePlayer.Desktop.exe','GamePlayer.Desktop.dll','GamePlayer.Desktop.runtimeconfig.json','web\renderer.js')) {
      if (-not (Test-Path -LiteralPath (Join-Path $ExtractedRuntime $required) -PathType Leaf)) { Fail "Release runtime is missing $required." }
    }
    if (-not (Test-PathInside $ProjectRoot $RuntimeDirectory)) { Fail 'Runtime destination escaped the project directory.' }
    if (Test-Path -LiteralPath $RuntimeRoot -PathType Leaf) { Fail 'runtime exists as a file.' }
    if ($ForceRuntime -and (Test-Path -LiteralPath $RuntimeDirectory)) { Remove-Item -LiteralPath $RuntimeDirectory -Recurse -Force }
    New-Item -ItemType Directory -Path $RuntimeRoot -Force | Out-Null
    Copy-Item -LiteralPath $ExtractedRuntime -Destination $RuntimeDirectory -Recurse -Force
    Write-Host "Installed runtime $Version at $RuntimeDirectory"
  } finally {
    if (Test-Path -LiteralPath $TempRoot) { Remove-Item -LiteralPath $TempRoot -Recurse -Force -ErrorAction SilentlyContinue }
  }
} else { Write-Host "Runtime $Version is already installed at $RuntimeDirectory" }

Write-Host 'Installing production dependencies with pnpm...'
& pnpm install --prod --frozen-lockfile
if ($LASTEXITCODE -ne 0) { Fail "pnpm install failed with exit code $LASTEXITCODE." }
foreach ($required in @($RuntimeExecutable,$RuntimeConfig,$RuntimeWeb,(Join-Path $ProjectRoot 'node_modules\@deepseek-ai\cordis'),(Join-Path $ProjectRoot 'node_modules\@deepseek-ai\schemastery'))) {
  if (-not (Test-Path -LiteralPath $required)) { Fail "Installation verification failed; missing $required" }
}
Write-Host 'Installation complete. Point DSH at this repository directory and restart DSH completely.'
