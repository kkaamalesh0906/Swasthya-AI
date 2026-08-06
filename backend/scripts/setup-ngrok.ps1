param(
    [string]$AuthToken
)

$ErrorActionPreference = 'Stop'
$tools = Join-Path $PSScriptRoot '..' | Resolve-Path
$tools = Join-Path $tools 'tools'
$ngrokDir = Join-Path $tools 'ngrok'
$ngrokZip = Join-Path $ngrokDir 'ngrok.zip'
$ngrokExe = Join-Path $ngrokDir 'ngrok.exe'

if (!(Test-Path $ngrokDir)) { New-Item -ItemType Directory -Path $ngrokDir | Out-Null }

Write-Host 'Downloading ngrok (Windows amd64)...'
$ngrokUrl = 'https://bin.equinox.io/c/4VmDzA7iaHb/ngrok-stable-windows-amd64.zip'
Invoke-WebRequest -UseBasicParsing -Uri $ngrokUrl -OutFile $ngrokZip

Write-Host 'Extracting ngrok.zip...'
Expand-Archive -Path $ngrokZip -DestinationPath $ngrokDir -Force
Remove-Item $ngrokZip -Force

if (!(Test-Path $ngrokExe)) {
    throw 'ngrok.exe not found after extraction.'
}

if ($AuthToken) {
    Write-Host 'Configuring ngrok authtoken...'
    try {
        # ngrok v2
        & $ngrokExe authtoken $AuthToken
    } catch {
        try {
            # ngrok v3
            & $ngrokExe config add-authtoken $AuthToken
        } catch {
            Write-Error 'Failed to set ngrok authtoken. Please set it manually.'
        }
    }
}

Write-Host "✅ ngrok installed at $ngrokExe"
Write-Host 'You can now start a tunnel with:'
Write-Host "    `"$ngrokExe`" http 5000"
