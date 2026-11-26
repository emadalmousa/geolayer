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

### 1. Startseite

Wählen Sie die gewünschte Funktion aus den Navigations-Schaltflächen.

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

Filtern und durchsuchen Sie alle Messpunkte:

**Filter:**
- Nach Grenze (TOP, F, AC2, AS1, AS2, DC)
- Nach x-Bereich
- Nach z-Bereich

**Output:**
- Tabelle mit gefilterten Punkten
- Gesamtanzahl der Punkte
- Exportierbar als CSV (geplant)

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
    {"grenze": "F", "x": 0, "y": -66, "z": 4.1},
    {"grenze": "F", "x": 0, "y": 0, "z": 4.2},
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

### 1. Neue Datei vorbereiten

Erstellen Sie `meine_daten.txt` mit gleichem Format wie `layer boundaries.txt`.

### 2. Backend starten mit ENV-Variable

```bash
export LAYER_DATA_FILE=/pfad/zur/meine_daten.txt
cd backend
python main.py
```

### 3. Frontend nutzt automatisch neue Datei

Da alle Metadaten vom `/meta` Endpoint kommen, passt sich die UI automatisch an.

## Fehlerbehandlung

### "Schichtdaten noch nicht geladen" (HTTP 503)

Der Backend braucht länger zum Laden. Warten Sie kurz und versuchen Sie es nochmal.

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

Siehe auch: `ARCHITECTURE.md` und `DYNAMIC-SYSTEM.md` für technische Details.
