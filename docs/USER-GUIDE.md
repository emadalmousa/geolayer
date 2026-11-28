# Geolayer — Benutzer-Handbuch

## Überblick

Geolayer ist eine Webanwendung zur Analyse von Bodenschichten. Sie können:

- **Gauß-Punkte abfragen** — ermitteln Sie, in welcher Schicht ein Punkt liegt
- **Querschnitte ansehen** — vertikale Schnitte durch das Modell
- **Bodenprofile analysieren** — detaillierte Tiefenverteilung an einer Koordinate
- **Daten erkunden** — Filter und durchsuchen Sie Messpunkte

## Installation und Start

### Systemanforderungen

- Python 3.10+
- Node.js 18+ (Frontend)
- Docker (optional)

### Backend starten

```bash
cd /home/emad-almousa/src/uni/geolayer/backend
pip install -r requirements.txt
python main.py
```

Der Server läuft auf `http://localhost:8000`

### Frontend starten

```bash
cd /home/emad-almousa/src/uni/geolayer/frontend
npm install
npm run dev
```

Die App öffnet sich auf `http://localhost:3000`

## Dateiformat

Geolayer erwartet eine Textdatei mit Schichtdaten:

```
# Kommentare sind mit # möglich
section x     y      z_abs    z_rel   layer
0       0     -66    5.5      -1.0    TOP
0       0     -66    4.2      -2.3    F
0       0     -66    2.8      -3.7    AC2
```

**Spalten:**
- `section` — Messpunkte-ID
- `x, y` — Koordinaten (m)
- `z_abs` — Absolute Höhe (m)
- `z_rel` — Relative Höhe (m)
- `layer` — Grenzen-Name (Schicht)

**Format:**
- Leerzeichen- oder Tab-getrennt
- Kommentarzeilen mit `#` beginnen
- Leere Zeilen werden ignoriert
- Beliebig viele Grenzen/x/y-Werte möglich

### Beispiel-Dateien

Standard-Datei: `/home/emad-almousa/src/uni/geolayer/layer boundaries.txt` (6 Grenzen, 21×3 Gitter)

## Verwendung der App

### 0. Startseite — Dateiladung

Wenn Sie die App zum ersten Mal öffnen (und keine Datei geladen ist):

1. **Zwei-Zustand Design:**
   - **Zustand A (Datei fehlt):** Intro-Text + prominente Upload-Zone
   - **Zustand B (Datei geladen):** Feature-Karten + Schichttabelle

2. **Datei hochladen:**
   - **Drag & Drop:** Ziehen Sie eine `.txt` Datei in die Upload-Zone
   - **Oder:** Klick auf den Button "Datei auswählen" und durchsuchen
   - Format-Prüfung: Nur `.txt` Dateien werden akzeptiert
   - Bei erfolgreichem Upload: Automatisch redirect zu `/explorer`

3. **Zuletzt verwendet:**
   - localStorage speichert den letzten Dateinamen
   - Dieser wird als Hinweis angezeigt ("Zuletzt verwendet: filename.txt")

### 1. Navigation & Features

Nach dem Laden einer Datei sehen Sie die Startseite mit Feature-Karten:
- **CheckLayer** — Schicht für Gauß-Punkt bestimmen
- **Daten-Explorer** — Tabelle, Filter, Suche
- **Querschnitt** — Vertikaler Schnitt
- **3D-Visualisierung** — Höhenraster (geplant)

### 2. Gauß-Punkt prüfen (`/check-layer`)

Bestimmen Sie die Bodenschicht für einen bestimmten Punkt:

**Eingabe:**
- x-Koordinate (m)
- y-Koordinate (m)
- z-Höhe (m)

**Output:**
- Ermittelte Schicht (z.B. "F", "AC2")
- Alle Grenzwerte z_oben und z_unten
- Schichtdicke
- Schichtfarbe

**Beispiel:** Punkt (100, 0, -3) liegt in Schicht AC2

### 3. Querschnitt (`/querschnitt`)

Sehen Sie einen vertikalen Schnitt durch alle Schichten:

**Eingabe:**
- x-Koordinate (m)

**Output:**
- Diagramm mit allen Grenzen
- Jeder y-Wert ist eine horizontale Linie
- Farben entsprechen den Schichten
- Höhenunterschiede werden sichtbar

**Tipp:** Zoomen Sie mit der Maus in das Diagramm

### 4. Bodenprofil (`/profil`)

Detaillierte Analyse an einer Koordinate:

**Eingabe:**
- x-Koordinate (m)
- y-Koordinate (m)

**Output:**
- Tabelle mit allen Grenzen:
  - Höhe jeder Grenze
  - Darunter liegende Schicht
  - Schichtdicke (Differenz zur nächsten Grenze)

**Beispiel:**
| Grenze | Höhe (m) | Schicht darunter | Dicke (m) |
|--------|----------|------------------|-----------|
| TOP    | 5.5      | F                | 1.3       |
| F      | 4.2      | AC2              | 1.4       |
| AC2    | 2.8      | AS1              | ...       |

### 5. Daten erkunden (`/explorer`)

Filtern, durchsuchen und exportieren Sie alle Messpunkte:

**Summary-Bar (oben):**
- **Messpunkt-Zähler:** Anzahl gefilterte Punkte
- **Schichten-Zähler:** Anzahl unterschiedlicher Schichten
- **z-Bereich:** Min/Max Werte von z_abs der Tabelle

**Textsuche:**
- Suchfeld durchsucht nach: Grenze, x-Koordinate, y-Koordinate, z_abs-Höhe, z_rel-Höhe, section
- Echtzeit-Filterung (während Sie tippen)
- Case-insensitive

**Erweiterte Filter:**
- Nach Grenze (TOP, F, AC2, AS1, AS2, DC)
- Nach x-Bereich (Slider oder Eingabefeld)
- Nach z_abs-Bereich (Slider oder Eingabefeld) — der absolute Höhenwert
- Filter-Button zum Anwenden

**Tabelle (6 Spalten):**
- **Section** — Messpunkte-Gruppen-ID (z.B. "PL-1")
- **Grenze** — Name der Schichtgrenze
- **x [m]** — x-Koordinate
- **y [m]** — y-Koordinate
- **z_abs [m]** — Absolute Höhe (verwendet für Filter und Sortierung)
- **z_rel [m]** — Relative Höhe
- Jede Zeile hat einen farbigen linken Rand (Schichtfarbe)
- Sortierbar nach allen Spalten
- Exportierbar als CSV

**Export:**
- Klick "CSV exportieren"
- Datei wird heruntergeladen mit aktuellem Filter im Dateinamen

## API-Referenz

Wenn Sie Geolayer programmgesteuert nutzen möchten:

### Basis-URL
```
http://localhost:8000
```

### Endpoints

#### POST /check-layer

Bestimmt die Schicht für einen Gauß-Punkt.

**Request:**
```json
{
  "x": 100,
  "y": 0,
  "z": -3
}
```

**Response:**
```json
{
  "layer": "AC2",
  "z_boundaries": {
    "TOP": 5.5,
    "F": 4.2,
    "AC2": 2.8,
    ...
  },
  "message": "Gauß-Punkt liegt in Schicht AC2"
}
```

#### GET /profil

Bodenprofil an Koordinate.

**Query:**
```
GET /profil?x=100&y=0
```

**Response:**
```json
{
  "x": 100,
  "y": 0,
  "grenzen": [
    {"grenze": "TOP", "z": 5.5, "schicht_darunter": "F", "dicke": 1.3},
    {"grenze": "F", "z": 4.2, "schicht_darunter": "AC2", "dicke": 1.4},
    ...
  ]
}
```

#### GET /querschnitt

Vertikaler Schnitt für x-Wert.

**Query:**
```
GET /querschnitt?x=100
```

**Response:**
```json
{
  "x": 100,
  "punkte": [
    {"y": -66, "TOP": 5.2, "F": 4.1, "AC2": 2.5, ...},
    {"y": 0, "TOP": 5.5, "F": 4.2, "AC2": 2.8, ...},
    {"y": 66, "TOP": 5.8, "F": 4.4, "AC2": 3.0, ...}
  ]
}
```

#### GET /messpunkte

Gefilterte Messpunkte.

**Query:**
```
GET /messpunkte?grenze=F&x_min=0&x_max=100&z_min=3&z_max=5
```

**Response:**
```json
{
  "count": 47,
  "punkte": [
    {"grenze": "F", "section": "PL-1", "x": 0, "y": -66, "z_abs": 4.1, "z_rel": -0.5},
    {"grenze": "F", "section": "PL-1", "x": 0, "y": 0, "z_abs": 4.2, "z_rel": -0.4},
    ...
  ]
}
```

#### GET /oberflaeche

3D-Höhenraster für eine Grenze.

**Query:**
```
GET /oberflaeche?grenze=F&aufloesung=30
```

**Response:**
```json
{
  "grenze": "F",
  "x_vals": [0, 6.9, 13.8, ...],
  "y_vals": [-66, -60.3, ...],
  "z_grid": [[4.1, 4.15, ...], ...]
}
```

#### GET /schichten

Liste aller Grenzen, Schichten, Farben.

**Query:**
```
GET /schichten
```

**Response:**
```json
{
  "grenzen": ["TOP", "F", "AC2", "AS1", "AS2", "DC"],
  "schichten": ["F", "AC2", "AS1", "AS2", "DC"],
  "farben": {
    "TOP": "#4682B4",
    "F": "#8B4513",
    "AC2": "#D2691E",
    ...
  }
}
```

#### GET /meta

Modellgrenzen + Schichtkonfiguration (für Frontend-Init).

**Query:**
```
GET /meta
```

**Response:**
```json
{
  "x_min": 0, "x_max": 200,
  "y_min": -66, "y_max": 66,
  "z_min": -45.3, "z_max": 5.8,
  "x_vals": [0, 10, 20, ...],
  "y_vals": [-66, 0, 66],
  "grenzen": ["TOP", "F", "AC2", "AS1", "AS2", "DC"],
  "schichten": ["F", "AC2", "AS1", "AS2", "DC"],
  "farben": {"TOP": "#4682B4", ...}
}
```

## Verschiedene Datenquellen laden

### Option 1: Runtime-Upload (Empfohlen!)

Dies ist jetzt die Standardmethode. Sie können Dateien zur Laufzeit hochladen, ohne den Server neu zu starten:

**UI-Methode:**
1. Öffnen Sie die App auf `http://localhost:3000`
2. Klick auf "Dataset" in der Navigation oben rechts
3. Laden Sie eine neue `.txt` Datei hoch (Drag & Drop oder Dateiauswahl)
4. Alle Daten aktualisieren sich sofort

**API-Methode (cURL):**
```bash
curl -X POST http://localhost:8000/upload \
  -F "file=@meine_daten.txt"
```

**Python-Methode:**
```python
import requests

with open("meine_daten.txt", "rb") as f:
    response = requests.post(
        "http://localhost:8000/upload",
        files={"file": f}
    )
    print(response.json())  # {"loaded": true, "filename": "meine_daten.txt"}
```

### Option 2: Backend starten mit ENV-Variable

Wenn Sie die App initialisieren möchten mit einer andere Datei (beim Start):

```bash
export LAYER_DATA_FILE=/pfad/zur/meine_daten.txt
cd backend
python main.py
```

Dann:

```bash
cd frontend
npm run dev
```

Die UI passt sich automatisch an (via `/meta` Endpoint).

### Option 3: Default-Datei ersetzen

Ersetzen Sie `/home/emad-almousa/src/uni/geolayer/layer boundaries.txt` mit Ihrer Datei, dann starten Sie einfach `python main.py`.

## Fehlerbehandlung

### Dataset-Banner ist sichtbar (Orange/Amber)

Das bedeutet, dass keine Datei aktiv ist. Wählen Sie im Navigation-Button "Dataset" eine Datei aus und laden Sie sie hoch. Oder prüfen Sie:

1. Backend läuft? (`http://localhost:8000/status` sollte `{"loaded": false}` zurückgeben)
2. Ist `layer boundaries.txt` vorhanden? (Falls nicht, müssen Sie eine Datei hochladen)

### "Schichtdaten noch nicht geladen" (HTTP 503)

Der Backend braucht länger zum Laden oder hat noch keine Datei. Warten Sie kurz und versuchen Sie es nochmal. Oder laden Sie eine Datei über den "Dataset" Button hoch.

### "Gauß-Punkt liegt außerhalb des Modells"

Der Punkt (x, y, z) ist außerhalb der verfügbaren Daten. Prüfen Sie:
- x in [x_min, x_max]
- y in [y_min, y_max]
- z in [z_min, z_max]

### "Unbekannte Grenze"

Der Grenzen-Name existiert nicht in den Daten. Nutzen Sie `/schichten`, um gültige Namen zu sehen.

### "Fehler bei /meta"

Frontend kann sich mit dem Backend nicht verbinden. Prüfen Sie:
- Backend läuft auf `http://localhost:8000`
- CORS ist aktiviert (sollte der Fall sein)
- Firewall blockiert nicht

## Performance-Tipps

- **API-Calls minimieren**: Frontend cacht `/meta` — nur eine Abfrage beim Start
- **Große Filter vermeiden**: `/messpunkte` mit engen Filtern ist schneller
- **Auflösung wählen**: `/oberflaeche` mit `aufloesung=30` ist schneller als 50

## Troubleshooting

### Frontend zeigt keine Daten

1. Backend-Konsole prüfen: Fehler beim Laden?
2. Browser-Konsole (F12) prüfen: CORS-Fehler?
3. `/meta` manuell testen: `curl http://localhost:8000/meta`

### Backend lädt Datei nicht

1. Datei existiert?
2. Pfad korrekt? (absolute Pfade empfohlen)
3. Format korrekt? (6 Spalten min.)

### Farben sind komisch

Falls unbekannte Grenzen per HSL-Farbkreis färbig werden: erweitern Sie `KNOWN_PALETTE` in `check_layer.py`.

## Entwickler-Hinweise

- Backend: Python 3.10+, FastAPI
- Frontend: Next.js 15+, TypeScript, React
- Database: keine — alles lädt sich beim Start in RAM
- Daten-Struktur: Grid-basiert, dynamisch erkannt aus Datei
- **Datensatz-Switcher:** Runtime-Upload via `POST /upload`, pub/sub Pattern via `useDatasetStatus()` Hook

### Datensatz-Switcher & Homepage-Design — Architektur

**Backend (Phase 9+):**
- `GET /status` — gibt an ob Daten geladen sind
- `POST /upload` — akzeptiert `.txt` Datei, parst mit `lese_daten()`, ersetzt in-memory Daten
- Startup ist non-fatal (keine Default-Datei nötig; wartet auf Upload)
- ENV-Variable `LAYER_DATA_FILE` optional (für initialisierung beim Startup)

**Frontend (Phase 9+):**
- `lib/useDatasetStatus.ts` — Singleton Hook mit pub/sub; pollst `/status` beim Mount; `refetch()` invalidiert Cache
- `lib/useGrenzConfig.ts` — Error-State Handling (fetch-Fehler werden surfaced, nicht verborgen)
- `components/DatasetPicker.tsx` — Drag & Drop + Dateiauswahl; validiert `.txt` Extension
- `components/DatasetBanner.tsx` — (auf Homepage suppressed) Warn-Banner wenn keine Datei geladen
- `components/Navigation.tsx` — Dataset-Button mit Filename; orange wenn keine Datei
- `app/page.tsx` — Zwei-Zustand Homepage: ohne Datei → Upload-Zone; mit Datei → Feature-Karten
- `app/explorer/page.tsx` — Summary-Bar, Text-Suche, farbige Zeilen-Ränder

Siehe auch: `ARCHITECTURE.md` und `DYNAMIC-SYSTEM.md` für technische Details.
