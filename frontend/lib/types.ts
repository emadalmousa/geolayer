export type Grenze = string;
export type Schicht = string;

// Antwort des Servers wenn eine Bodenschicht für einen Gauß-Punkt bestimmt wurde
export interface LayerResponse {
  layer: string;
  z_boundaries: Record<string, number>;
  message: string;
}

// Ein einzelner Messpunkt mit Schichtname, Querschnitt und seinen Koordinaten
export interface Messpunkt {
  grenze: string;
  section: string;
  x: number;
  y: number;
  z_abs: number;
  z_rel: number;
}

// Serverantwort mit der Gesamtzahl und der Liste aller Messpunkte
export interface MesspunkteResponse {
  count: number;
  punkte: Messpunkt[];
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
