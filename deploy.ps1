# Sends Groovemelt to a Linux server and starts it. Run it again after any change to update the server.
#   powershell -ExecutionPolicy Bypass -File .\deploy.ps1 you@192.168.1.60
param([Parameter(Mandatory = $true)][string]$Server)
$ErrorActionPreference = 'Stop'

function Stop-Here([string]$Message) {
    Write-Host $Message -ForegroundColor Yellow
    exit 1
}

if (Get-NetTCPConnection -LocalPort 8090 -State Listen -ErrorAction SilentlyContinue) {
    Stop-Here 'Groovemelt is still running on this PC. Press Ctrl+C in its window, then run this again.'
}

# Only the app itself is packed. Your library is sent separately, and only when the server has none.
$archive = Join-Path $env:TEMP 'groovemelt.tgz'
$tar = Join-Path $env:SystemRoot 'System32\tar.exe'
& $tar -czf $archive -C $PSScriptRoot --exclude '__pycache__' groovemelt deploy Dockerfile compose.yaml requirements.txt .dockerignore
if ($LASTEXITCODE -ne 0) { Stop-Here 'Could not pack the files.' }

Write-Host "Connecting to $Server (it asks for the password at each step unless you use an SSH key)"
& ssh $Server 'mkdir -p groovemelt/data && test -f groovemelt/data/groovemelt.db'
$check = $LASTEXITCODE
if ($check -gt 1) { Stop-Here "Could not connect. Check that this works on its own: ssh $Server" }

$files = @($archive)
$library = Join-Path $PSScriptRoot 'data\groovemelt.db'
if ($check -eq 1 -and (Test-Path $library)) {
    Write-Host 'The server has no library yet, so yours is going along.'
    $files += Get-ChildItem "$library*" | ForEach-Object { $_.FullName }
}
& scp $files "${Server}:groovemelt/"
if ($LASTEXITCODE -ne 0) { Stop-Here 'The copy did not finish. Run this again.' }

& ssh -t $Server 'tar xzf groovemelt/groovemelt.tgz -C groovemelt && bash groovemelt/deploy/server.sh'
if ($LASTEXITCODE -ne 0) { Stop-Here 'The server reported a problem. The lines above say what went wrong.' }
