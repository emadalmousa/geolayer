# Projektphasen — FEM Bodenschicht-Analyse

## Übersicht

Dieses Projekt analysiert Bodenschichten mittels Finite-Element-Methode (FEM) auf Basis von 378 Messpunkten. Es ist in 3 Phasen strukturiert:
- **Phase 1**: Schicht-Klassifikation (AKTIV — zur Abgabe eingereicht)
- **Phase 2**: Querschnitt-Visualisierung (implementiert, versteckt)
- **Phase 3**: 3D-Explorer und Datenvisualisierung (implementiert, versteckt)

---

## Phase 1: Schicht-Klassifikation (AKTIV)

**Status**: Zur Abgabe eingereicht

### Python-Kern (`abgabe_phase1/check_layer.py`)

Die Hauptfunktion `CheckLayer(x_GP, y_GP, z_GP)` bestimmt die Schichtbezeichnung für einen Punkt:

| Funktion | Beschreibung |
|----------|-------------|
| `CheckLayer(x, y, z)` | Gibt Schicht zurück (F/AC2/AS1/AS2/DC) |
| `lese_daten()` | Lädt `layer_boundaries.txt` |
| `hoehe(x, y, schicht)` | Bilineare Interpolation einer Schichtgrenze |
| `filter_querschnitt(x)` | Messwerte bei x-Koordinate |
| `schichtdicke(x, y)` | Differenz zwischen Schichtgrenzen |
| `zeige_profil(x, y)` | Alle 6 Schichtgrenzen bei (x,y) |
| `tiefenbereich()` | Min/Max-Tiefenwerte |
| `naechster_messpunkt(x, y)` | Nächster bekannter Punkt |
| `liste_punkte()` | Alle 378 Messpunkte |
| `liste_schichten()` | Alle eindeutigen Schichtnamen |
| `exportiere_sortiert()` | CSV der sortierten Punkte |
| `validiere_daten()` | Datenconsistency-Check |

**Verwendung**:
```bash
cd abgabe_phase1/
python3 check_layer.py
```

**Abgabedateien**:
- `abgabe_phase1/check_layer.py` — Implementierung
- `abgabe_phase1/layer_boundaries.txt` — Kalibrierdaten

### Frontend — Phase 1 Ansicht

**Startseite** (`frontend/app/page.tsx`)
- Projektbeschreibung
- Kachel: "CheckLayer" (verlinkt zu `/check-layer`)

**CheckLayer-Seite** (`frontend/app/check-layer/page.tsx`)
- **Eingabe**: 3 Slider für x, y, z
- **Ausgabe**:
  - Schicht-Badge (Farbe + Name)
  - Grenztabelle (6 Schichtgrenzen bei (x,y))
  - Profil-SVG (Querschnittsansicht)
- **API**: `POST /check-layer` → `{"schicht": "...", "grenzen": {...}}`

**Navigation** (`frontend/components/Navigation.tsx`)
- Startseite
- CheckLayer
- (3 weitere Seiten versteckt)

---

## Phasen 2 & 3: Erweiterte Visualisierungen (VERSTECKT)

Diese Funktionalitäten sind vollständig implementiert, aber nicht sichtbar:

### Phase 2: Querschnitt-Visualisierung
**Datei**: `frontend/app/querschnitt/page.tsx`

- 2D Area-Chart (Recharts)
- Zeigt Schichtgrenzen bei konstanter x-Koordinate
- Slider für x-Auswahl
- **API**: `GET /querschnitt?x=...`

### Phase 3: Erweiterte Funktionen

**Visualisierung** (`frontend/app/visualisierung/page.tsx`)
- 3D Oberflächenplot (Plotly)
- Alle 6 Schichtgrenzen als Flächen
- Interaktiv drehbar/zoombar
- **API**: `GET /oberflaeche`

**Explorer** (`frontend/app/explorer/page.tsx`)
- Filtertabelle aller 378 Messpunkte
- Spalten: ID, x, y, z, Schicht
- CSV-Export
- **API**: `GET /messpunkte`

### Wieder Einschalten

Die versteckten Seiten sind im Code vorhanden. Um sie zu aktivieren:

1. **Frontend-Navigation** (`frontend/components/Navigation.tsx`):
   - Zeile mit `querschnitt` Kommentar einkommentieren
   - Zeile mit `visualisierung` Kommentar einkommentieren
   - Zeile mit `explorer` Kommentar einkommentieren

2. **Homepage-Kacheln** (`frontend/app/page.tsx`):
   - 3 auskommentierte Feature-Kacheln einkommentieren

---

## Backend (Alle Phasen)

**Server**: `backend/main.py` (FastAPI)

Läuft für alle 3 Phasen. Alle 7 Endpoints sind implementiert:

| Endpoint | Methode | Beschreibung |
|----------|---------|-------------|
| `/check-layer` | POST | Bestimmt Schicht für (x,y,z) |
| `/profil` | GET | Alle Grenzen bei (x,y) |
| `/querschnitt` | GET | Schichtgrenzen bei x=const |
| `/messpunkte` | GET | Alle 378 Messpunkte |
| `/oberflaeche` | GET | 6 Schichtgrenzen-Flächen |
| `/schichten` | GET | Eindeutige Schichtnamen |
| `/` | GET | Health Check |

---

## Starten

```bash
./start.sh
```

Startet automatisch:
- **Backend**: http://localhost:8000 (FastAPI)
- **Frontend**: http://localhost:3000 (Next.js)

Swagger-Docs: http://localhost:8000/docs

---

## Projektstruktur

```
geolayer/
├── abgabe_phase1/                 # Phase 1 — Abgabe
│   ├── check_layer.py
│   └── layer_boundaries.txt
├── backend/                        # FastAPI Server (alle Phasen)
│   ├── main.py
│   └── requirements.txt
├── frontend/                       # Next.js/React Frontend
│   ├── app/
│   │   ├── page.tsx              # Startseite
│   │   ├── check-layer/          # Phase 1 (sichtbar)
│   │   ├── querschnitt/          # Phase 2 (versteckt)
│   │   ├── visualisierung/       # Phase 3 (versteckt)
│   │   └── explorer/             # Phase 3 (versteckt)
│   ├── components/Navigation.tsx  # Sichtbarkeit steuern
│   └── package.json
├── start.sh                        # Startup-Skript
└── PHASEN.md                       # Diese Datei
```

---

## Datenverwaltung

**Kalibrierdaten**: `abgabe_phase1/layer_boundaries.txt`
- 378 Messpunkte (x, y, 6× Tiefe je Schicht)
- Tab-getrennt
- Wird von Backend und abgabe_phase1-Skript gelesen

---

## Nächste Schritte

- **Phase 2 aktivieren**: Navigation + Homepage anpassen (siehe Wieder Einschalten)
- **Phase 3 aktivieren**: Gleicher Prozess
- **Datenmodell erweitern**: Zusätzliche Schichten oder Messpunkte in `layer_boundaries.txt`
