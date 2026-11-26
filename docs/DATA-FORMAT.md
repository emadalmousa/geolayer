# Datenformat-Spezifikation

Detaillierte Beschreibung des Eingabedatenformats für Geolayer.

## Überblick

Geolayer erwartet eine Textdatei mit Schichtdaten im folgenden Format:

```
section x     y      z_abs    z_rel   layer
0       0     -66    5.5      -1.0    TOP
0       0     -66    4.2      -2.3    F
0       0     -66    2.8      -3.7    AC2
```

## Spalten

Exakt 6 Spalten, Leerzeichen- oder Tab-getrennt:

| Spalte | Name | Datentyp | Beschreibung |
|--------|------|----------|-------------|
| 1 | `section` | Int | Messpunkte-Gruppen-ID (z.B. alle Punkte mit section=0 gehören zusammen) |
| 2 | `x` | Float | x-Koordinate in Metern (m) |
| 3 | `y` | Float | y-Koordinate in Metern (m) |
| 4 | `z_abs` | Float | Absolute Höhe in Metern (m), oft über Meeresspiegel |
| 5 | `z_rel` | Float | Relative Höhe in Metern (m), oft relativ zu TOP oder Oberfläche |
| 6 | `layer` | String | Grenzen-Name / Schicht-Name (z.B. "TOP", "F", "AC2") |

## Anforderungen

### Format-Anforderungen

- **Trennung**: Leerzeichen oder Tab zwischen Spalten
- **Kommentare**: Zeilen die mit `#` beginnen werden ignoriert
- **Leere Zeilen**: Werden ignoriert
- **Header**: Erste Zeile sollte Spalten-Namen enthalten oder mit `#` beginnen (wird ignoriert)
- **Kodierung**: UTF-8
- **Zeilenumbruch**: Unix (`\n`) oder Windows (`\r\n`)

### Daten-Anforderungen

- **Eindeutigkeit**: Jede Kombination `(x, y, layer)` sollte eindeutig sein (nicht doppelt)
- **Grenzen**: Mindestens 2 Grenzen nötig (normalerweise 4-10)
- **Punkte pro Grenze**: Alle Grenzen sollten gleich viele Punkte haben
- **Koordinaten**: x und y sollten sortiert sein (optimal aber nicht erforderlich)
- **z-Werte**: Grenzen sollten räumlich sortiert sein (TOP oben, DC unten)

## Beispiel-Datei

### Minimal (3 Grenzen, 2×2 Gitter)

```
# Minimal-Beispiel: 3 Grenzen, 4 Punkte
section x    y     z_abs   z_rel   layer
0       0    0     10.0    0.0     TOP
0       0    0     8.5     -1.5    LAYER_A
0       0    0     5.2     -4.8    LAYER_B
1       10   0     9.8     -0.2    TOP
1       10   0     8.3     -1.7    LAYER_A
1       10   0     5.0     -5.0    LAYER_B
2       0    10    10.2    0.2     TOP
2       0    10    8.7     -1.5    LAYER_A
2       0    10    5.4     -4.8    LAYER_B
3       10   10    10.0    0.0     TOP
3       10   10    8.5     -1.5    LAYER_A
3       10   10    5.2     -4.8    LAYER_B
```

**Analyse:**
- 3 Grenzen: TOP, LAYER_A, LAYER_B
- 4 Gitter-Punkte: (0,0), (10,0), (0,10), (10,10)
- 12 Datenpunkte gesamt (3 Grenzen × 4 Punkte)

### Standard (6 Grenzen, 21×3 Gitter)

```
# Standard Geolayer Format
# 6 Grenzen: TOP, F, AC2, AS1, AS2, DC
# 21 x-Werte: 0, 10, 20, ..., 200
# 3 y-Werte: -66, 0, 66
# 63 Punkte pro Grenze, 378 Punkte gesamt

section x     y     z_abs    z_rel   layer
0       0     -66   5.5      -1.0    TOP
0       0     -66   4.2      -2.3    F
0       0     -66   2.8      -3.7    AC2
0       0     -66   1.4      -5.1    AS1
0       0     -66   -8.5     -15.0   AS2
0       0     -66   -25.3    -31.8   DC
1       0     0     5.8      -0.7    TOP
1       0     0     4.5      -2.0    F
...
```

## Automatische Erkennung (Phase 8 — Dynamisches System)

Das Backend erkennt automatisch:

### 1. Grenzen-Namen

```python
# Alle eindeutigen `layer` Werte werden als Grenzen behandelt
# Sortierung: nach Durchschnitts-z-Wert (höchster = TOP)
grenzen = ["TOP", "F", "AC2", "AS1", "AS2", "DC"]
```

### 2. Gitter-Punkte

```python
# Alle eindeutigen (x, y) Kombinationen
x_vals = [0, 10, 20, ..., 200]  # sortiert
y_vals = [-66, 0, 66]            # sortiert
```

### 3. z-Bereiche

```python
z_min = min(alle z_abs Werte)     # z.B. -45.3
z_max = max(alle z_abs Werte)     # z.B. 5.8
```

### 4. Schicht-Grenzen

```python
# Automatisch aus consecutiven Grenzen abgeleitet
schicht_grenzen = {
    "F": ("TOP", "F"),
    "AC2": ("F", "AC2"),
    "AS1": ("AC2", "AS1"),
    "AS2": ("AS1", "AS2"),
    "DC": ("AS2", "DC"),
}
```

## Variationen und Besonderheiten

### Verschiedene Trennzeichen

Diese Formate werden alle akzeptiert:

**Tab-getrennt:**
```
section	x	y	z_abs	z_rel	layer
0	0	-66	5.5	-1.0	TOP
```

**Mehrere Leerzeichen:**
```
section   x     y      z_abs    z_rel   layer
0         0     -66    5.5      -1.0    TOP
```

**Gemischt (Tabs + Leerzeichen):**
```
section	x     y	z_abs    z_rel	layer
```

### Kommentare und Metadaten

```
# Projekt: Bodenschichten-Analyse
# Datum: 2026-11-20
# Region: XYZ
# Einheit: Meter (m)

section x     y      z_abs    z_rel   layer
```

Die Kommentarzeilen werden ignoriert.

### Verschiedene Grenzen-Namen

Grenzen-Namen können beliebig sein — nicht nur "TOP", "F", etc.:

```
section x    y     z_abs   z_rel   layer
0       0    0     10.0    0.0     OBERFLÄCHE
0       0    0     8.5     -1.5    SCHICHT_A
0       0    0     5.2     -4.8    TONSTEIN
0       0    0     2.0     -8.0    SCHICHT_B
```

Backend erkennt automatisch 4 Grenzen mit dynamischen Namen.

### Negative und Dezimal-Koordinaten

```
section x       y        z_abs     z_rel     layer
0       -50.5   -66.3    5.5       -1.0      TOP
0       -50.5   -66.3    4.2       -2.3      F
1       0.0     0.0      5.8       -0.7      TOP
1       0.0     0.0      4.5       -2.0      F
```

Alle Koordinaten werden als Float gelesen.

## Häufige Fehler

### Fehler 1: Falsche Spaltenzahl

```
❌ FALSCH (nur 5 Spalten):
section x     y      z_abs    z_rel
0       0     -66    5.5      -1.0

✓ RICHTIG (6 Spalten):
section x     y      z_abs    z_rel    layer
0       0     -66    5.5      -1.0     TOP
```

**Fix**: Stellen Sie sicher, dass alle Zeilen exakt 6 Spalten haben.

### Fehler 2: Strings in Zahlenfeldern

```
❌ FALSCH (x/y/z sollten Zahlen sein):
section x      y       z_abs    z_rel   layer
0       abc    -66     5.5      -1.0    TOP

✓ RICHTIG:
section x      y       z_abs    z_rel   layer
0       0      -66     5.5      -1.0    TOP
```

**Fix**: Prüfen Sie dass x, y, z_abs, z_rel numerisch sind.

### Fehler 3: Fehlende section-Spalte

```
❌ FALSCH (section-Spalte fehlt):
x      y      z_abs    z_rel   layer
0      -66    5.5      -1.0    TOP

✓ RICHTIG (section-Spalte vorhanden):
section x      y      z_abs    z_rel   layer
0       0      -66    5.5      -1.0    TOP
```

**Fix**: Erste Spalte muss immer `section` sein.

### Fehler 4: Inkonsistente Grenzen

```
❌ FALSCH (section 0 hat 3 Grenzen, section 1 hat 2):
section x      y       z_abs    z_rel   layer
0       0      0       10.0     0.0     TOP
0       0      0       8.5      -1.5    LAYER_A
0       0      0       5.2      -4.8    LAYER_B
1       10     0       9.8      -0.2    TOP
1       10     0       8.3      -1.7    LAYER_A
# ← LAYER_B fehlt!

✓ RICHTIG (alle sections haben 3 Grenzen):
section x      y       z_abs    z_rel   layer
0       0      0       10.0     0.0     TOP
0       0      0       8.5      -1.5    LAYER_A
0       0      0       5.2      -4.8    LAYER_B
1       10     0       9.8      -0.2    TOP
1       10     0       8.3      -1.7    LAYER_A
1       10     0       5.0      -5.0    LAYER_B
```

**Fix**: Alle Gitter-Punkte müssen alle Grenzen haben.

## Validierung

Nutzen Sie die Backend-Funktion `validiere_daten(data, config)`:

```python
from check_layer import lese_daten, validiere_daten

data, config = lese_daten("meine_daten.txt")
if validiere_daten(data, config):
    print("Datei ist gültig!")
else:
    print("Fehler in Datei gefunden")
```

Die Funktion prüft:
- Alle Grenzen vorhanden?
- Je Grenze gleich viele Punkte?
- z-Werte in korrekter Reihenfolge? (TOP > F > AC2 > ... > DC)

## Performance-Tipps

- **Große Dateien**: Mit Millionen von Punkten wird's langsam. Optimalen Gleitpunkt für Ihren Anwendungsfall wählen.
- **Sortierung**: x- und y-Werte sollten sortiert sein (optional aber empfohlen).
- **Duplikate**: Vermeiden Sie doppelte (x, y, layer) Einträge.

## Datei-Größen Richtlinien

| Umfang | Gitter-Größe | Grenzen | Punkte | Größe | Performance |
|--------|--------------|---------|--------|-------|-------------|
| Sehr klein | 3×2 | 2 | 12 | < 1 KB | Instant |
| Klein | 5×3 | 4 | 60 | < 5 KB | Instant |
| Standard | 21×3 | 6 | 378 | ~20 KB | < 100ms |
| Groß | 50×50 | 10 | 25,000 | ~500 KB | < 1s |
| Sehr groß | 1000×1000 | 10 | 10,000,000 | ~500 MB | > 10s |

## Umwandlung von anderen Formaten

### Von CSV

```bash
# Wenn Sie eine CSV haben:
cat daten.csv | sed 's/,/\t/g' > daten.txt
```

### Von Excel

1. In Excel öffnen
2. Exportieren als "Text (Tab-getrennt)" (.txt)
3. Öffnen Sie die `.txt`-Datei in einem Editor
4. Stellen Sie sicher: exakt 6 Spalten + Header

### Von HDF5 oder Binär

Schreiben Sie ein Script zum Konvertieren:

```python
import h5py

with h5py.File("daten.h5", "r") as f:
    x = f["x"][:]
    y = f["y"][:]
    z = f["z"][:]
    
with open("daten.txt", "w") as out:
    out.write("section\tx\ty\tz_abs\tz_rel\tlayer\n")
    section = 0
    for i in range(len(x)):
        out.write(f"{section}\t{x[i]}\t{y[i]}\t{z[i]}\t0\tLAYER\n")
```

## Maximale Grenzen

Das System hat keine harten Limits, aber praktische Grenzen:

- **Max x-Werte**: ~10,000 (Speicher/Performance)
- **Max y-Werte**: ~10,000
- **Max Grenzen**: unbegrenzt
- **Max Punkte**: ~10 Millionen (abhängig von RAM)

## Datei-Speicherort

Standard-Datei: `/home/emad-almousa/src/uni/geolayer/layer boundaries.txt`

Andere Dateien können über ENV-Variable geladen werden:

```bash
export LAYER_DATA_FILE=/pfad/zur/daten.txt
python main.py
```

## Tool zum Generieren von Test-Daten

```python
# test_data_generator.py
import math

def generate_grid(x_range, y_range, num_layers):
    with open("test_data.txt", "w") as f:
        f.write("section\tx\ty\tz_abs\tz_rel\tlayer\n")
        section = 0
        for x in x_range:
            for y in y_range:
                for layer_id in range(num_layers):
                    z = 10.0 - (layer_id * 2) - 0.1*x
                    f.write(f"{section}\t{x}\t{y}\t{z}\t0\tLAYER_{layer_id}\n")
                section += 1

# Beispiel: Gitter 0-100 (10er Schritte), y -50-50 (50er Schritte), 4 Grenzen
generate_grid(range(0, 101, 10), range(-50, 51, 50), 4)
```

---

**Dokumentation Version**: Phase 8  
**Zuletzt aktualisiert**: 2026-11-20
