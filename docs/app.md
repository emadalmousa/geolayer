# App starten – Schritt-für-Schritt (neuer Rechner)

## Voraussetzungen

| Tool | Mindestversion | Prüfen |
|------|---------------|--------|
| Python | 3.10+ | `python3 --version` |
| pip | aktuell | `pip --version` |
| Node.js | 18+ | `node --version` |
| npm | 9+ | `npm --version` |
| git | beliebig | `git --version` |

---

## 1. Repository klonen

```bash
git clone <repo-url>
cd geolayer
```

---

## 2. Backend-Abhängigkeiten installieren

```bash
pip install -r backend/requirements.txt
```

Falls das System pip blockiert (z. B. Ubuntu 23.04+):

```bash
pip install -r backend/requirements.txt --break-system-packages
```

Oder in einer virtuellen Umgebung:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
```

---

## 3. Frontend-Abhängigkeiten installieren

```bash
npm install --prefix frontend
```

---

## 4. App starten

### Option A – Einzeiliger Start (empfohlen)

```bash
bash start.sh
```

Das Skript startet Backend und Frontend automatisch und zeigt die URLs:

```
  Backend:  http://localhost:8000
  Frontend: http://localhost:3000
  API Docs: http://localhost:8000/docs
```

Beenden mit **Ctrl+C**.

---

### Option B – Manuell (zwei Terminals)

**Terminal 1 – Backend:**

```bash
cd backend
uvicorn main:app --port 8000 --reload
```

**Terminal 2 – Frontend:**

```bash
cd frontend
npm run dev
```

---

## 5. App im Browser öffnen

| URL | Beschreibung |
|-----|-------------|
| http://localhost:3000 | Frontend (Next.js) — Homepage mit Upload-Zone |
| http://localhost:8000/docs | API Dokumentation (Swagger) |
| http://localhost:8000 | Backend direkt |

---

## Erste Schritte

### Datei laden

Die App startet ohne Daten:

1. Öffnen Sie http://localhost:3000
2. Sie sehen die Upload-Zone mit Drag & Drop
3. Ziehen Sie eine `.txt` Datei rein ODER klick "Datei auswählen"
4. Nach erfolgreichem Upload: Automatisch redirect zu `/explorer`

### Oder mit ENV-Variable starten

Wenn Sie eine Datei beim Startup laden möchten:

```bash
export LAYER_DATA_FILE=/path/to/your/data.txt
cd backend
uvicorn main:app --port 8000 --reload
```

---

## Häufige Fehler

**`ModuleNotFoundError: No module named 'fastapi'`**
→ Backend-Abhängigkeiten nicht installiert. Schritt 2 wiederholen.

**`Cannot find module` / `node_modules not found`**
→ Frontend-Abhängigkeiten fehlen. Schritt 3 wiederholen.

**Port 8000 oder 3000 bereits belegt:**

```bash
# Belegenden Prozess finden und beenden
lsof -ti:8000 | xargs kill -9
lsof -ti:3000 | xargs kill -9
```

**Homepage zeigt "Laden…" oder Upload-Zone ist leer**
→ Das ist normal! Laden Sie eine `.txt` Datei hoch.

**"Datei-Format nicht unterstützt"**
→ Nur `.txt` Dateien werden akzeptiert. Prüfen Sie die Dateiendung.
