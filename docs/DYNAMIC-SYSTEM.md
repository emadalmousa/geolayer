# Dynamisches Schichtsystem — Migration Guide

Dieses Dokument erklärt die Umstellung vom hardcodierten System zum dynamischen Schichtsystem.

## Was hat sich geändert?

### Backend-Seite

#### `lese_daten()` — Neue Signatur

**Vorher:**
```python
data = lese_daten(filepath)
# dict[grenze_name][(x, y)] = z_abs
```

**Jetzt:**
```python
data, config = lese_daten(filepath)
# data: dict[grenze_name][(x, y)] = z_abs
# config: GridConfig mit erkanntem Gitter und Grenzen
```

Die Funktion erkennt automatisch:
- Alle eindeutigen Grenzen-Namen (nicht nur 6 vordefinierte)
- Alle x-Koordinaten und y-Koordinaten
- Durchschnittliche z-Werte pro Grenze → sortiert sie (höchster = TOP)
- x/y/z Minima und Maxima

#### `GridConfig` Dataclass

Die neue `GridConfig` enthält alle erkannten Metadaten:

```python
@dataclass
class GridConfig:
    grenzen: list[str]                              # nach Durchschnitts-z sortiert
    schicht_grenzen: dict[str, tuple[str, str]]     # {schicht_name: (oben, unten)}
    x_vals: list[float]                             # sortierte unique x-Werte
    y_vals: list[float]                             # sortierte unique y-Werte
    x_min: float                                    # min(x_vals)
    x_max: float                                    # max(x_vals)
    y_min: float
    y_max: float
    z_min: float                                    # min(alle z)
    z_max: float                                    # max(alle z)
```

#### Funktionsignaturen — alle haben `config` Parameter

**Vorher** (Beispiele mit hardcodierten Werten):
```python
hoehe(data, grenze, x, y)
CheckLayer(x, y, z)
filter_querschnitt(data, x)
```

**Jetzt** (mit dynamischen Werten):
```python
hoehe(data, grenze, x, y, config)              # nutzt config.x_vals, y_vals für Interpolation
CheckLayer(x, y, z, data, config)              # nutzt config.grenzen
filter_querschnitt(data, x, config)            # nutzt config.y_vals
```

#### Interpolation — dynamisch statt 10m-Schritte

**Vorher**: Hardcodierte Gitter-Schritte (10m in x-Richtung, 3 y-Werte)

**Jetzt**: Nutzt `bisect` auf `config.x_vals` und `config.y_vals` → funktioniert mit beliebiger Auflösung

```python
def hoehe(data, grenze, x, y, config):
    # Findet Intervall mit bisect
    i = bisect.bisect_left(config.x_vals, x)
    j = bisect.bisect_left(config.y_vals, y)
    # Arbeitet mit config-Werten statt hardcoded 10m-Schritte
    ...
```

#### `liste_schichten()` — gibt dynamische Farben zurück

**Vorher**:
```python
def liste_schichten():
    return {
        "grenzen": ["TOP", "F", "AC2", "AS1", "AS2", "DC"],
        "schichten": ["F", "AC2", "AS1", "AS2", "DC"],
        "farben": {
            "TOP": "#4682B4",
            "F": "#8B4513",
            ...
        }
    }
```

**Jetzt**:
```python
def liste_schichten(config):
    # Grenzen aus config
    grenzen = config.grenzen
    # Schichten: alles außer der obersten Grenze
    schichten = [s for s in config.grenzen[1:]]
    # Farben: bekannte aus Palette, unbekannte per HSL-Farbkreis
    farben = {}
    for grenze in grenzen:
        if grenze in KNOWN_PALETTE:
            farben[grenze] = KNOWN_PALETTE[grenze]
        else:
            # Generiere dynamisch
            farben[grenze] = hsv_color(...)
```

### Backend-API — `/meta` Endpoint

Neuer Endpoint, der alle Modellgrenzen zurückgibt:

**Request:**
```
GET /meta
```

**Response (JSON):**
```json
{
  "x_min": 0,
  "x_max": 200,
  "y_min": -66,
  "y_max": 66,
  "z_min": -45.3,
  "z_max": 5.8,
  "x_vals": [0, 10, 20, ..., 200],
  "y_vals": [-66, 0, 66],
  "grenzen": ["TOP", "F", "AC2", "AS1", "AS2", "DC"],
  "schichten": ["F", "AC2", "AS1", "AS2", "DC"],
  "farben": {
    "TOP": "#4682B4",
    "F": "#8B4513",
    "AC2": "#D2691E",
    ...
  }
}
```

### Frontend-Seite

#### `useGrenzConfig()` Hook — neu

**Neue Datei**: `lib/useGrenzConfig.ts`

Der Hook lädt die Modellkonfiguration einmalig vom Backend und cacht sie:

```typescript
export function useGrenzConfig(): GrenzConfigState {
  const [state, setState] = useState({
    config: ModelBounds | null,
    loading: boolean,
    error: string | null,
  });
  // ...
  useEffect(() => {
    getModelBounds().then(cfg => {
      _cachedConfig = cfg;  // Singleton-Cache
      setState({ config: cfg, loading: false, error: null });
    });
  }, []);
  return state;
}
```

**Features**:
- Singleton-Cache: Mehrere Komponenten rufen ihn auf → `/meta` wird nur einmal abgerufen
- In-Flight-Promise-Deduplication: Parallele Anfragen werden dedupliziert
- Error-Handling: Loading- und Error-States für UI-Logik

**Verwendung in Komponenten**:

```typescript
export function MyComponent() {
  const { config, loading, error } = useGrenzConfig();
  
  if (loading) return <div>Lädt...</div>;
  if (error) return <div>Fehler: {error}</div>;
  
  return (
    <div>
      <p>Grenzen: {config.grenzen.join(", ")}</p>
      <p>X-Bereich: {config.x_min} bis {config.x_max}</p>
    </div>
  );
}
```

#### Komponenten — alle nutzen `ModelBounds` Prop

**Vorher**: Hardcodierte Listen und Achsenbereiche in JSX

**Jetzt**: Komponenten akzeptieren `config` als Prop:

```typescript
// LayerResult
export function LayerResult({
  layer: string,
  config: ModelBounds
}) {
  return (
    <div style={{ color: config.farben[...] }}>
      {/* dynamische Farbe aus config.farben */}
    </div>
  );
}

// CrossSection
export function CrossSection({
  x: number,
  config: ModelBounds
}) {
  // Nutzt config.y_vals für y-Achse
  // Nutzt config.grenzen für Legende
  // Nutzt config.farben für Linienfarben
}
```

#### Seiten — verbinden Hook mit Komponenten

**Beispiel**: `check-layer/page.tsx`

```typescript
export default function CheckLayerPage() {
  const { config, loading, error } = useGrenzConfig();
  
  if (loading) return <div>Lädt...</div>;
  if (error) return <div>Fehler: {error}</div>;
  
  return (
    <div>
      <LayerForm config={config} />
      {/* Komponenten bekommen config */}
    </div>
  );
}
```

## Migrations-Checkliste

Falls Sie ältere Code-Dateien verwenden:

- [ ] Backend: `lese_daten()` aktualisieren → gibt `(data, config)` zurück
- [ ] Backend: Alle Funktionen um `config` Parameter erweitern
- [ ] Backend: `main.py` speichert `_grid_config` global
- [ ] Backend: `_check_ready()` Guard hinzufügen
- [ ] Backend: `/meta` Endpoint implementieren
- [ ] Frontend: `useGrenzConfig()` Hook in neue Komponenten integrieren
- [ ] Frontend: Komponenten-Props aktualisieren → `config: ModelBounds` hinzufügen
- [ ] Frontend: Hardcodierte Farben/Listen durch `config` ersetzen

## Vorteile der Umstellung

| Aspekt | Vorteil |
|--------|---------|
| **Flexibilität** | Funktioniert mit beliebigen Gittergrößen und Anzahl von Grenzen |
| **Wartbarkeit** | Keine Änderungen im Code nötig für neue Datenquellen |
| **Typsicherheit** | `GridConfig` und `ModelBounds` dokumentieren die Struktur |
| **Performance** | `useGrenzConfig()` cacht → eine `/meta` Anfrage statt vieler |
| **Fehlerbehandlung** | `_check_ready()` verhindert Errors bei verzögertem Laden |

## Beispiel: Eigene Datenquelle laden

### Datei erstellen

Erstelle `meine_daten.txt` mit gleichem Format:

```
section x     y      z_abs    z_rel   layer
0       0     0      10.0     0.0     OBERFLÄCHE
0       0     0      8.5      -1.5    SCHICHT_A
0       0     0      5.2      -4.8    SCHICHT_B
...
```

### Backend starten

```bash
cd /home/emad-almousa/src/uni/geolayer/backend
export LAYER_DATA_FILE=../meine_daten.txt
python main.py
```

### Frontend nutzt automatisch die neue Datei

Da `/meta` vom Backend alle Infos liefert, passt sich die UI automatisch an:
- Neue Grenzen-Namen in Legende
- Neue Farben per HSL-Farbkreis
- Neue Achsenbereiche in Plots
- Keine Frontend-Code-Änderungen nötig!

## Häufig gestellte Fragen

### Ich will die Grenzen-Reihenfolge ändern

Die Reihenfolge wird automatisch nach Durchschnitts-z-Wert gesetzt (höchster = TOP). Falls Sie eine andere Reihenfolge möchten, sortieren Sie die Datei vor dem Laden.

### Ich will benutzerdefinierte Farben

Bearbeite `liste_schichten()` in `check_layer.py` und erweitere `KNOWN_PALETTE`:

```python
KNOWN_PALETTE = {
    "TOP": "#4682B4",
    "OBERFLÄCHE": "#00FF00",  # neu
    ...
}
```

Unbekannte Grenzen bekommen trotzdem automatische Farben.

### `/meta` wird zu oft aufgerufen

Der Hook dedupliziert: mehrere Komponenten → eine `/meta` Anfrage. Falls immer noch zu viele Aufrufe: cacht den Response länger (z.B. 1 Minute) im Backend.

### Die Interpolation gibt falsche Werte

Prüfe die Datei:
1. Sind x/y-Werte korrekt sortiert?
2. Gibt es Duplikate in (x, y)?
3. Sind z-Werte plausibel?

`validiere_daten(data, config)` hilft beim Debugging.
