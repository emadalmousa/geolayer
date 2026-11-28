# API-Referenz

Schnelle Referenz für alle Backend-Endpoints (FastAPI).

**Basis-URL:** `http://localhost:8000`

## Endpoints Übersicht

| Methode | Endpoint | Beschreibung |
|---------|----------|-------------|
| `GET` | `/` | API-Status |
| `GET` | `/status` | Datenladestate (neu!) |
| `POST` | `/upload` | Datei hochladen (neu!) |
| `GET` | `/meta` | Modellmetadaten (dynamisch) |
| `POST` | `/check-layer` | Schicht für Gauß-Punkt |
| `GET` | `/profil` | Bodenprofil an Koordinate |
| `GET` | `/querschnitt` | Vertikaler Schnitt |
| `GET` | `/messpunkte` | Gefilterte Messpunkte |
| `GET` | `/oberflaeche` | 3D-Höhenraster |
| `GET` | `/schichten` | Grenzen + Schichten + Farben |

---

## GET /

Betriebsstatus.

### Response
```json
{
  "status": "ok",
  "message": "CheckLayer API läuft"
}
```

### HTTP-Codes
- `200` — OK

---

## GET /status

**Aktuelle Datenladestate — welche Datei ist aktiv?**

Gibt an, ob Schichtdaten geladen sind und welche Datei gerade benutzt wird. Nützlich für die UI, um einen "Dataset" Button anzuzeigen.

### Query-Parameter
Keine.

### Response
```json
{
  "loaded": true,
  "filename": "layer boundaries.txt"
}
```

Wenn noch keine Datei geladen ist:
```json
{
  "loaded": false,
  "filename": null
}
```

### HTTP-Codes
- `200` — OK

### Anmerkungen
- `loaded: true` bedeutet, dass `/meta` und andere Endpoints funktionieren
- `loaded: false` bedeutet, dass Sie eine Datei mit `/upload` hochladen müssen
- `filename` ist der Originalname der hochgeladenen Datei

---

## POST /upload

**Neue Schichtdaten-Datei hochladen und aktivieren.**

Ermöglicht es, zur Laufzeit eine neue `.txt` Layer-Datei hochzuladen, die alte Datei wird ersetzt und alle Endpoints nutzen sofort die neuen Daten.

### Request (multipart/form-data)
- **Field-Name:** `file`
- **Value:** Binärdaten der `.txt` Datei

### cURL-Beispiel
```bash
curl -X POST http://localhost:8000/upload \
  -F "file=@meine_daten.txt"
```

### Response
```json
{
  "loaded": true,
  "filename": "meine_daten.txt"
}
```

### HTTP-Codes
- `200` — OK, Datei erfolgreich geladen
- `413` — Payload Too Large (Datei > 50 MB)
- `422` — Unprocessable Entity (Parsing-Fehler oder ungültiges Format)

### Fehler-Beispiele

**Datei zu groß:**
```json
{
  "detail": "Datei zu groß (max. 50 MB)"
}
```

**Ungültiges Format:**
```json
{
  "detail": "Fehler beim Lesen der Datei: [Parsing-Fehler-Beschreibung]"
}
```

### Anmerkungen
- Max. Dateigröße: 50 MB
- Dateiformat muss identisch zu `layer boundaries.txt` sein (siehe [DATA-FORMAT.md](DATA-FORMAT.md))
- Nach erfolgreichem Upload werden alle in-memory Daten aktualisiert
- `GET /status` spiegelt sofort die neue Datei
- `/meta` und alle anderen Endpoints nutzen sofort die neuen Daten

---

## GET /meta

**Modellmetadaten für Frontend-Init (neu!)**

Gibt alle erkannten Modellgrenzen und Schichtkonfiguration zurück. Frontend lädt diese Daten einmalig beim Start.

### Query-Parameter
Keine.

### Response
```json
{
  "x_min": 0,
  "x_max": 200,
  "y_min": -66,
  "y_max": 66,
  "z_min": -45.3,
  "z_max": 5.8,
  "x_vals": [0, 10, 20, 30, ..., 200],
  "y_vals": [-66, 0, 66],
  "grenzen": ["TOP", "F", "AC2", "AS1", "AS2", "DC"],
  "schichten": ["F", "AC2", "AS1", "AS2", "DC"],
  "farben": {
    "TOP": "#4682B4",
    "F": "#8B4513",
    "AC2": "#D2691E",
    "AS1": "#DAA520",
    "AS2": "#6B8E23",
    "DC": "#708090"
  }
}
```

### HTTP-Codes
- `200` — OK
- `503` — Schichtdaten noch nicht geladen (Backend-Startup läuft)

### Anmerkungen
- Response ist typsicher als `ModelBoundsResponse`
- Frontend cacht diese Daten (Hook: `useGrenzConfig()`)
- Nur eine Anfrage beim App-Start nötig

---

## POST /check-layer

**Bestimmt die Bodenschicht eines Gauß-Punktes.**

### Request-Body
```json
{
  "x": 100,
  "y": 0,
  "z": -3.0
}
```

### Response
```json
{
  "layer": "AC2",
  "z_boundaries": {
    "TOP": 5.5,
    "F": 4.2,
    "AC2": 2.8,
    "AS1": 1.4,
    "AS2": -8.5,
    "DC": -25.3
  },
  "message": "Gauß-Punkt liegt in Schicht AC2"
}
```

### HTTP-Codes
- `200` — OK, Schicht gefunden
- `422` — Unprocessable Entity (Punkt außerhalb Modell)
- `503` — Service Unavailable (Daten nicht geladen)

### Fehler-Beispiele

**Punkt über Modell:**
```json
{
  "detail": "GP über Modell"
}
```

**Punkt unter Modell:**
```json
{
  "detail": "GP unter Modell"
}
```

### Anmerkungen
- z_boundaries zeigt alle 6 Grenzen-Höhen
- Die "Schicht darunter" der gefundenen Grenze ist die Antwort
- Coordin-Werte werden geklemmt auf [x_min, x_max] und [y_min, y_max]

---

## GET /profil

**Bodenprofil mit allen Grenzen und Schichtdicken an einer Koordinate.**

### Query-Parameter
- `x` (float, erforderlich) — x-Koordinate
- `y` (float, erforderlich) — y-Koordinate

### Request-Beispiel
```
GET /profil?x=100&y=0
```

### Response
```json
{
  "x": 100,
  "y": 0,
  "grenzen": [
    {
      "grenze": "TOP",
      "z": 5.5,
      "schicht_darunter": "F",
      "dicke": 1.3
    },
    {
      "grenze": "F",
      "z": 4.2,
      "schicht_darunter": "AC2",
      "dicke": 1.4
    },
    {
      "grenze": "AC2",
      "z": 2.8,
      "schicht_darunter": "AS1",
      "dicke": 1.4
    },
    {
      "grenze": "AS1",
      "z": 1.4,
      "schicht_darunter": "AS2",
      "dicke": 9.9
    },
    {
      "grenze": "AS2",
      "z": -8.5,
      "schicht_darunter": "DC",
      "dicke": 16.8
    },
    {
      "grenze": "DC",
      "z": -25.3,
      "schicht_darunter": null,
      "dicke": null
    }
  ]
}
```

### HTTP-Codes
- `200` — OK
- `503` — Service Unavailable

### Anmerkungen
- Zeigt alle Grenzen (nicht nur eine Schicht)
- `dicke` ist z_oben - z_unten (positive Werte)
- Letzte Grenze hat keine Schicht darunter

---

## GET /querschnitt

**Vertikaler Schnitt (Querschnitt) durch alle Schichten bei gegebener x-Koordinate.**

### Query-Parameter
- `x` (float, erforderlich) — x-Koordinate

### Request-Beispiel
```
GET /querschnitt?x=100
```

### Response
```json
{
  "x": 100,
  "punkte": [
    {
      "y": -66,
      "TOP": 5.2,
      "F": 4.1,
      "AC2": 2.5,
      "AS1": 1.1,
      "AS2": -9.0,
      "DC": -25.5
    },
    {
      "y": 0,
      "TOP": 5.5,
      "F": 4.2,
      "AC2": 2.8,
      "AS1": 1.4,
      "AS2": -8.5,
      "DC": -25.3
    },
    {
      "y": 66,
      "TOP": 5.8,
      "F": 4.4,
      "AC2": 3.0,
      "AS1": 1.6,
      "AS2": -8.0,
      "DC": -25.0
    }
  ]
}
```

### HTTP-Codes
- `200` — OK
- `503` — Service Unavailable

### Anmerkungen
- Ein Punkt für jeden eindeutigen y-Wert
- Alle Grenzen als Spalten (dynamisch)
- Ideal für 2D-Querschnitt-Diagramme

---

## GET /messpunkte

**Gefilterte Messpunkte aus allen oder einer Grenze.**

### Query-Parameter
- `grenze` (string, optional) — Grenzen-Name (z.B. "F")
- `x_min` (float, optional) — Minimum x-Koordinate
- `x_max` (float, optional) — Maximum x-Koordinate
- `z_min` (float, optional) — Minimum z_abs-Höhe
- `z_max` (float, optional) — Maximum z_abs-Höhe

### Request-Beispiele
```
GET /messpunkte
GET /messpunkte?grenze=F
GET /messpunkte?x_min=0&x_max=100&z_min=3&z_max=5
GET /messpunkte?grenze=AC2&x_min=50&x_max=150
```

### Response
```json
{
  "count": 3,
  "punkte": [
    {
      "grenze": "F",
      "section": "PL-1",
      "x": 0,
      "y": -66,
      "z_abs": 4.1,
      "z_rel": -0.5
    },
    {
      "grenze": "F",
      "section": "PL-1",
      "x": 0,
      "y": 0,
      "z_abs": 4.2,
      "z_rel": -0.4
    },
    {
      "grenze": "F",
      "section": "PL-1",
      "x": 0,
      "y": 66,
      "z_abs": 4.4,
      "z_rel": -0.2
    }
  ]
}
```

### Response Felder

Jeder Messpunkt enthält:
- `grenze` — Name der Grenzfläche (z.B. "TOP", "F", "AC2")
- `section` — Messpunkte-Gruppen-ID (z.B. "PL-1"), entspricht der ersten Spalte der Eingabedatei
- `x` — x-Koordinate in Metern (m)
- `y` — y-Koordinate in Metern (m)
- `z_abs` — Absolute Höhe in Metern (m) — dient als Basis für z_min/z_max Filter
- `z_rel` — Relative Höhe in Metern (m), typischerweise relativ zu TOP oder Oberfläche

### HTTP-Codes
- `200` — OK
- `422` — Unbekannte Grenze
- `503` — Service Unavailable

### Anmerkungen
- Alle Filter sind optional und kombinierbar
- Filter sind AND-logik (nicht OR)
- Punkte sortiert nach (grenze, x, y)
- Schnell für größere Datenmengen: nutzen Sie Filter!

---

## GET /oberflaeche

**3D-Höhenraster für 3D-Visualisierung.**

Berechnet ein gleichmäßiges Höhenraster einer Schichtoberfläche.

### Query-Parameter
- `grenze` (string, erforderlich) — Grenzen-Name
- `aufloesung` (int, optional, default: 30) — Rasterdichte [5-50]

### Request-Beispiele
```
GET /oberflaeche?grenze=F
GET /oberflaeche?grenze=AC2&aufloesung=50
```

### Response
```json
{
  "grenze": "F",
  "x_vals": [0, 6.9, 13.8, ..., 200],
  "y_vals": [-66, -59.7, -53.4, ..., 66],
  "z_grid": [
    [4.1, 4.15, 4.20, ...],
    [4.12, 4.17, 4.22, ...],
    [...]
  ]
}
```

### HTTP-Codes
- `200` — OK
- `422` — Unbekannte Grenze
- `503` — Service Unavailable

### Anmerkungen
- `x_vals` und `y_vals` sind linearisiert
- `z_grid` ist 2D-Array: `[y_index][x_index]`
- Auflösung wird geklemmt auf [5, 50]
- Höhere Auflösung = längere Berechnung

---

## GET /schichten

**Liste aller verfügbaren Grenzen, Schichten und Farben.**

### Query-Parameter
Keine.

### Response
```json
{
  "grenzen": ["TOP", "F", "AC2", "AS1", "AS2", "DC"],
  "schichten": ["F", "AC2", "AS1", "AS2", "DC"],
  "farben": {
    "TOP": "#4682B4",
    "F": "#8B4513",
    "AC2": "#D2691E",
    "AS1": "#DAA520",
    "AS2": "#6B8E23",
    "DC": "#708090"
  }
}
```

### HTTP-Codes
- `200` — OK
- `503` — Service Unavailable

### Anmerkungen
- Grenzen = alle Grenzflächen (meist 6)
- Schichten = alles außer TOP (meist 5)
- Farben für alle Grenzen verfügbar
- Unbekannte Grenzen bekommen HSL-Farben
- Ähnlich wie `/meta`, aber nur Schicht-Infos (nicht Gitter)

---

## Fehlerbehandlung

### HTTP-Status-Codes

| Code | Bedeutung | Beispiel |
|------|-----------|----------|
| `200` | OK | Anfrage erfolgreich |
| `400` | Bad Request | Malformed JSON |
| `422` | Unprocessable Entity | Ungültige Parameter |
| `503` | Service Unavailable | Backend lädt noch Daten |

### Fehler-Response-Format

```json
{
  "detail": "Beschreibung des Fehlers"
}
```

### Häufige Fehler

| Fehler | Ursache | Lösung |
|--------|--------|--------|
| `"Schichtdaten noch nicht geladen"` (503) | Backend startet noch | Warten Sie kurz, versuchen Sie es nochmal |
| `"GP über Modell"` (422) | z_Punkt > z_TOP | Prüfen Sie den z-Wert |
| `"GP unter Modell"` (422) | z_Punkt < z_DC | Prüfen Sie den z-Wert |
| `"Unbekannte Grenze: XYZ"` (422) | Grenzen-Name existiert nicht | Nutzen Sie `/schichten` für gültige Namen |

---

## Verwendungsbeispiele

### cURL

**Check-Layer:**
```bash
curl -X POST http://localhost:8000/check-layer \
  -H "Content-Type: application/json" \
  -d '{"x": 100, "y": 0, "z": -3}'
```

**Profil:**
```bash
curl "http://localhost:8000/profil?x=100&y=0"
```

**Querschnitt:**
```bash
curl "http://localhost:8000/querschnitt?x=100"
```

**Messpunkte (gefiltert):**
```bash
curl "http://localhost:8000/messpunkte?grenze=F&x_min=50&x_max=150"
```

### Python (requests)

```python
import requests

BASE = "http://localhost:8000"

# Modellmetadaten laden
meta = requests.get(f"{BASE}/meta").json()
print(meta["grenzen"])  # ["TOP", "F", "AC2", ...]

# Check-Layer
result = requests.post(f"{BASE}/check-layer", 
  json={"x": 100, "y": 0, "z": -3}
).json()
print(result["layer"])  # "AC2"

# Profil
profil = requests.get(f"{BASE}/profil", params={"x": 100, "y": 0}).json()
for g in profil["grenzen"]:
    print(f"{g['grenze']}: {g['z']}m, Dicke: {g['dicke']}m")
```

### TypeScript (Frontend)

```typescript
import { getModelBounds, checkLayer, getProfil } from './lib/api';

// Modellmetadaten
const bounds = await getModelBounds();
console.log(bounds.grenzen);  // ["TOP", "F", "AC2", ...]

// Check-Layer
const result = await checkLayer(100, 0, -3);
console.log(result.layer);  // "AC2"

// Profil
const profil = await getProfil(100, 0);
profil.grenzen.forEach(g => {
  console.log(`${g.grenze}: ${g.z}m`);
});
```

---

## Performance-Tipps

- **/meta:** Einmalig laden, dann cachen (Frontend Hook macht das)
- **/check-layer:** Schnell, keine Filterung nötig
- **/messpunkte:** Mit Filtern (x_min/max, z_min/max) für große Datenmengen
- **/oberflaeche:** Auflösung gering halten (default 30 ist meist ok)

---

## Versionshistorie

- **Phase 8** (aktuell)
  - **Datensatz-Switcher neu:**
    - `GET /status` — Aktuelle Dateiladestate
    - `POST /upload` — Datei hochladen + wechseln
  - `/meta` Endpoint (Phase 8)
  - `GridConfig` als Basis für Dynamik
  - Beliebige Grenzen/Gitter unterstützt

- **Phase 2+**
  - Alle bisherigen Endpoints

---

**Dokumentation Version**: Phase 8 + Datensatz-Switcher  
**Zuletzt aktualisiert**: 2026-11-28
