# Phase 6 — Seite 4: Datentabelle / Explorer

## Ziel
Alle 378 Messpunkte tabellarisch anzeigen mit Filtermöglichkeit nach Grenzfläche,
x-Bereich und z-Bereich. CSV-Export.

## Datei
`frontend/app/explorer/page.tsx` + `frontend/components/DataTable.tsx`

## Seitenaufbau

### Filter-Leiste oben
- **Dropdown** "Grenzfläche": Alle | TOP | F | AC2 | AS1 | AS2 | DC
- **Doppel-Slider** x-Bereich: 0–200 m
- **Doppel-Slider** z-Bereich: –50 bis +5 m
- Button "Filter anwenden"
- Anzeige: "X von 378 Punkten"
- Button "Als CSV exportieren"

### Tabelle (`DataTable.tsx`)
Spalten: Grenze | x [m] | y [m] | z [m]
- Sortierbar nach jeder Spalte (Pfeil-Icon, auf-/absteigend)
- Farbiger Punkt in Spalte "Grenze" entsprechend Schichtfarbe
- Pagination: 20 Zeilen pro Seite, Seiten-Navigation unten
- Zebra-Streifen für bessere Lesbarkeit

### CSV-Export
Client-seitig: gefilterte Daten als Blob herunterladen.
Dateiname: `messpunkte_F_x0-100.csv` (enthält aktive Filter)

## API-Aufruf
`GET /messpunkte?grenze=F&x_min=0&x_max=100&z_min=-5&z_max=2`

## Komplexität: Einfach (Tabelle + Filter + Sortierung)
