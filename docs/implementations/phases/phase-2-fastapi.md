# Phase 2 — FastAPI Backend (`backend/main.py`)

## Ziel
Einfaches FastAPI-Backend (alles in einer Datei) das `check_layer.py` als Service
nach außen exponiert.

## Dateien
```
backend/
├── main.py              ← FastAPI-App
├── check_layer.py       ← Kopie von ../check_layer.py  (symlink oder copy)
└── requirements.txt
```

## `requirements.txt`
```
fastapi
uvicorn[standard]
pydantic
```

## CORS
CORS für `http://localhost:3000` erlauben (Next.js dev server):
```python
from fastapi.middleware.cors import CORSMiddleware
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:3000"],
                   allow_methods=["*"], allow_headers=["*"])
```

## Pydantic-Modelle

```python
class GausspunktRequest(BaseModel):
    x: float
    y: float
    z: float

class LayerResponse(BaseModel):
    layer: str
    z_boundaries: dict[str, float]
    message: str

class ProfilEintrag(BaseModel):
    grenze: str
    z: float
    schicht_darunter: str | None
    dicke: float | None

class MesspunktResponse(BaseModel):
    grenze: str
    x: float
    y: float
    z: float

class OberflaeceResponse(BaseModel):
    grenze: str
    x_vals: list[float]
    y_vals: list[float]
    z_grid: list[list[float]]
```

## Endpoints

### `GET /`
```python
return {"status": "ok", "message": "CheckLayer API läuft"}
```

### `POST /check-layer`
- Request: GausspunktRequest
- Logik:
  1. `layer = CheckLayer(req.x, req.y, req.z)`
  2. `z_boundaries = {g: hoehe(_layer_data, g, req.x, req.y) for g in GRENZEN}`
  3. Rückgabe: LayerResponse
- Bei ValueError: HTTP 422 mit Fehlermeldung

### `GET /profil`
- Query-Parameter: `x: float`, `y: float`
- Logik: `zeige_profil(_layer_data, x, y)` aufrufen
- Rückgabe: `{"x": x, "y": y, "grenzen": [...]}`

### `GET /querschnitt`
- Query-Parameter: `x: float`
- Logik: `filter_querschnitt(_layer_data, x)` aufrufen
- Rückgabe: `{"x": x, "punkte": [...]}`

### `GET /messpunkte`
- Query-Parameter (alle optional):
  - `grenze: str | None`
  - `x_min: float | None`, `x_max: float | None`
  - `z_min: float | None`, `z_max: float | None`
- Logik:
  1. Alle Punkte aus `_layer_data` sammeln
  2. Filter anwenden
  3. Rückgabe: `{"count": n, "punkte": [...]}`

### `GET /oberflaeche`
- Query-Parameter: `grenze: str`, `aufloesung: int = 30`
- Logik:
  1. x-Werte: `np.linspace(0, 200, aufloesung)`
  2. y-Werte: `np.linspace(-66, 66, aufloesung)`
  3. z_grid: für jedes (x, y) `hoehe()` aufrufen
  4. Rückgabe: OberflaeceResponse
- numpy importieren für linspace

### `GET /schichten`
- Logik: `liste_schichten()` aufrufen
- Rückgabe: `{"grenzen": [...], "schichten": [...], "farben": {...}}`

## Startup-Event
```python
@app.on_event("startup")
async def startup():
    global _layer_data
    _layer_data = lese_daten(DATA_FILE)
```
DATA_FILE = `../layer boundaries.txt` (relativ zu backend/)

## Komplexität: Einfach
