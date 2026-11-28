$ROOT = $PSScriptRoot

Write-Host ""
Write-Host "=== TBM Bodenschicht-Analyse ===" -ForegroundColor Cyan
Write-Host ""

# Backend: Python-Abhaengigkeiten pruefen
python -c "import uvicorn" 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Python-Abhaengigkeiten werden installiert..." -ForegroundColor Yellow
    pip install -r "$ROOT\backend\requirements.txt"
    if ($LASTEXITCODE -ne 0) {
        Write-Host ""
        Write-Host "FEHLER: pip install fehlgeschlagen." -ForegroundColor Red
        Write-Host "Stelle sicher, dass Python 3.12+ installiert ist: https://python.org" -ForegroundColor Red
        Write-Host ""
        Read-Host "Druecke Enter zum Beenden"
        exit 1
    }
}

# Frontend: Node-Abhaengigkeiten pruefen
if (-not (Test-Path "$ROOT\frontend\node_modules")) {
    Write-Host "Node-Abhaengigkeiten werden installiert..." -ForegroundColor Yellow
    Push-Location "$ROOT\frontend"
    npm install
    $npmExit = $LASTEXITCODE
    Pop-Location
    if ($npmExit -ne 0) {
        Write-Host ""
        Write-Host "FEHLER: npm install fehlgeschlagen." -ForegroundColor Red
        Write-Host "Stelle sicher, dass Node.js installiert ist: https://nodejs.org" -ForegroundColor Red
        Write-Host ""
        Read-Host "Druecke Enter zum Beenden"
        exit 1
    }
}

Write-Host "Backend wird gestartet (Port 8000)..." -ForegroundColor Green
$backend = Start-Process powershell `
    -ArgumentList "-NoExit", "-Command", "python -m uvicorn main:app --port 8000 --reload" `
    -WorkingDirectory "$ROOT\backend" `
    -PassThru

Start-Sleep -Seconds 1

Write-Host "Frontend wird gestartet (Port 3000)..." -ForegroundColor Green
$frontend = Start-Process powershell `
    -ArgumentList "-NoExit", "-Command", "npm run dev" `
    -WorkingDirectory "$ROOT\frontend" `
    -PassThru

Write-Host ""
Write-Host "  Backend:  http://localhost:8000" -ForegroundColor Cyan
Write-Host "  Frontend: http://localhost:3000" -ForegroundColor Cyan
Write-Host "  API Docs: http://localhost:8000/docs" -ForegroundColor Cyan
Write-Host ""
Write-Host "  Zum Stoppen: beide PowerShell-Fenster schliessen." -ForegroundColor Gray
Write-Host ""
