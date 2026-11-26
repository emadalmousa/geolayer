$ROOT = Split-Path -Parent $MyInvocation.MyCommand.Path

# Backend starten
$backend = Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$ROOT\backend'; uvicorn main:app --port 8000 --reload" -PassThru

# Frontend starten
$frontend = Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$ROOT\frontend'; npm run dev" -PassThru

Write-Host ""
Write-Host "  Backend:  http://localhost:8000"
Write-Host "  Frontend: http://localhost:3000"
Write-Host "  API Docs: http://localhost:8000/docs"
Write-Host ""
Write-Host "  Fenster schliessen zum Stoppen."
