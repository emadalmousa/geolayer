# Phase 7 — Seite 2: 3D-Visualisierung

## Ziel
Interaktiver 3D-Plot aller 6 Schichtgrenzen als Flächen im Browser.
Optional: Gauß-Punkte einblenden.

## Datei
`frontend/app/visualisierung/page.tsx` + `frontend/components/Plot3D.tsx`

## Setup
`react-plotly.js` ist bereits aus Phase 3 installiert.
Wegen SSR-Problemen: dynamischer Import mit `next/dynamic`:
```typescript
const Plot = dynamic(() => import("react-plotly.js"), { ssr: false });
```

## Seitenaufbau

### Steuerung links
- **Checkboxen** welche Grenzflächen angezeigt werden (alle 6, Standard: alle aktiv)
- **Slider** Auflösung: 10–50 Gitterpunkte (Standard: 25)
- **Toggle** "Transparenz" (Opacity 0.3 vs. 0.8)
- **Gauß-Punkte Bereich:**
  - Textarea für manuelle Eingabe von Punkten (x,y,z pro Zeile)
  - Button "Punkte hinzufügen"
  - Punkte erscheinen als Scatter3D-Marker, farbig nach Schicht

### 3D-Plot (`Plot3D.tsx`) mit Plotly.js
- Ein `Surface`-Trace pro aktiver Grenzfläche
  - `x`, `y`, `z` aus API-Response (`/oberflaeche?grenze=F&aufloesung=25`)
  - `colorscale`: einfarbig in Schichtfarbe
  - `opacity`: 0.3 oder 0.8 (je nach Toggle)
  - `showscale: false`
  - `name`: Grenzname (für Legende)
- Optional: `Scatter3d`-Trace für Gauß-Punkte
  - Marker-Farbe je nach `CheckLayer`-Ergebnis
- Achsen-Labels: "x [m]", "y [m]", "z [m]"
- Layout: dunkler Hintergrund, weiße Achsentexte
- `useResizeHandler: true` für responsives Layout

### Datenabruf
Für jede aktive Grenzfläche einen separaten Fetch:
`GET /oberflaeche?grenze=F&aufloesung=25`
Alle 6 Fetches parallel mit `Promise.all`.
Bei Änderung der Auflösung: neu fetchen.

### Gauß-Punkte Analyse
Wenn der User Punkte eingibt:
- Für jeden Punkt: `POST /check-layer`
- Ergebnis-Farbe setzen
- Punkt als Marker im Plot anzeigen
- Tabelle der Ergebnisse unter dem Plot

## Komplexität: Hoch (3D-Rendering, Plotly SSR, parallele Fetches)
