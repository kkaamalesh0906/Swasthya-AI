param(
    [switch]$Start
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$tools = Join-Path $root 'tools'
$cfdDir = Join-Path $tools 'cloudflared'
$cfdExe = Join-Path $cfdDir 'cloudflared.exe'

if (!(Test-Path $cfdDir)) { New-Item -ItemType Directory -Path $cfdDir | Out-Null }

Write-Host 'Downloading cloudflared (Windows amd64)...'
$url = 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe'
Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $cfdExe

if (!(Test-Path $cfdExe)) { throw 'cloudflared.exe not found after download.' }

Write-Host "✅ cloudflared installed at $cfdExe"
Write-Host 'You can start a free Quick Tunnel (no account needed) with:'
Write-Host "    `"$cfdExe`" tunnel --no-autoupdate --url http://localhost:5000"

if ($Start) {
  Write-Host 'Starting Quick Tunnel (press Ctrl+C to stop)...'
  & $cfdExe tunnel --no-autoupdate --url http://localhost:5000
}
