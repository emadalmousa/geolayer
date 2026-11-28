import type {
  LayerResponse,
  MesspunkteResponse,
  ModelBounds,
} from "../types";

export const API_BASE = "http://localhost:8000";

// Holt die Modellgrenzen und Schichtkonfiguration vom Server
export async function getModelBounds(): Promise<ModelBounds> {
  const res = await fetch(`${API_BASE}/meta`);
  if (!res.ok) throw new Error("Fehler bei /meta");
  return res.json();
}

// Schickt einen Gauß-Punkt an den Server und gibt zurück in welcher Bodenschicht er liegt
export async function checkLayer(
  x: number,
  y: number,
  z: number
): Promise<LayerResponse> {
  const res = await fetch(`${API_BASE}/check-layer`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ x, y, z }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail ?? "Fehler bei /check-layer");
  }
  return res.json();
}



// Filterparameter zum Einschränken der Messpunktabfrage nach Grenze und Koordinaten
export interface FilterParams {
  grenze?: string;
  x_min?: number;
  x_max?: number;
  z_min?: number;
  z_max?: number;
}

// Lädt gefilterte Messpunkte vom Server und gibt sie als Liste zurück
export async function getMesspunkte(
  params: FilterParams = {}
): Promise<MesspunkteResponse> {
  const q = new URLSearchParams();
  if (params.grenze) q.set("grenze", params.grenze);
  if (params.x_min !== undefined) q.set("x_min", String(params.x_min));
  if (params.x_max !== undefined) q.set("x_max", String(params.x_max));
  if (params.z_min !== undefined) q.set("z_min", String(params.z_min));
  if (params.z_max !== undefined) q.set("z_max", String(params.z_max));
  const res = await fetch(`${API_BASE}/messpunkte?${q}`);
  if (!res.ok) throw new Error("Fehler bei /messpunkte");
  return res.json();
}



// Löscht den aktiven Datensatz auf dem Server
export async function resetDataset(): Promise<void> {
  await fetch(`${API_BASE}/reset`, { method: "POST" });
}
