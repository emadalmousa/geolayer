# Geolayer-Architektur

Das Geolayer-Projekt ist eine web-basierte Anwendung zur Analyse von Bodenschichten mittels Gauß-Punkt-Zuordnung. Es besteht aus drei Teilen:

## Architektur-Übersicht

```
┌─────────────────┐          ┌──────────────────┐          ┌──────────────────┐
│   Next.js App   │◄────────►│   FastAPI        │◄────────►│  layer           │
│   (Frontend)    │  HTTP    │   Server         │  Python  │  boundaries.txt  │
└─────────────────┘          └──────────────────┘          └──────────────────┘
                             Backend (Python)
```

## Backend (`/home/emad-almousa/src/uni/geolayer/backend/`)

### `check_layer.py` — Kern-Logik

Die Python-Datei implementiert alle Funktionen für:

- **Datenladung**: `lese_daten(filepath)` — liest beliebige Textdateien, erkennt Gitter und Grenzen automatisch
- **Schichtbestimmung**: `CheckLayer(x, y, z, data, config)` — bestimmt die Bodenschicht eines Gauß-Punktes
- **Höheninterpolation**: `hoehe(data, grenze, x, y, config)` — berechnet Höhen via bilinearer Interpolation
- **Datenfilter**: `filter_querschnitt()`, `zeige_profil()`, etc.

Wichtigste Datenstruktur: `GridConfig` Dataclass
```python
@dataclass
class GridConfig:
    grenzen: list[str]                              # nach z-Wert sortiert (höchster = TOP)
    schicht_grenzen: dict[str, tuple[str, str]]     # {schicht: (oben_grenze, unten_grenze)}
    x_vals: list[float]                             # sortierte unique x-Koordinaten
    y_vals: list[float]                             # sortierte unique y-Koordinaten
    x_min, x_max, y_min, y_max, z_min, z_max: float
```

### `main.py` — FastAPI Server

Lädt die Schichtdaten beim Start und stellt REST-Endpoints zur Verfügung:

- **`GET /status`** — Datenladestate (neu!)
- **`POST /upload`** — Datei hochladen + wechseln (neu!)
- `POST /check-layer` — Schicht für Gauß-Punkt bestimmen
- `GET /profil?x=...&y=...` — Bodenprofil an Koordinate
- `GET /querschnitt?x=...` — Vertikaler Querschnitt
- `GET /messpunkte` — Gefilterte Messdaten
- `GET /oberflaeche?grenze=...` — 3D-Höhenraster
- `GET /schichten` — Liste aller Grenzen, Schichten, Farben
- `GET /meta` — Modellgrenzen + Schichtkonfiguration

ENV-Variable: `LAYER_DATA_FILE` (Standard: `../layer boundaries.txt`)

**Datensatz-Switcher (neu!):**
- Startup ist jetzt non-fatal (Backend lädt weiter auch ohne Default-Datei)
- Datei kann zur Laufzeit mit `POST /upload` gewechselt werden (50 MB limit)
- Globale State wird atomar ersetzt (`_layer_data`, `_grid_config`, `_loaded_filename`)

## Frontend (`/home/emad-almousa/src/uni/geolayer/frontend/`)

### Types und API (`lib/`)

- **`types.ts`** — TypeScript-Interfaces für alle API-Responses
- **`api.ts`** — Fetch-Wrapper für alle Backend-Endpoints
- **`useGrenzConfig.ts`** — React Hook mit Singleton-Cache für `/meta`
- **`useDatasetStatus.ts`** — React Hook mit pub/sub für Dataset-State (neu!)

### Komponenten (`components/`)

Alle Komponenten nehmen `config: ModelBounds` als Prop und sind daher vollständig dynamisch:

- `LayerResult` — Schichtzuordnung anzeigen
- `CrossSection` — Querschnitt-Visualisierung
- `DataTable` — Tabelle mit Messdaten
- `Navigation` — Seiten-Navigation
- **`DatasetPicker.tsx`** — Drag & Drop + File Picker für Upload (neu!)
- **`DatasetBanner.tsx`** — Warn-Banner wenn keine Datei geladen (neu!)

### Seiten (`app/`)

- `page.tsx` — Startseite
- `check-layer/page.tsx` — Gauß-Punkt-Abfrage
- `querschnitt/page.tsx` — Querschnitt-Viewer
- `explorer/page.tsx` — Daten-Explorer

## Dateiformat — `layer boundaries.txt`

Spalten: `section x y z_abs z_rel layer`

Beispiel:
```
# Beispiel-Schichtdaten
section x     y      z_abs    z_rel   layer
0       0     -66    5.5      -1.0    TOP
0       0     -66    4.2      -2.3    F
0       0     -66    2.8      -3.7    AC2
...
```

- `section` — Messpunkte-ID
- `x, y` — Koordinaten
- `z_abs` — Absolute Höhe
- `z_rel` — Höhe relativ zu etwas
- `layer` — Grenzen-/Schicht-Name

Die Datei kann **beliebig viele Grenzen, x/y-Werte und Gitter-Auflösungen** enthalten — alles wird automatisch erkannt.

## Datenflusss

1. **Backend-Start**: `main.py` startup lädt Datei → extrahiert Grenzen, x_vals, y_vals → speichert `GridConfig`
2. **Frontend-Start**: `useGrenzConfig()` ruft `/meta` ab → cacht `ModelBounds`
3. **Benutzer-Input**: Komponenten verwenden `ModelBounds` für dynamische UI (Farben, Achsenbereiche, Listen)
4. **API-Call**: Frontend sendet Parameter → Backend berechnet Ergebnis mit `config`

## Dynamik-Merkmale

Die folgende Tabelle zeigt, was **nicht mehr hardcodiert** ist:

| Feature | Vorher | Jetzt |
|---------|--------|-------|
| Grenzen-Liste | 6 Grenzen (TOP, F, AC2, AS1, AS2, DC) | Beliebig viele, aus Datei erkannt |
| Koordinaten-Grid | 21×3 feste Punkte | Beliebig, aus Datei erkannt |
| Achsenbereiche | [0, 200]×[-66, 66] | Aus `x_vals`, `y_vals` berechnet |
| Farben | Hardcoded in `LAYER_COLORS` | Dynamisch per HSL-Farbkreis + Fallback |
| Schichtzuordnung | Grenzen-Paare hardcodiert | Automatisch aus `schicht_grenzen` |

## Verwendung einer anderen Datei

### Neu: Runtime-Upload (empfohlen!)

Die UI bietet einen "Dataset" Button in der Navigation:

1. Klick auf "Dataset"
2. Datei hochladen (Drag & Drop oder Dateiauswahl)
3. Fertig — kein Neustart nötig

Backend parst automatisch mit `lese_daten()` und ersetzt den globalen State.

Siehe [DATASET-SWITCHER.md](DATASET-SWITCHER.md) für technische Details.

### Alt: ENV-Variable + Restart

Um eine andere Datenquelle zu nutzen:

```bash
# Terminal
export LAYER_DATA_FILE=/pfad/zur/andere_daten.txt
python main.py
```

Die neue Datei wird automatisch geparst — keine Code-Änderungen nötig.

**Nachteil:** Backend muss neu gestartet werden.
