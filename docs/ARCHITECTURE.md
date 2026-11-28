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

Startet ohne Default-Datei und stellt REST-Endpoints zur Verfügung:

- **`GET /status`** — Datenladestate: `{loaded: bool, filename: string | null}`
- **`POST /upload`** — Datei hochladen + parsen, ersetzt in-memory Daten (50 MB limit)
- `POST /check-layer` — Schicht für Gauß-Punkt bestimmen
- `GET /profil?x=...&y=...` — Bodenprofil an Koordinate
- `GET /querschnitt?x=...` — Vertikaler Querschnitt
- `GET /messpunkte` — Gefilterte Messdaten
- `GET /oberflaeche?grenze=...` — 3D-Höhenraster
- `GET /schichten` — Liste aller Grenzen, Schichten, Farben
- `GET /meta` — Modellgrenzen + Schichtkonfiguration (HTTP 503 wenn keine Datei)

**Startup-Verhalten (Phase 9):**
- Backend startet ohne Default-Datei (non-fatal)
- Wartet auf `POST /upload` oder `LAYER_DATA_FILE` Env-Variable
- Globale State wird atomar ersetzt (`_layer_data`, `_grid_config`, `_loaded_filename`)

**ENV-Variable:** `LAYER_DATA_FILE` (optional; wenn gesetzt, wird beim Startup geladen)

## Frontend (`/home/emad-almousa/src/uni/geolayer/frontend/`)

### Types und API (`lib/`)

- **`types.ts`** — TypeScript-Interfaces für alle API-Responses
- **`api.ts`** — Fetch-Wrapper für alle Backend-Endpoints
- **`useGrenzConfig.ts`** — React Hook mit Singleton-Cache für `/meta` + Error-State Handling (neu!)
  - Surfaced Fehler statt infinite loading
  - pub/sub Pattern für alle Subscriber
  - `invalidateGrenzConfig()` löscht Cache und re-fetcht
- **`useDatasetStatus.ts`** — React Hook mit pub/sub für Dataset-State
  - Pollst `/status` beim Mount
  - `refetch()` invalidiert Cache

### Komponenten (`components/`)

Alle Komponenten nehmen `config: ModelBounds` als Prop und sind daher vollständig dynamisch:

- `LayerResult` — Schichtzuordnung anzeigen
- `CrossSection` — Querschnitt-Visualisierung
- `DataTable` — Tabelle mit Messdaten, farbige Zeilen-Ränder pro Schicht
- `Navigation` — Seiten-Navigation (alle 5 Routes)
- **`DatasetPicker.tsx`** — Drag & Drop + File Picker für Upload
- **`DatasetBanner.tsx`** — Warn-Banner wenn keine Datei geladen (auf Homepage suppressed)

### Seiten (`app/`)

- `page.tsx` — Startseite (Zwei-Zustand Design)
  - **State A:** Keine Datei → Upload-Zone (Drag & Drop, Datei-Picker)
  - **State B:** Datei geladen → Feature-Karten + Schichttabelle
  - localStorage speichert zuletzt geladenen Dateinamen
- `check-layer/page.tsx` — Gauß-Punkt-Abfrage
- `querschnitt/page.tsx` — Querschnitt-Viewer
- `explorer/page.tsx` — Daten-Explorer mit Summary-Bar, Textsuche, farbigen Rändern
- `profil/page.tsx` — Bodenprofil-Detail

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

## Datenflusss (Phase 9)

1. **Backend-Start (Phase 9):**
   - `main.py` startet ohne Datei (non-fatal)
   - Wartet auf Upload oder `LAYER_DATA_FILE` Env-Variable
   - `/status` returniert `{loaded: false}` initial

2. **Frontend-Start:**
   - Homepage (`page.tsx`) prüft `useDatasetStatus()` → zeigt Upload-Zone falls nicht geladen
   - `useGrenzConfig()` ruft `/meta` ab
   - Falls kein Fehler: cacht `ModelBounds`, rendered Feature-Karten
   - Falls Fehler (z.B. 503): zeigt Error im config.error

3. **Datei-Upload:**
   - User: Datei in Upload-Zone laden (Drag & Drop oder Datei-Picker)
   - Frontend: `POST /upload` mit Datei
   - Backend: `lese_daten()` parst, ersetzt globalen State
   - Frontend: `invalidateGrenzConfig()` + `refetch()` → neuer `/meta` Call
   - Frontend: Redirect zu `/explorer`

4. **Benutzer-Input:**
   - Komponenten verwenden `ModelBounds` für dynamische UI (Farben, Achsenbereiche, Listen)
   - API-Call: Frontend sendet Parameter → Backend berechnet mit `config`

5. **Explorer (Phase 9):**
   - Summary-Bar zeigt: Messpunkt-Zähler, Schichten-Zähler, z-Bereich
   - Text-Suchfeld filtert live nach Schicht, x, y, z
   - Tabelle mit farbigen Zeilen-Rändern (eine Farbe pro Schicht)

## Dynamik-Merkmale

Die folgende Tabelle zeigt, was **nicht mehr hardcodiert** ist:

| Feature | Vorher | Jetzt |
|---------|--------|-------|
| Grenzen-Liste | 6 Grenzen (TOP, F, AC2, AS1, AS2, DC) | Beliebig viele, aus Datei erkannt |
| Koordinaten-Grid | 21×3 feste Punkte | Beliebig, aus Datei erkannt |
| Achsenbereiche | [0, 200]×[-66, 66] | Aus `x_vals`, `y_vals` berechnet |
| Farben | Hardcoded in `LAYER_COLORS` | Dynamisch per HSL-Farbkreis + Fallback |
| Schichtzuordnung | Grenzen-Paare hardcodiert | Automatisch aus `schicht_grenzen` |

## Datenwechsel (Phase 9)

### Methode 1: Homepage Upload-Zone (empfohlen!)

Beim ersten Start oder jederzeit über die Homepage:

1. Öffne die Homepage (`http://localhost:3000`)
2. Ziehe eine `.txt` Datei in die Upload-Zone oder klick "Datei auswählen"
3. Fertig — kein Neustart nötig

Backend parst automatisch mit `lese_daten()` und ersetzt den globalen State.

### Methode 2: Navigation Dataset-Button

Jederzeit über Navigation oben rechts:

1. Klick auf "Dataset" Button (orange wenn keine Datei, grün wenn geladen)
2. Panel öffnet sich
3. Datei hochladen
4. Alle Seiten aktualisieren sich automatisch

### Methode 3: ENV-Variable bei Backend-Start

Um eine andere Datenquelle beim Startup zu laden:

```bash
export LAYER_DATA_FILE=/pfad/zur/andere_daten.txt
python main.py
```

Die neue Datei wird automatisch geparst — keine Code-Änderungen nötig.

**Vorteil:** Backend startet bereits mit Daten geladen.

Siehe [DATASET-SWITCHER.md](DATASET-SWITCHER.md) für weitere technische Details.
