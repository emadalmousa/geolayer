import type {
  LayerResponse,
  MesspunkteResponse,
  OberflaeceData,
  QuerschnittResponse,
  ProfilResponse,
  SchichtenResponse,
  ModelBounds,
} from "../types";

export const API_BASE = "http://localhost:8000";

export async function getModelBounds(): Promise<ModelBounds> {
  const res = await fetch(`${API_BASE}/meta`);
  if (!res.ok) throw new Error("Fehler bei /meta");
  return res.json();
}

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

export async function getProfil(x: number, y: number): Promise<ProfilResponse> {
  const res = await fetch(`${API_BASE}/profil?x=${x}&y=${y}`);
  if (!res.ok) throw new Error("Fehler bei /profil");
  return res.json();
}

export async function getQuerschnitt(x: number): Promise<QuerschnittResponse> {
  const res = await fetch(`${API_BASE}/querschnitt?x=${x}`);
  if (!res.ok) throw new Error("Fehler bei /querschnitt");
  return res.json();
}

export interface FilterParams {
  grenze?: string;
  x_min?: number;
  x_max?: number;
  z_min?: number;
  z_max?: number;
}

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

export async function getOberflaeche(
  grenze: string,
  aufloesung = 25
): Promise<OberflaeceData> {
  const res = await fetch(
    `${API_BASE}/oberflaeche?grenze=${grenze}&aufloesung=${aufloesung}`
  );
  if (!res.ok) throw new Error(`Fehler bei /oberflaeche (${grenze})`);
  return res.json();
}

export async function getSchichten(): Promise<SchichtenResponse> {
  const res = await fetch(`${API_BASE}/schichten`);
  if (!res.ok) throw new Error("Fehler bei /schichten");
  return res.json();
}

export async function resetDataset(): Promise<void> {
  await fetch(`${API_BASE}/reset`, { method: "POST" });
}
