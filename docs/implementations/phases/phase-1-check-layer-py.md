# Phase 1 — Python Kern-Logik (`check_layer.py`)

## Ziel
Standalone Python-Modul mit aller Kern-Logik für Schichtzuordnung via bilinearer Interpolation.
Kein KratosMultiphysics, keine Web-Abhängigkeiten.

## Datei
`check_layer.py` im Projektroot `/home/emad-almousa/src/uni/PROJEKTMASTER/`

Eine vorhandene Vorab-Version existiert bereits unter demselben Pfad — sie muss vollständig
überarbeitet und mit allen unten genannten Funktionen ausgestattet werden.

## Eingabedaten
`layer boundaries.txt` — Spalten: `section  x  y  z_abs  z_rel  layer`
- 6 Grenzen: TOP, F, AC2, AS1, AS2, DC
- 21 x-Werte: 0, 10, ..., 200 m
- 3 y-Werte: -66, 0, 66 m
- 63 Punkte pro Grenze

## Funktionen

### `lese_daten(filepath: str) -> dict`
- Zeilenweise parsen, `#`-Zeilen überspringen
- Rückgabe: `data[grenze_name][(x, y)] = z_abs`

### `exportiere_sortiert(data: dict, ausgabe_ordner: str) -> None`
- Eine `.txt`-Datei pro Grenzfläche (z.B. `schicht_F.txt`)
- Format pro Zeile: `x  y  z`
- Sortierung: erst x, dann y

### `validiere_daten(data: dict) -> bool`
- Alle 6 Grenzen vorhanden?
- Je Grenze genau 63 Punkte?
- z_TOP > z_F > z_AC2 > z_AS1 > z_AS2 > z_DC für alle Messpunkte?
- Druckt Fehler, gibt True/False zurück

### `finde_interval(x: float, y: float) -> tuple`
- i = int(x / 10), geclippt auf [0, 19]
- j = 0 wenn y < 0, sonst 1
- x_i = i*10, x_i1 = (i+1)*10
- y_j = -66 wenn j==0 sonst 0, y_j1 = 0 wenn j==0 sonst 66
- Rückgabe: (i, j, x_i, x_i1, y_j, y_j1)

### `zellen_koeffizienten(data: dict, grenze: str, i: int, j: int) -> tuple`
- z00 = data[grenze][(x_i, y_j)]
- z10 = data[grenze][(x_i1, y_j)]
- z01 = data[grenze][(x_i, y_j1)]
- z11 = data[grenze][(x_i1, y_j1)]
- a=z00, b=z10-z00, c=z01-z00, d=z11-z10-z01+z00
- Rückgabe: (a, b, c, d)

### `hoehe(data: dict, grenze: str, x: float, y: float) -> float`
- x klemmen: max(0, min(200, x)), y klemmen: max(-66, min(66, y))
- finde_interval() + zellen_koeffizienten() aufrufen
- t = (x-x_i)/(x_i1-x_i), u = (y-y_j)/(y_j1-y_j)
- Rückgabe: a + b*t + c*u + d*t*u

### Hilfsfunktionen für Listen & Filtern

#### `liste_schichten() -> dict`
- Rückgabe: `{"grenzen": [...], "schichten": [...], "farben": {...}}`
- Farben: F="#8B4513", AC2="#D2691E", AS1="#DAA520", AS2="#6B8E23", DC="#708090"

#### `liste_punkte(data: dict, grenze: str) -> list`
- Alle (x, y, z)-Punkte einer Grenzfläche, sortiert nach (x, y)
- Rückgabe: `[{"x": ..., "y": ..., "z": ...}, ...]`

#### `filter_querschnitt(data: dict, x_wert: float) -> list`
- Für jeden y-Wert (-66, 0, 66) alle Grenzen ausgeben
- Rückgabe: `[{"y": ..., "TOP": ..., "F": ..., ...}, ...]`

#### `filter_tiefe(data: dict, z_min: float, z_max: float) -> list`
- Alle Punkte über alle Grenzen, wo z_min <= z <= z_max
- Rückgabe: `[{"grenze": ..., "x": ..., "y": ..., "z": ...}, ...]`

#### `schichtdicke(data: dict, schicht: str, x: float, y: float) -> float`
- Dicke = z_oben - z_unten an (x, y)
- Grenzpaare: F→(TOP,F), AC2→(F,AC2), AS1→(AC2,AS1), AS2→(AS1,AS2), DC→(AS2,DC)

#### `tiefenbereich(data: dict, grenze: str) -> dict`
- Rückgabe: `{"min": ..., "max": ..., "min_pos": (x,y), "max_pos": (x,y)}`

#### `naechster_messpunkt(data: dict, grenze: str, x: float, y: float) -> dict`
- Euklidischen Abstand zu allen 63 Punkten berechnen
- Rückgabe: `{"x": ..., "y": ..., "z": ..., "abstand": ...}`

#### `zeige_profil(data: dict, x: float, y: float) -> list`
- Alle 6 Grenzflächen-z-Werte an (x, y) + Schichtdicken
- Rückgabe: `[{"grenze": ..., "z": ..., "schicht_darunter": ..., "dicke": ...}, ...]`

### `CheckLayer(x_GP: float, y_GP: float, z_GP: float) -> str`
- Modul-globale Variable `_layer_data = None` (Cache)
- Beim ersten Aufruf: `_layer_data = lese_daten(_DATA_FILE)`
- GRENZEN = ["TOP", "F", "AC2", "AS1", "AS2", "DC"]
- Schleife:
  ```
  for i, grenze in enumerate(GRENZEN):
      z_grenze = hoehe(_layer_data, grenze, x_GP, y_GP)
      if z_GP > z_grenze:
          if i == 0: raise ValueError("GP über Modell")
          return GRENZEN[i]
  raise ValueError("GP unter Modell")
  ```
- Rückgabe: Schichtname als str ("F", "AC2", "AS1", "AS2", "DC")

### `test_check_layer() -> bool`
Testfälle:
| x | y | z | erwartet |
|---|---|---|---------|
| 0.0 | 0.0 | 1.00 | "F" |
| 0.0 | 0.0 | -1.50 | "AC2" |
| 0.0 | 0.0 | -5.00 | "AS1" |
| 100.0 | 0.0 | -20.00 | "AS2" |
| 100.0 | 0.0 | -40.00 | "DC" |
| 200.0 | 66.0 | 1.50 | "F" |
| 0.0 | -66.0 | -25.00 | "AS2" |

## `if __name__ == "__main__":`
- `validiere_daten()` aufrufen
- `test_check_layer()` aufrufen
- Beispiel-Profil bei (100, 0) ausgeben

## Komplexität: Hoch (viele Funktionen, Daten-Parsing, Mathematik)
