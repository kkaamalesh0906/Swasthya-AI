$ErrorActionPreference = 'Stop'
$BASE = $env:BASE
if (-not $BASE) { $BASE = 'http://localhost:5000' }

Write-Host "GET $BASE/api/voice/ping"
Invoke-RestMethod -Uri "$BASE/api/voice/ping" -Method Get -ErrorAction Stop

Write-Host "`nPOST $BASE/api/voice/webhook"
Invoke-RestMethod -Uri "$BASE/api/voice/webhook" -Method Post -ContentType 'application/x-www-form-urlencoded' -Body @{}

Write-Host "`nPOST $BASE/api/voice/process"
Invoke-RestMethod -Uri "$BASE/api/voice/process" -Method Post -ContentType 'application/x-www-form-urlencoded' -Body @{ SpeechResult = 'मुझे बुखार है' }
