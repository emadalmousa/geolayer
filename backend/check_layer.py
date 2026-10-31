import os
import math

_DATA_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "layer boundaries.txt")

GRENZEN = ["TOP", "F", "AC2", "AS1", "AS2", "DC"]

X_VALS = [i * 10.0 for i in range(21)]
Y_VALS = [-66.0, 0.0, 66.0]

_layer_data = None


def lese_daten(filepath):
    data = {g: {} for g in GRENZEN}
    with open(filepath, "r") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            parts = line.split()
            if len(parts) < 6:
                continue
            try:
                x     = float(parts[1])
                y     = float(parts[2])
                z_abs = float(parts[3])
                layer = parts[5]
            except (ValueError, IndexError):
                continue
            if layer in data:
                data[layer][(x, y)] = z_abs
    return data


def exportiere_sortiert(data, ausgabe_ordner):
    os.makedirs(ausgabe_ordner, exist_ok=True)
    for grenze, punkte in data.items():
        pfad = os.path.join(ausgabe_ordner, f"schicht_{grenze}.txt")
        with open(pfad, "w") as f:
            for (x, y) in sorted(punkte.keys()):
                f.write(f"{x}  {y}  {punkte[(x, y)]}\n")


def validiere_daten(data):
    ok = True

    for g in GRENZEN:
        if g not in data:
            print(f"FEHLER: Grenze '{g}' fehlt.")
            ok = False

    if not ok:
        return False

    for g in GRENZEN:
        n = len(data[g])
        if n != 63:
            print(f"FEHLER: Grenze '{g}' hat {n} Punkte (erwartet 63).")
            ok = False

    punkte = set(data[GRENZEN[0]].keys())
    reihenfolge = ["TOP", "F", "AC2", "AS1", "AS2", "DC"]
    for pt in punkte:
        werte = [data[g].get(pt) for g in reihenfolge]
        if None in werte:
            continue
        for k in range(len(werte) - 1):
            if werte[k] <= werte[k + 1]:
                print(
                    f"FEHLER: Reihenfolge verletzt bei {pt}: "
                    f"{reihenfolge[k]}={werte[k]:.3f} <= {reihenfolge[k+1]}={werte[k+1]:.3f}"
                )
                ok = False

    if ok:
        print("Datenvalidierung: OK")
    return ok


def finde_interval(x, y):
    i = int(x / 10.0)
    if i > 19:
        i = 19
    if i < 0:
        i = 0
    j = 0 if y < 0.0 else 1
    x_i  = float(i * 10)
    x_i1 = float((i + 1) * 10)
    y_j  = -66.0 if j == 0 else 0.0
    y_j1 =   0.0 if j == 0 else 66.0
    return (i, j, x_i, x_i1, y_j, y_j1)


def zellen_koeffizienten(data, grenze, i, j):
    x_i  = float(i * 10)
    x_i1 = float((i + 1) * 10)
    y_j  = -66.0 if j == 0 else 0.0
    y_j1 =   0.0 if j == 0 else 66.0
    z00 = data[grenze][(x_i,  y_j )]
    z10 = data[grenze][(x_i1, y_j )]
    z01 = data[grenze][(x_i,  y_j1)]
    z11 = data[grenze][(x_i1, y_j1)]
    a = z00
    b = z10 - z00
    c = z01 - z00
    d = z11 - z10 - z01 + z00
    return (a, b, c, d)


def hoehe(data, grenze, x, y):
    x = max(0.0, min(200.0, x))
    y = max(-66.0, min(66.0, y))
    i, j, x_i, x_i1, y_j, y_j1 = finde_interval(x, y)
    a, b, c, d = zellen_koeffizienten(data, grenze, i, j)
    t = (x - x_i)  / (x_i1 - x_i)
    u = (y - y_j)  / (y_j1 - y_j)
    return a + b * t + c * u + d * t * u


def liste_schichten():
    return {
        "grenzen": GRENZEN,
        "schichten": ["F", "AC2", "AS1", "AS2", "DC"],
        "farben": {
            "F":   "#8B4513",
            "AC2": "#D2691E",
            "AS1": "#DAA520",
            "AS2": "#6B8E23",
            "DC":  "#708090",
        },
    }


def liste_punkte(data, grenze):
    punkte = data[grenze]
    return [
        {"x": x, "y": y, "z": punkte[(x, y)]}
        for (x, y) in sorted(punkte.keys())
    ]


def filter_querschnitt(data, x_wert):
    ergebnis = []
    for y in Y_VALS:
        eintrag = {"y": y}
        for g in GRENZEN:
            eintrag[g] = hoehe(data, g, x_wert, y)
        ergebnis.append(eintrag)
    return ergebnis


def filter_tiefe(data, z_min, z_max):
    ergebnis = []
    for g in GRENZEN:
        for (x, y), z in data[g].items():
            if z_min <= z <= z_max:
                ergebnis.append({"grenze": g, "x": x, "y": y, "z": z})
    return ergebnis


_SCHICHT_GRENZEN = {
    "F":   ("TOP", "F"),
    "AC2": ("F",   "AC2"),
    "AS1": ("AC2", "AS1"),
    "AS2": ("AS1", "AS2"),
    "DC":  ("AS2", "DC"),
}


def schichtdicke(data, schicht, x, y):
    oben_name, unten_name = _SCHICHT_GRENZEN[schicht]
    return hoehe(data, oben_name, x, y) - hoehe(data, unten_name, x, y)


def tiefenbereich(data, grenze):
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
    punkte = data[grenze]
    naechster = None
    min_abstand = None
    for (px, py), z in punkte.items():
        abstand = math.sqrt((px - x) ** 2 + (py - y) ** 2)
        if min_abstand is None or abstand < min_abstand:
            min_abstand = abstand
            naechster = {"x": px, "y": py, "z": z, "abstand": abstand}
    return naechster


def zeige_profil(data, x, y):
    schichten_liste = liste_schichten()["schichten"]
    profil = []
    for g in GRENZEN:
        z = hoehe(data, g, x, y)
        # Schicht darunter ist das Layer zwischen dieser Grenze und der nächsten
        # TOP hat darunter F, F hat darunter AC2, ..., DC hat keine Schicht mehr
        schicht_darunter = None
        dicke = None
        for s, (oben, unten) in _SCHICHT_GRENZEN.items():
            if oben == g:
                schicht_darunter = s
                dicke = schichtdicke(data, s, x, y)
                break
        profil.append({
            "grenze": g,
            "z": z,
            "schicht_darunter": schicht_darunter,
            "dicke": dicke,
        })
    return profil


def CheckLayer(x_GP, y_GP, z_GP):
    global _layer_data
    if _layer_data is None:
        _layer_data = lese_daten(_DATA_FILE)

    for i, grenze in enumerate(GRENZEN):
        z_grenze = hoehe(_layer_data, grenze, x_GP, y_GP)
        if z_GP > z_grenze:
            if i == 0:
                raise ValueError(
                    f"Gauss point ({x_GP}, {y_GP}, {z_GP:.3f}) liegt ueber dem Modell "
                    f"(TOP z = {z_grenze:.3f} m)"
                )
            return GRENZEN[i]

    raise ValueError(
        f"Gauss point ({x_GP}, {y_GP}, {z_GP:.3f}) liegt unter dem Modell "
        f"(DC z = {z_grenze:.3f} m)"
    )


def test_check_layer():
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
    data = lese_daten(_DATA_FILE)

    print("=== Datenvalidierung ===")
    validiere_daten(data)
    print()

    print("=== Tests ===")
    test_check_layer()
    print()

    print("=== Beispielprofil bei (100, 0) ===")
    profil = zeige_profil(data, 100.0, 0.0)
    print(f"{'Grenze':<8} {'z [m]':>10}  {'Schicht darunter':<18} {'Dicke [m]':>10}")
    print("-" * 52)
    for eintrag in profil:
        dicke_str = f"{eintrag['dicke']:>10.3f}" if eintrag["dicke"] is not None else f"{'—':>10}"
        schicht_str = eintrag["schicht_darunter"] if eintrag["schicht_darunter"] else "—"
        print(f"{eintrag['grenze']:<8} {eintrag['z']:>10.3f}  {schicht_str:<18} {dicke_str}")
