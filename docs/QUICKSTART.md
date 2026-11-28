# Quickstart — 5 Minuten zum Laufen

Schnelle Anleitung zum Starten von Geolayer.

## Voraussetzungen

- Python 3.10+
- Node.js 18+
- Terminal / Shell

## 1. Backend starten

```bash
cd /home/emad-almousa/src/uni/geolayer/backend
pip install -r requirements.txt
python main.py
```

Warten Sie bis Sie sehen:
```
INFO:     Uvicorn running on http://127.0.0.1:8000
```

## 2. Frontend starten (neues Terminal)

```bash
cd /home/emad-almousa/src/uni/geolayer/frontend
npm install        # nur beim ersten Mal
npm run dev
```

Warten Sie bis Sie sehen:
```
  ▲ Next.js ...
  - Local: http://localhost:3000
```

## 3. App nutzen

Öffnen Sie `http://localhost:3000` im Browser.

## Erste Aktionen

### Datei laden (wenn nicht geladen)

Wenn die Seite startet ohne dass Daten geladen sind:

1. Sie sehen die Intro und eine prominente Upload-Zone
2. Entweder:
   - **Datei hierher ziehen** (Drag & Drop)
   - **Klick auf "Datei auswählen"** und durchsuchen
3. Die Datei wird validiert (muss `.txt` sein)
4. Nach erfolgreichem Upload: Automatisch redirect zu `/explorer`

### Check-Layer (Schicht prüfen)

1. Von der Startseite: Klick auf "CheckLayer"-Karte
2. Geben Sie ein: x=100, y=0, z=-3
3. Klick "Absenden"
4. Sie sehen: Schicht "AC2" + alle Grenzwerte

### Querschnitt (Vertikalschnitt)

1. Von der Startseite: Klick auf "Querschnitt"-Karte
2. Geben Sie x=100 ein
3. Sie sehen: Diagramm mit allen Schichten bei x=100

### Daten-Explorer (Tabelle & Suche)

1. Von der Startseite: Klick auf "Daten-Explorer"-Karte
2. Sie sehen eine Summary-Bar mit:
   - Anzahl der Messpunkte
   - Anzahl der Schichten
   - z-Bereich (Minimum und Maximum)
3. Oben: Text-Suchfeld zum Filtern nach Schicht, x, y oder z
4. Filter die Daten mit den Dropdown-Menüs oder der Suchleiste
5. Optionaler Export als CSV

## Probleme?

### Backend startet nicht

```
ModuleNotFoundError: No module named 'fastapi'
```

Lösung:
```bash
cd /home/emad-almousa/src/uni/geolayer/backend
pip install -r requirements.txt
```

### Frontend zeigt "Lädt..." (hängen geblieben)

Prüfen Sie:
1. Backend läuft? (`http://localhost:8000` im Browser aufrufen)
2. Browser-Konsole (F12) prüfen: Fehler?
3. Backend-Konsole prüfen: Error-Logs?

### "Port 3000 belegt"

```bash
lsof -i :3000
kill <PID>
```

Oder anderen Port nutzen:
```bash
npm run dev -- -p 3001
```

## Andere Datenquelle laden

```bash
export LAYER_DATA_FILE=/pfad/zur/daten.txt
cd /home/emad-almousa/src/uni/geolayer/backend
python main.py
```

Die App passt sich automatisch an!

## API testen (cURL)

```bash
# Check-Layer
curl -X POST http://localhost:8000/check-layer \
  -H "Content-Type: application/json" \
  -d '{"x": 100, "y": 0, "z": -3}'

# Modellmetadaten
curl http://localhost:8000/meta

# Profil
curl "http://localhost:8000/profil?x=100&y=0"

# Querschnitt
curl "http://localhost:8000/querschnitt?x=100"
```

## Nächste Schritte

- Lesen Sie [USER-GUIDE.md](USER-GUIDE.md) für alle Features
- Lesen Sie [ARCHITECTURE.md](ARCHITECTURE.md) zum Verstehen des Systems
- Lesen Sie [API-REFERENCE.md](API-REFERENCE.md) für alle Endpoints

## Dateipfade

- Backend: `/home/emad-almousa/src/uni/geolayer/backend/`
- Frontend: `/home/emad-almousa/src/uni/geolayer/frontend/`
- Daten: `/home/emad-almousa/src/uni/geolayer/layer boundaries.txt`
- Doku: `/home/emad-almousa/src/uni/geolayer/docs/`

## Logs schauen

### Backend-Logs

Die laufen live im Terminal wo Sie `python main.py` ausgeführt haben.

### Frontend-Logs

Browser-Konsole öffnen: Drücke F12, Tab "Console"

## Status prüfen

```bash
# Backend läuft?
curl http://localhost:8000/

# Daten geladen?
curl http://localhost:8000/meta
```

---

Viel Erfolg! Weitere Fragen? Siehe [docs/README.md](README.md).
