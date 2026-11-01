# Phase 4 — Seite 1: CheckLayer-Formular

## Ziel
Interaktives Formular zur Eingabe eines Gauß-Punktes (x, y, z) mit Ergebnisanzeige:
Schicht-Badge, Grenzflächen-Tabelle, vertikales Bodenprofil.

## Datei
`frontend/app/check-layer/page.tsx` + `frontend/components/LayerResult.tsx`

## Seitenaufbau

### Linke Spalte — Eingabe
- **x-Slider** + Zahleneingabe: 0–200 m (Schritte: 1 m)
- **y-Slider** + Zahleneingabe: –66–66 m (Schritte: 1 m)
- **z-Slider** + Zahleneingabe: –50–5 m (Schritte: 0.1 m)
- Button "Schicht bestimmen" → POST `/check-layer`
- Loading-State während Fetch

### Rechte Spalte — Ergebnis (nur nach Anfrage)

#### 1. Schicht-Badge (`LayerResult.tsx`)
- Großer farbiger Badge: z.B. "AS1" mit Hintergrundfarbe `--color-AS1`
- Darunter: "Gauß-Punkt liegt in Schicht AS1"

#### 2. Grenzflächen-Tabelle
Alle 6 Grenzen mit z-Wert bei (x, y):
```
Grenze | z-Wert [m] | GP darüber?
TOP    |  2.00      | ✓
F      |  0.59      | ✓
AC2    | -2.26      | ✓
AS1    | -13.28     | ✗  ← GP liegt hier drüber → Schicht AS1
AS2    | -31.18     | ✗
DC     | -45.00     | ✗
```

#### 3. Vertikales Bodenprofil
- SVG oder div-basiertes Diagramm (kein Chart-Library nötig)
- Vertikale Achse: z von +3 bis –50 m
- Breite: fix (z.B. 120 px), Höhe proportional
- Farbige Rechtecke für jede Schicht
- Gauß-Punkt als roter Kreis mit gepunkteter Linie
- z-Werte der Grenzen als Labels rechts

## Fehlerbehandlung
- Fehlermeldung wenn GP außerhalb Modellgebiet (400/422)
- Fehlermeldung wenn Backend nicht erreichbar

## Komplexität: Mittel (Formular + Visualisierung)
