import os
import numpy as np
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional

from check_layer import (
    lese_daten, hoehe, CheckLayer,
    liste_schichten, filter_querschnitt, zeige_profil,
    GRENZEN,
)

BOUNDARIES = GRENZEN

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

DATA_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "layer boundaries.txt")
_layer_data: dict = {}


@app.on_event("startup")
async def startup():
    global _layer_data
    try:
        _layer_data = lese_daten(DATA_FILE)
    except Exception as e:
        import logging
        logging.error(f"Fehler beim Laden der Schichtdaten: {e}")
        raise


# ---------------------------------------------------------------------------
# Pydantic models
# ---------------------------------------------------------------------------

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
    schicht_darunter: Optional[str] = None
    dicke: Optional[float] = None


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


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/")
def root():
    return {"status": "ok", "message": "CheckLayer API läuft"}


@app.post("/check-layer", response_model=LayerResponse)
def check_layer(req: GausspunktRequest):
    try:
        layer = CheckLayer(req.x, req.y, req.z)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))

    z_boundaries = {g: hoehe(_layer_data, g, req.x, req.y) for g in BOUNDARIES}
    return LayerResponse(
        layer=layer,
        z_boundaries=z_boundaries,
        message=f"Gauß-Punkt liegt in Schicht {layer}",
    )


@app.get("/profil")
def profil(x: float = Query(...), y: float = Query(...)):
    grenzen = zeige_profil(_layer_data, x, y)
    return {"x": x, "y": y, "grenzen": grenzen}


@app.get("/querschnitt")
def querschnitt(x: float = Query(...)):
    punkte = filter_querschnitt(_layer_data, x)
    return {"x": x, "punkte": punkte}


@app.get("/messpunkte")
def messpunkte(
    grenze: Optional[str] = Query(None),
    x_min: Optional[float] = Query(None),
    x_max: Optional[float] = Query(None),
    z_min: Optional[float] = Query(None),
    z_max: Optional[float] = Query(None),
):
    # Validate grenze parameter
    if grenze and grenze not in BOUNDARIES:
        raise HTTPException(status_code=422, detail=f"Unbekannte Grenze: {grenze}")

    # Collect all points
    all_points = []
    grenzen_to_use = [grenze] if grenze else BOUNDARIES
    for g in grenzen_to_use:
        if g not in _layer_data:
            continue
        for (xi, yi), zi in _layer_data[g].items():
            all_points.append({"grenze": g, "x": xi, "y": yi, "z": zi})

    # Apply filters
    if x_min is not None:
        all_points = [p for p in all_points if p["x"] >= x_min]
    if x_max is not None:
        all_points = [p for p in all_points if p["x"] <= x_max]
    if z_min is not None:
        all_points = [p for p in all_points if p["z"] >= z_min]
    if z_max is not None:
        all_points = [p for p in all_points if p["z"] <= z_max]

    all_points.sort(key=lambda p: (p["grenze"], p["x"], p["y"]))
    return {"count": len(all_points), "punkte": all_points}


@app.get("/oberflaeche", response_model=OberflaeceResponse)
def oberflaeche(grenze: str = Query(...), aufloesung: int = Query(30)):
    if grenze not in BOUNDARIES:
        raise HTTPException(status_code=422, detail=f"Unbekannte Grenze: {grenze}")
    aufloesung = max(5, min(50, aufloesung))

    x_vals = list(np.linspace(0.0, 200.0, aufloesung))
    y_vals = list(np.linspace(-66.0, 66.0, aufloesung))
    z_grid = [
        [hoehe(_layer_data, grenze, x, y) for x in x_vals]
        for y in y_vals
    ]
    return OberflaeceResponse(
        grenze=grenze,
        x_vals=x_vals,
        y_vals=y_vals,
        z_grid=z_grid,
    )


@app.get("/schichten")
def schichten():
    return liste_schichten()
