#!/usr/bin/env bash
set -euo pipefail

BASE=${BASE:-http://localhost:5000}

echo "GET $BASE/api/voice/ping"
curl -sS "$BASE/api/voice/ping" | cat

echo

echo "POST $BASE/api/voice/webhook"
curl -sS -X POST "$BASE/api/voice/webhook" -H 'Content-Type: application/x-www-form-urlencoded' | head -n 5

echo

echo "POST $BASE/api/voice/process"
curl -sS -X POST "$BASE/api/voice/process" -H 'Content-Type: application/x-www-form-urlencoded' --data 'SpeechResult=मुझे बुखार है' | head -n 10
