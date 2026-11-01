# Phase 3 — Next.js Setup + Layout + Navigation

## Ziel
Next.js 14 App Router Projekt mit Tailwind aufsetzen, gemeinsames Layout mit
Sidebar-Navigation und Startseite erstellen.

## Setup-Befehl (einmalig, manuell durch User oder Executor)
```bash
cd /home/emad-almousa/src/uni/PROJEKTMASTER
npx create-next-app@latest frontend --typescript --tailwind --app --no-src-dir --import-alias "@/*"
cd frontend
npm install plotly.js react-plotly.js recharts @types/plotly.js
```

## Dateien die erstellt/bearbeitet werden

### `frontend/app/layout.tsx` — Root Layout
- `<html lang="de">`
- Sidebar-Navigation links, Content rechts
- Navigation-Links:
  - `/` → "Startseite"
  - `/check-layer` → "CheckLayer"
  - `/visualisierung` → "3D-Visualisierung"
  - `/querschnitt` → "Querschnitt"
  - `/explorer` → "Datentabelle"
- Schicht-Farben als CSS-Variablen in globals.css:
  ```css
  --color-F:   #8B4513;
  --color-AC2: #D2691E;
  --color-AS1: #DAA520;
  --color-AS2: #6B8E23;
  --color-DC:  #708090;
  ```
- Tailwind für Styling

### `frontend/app/page.tsx` — Startseite
- Überschrift: "Bodenschicht-Analyse für TBM-Simulation"
- Kurzbeschreibung (2-3 Sätze: was ist ein Gauß-Punkt, was macht diese App)
- 4 Kacheln als Links zu den Unterseiten, je mit Icon und kurzer Beschreibung
- Tabelle der 5 Schichten mit Farbe, Name, Tiefenbereich

### `frontend/lib/api.ts` — API-Client
Alle Fetch-Funktionen zentralisiert:
```typescript
const API_BASE = "http://localhost:8000";

export async function checkLayer(x: number, y: number, z: number)
export async function getProfil(x: number, y: number)
export async function getQuerschnitt(x: number)
export async function getMesspunkte(params?: FilterParams)
export async function getOberflaeche(grenze: string, aufloesung?: number)
export async function getSchichten()
```

### `frontend/lib/types.ts` — TypeScript-Typen
```typescript
export type Grenze = "TOP" | "F" | "AC2" | "AS1" | "AS2" | "DC";
export type Schicht = "F" | "AC2" | "AS1" | "AS2" | "DC";

export interface LayerResponse {
  layer: Schicht;
  z_boundaries: Record<Grenze, number>;
  message: string;
}
export interface ProfilEintrag {
  grenze: Grenze;
  z: number;
  schicht_darunter: Schicht | null;
  dicke: number | null;
}
export interface Messpunkt {
  grenze: Grenze;
  x: number;
  y: number;
  z: number;
}
export interface OberflaeceData {
  grenze: Grenze;
  x_vals: number[];
  y_vals: number[];
  z_grid: number[][];
}
```

### `frontend/components/Navigation.tsx`
- Sidebar-Komponente mit aktiver Link-Hervorhebung (`usePathname`)
- Schicht-Farbpunkte in der Navigation

## Komplexität: Einfach (Setup + statische Seite)
