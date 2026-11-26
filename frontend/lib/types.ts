export type Grenze = string;
export type Schicht = string;

export interface LayerResponse {
  layer: string;
  z_boundaries: Record<string, number>;
  message: string;
}

export interface ProfilEintrag {
  grenze: string;
  z: number;
  schicht_darunter: string | null;
  dicke: number | null;
}

export interface Messpunkt {
  grenze: string;
  x: number;
  y: number;
  z: number;
}

export interface MesspunkteResponse {
  count: number;
  punkte: Messpunkt[];
}

export interface OberflaeceData {
  grenze: string;
  x_vals: number[];
  y_vals: number[];
  z_grid: number[][];
}

export interface QuerschnittPunkt {
  y: number;
  [key: string]: number;
}

export interface QuerschnittResponse {
  x: number;
  punkte: QuerschnittPunkt[];
}

export interface ProfilResponse {
  x: number;
  y: number;
  grenzen: ProfilEintrag[];
}

export interface SchichtenResponse {
  grenzen: string[];
  schichten: string[];
  farben: Record<string, string>;
}

// Modellgrenzen und Schichtkonfiguration vom /meta Endpoint
export interface ModelBounds {
  x_min: number;
  x_max: number;
  y_min: number;
  y_max: number;
  z_min: number;
  z_max: number;
  x_vals: number[];
  y_vals: number[];
  grenzen: string[];
  schichten: string[];
  farben: Record<string, string>;
}

// Legacy Fallback-Farben für bekannte Grenzen
export const LAYER_COLORS: Record<string, string> = {
  TOP: "#4682B4",
  F:   "#8B4513",
  AC2: "#D2691E",
  AS1: "#DAA520",
  AS2: "#6B8E23",
  DC:  "#708090",
};

// Leere Defaults — werden zur Laufzeit durch API befüllt
export const GRENZEN_LISTE: string[] = [];
export const SCHICHTEN_LISTE: string[] = [];
