#!/usr/bin/env bash
set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"

# Abhängigkeiten still installieren falls nötig
if ! python3 -c "import fastapi" 2>/dev/null; then
    pip install -r "$ROOT/backend/requirements.txt" --break-system-packages -q 2>/dev/null
fi
if [ ! -d "$ROOT/frontend/node_modules" ]; then
    npm install --prefix "$ROOT/frontend" --silent 2>/dev/null
fi

# Backend starten (Output unterdrücken)
cd "$ROOT/backend"
uvicorn main:app --port 8000 > /tmp/backend.log 2>&1 &
BACKEND_PID=$!

# Frontend starten (Output unterdrücken)
cd "$ROOT/frontend"
npm run dev 2>/dev/null &
FRONTEND_PID=$!

# Warten bis beide bereit sind
sleep 3

echo ""
echo "  Backend:  http://localhost:8000"
echo "  Frontend: http://localhost:3000"
echo "  API Docs: http://localhost:8000/docs"
echo ""
echo "  Beenden: Ctrl+C"
echo ""

cleanup() {
    kill "$BACKEND_PID" "$FRONTEND_PID" 2>/dev/null || true
    echo "Gestoppt."
    exit 0
}
trap cleanup INT TERM

wait
