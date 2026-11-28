import os
import math
import bisect
from dataclasses import dataclass

_DATA_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "layer boundaries.txt")


@dataclass
class GridConfig:
    """Enthält alle aus der Datei erkannten Gitter- und Schichtinformationen."""
    grenzen: list[str]                              # nach Durchschnitts-z sortiert (höchster = TOP)
    schicht_grenzen: dict[str, tuple[str, str]]     # {schicht: (oben_grenze, unten_grenze)}
    x_vals: list[float]                             # sortierte unique x-Koordinaten
    y_vals: list[float]                             # sortierte unique y-Koordinaten
    x_min: float
    x_max: float
    y_min: float
    y_max: float
    z_min: float
    z_max: float


_layer_data = None
_grid_config: "GridConfig | None" = None


def lese_daten(filepath):
    """Liest Schichtdaten aus der Textdatei und erkennt Gitter und Grenzen automatisch."""
    raw_points: dict[str, dict[tuple[float, float], float]] = {}
    raw_punkte: list[dict] = []  # vollständige Datenpunkte mit section und z_rel
    all_z: list[float] = []

    with open(filepath, "r") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            parts = line.split()
            if len(parts) < 6:
                continue
            try:
                section = parts[0]
                x       = float(parts[1])
                y       = float(parts[2])
                z_abs   = float(parts[3])
                z_rel   = float(parts[4])
                layer   = parts[5]
            except (ValueError, IndexError):
                continue
            raw_points.setdefault(layer, {})[(x, y)] = z_abs
            raw_punkte.append({"grenze": layer, "section": section, "x": x, "y": y, "z_abs": z_abs, "z_rel": z_rel})
            all_z.append(z_abs)

    # x_vals und y_vals aus allen Datenpunkten ableiten
    all_coords: set[tuple[float, float]] = set()
    for pts in raw_points.values():
        all_coords.update(pts.keys())
    x_vals = sorted({xy[0] for xy in all_coords})
    y_vals = sorted({xy[1] for xy in all_coords})

    # Grenzen nach mittlerem z-Wert sortieren (höchster z = TOP)
    def mean_z(layer_name: str) -> float:
        pts = raw_points[layer_name]
        return sum(pts.values()) / len(pts) if pts else 0.0

    grenzen = sorted(raw_points.keys(), key=mean_z, reverse=True)

    # Schicht-Grenzen-Paare aus consecutive Grenzen ableiten
    schicht_grenzen: dict[str, tuple[str, str]] = {}
    for k in range(len(grenzen) - 1):
        oben  = grenzen[k]
        unten = grenzen[k + 1]
        schicht_grenzen[unten] = (oben, unten)

    config = GridConfig(
        grenzen=grenzen,
        schicht_grenzen=schicht_grenzen,
        x_vals=x_vals,
        y_vals=y_vals,
        x_min=x_vals[0] if x_vals else 0.0,
        x_max=x_vals[-1] if x_vals else 0.0,
        y_min=y_vals[0] if y_vals else 0.0,
        y_max=y_vals[-1] if y_vals else 0.0,
        z_min=min(all_z) if all_z else 0.0,
        z_max=max(all_z) if all_z else 0.0,
    )
    return raw_points, raw_punkte, config


def exportiere_sortiert(data, ausgabe_ordner):
    """Schreibt die Schichtdaten sortiert als separate Textdateien in den Ausgabeordner."""
    os.makedirs(ausgabe_ordner, exist_ok=True)
    for grenze, punkte in data.items():
        pfad = os.path.join(ausgabe_ordner, f"schicht_{grenze}.txt")
        with open(pfad, "w") as f:
            for (x, y) in sorted(punkte.keys()):
                f.write(f"{x}  {y}  {punkte[(x, y)]}\n")


def validiere_daten(data, config):
    """Prüft ob alle Grenzen vorhanden sind und die z-Werte die korrekte Reihenfolge einhalten."""
    ok = True

    for g in config.grenzen:
        if g not in data:
            print(f"FEHLER: Grenze '{g}' fehlt.")
            ok = False

    if not ok:
        return False

    expected_count = len(config.x_vals) * len(config.y_vals)
    for g in config.grenzen:
        n = len(data[g])
        if n != expected_count:
            print(f"FEHLER: Grenze '{g}' hat {n} Punkte (erwartet {expected_count}).")
            ok = False

    punkte = set(data[config.grenzen[0]].keys())
    for pt in punkte:
        werte = [data[g].get(pt) for g in config.grenzen]
        if None in werte:
            continue
        for k in range(len(werte) - 1):
            if werte[k] <= werte[k + 1]:
                print(
                    f"FEHLER: Reihenfolge verletzt bei {pt}: "
                    f"{config.grenzen[k]}={werte[k]:.3f} <= {config.grenzen[k+1]}={werte[k+1]:.3f}"
                )
                ok = False

    if ok:
        print("Datenvalidierung: OK")
    return ok


def finde_interval(x, y, config):
    """Bestimmt den Gitterzellenindex und die Koordinatengrenzen für eine Position (x, y)."""
    x = max(config.x_min, min(config.x_max, x))
    y = max(config.y_min, min(config.y_max, y))
    i = bisect.bisect_right(config.x_vals, x) - 1
    i = max(0, min(i, len(config.x_vals) - 2))
    j = bisect.bisect_right(config.y_vals, y) - 1
    j = max(0, min(j, len(config.y_vals) - 2))
    return (i, j, config.x_vals[i], config.x_vals[i + 1], config.y_vals[j], config.y_vals[j + 1])


def zellen_koeffizienten(data, grenze, i, j, config):
    """Berechnet die vier bilinearen Interpolationskoeffizienten (a, b, c, d) für eine Gitterzelle."""
    x_i  = config.x_vals[i]
    x_i1 = config.x_vals[i + 1]
    y_j  = config.y_vals[j]
    y_j1 = config.y_vals[j + 1]
    z00 = data[grenze][(x_i,  y_j )]
    z10 = data[grenze][(x_i1, y_j )]
    z01 = data[grenze][(x_i,  y_j1)]
    z11 = data[grenze][(x_i1, y_j1)]
    a = z00
    b = z10 - z00
    c = z01 - z00
    d = z11 - z10 - z01 + z00
    return (a, b, c, d)


def hoehe(data, grenze, x, y, config):
    """Berechnet die interpolierte Höhe einer Schichtgrenze an der Position (x, y)."""
    x = max(config.x_min, min(config.x_max, x))
    y = max(config.y_min, min(config.y_max, y))
    i, j, x_i, x_i1, y_j, y_j1 = finde_interval(x, y, config)
    a, b, c, d = zellen_koeffizienten(data, grenze, i, j, config)
    t = (x - x_i)  / (x_i1 - x_i)
    u = (y - y_j)  / (y_j1 - y_j)
    return a + b * t + c * u + d * t * u


_KNOWN_COLORS = {
    "TOP": "#4682B4",
    "F":   "#8B4513",
    "AC2": "#D2691E",
    "AS1": "#DAA520",
    "AS2": "#6B8E23",
    "DC":  "#708090",
}


def _berechne_farben(grenzen):
    """Gibt Farben für Grenzen zurück: bekannte Grenzen aus Palette, unbekannte per HSL-Farbkreis."""
    n = len(grenzen)
    result = {}
    for idx, g in enumerate(grenzen):
        if g in _KNOWN_COLORS:
            result[g] = _KNOWN_COLORS[g]
        else:
            hue = int(360 * idx / n)
            result[g] = f"hsl({hue},60%,45%)"
    return result


def liste_schichten(config):
    """Gibt die Liste aller Schichten mit ihren Namen und Farbcodes zurück."""
    schichten = config.grenzen[1:]
    farben = _berechne_farben(config.grenzen)
    return {
        "grenzen": config.grenzen,
        "schichten": schichten,
        "farben": farben,
    }


def liste_punkte(data, grenze):
    """Gibt alle Messpunkte einer Grenze als sortierte Liste mit x, y, z zurück."""
    punkte = data[grenze]
    return [
        {"x": x, "y": y, "z": punkte[(x, y)]}
        for (x, y) in sorted(punkte.keys())
    ]


def filter_querschnitt(data, x_wert, config):
    """Berechnet die Schichthöhen aller Grenzen für einen vertikalen Querschnitt bei einem x-Wert."""
    ergebnis = []
    for y in config.y_vals:
        eintrag = {"y": y}
        for g in config.grenzen:
            eintrag[g] = hoehe(data, g, x_wert, y, config)
        ergebnis.append(eintrag)
    return ergebnis


def filter_tiefe(data, z_min, z_max, config):
    """Filtert alle Messpunkte aller Grenzen nach einem angegebenen Tiefenbereich."""
    ergebnis = []
    for g in config.grenzen:
        for (x, y), z in data[g].items():
            if z_min <= z <= z_max:
                ergebnis.append({"grenze": g, "x": x, "y": y, "z": z})
    return ergebnis


def schichtdicke(data, schicht, x, y, config):
    """Berechnet die Dicke einer Schicht als Differenz der oberen und unteren Grenze an Position (x, y)."""
    oben_name, unten_name = config.schicht_grenzen[schicht]
    return hoehe(data, oben_name, x, y, config) - hoehe(data, unten_name, x, y, config)


def tiefenbereich(data, grenze):
    """Findet den minimalen und maximalen z-Wert einer Schichtgrenze mit den zugehörigen Positionen."""
    punkte = data[grenze]
    min_z = None
    max_z = None
    min_pos = None
    max_pos = None
    for (x, y), z in punkte.items():
        if min_z is None or z < min_z:
            min_z = z
            min_pos = (x, y)
        if max_z is None or z > max_z:
            max_z = z
            max_pos = (x, y)
    return {"min": min_z, "max": max_z, "min_pos": min_pos, "max_pos": max_pos}


def naechster_messpunkt(data, grenze, x, y):
    """Findet den räumlich nächstgelegenen Messpunkt einer Grenze zur angegebenen Position."""
    punkte = data[grenze]
    naechster = None
    min_abstand = None
    for (px, py), z in punkte.items():
        abstand = math.sqrt((px - x) ** 2 + (py - y) ** 2)
        if min_abstand is None or abstand < min_abstand:
            min_abstand = abstand
            naechster = {"x": px, "y": py, "z": z, "abstand": abstand}
    return naechster


def zeige_profil(data, x, y, config):
    """Erstellt das vollständige Bodenprofil mit allen Grenzen, Schichten und Dicken an Position (x, y)."""
    profil = []
    for g in config.grenzen:
        z = hoehe(data, g, x, y, config)
        schicht_darunter = None
        dicke = None
        for s, (oben, unten) in config.schicht_grenzen.items():
            if oben == g:
                schicht_darunter = s
                dicke = schichtdicke(data, s, x, y, config)
                break
        profil.append({
            "grenze": g,
            "z": z,
            "schicht_darunter": schicht_darunter,
            "dicke": dicke,
        })
    return profil


def CheckLayer(x_GP, y_GP, z_GP, data=None, config=None):
    """Bestimmt die Bodenschicht eines Gauß-Punktes und gibt den Schichtnamen zurück."""
    global _layer_data, _grid_config
    if data is None and config is None:
        if _layer_data is None:
            _layer_data, _, _grid_config = lese_daten(_DATA_FILE)
        data = _layer_data
        config = _grid_config

    z_grenze = None
    for i, grenze in enumerate(config.grenzen):
        z_grenze = hoehe(data, grenze, x_GP, y_GP, config)
        if z_GP > z_grenze:
            if i == 0:
                raise ValueError(
                    f"Gauss point ({x_GP}, {y_GP}, {z_GP:.3f}) liegt ueber dem Modell "
                    f"({config.grenzen[0]} z = {z_grenze:.3f} m)"
                )
            return config.grenzen[i]

    raise ValueError(
        f"Gauss point ({x_GP}, {y_GP}, {z_GP:.3f}) liegt unter dem Modell "
        f"({config.grenzen[-1]} z = {z_grenze:.3f} m)"
    )


def test_check_layer():
    """Führt vordefinierte Testfälle für CheckLayer aus und gibt das Ergebnis aus."""
    tests = [
        (  0.0,   0.0,   1.00, "F",   "zwischen TOP und F bei (0,0)"),
        (  0.0,   0.0,  -1.50, "AC2", "zwischen F und AC2 bei (0,0)"),
        (  0.0,   0.0,  -5.00, "AS1", "zwischen AC2 und AS1 bei (0,0)"),
        (100.0,   0.0, -20.00, "AS2", "zwischen AS1 und AS2 bei (100,0)"),
        (100.0,   0.0, -40.00, "DC",  "zwischen AS2 und DC bei (100,0)"),
        (200.0,  66.0,   1.50, "F",   "rechtes Ende, oben"),
        (  0.0, -66.0, -25.00, "AS2", "linker Rand, tief"),
    ]

    print("Starte CheckLayer Tests...\n")
    all_ok = True
    for x, y, z, expected, desc in tests:
        result = CheckLayer(x, y, z)
        status = "OK" if result == expected else "FAIL"
        if result != expected:
            all_ok = False
        print(
            f"  [{status}]  CheckLayer({x:6.1f}, {y:5.1f}, {z:7.2f}) = {result!r:5s}"
            f"  (erwartet {expected!r:5s})  — {desc}"
        )

    print()
    if all_ok:
        print("Alle Tests bestanden.")
    else:
        print("Einige Tests FEHLGESCHLAGEN.")
    return all_ok


if __name__ == "__main__":
    data, _, config = lese_daten(_DATA_FILE)

    print("=== Datenvalidierung ===")
    validiere_daten(data, config)
    print()

    print("=== Tests ===")
    test_check_layer()
    print()

    print("=== Beispielprofil bei (100, 0) ===")
    profil = zeige_profil(data, 100.0, 0.0, config)
    print(f"{'Grenze':<8} {'z [m]':>10}  {'Schicht darunter':<18} {'Dicke [m]':>10}")
    print("-" * 52)
    for eintrag in profil:
        dicke_str = f"{eintrag['dicke']:>10.3f}" if eintrag["dicke"] is not None else f"{'—':>10}"
        schicht_str = eintrag["schicht_darunter"] if eintrag["schicht_darunter"] else "—"
        print(f"{eintrag['grenze']:<8} {eintrag['z']:>10.3f}  {schicht_str:<18} {dicke_str}")
