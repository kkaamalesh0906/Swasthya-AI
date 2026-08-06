@echo off
echo ================================
echo  Swasthya AI - Start All (Windows)
echo ================================
echo.

REM Optional: Start Rasa (commented out if not installed)
REM echo Starting Rasa NLU server (optional)...
REM start "Rasa" cmd /k "cd /d rasa && rasa run --enable-api --cors * --port 5005"

REM Start Backend API
echo Starting backend API...
start "Backend" cmd /k "cd /d backend && npm start"

REM Give backend a moment to bind to 5000
timeout /t 3 >nul

REM Start LocalTunnel for public webhooks (prints URLs and updates BACKEND_PUBLIC_URL)
echo Starting tunnel (public HTTPS) for webhooks...
start "Tunnel" cmd /k "cd /d backend && npm run start-localtunnel"

REM Start Telegram polling
echo Starting Telegram bot polling...
start "Telegram" cmd /k "cd /d backend && npm run telegram:poll"

REM Start Frontend
echo Starting frontend UI...
start "Frontend" cmd /k "cd /d frontend && npm start"

echo.
echo All services launched in separate windows.
echo - Frontend:   http://localhost:3000
echo - Backend:    http://localhost:5000
echo - Webhooks:   see Tunnel window for https://.../api/* endpoints
echo.
echo Keep all 4 windows (Backend, Tunnel, Telegram, Frontend) open during demo.
pause