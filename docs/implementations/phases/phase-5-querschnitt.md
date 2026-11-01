# Phase 5 — Seite 3: Querschnitt-Ansicht

## Ziel
2D-Diagramm das bei einem gewählten x-Wert alle Schichtgrenzen als Linien
und die Schichtflächen farbig gefüllt zeigt.

## Datei
`frontend/app/querschnitt/page.tsx` + `frontend/components/CrossSection.tsx`

## Seitenaufbau

### Eingabe oben
- Slider für x-Wert: 0–200 m (Schritte: 10 m, Snap auf Messwerte)
- Aktueller Wert anzeigen: "Querschnitt PL-7 (x = 60 m)"
- Dropdown zusätzlich (PL-1 bis PL-21)

### Diagramm (`CrossSection.tsx`)
Recharts `ComposedChart`:
- **X-Achse:** y-Koordinate (–66 bis +66 m), Label "y [m]"
- **Y-Achse:** z-Koordinate (+5 bis –50 m, invertiert), Label "z [m]"
- **Linien:** 6 `Line`-Komponenten, eine pro Grenzfläche, farbig kodiert
  - Die Linie verbindet die 3 Messpunkte bei y = –66, 0, +66
- **Füllung** zwischen benachbarten Linien (Area):
  - Zwischen TOP und F: Farbe F (#8B4513)
  - Zwischen F und AC2: Farbe AC2 (#D2691E)
  - usw.
- **Punkte:** Messpunkte als `Dot` markiert
- **Tooltip:** Hover zeigt Grenzname + z-Wert

### Datentabelle unter Diagramm
Kompakte Tabelle der Rohdaten dieses Querschnitts:
```
y [m]  | TOP  |  F   | AC2   | AS1    | AS2    | DC
-66.0  | 2.00 | 0.36 | -3.48 | -15.60 | -33.69 | -45.00
  0.0  | 2.00 | 0.39 | -2.27 | -14.79 | -32.67 | -45.00
 66.0  | 2.00 | 0.56 | -2.28 | -13.40 | -32.89 | -45.00
```

## API-Aufruf
`GET /querschnitt?x=60`

## Komplexität: Mittel (Recharts Area Chart mit mehreren Linien)
