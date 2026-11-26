import type { Grenze } from "@/lib/types";

// Fallback-Farben für bekannte Grenzen wenn config noch nicht geladen ist
export const FALLBACK_COLORS: Record<string, string> = {
  TOP: "#4682B4",
  F:   "#8B4513",
  AC2: "#D2691E",
  AS1: "#DAA520",
  AS2: "#6B8E23",
  DC:  "#708090",
};

// Liefert die Farbe für eine Grenze: aus config.farben, Fallback, oder HSL-Hash für unbekannte Grenzen.
export function resolveColor(grenze: string, farben?: Record<string, string>): string {
  if (farben && grenze in farben) return farben[grenze];
  if (grenze in FALLBACK_COLORS) return FALLBACK_COLORS[grenze];
  const hash = [...grenze].reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return `hsl(${hash % 360}, 60%, 45%)`;
}

export const GRENZEN: Grenze[] = ["TOP", "F", "AC2", "AS1", "AS2", "DC"];

export const GRENZE_COLORS: Record<Grenze, string> = { ...FALLBACK_COLORS };
