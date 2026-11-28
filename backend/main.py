import os
import tempfile
from fastapi import FastAPI, HTTPException, Query, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional

from check_layer import (
    lese_daten, hoehe, CheckLayer,
    liste_schichten,
    GridConfig,
)

# ---------------------------------------------------------------------------
# App setup
# ---------------------------------------------------------------------------

app = FastAPI(title="CheckLayer API", description="Bodenschicht-Analyse für FEM Gauß-Punkte")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_FILE = os.environ.get("LAYER_DATA_FILE")  # nur laden wenn explizit per Env gesetzt
_layer_data: dict = {}
_raw_punkte: list[dict] = []  # vollständige Datenpunkte mit section, z_abs, z_rel
_grid_config: GridConfig | None = None
_loaded_filename: str | None = None


# Lädt beim Serverstart automatisch eine Datei, wenn die Umgebungsvariable gesetzt ist
@app.on_event("startup")
async def startup():
    global _layer_data, _raw_punkte, _grid_config, _loaded_filename
    import logging
    if DATA_FILE and os.path.exists(DATA_FILE):
        try:
            _layer_data, _raw_punkte, _grid_config = lese_daten(DATA_FILE)
            _loaded_filename = os.path.basename(DATA_FILE)
        except Exception as e:
            logging.error(f"Fehler beim Laden der Schichtdaten: {e}")
            raise
    else:
        logging.info("Kein LAYER_DATA_FILE gesetzt — warte auf Upload über /upload.")


# ---------------------------------------------------------------------------
# Pydantic models
# ---------------------------------------------------------------------------

class StatusResponse(BaseModel):
    loaded: bool
    filename: Optional[str]


class GausspunktRequest(BaseModel):
    x: float
    y: float
    z: float


class LayerResponse(BaseModel):
    layer: str
    z_boundaries: dict[str, float]
    message: str


class MesspunktResponse(BaseModel):
    grenze: str
    section: str
    x: float
    y: float
    z_abs: float
    z_rel: float


class ModelBoundsResponse(BaseModel):
    x_min: float
    x_max: float
    y_min: float
    y_max: float
    z_min: float
    z_max: float
    x_vals: list[float]
    y_vals: list[float]
    grenzen: list[str]
    schichten: list[str]
    farben: dict[str, str]


# ---------------------------------------------------------------------------
# Helper functions
# ---------------------------------------------------------------------------

# Prüft ob Daten geladen sind und bricht mit einem Fehler ab wenn nicht
def _check_ready():
    """Wirft HTTP 503 wenn die Schichtdaten noch nicht geladen wurden."""
    if _grid_config is None:
        raise HTTPException(status_code=503, detail="Schichtdaten noch nicht geladen")


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

# Gibt eine kurze Meldung zurück damit man sieht dass die API läuft
@app.get("/")
def root():
    """Gibt den Betriebsstatus der API zurück."""
    return {"status": "ok", "message": "CheckLayer API läuft"}


# Teilt dem Frontend mit ob eine Datei geladen ist und wie sie heißt
@app.get("/status", response_model=StatusResponse)
def status():
    """Gibt zurück ob Schichtdaten geladen sind und welche Datei aktiv ist."""
    return StatusResponse(loaded=_grid_config is not None, filename=_loaded_filename)


_MAX_UPLOAD_BYTES = 50 * 1024 * 1024  # 50 MB


# Löscht alle geladenen Daten und setzt den Server zurück
@app.post("/reset", response_model=StatusResponse)
def reset():
    """Löscht die aktiven Schichtdaten und setzt den Server in den leeren Zustand zurück."""
    global _layer_data, _raw_punkte, _grid_config, _loaded_filename
    _layer_data = {}
    _raw_punkte = []
    _grid_config = None
    _loaded_filename = None
    return StatusResponse(loaded=False, filename=None)


# Nimmt eine hochgeladene Datei entgegen, liest sie ein und macht sie zur aktiven Datei
@app.post("/upload", response_model=StatusResponse)
async def upload(file: UploadFile = File(...)):
    """Lädt eine neue Schichtdaten-Datei hoch und ersetzt die aktiven Daten."""
    global _layer_data, _raw_punkte, _grid_config, _loaded_filename
    content = await file.read(_MAX_UPLOAD_BYTES + 1)
    if len(content) > _MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Datei zu groß (max. 50 MB)")
    suffix = os.path.splitext(file.filename or "data.txt")[1] or ".txt"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp.write(content)
        tmp_path = tmp.name
    try:
        new_data, new_punkte, new_config = lese_daten(tmp_path)
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Fehler beim Lesen der Datei: {e}")
    finally:
        try:
            os.unlink(tmp_path)
        except OSError:
            pass
    _layer_data = new_data
    _raw_punkte = new_punkte
    _grid_config = new_config
    _loaded_filename = file.filename or "unbekannt"
    return StatusResponse(loaded=True, filename=_loaded_filename)


# Bestimmt zu welcher Bodenschicht ein Gauß-Punkt mit den Koordinaten x, y, z gehört
@app.post("/check-layer", response_model=LayerResponse)
def check_layer(req: GausspunktRequest):
    """Bestimmt die Bodenschicht eines Gauß-Punktes und gibt alle Grenzwerte zurück."""
    _check_ready()
    try:
        layer = CheckLayer(req.x, req.y, req.z, _layer_data, _grid_config)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))

    z_boundaries = {g: hoehe(_layer_data, g, req.x, req.y, _grid_config) for g in _grid_config.grenzen}
    return LayerResponse(
        layer=layer,
        z_boundaries=z_boundaries,
        message=f"Gauß-Punkt liegt in Schicht {layer}",
    )


# Liefert alle Messpunkte zurück, optional gefiltert nach Grenze und Koordinatenbereich
@app.get("/messpunkte")
def messpunkte(
    grenze: Optional[str] = Query(None),
    x_min: Optional[float] = Query(None),
    x_max: Optional[float] = Query(None),
    z_min: Optional[float] = Query(None),
    z_max: Optional[float] = Query(None),
):
    """Gibt gefilterte Messpunkte aus allen oder einer bestimmten Grenze zurück."""
    _check_ready()
    if grenze and grenze not in _grid_config.grenzen:
        raise HTTPException(status_code=422, detail=f"Unbekannte Grenze: {grenze}")

    # Aus der vollständigen Punktliste filtern (enthält section, z_abs, z_rel)
    all_points = [p for p in _raw_punkte if not grenze or p["grenze"] == grenze]

    if x_min is not None:
        all_points = [p for p in all_points if p["x"] >= x_min]
    if x_max is not None:
        all_points = [p for p in all_points if p["x"] <= x_max]
    if z_min is not None:
        all_points = [p for p in all_points if p["z_abs"] >= z_min]
    if z_max is not None:
        all_points = [p for p in all_points if p["z_abs"] <= z_max]

    all_points.sort(key=lambda p: (p["grenze"], p["x"], p["y"]))
    return {"count": len(all_points), "punkte": all_points}


# Gibt alle Modellinformationen zurück die das Frontend zum Anzeigen und Filtern braucht
@app.get("/meta", response_model=ModelBoundsResponse)
def meta():
    """Gibt die Modellgrenzen, Gitterdaten und Schichtkonfiguration zurück."""
    _check_ready()
    sl = liste_schichten(_grid_config)
    return ModelBoundsResponse(
        x_min=_grid_config.x_min,
        x_max=_grid_config.x_max,
        y_min=_grid_config.y_min,
        y_max=_grid_config.y_max,
        z_min=_grid_config.z_min,
        z_max=_grid_config.z_max,
        x_vals=_grid_config.x_vals,
        y_vals=_grid_config.y_vals,
        grenzen=sl["grenzen"],
        schichten=sl["schichten"],
        farben=sl["farben"],
    )
