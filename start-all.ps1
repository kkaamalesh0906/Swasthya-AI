param(
  [int]$BackendPort = 5000,
  [int]$FrontendPort = 3000
)

$ErrorActionPreference = 'Stop'

function Start-JobInPath($path, $cmd) {
  Write-Host "▶ Starting: $cmd (in $path)"
  return Start-Job -ScriptBlock {
    param($p, $c)
    Set-Location $p
    & powershell -NoProfile -Command $c
  } -ArgumentList $path, $cmd
}

function Wait-HttpOk($url, $name, $timeoutSec = 60) {
  $deadline = (Get-Date).AddSeconds($timeoutSec)
  while ((Get-Date) -lt $deadline) {
    try {
      $r = Invoke-WebRequest -UseBasicParsing -Uri $url -Method Get -TimeoutSec 5
      if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 300) {
        Write-Host "✅ $name healthy at $url"
        return $true
      }
    } catch {}
    Start-Sleep -Seconds 2
  }
  Write-Warning "⚠ $name did not become healthy in $timeoutSec seconds: $url"
  return $false
}

$root = (Resolve-Path ".").Path
$backend = Join-Path $root 'backend'
$frontend = Join-Path $root 'frontend'

# 1) Start backend
$jobBackend = Start-JobInPath $backend 'node server.js'
Start-Sleep -Seconds 2
Wait-HttpOk "http://localhost:$BackendPort/health" 'Backend'

# 2) Start LocalTunnel (updates BACKEND_PUBLIC_URL and prints webhooks)
$jobTunnel = Start-JobInPath $backend 'npm run start-localtunnel'

# 3) Start Telegram bot (polling)
$jobTelegram = Start-JobInPath $backend 'node -r dotenv/config setup-telegram.js'

# 4) Start frontend
$jobFrontend = Start-JobInPath $frontend 'npm start'

Write-Host ""
Write-Host "----------------------------------------"
Write-Host "Services launching..."
Write-Host "Backend:     http://localhost:$BackendPort"
Write-Host "Frontend:    http://localhost:$FrontendPort"
Write-Host "Telegram:    polling via setup-telegram.js (@KKSIH2025_bot)"
Write-Host "Tunnel:      will print public URL in its job output"
Write-Host "----------------------------------------"
Write-Host ""

Write-Host "Tailing backend output (press Ctrl+C to stop viewing; jobs keep running):"
Receive-Job -Id $jobBackend.Id -Wait

