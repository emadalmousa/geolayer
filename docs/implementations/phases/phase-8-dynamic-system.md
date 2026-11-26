# Phase 8 — Dynamisches Schichtsystem

## Ziel

Das System akzeptiert beliebige Textdateien mit:
- Beliebig vielen Grenzen (nicht nur 6 vordefinierte)
- Beliebigen Koordinaten-Gittern
- Beliebigen x/y/z-Bereichen

Keine hardcodierten Werte mehr — alles wird aus der Eingabedatei erkannt.

## Was ändert sich?

### Backend-API

#### Neue Datenstruktur: `GridConfig`

```python
@dataclass
class GridConfig:
    grenzen: list[str]                              # nach Durchschnitts-z sortiert
    schicht_grenzen: dict[str, tuple[str, str]]     # {schicht: (oben_grenze, unten_grenze)}
    x_vals: list[float]                             # sortierte unique x-Koordinaten
    y_vals: list[float]                             # sortierte unique y-Koordinaten
    x_min: float
    x_max: float
    y_min: float
    y_max: float
    z_min: float
    z_max: float
```

#### Geänderte Funktionsignaturen

**`lese_daten(filepath)` gibt jetzt Tuple zurück:**
```python
# Vorher
data = lese_daten(filepath)

# Jetzt
data, config = lese_daten(filepath)
```

Automatische Erkennung:
- Alle eindeutigen Grenzen-Namen
- Alle eindeutigen x-, y-Koordinaten
- Durchschnittliche z-Werte pro Grenze → Sortierung (höchster = TOP)
- x/y/z Min/Max

**Alle Funktionen mit `config` Parameter:**

```python
hoehe(data, grenze, x, y, config)
CheckLayer(x, y, z, data, config)
filter_querschnitt(data, x, config)
zeige_profil(data, x, y, config)
liste_schichten(config)
```

#### Dynamische Farbzuweisung

`liste_schichten(config)`:
- Bekannte Grenzen (TOP, F, AC2, AS1, AS2, DC) → Farben aus `KNOWN_PALETTE`
- Unbekannte Grenzen → HSL-Farbkreis (automatisch generiert)

#### Neuer Endpoint: `GET /meta`

Gibt alle Modellgrenzen und Schichtkonfiguration zurück:

```python
@app.get("/meta", response_model=ModelBoundsResponse)
def meta():
    """Gibt die Modellgrenzen, Gitterdaten und Schichtkonfiguration zurück."""
    _check_ready()
    sl = liste_schichten(_grid_config)
    return ModelBoundsResponse(
        x_min=_grid_config.x_min,
        x_max=_grid_config.x_max,
        y_min=_grid_config.y_min,
        y_max=_grid_config.y_max,
        z_min=_grid_config.z_min,
        z_max=_grid_config.z_max,
        x_vals=_grid_config.x_vals,
        y_vals=_grid_config.y_vals,
        grenzen=sl["grenzen"],
        schichten=sl["schichten"],
        farben=sl["farben"],
    )
```

#### ENV-Variable für Datenpfad

```python
_DEFAULT_DATA_FILE = os.path.join(os.path.dirname(...), "..", "layer boundaries.txt")
DATA_FILE = os.environ.get("LAYER_DATA_FILE", _DEFAULT_DATA_FILE)
```

Verwendung:
```bash
export LAYER_DATA_FILE=/pfad/zur/andere_daten.txt
python main.py
```

#### Guard-Funktion: `_check_ready()`

```python
def _check_ready():
    """Wirft HTTP 503 wenn die Schichtdaten noch nicht geladen wurden."""
    if _grid_config is None:
        raise HTTPException(status_code=503, detail="Schichtdaten noch nicht geladen")
```

Alle Endpoints prüfen dies am Anfang.

#### Startup-Event

```python
@app.on_event("startup")
async def startup():
    """Lädt die Schichtdaten beim Serverstart."""
    global _layer_data, _grid_config
    try:
        _layer_data, _grid_config = lese_daten(DATA_FILE)
    except Exception as e:
        logging.error(f"Fehler beim Laden: {e}")
        raise
```

### Frontend

#### Neue Types in `lib/types.ts`

```typescript
export type Grenze = string;        // dynamisch (nicht "TOP" | "F" | ...)
export type Schicht = string;       // dynamisch

export interface ModelBounds {
  x_min: number;
  x_max: number;
  y_min: number;
  y_max: number;
  z_min: number;
  z_max: number;
  x_vals: number[];
  y_vals: number[];
  grenzen: Grenze[];
  schichten: Schicht[];
  farben: Record<string, string>;
}
```

#### Neue Hook: `lib/useGrenzConfig.ts`

```typescript
export function useGrenzConfig(): GrenzConfigState {
  // Singleton-Cache: mehrere Komponenten → eine /meta Anfrage
  // In-Flight-Promise-Deduplication: parallele Aufrufe dedupliziert
}
```

Features:
- Lädt `/meta` einmalig beim App-Start
- Gibt `ModelBounds | null` zurück
- `loading` und `error` States für UI
- Mehrere Komponenten → nur eine API-Anfrage

#### API-Funktion: `lib/api.ts`

```typescript
export async function getModelBounds(): Promise<ModelBounds> {
  const res = await fetch(`${API_BASE}/meta`);
  if (!res.ok) throw new Error("Fehler bei /meta");
  return res.json();
}
```

#### Komponenten aktualisieren

Alle Komponenten nehmen `config: ModelBounds` als Prop:

```typescript
// LayerResult.tsx
export function LayerResult({
  layer: string,
  config: ModelBounds      // ← neu
}) {
  return (
    <div style={{ color: config.farben[...] }}>
      {/* Farbe aus config, nicht hardcodiert */}
    </div>
  );
}

// CrossSection.tsx
export function CrossSection({
  x: number,
  config: ModelBounds      // ← neu
}) {
  // Nutzt config.y_vals, config.grenzen, config.farben
}

// DataTable.tsx
export function DataTable({
  data: Messpunkt[],
  config: ModelBounds      // ← neu
}) {
  // Nutzt config.farben für Farbcodierung
}

// Navigation.tsx
export function Navigation({
  config: ModelBounds      // ← neu
}) {
  // Zeigt verfügbare Grenzen aus config.grenzen
}
```

#### Seiten aktualisieren

Alle Seiten nutzen `useGrenzConfig()` Hook:

```typescript
// check-layer/page.tsx
export default function CheckLayerPage() {
  const { config, loading, error } = useGrenzConfig();
  
  if (loading) return <div>Lädt...</div>;
  if (error) return <div>Fehler: {error}</div>;
  
  return (
    <div>
      <LayerForm config={config} />
      <LayerResult config={config} />
    </div>
  );
}
```

### Interpolation: dynamisch statt hardcodiert

#### Vorher: 10m-Schritte hardcodiert

```python
def finde_interval(x):
    i = int(x / 10)  # ← hardcodiert!
    return i, i+1, i*10, (i+1)*10
```

#### Jetzt: beliebige Gitter mit `bisect`

```python
def hoehe(data, grenze, x, y, config):
    # Findet Intervall mit bisect
    i = bisect.bisect_left(config.x_vals, x)
    j = bisect.bisect_left(config.y_vals, y)
    
    # Arbeitet mit config-Werten statt hardcoded 10m
    if i >= len(config.x_vals): i = len(config.x_vals) - 1
    if j >= len(config.y_vals): j = len(config.y_vals) - 1
    # ...bilineare Interpolation mit config-Werten
```

## Implementierungs-Schritte

### 1. Backend-Update (`check_layer.py`)

- [ ] `GridConfig` Dataclass hinzufügen
- [ ] `lese_daten()` → gibt `(data, config)` zurück
- [ ] Alle Funktionen um `config` Parameter erweitern:
  - `hoehe(data, grenze, x, y, config)`
  - `CheckLayer(x, y, z, data, config)`
  - `filter_querschnitt(data, x, config)`
  - `zeige_profil(data, x, y, config)`
  - `liste_schichten(config)`
- [ ] Interpolation auf `bisect` umstellen
- [ ] Dynamische Farbzuweisung implementieren
- [ ] `validiere_daten(data, config)` anpassen

### 2. FastAPI-Update (`main.py`)

- [ ] `ModelBoundsResponse` Pydantic-Modell hinzufügen
- [ ] `ENV` `LAYER_DATA_FILE` auslesen
- [ ] `_grid_config: GridConfig` global speichern
- [ ] Startup-Event: `lese_daten()` aufrufen
- [ ] `_check_ready()` Guard implementieren
- [ ] `/meta` Endpoint hinzufügen
- [ ] Alle Endpoints um `_check_ready()` erweitern
- [ ] Alle Funktionsaufrufe mit `_grid_config` übergeben

### 3. Frontend-Update

#### Types

- [ ] `lib/types.ts`: `ModelBounds` Interface definieren
- [ ] `lib/types.ts`: `Grenze`, `Schicht` als `type` statt `type | type | ...`

#### API

- [ ] `lib/api.ts`: `getModelBounds()` hinzufügen

#### Hook

- [ ] `lib/useGrenzConfig.ts` erstellen (Singleton-Cache + Dedup)

#### Komponenten

- [ ] `LayerResult.tsx` → `config: ModelBounds` Prop hinzufügen
- [ ] `CrossSection.tsx` → `config: ModelBounds` Prop hinzufügen
- [ ] `DataTable.tsx` → `config: ModelBounds` Prop hinzufügen
- [ ] `Navigation.tsx` → `config: ModelBounds` Prop hinzufügen

#### Seiten

- [ ] `check-layer/page.tsx` → `useGrenzConfig()` Hook nutzen
- [ ] `querschnitt/page.tsx` → `useGrenzConfig()` Hook nutzen
- [ ] `explorer/page.tsx` → `useGrenzConfig()` Hook nutzen
- [ ] `page.tsx` → `useGrenzConfig()` Hook nutzen

## Testing

### Backend

```python
# Test 1: Datei mit 4 Grenzen laden
data, config = lese_daten("test_4_grenzen.txt")
assert len(config.grenzen) == 4
assert config.x_min == 0
assert config.x_max == 150

# Test 2: CheckLayer mit beliebigem Gitter
layer = CheckLayer(75, 0, 2.5, data, config)
assert layer in config.schicht_grenzen

# Test 3: Interpolation
z = hoehe(data, config.grenzen[0], 75, 0, config)
assert isinstance(z, float)
```

### Frontend

```typescript
// Test 1: Hook lädt /meta
const { config } = await renderHook(() => useGrenzConfig());
expect(config).toBeDefined();
expect(config.grenzen.length).toBeGreaterThan(0);

// Test 2: Komponente nutzt config
const { getByText } = render(<CrossSection x={100} config={config} />);
expect(getByText(config.grenzen[0])).toBeInTheDocument();
```

## Dokumente zum Updaten

- [ ] `ARCHITECTURE.md` — neuen Abschnitt "Dynamik-Merkmale" hinzufügen
- [ ] `USER-GUIDE.md` — aktualisieren mit neuen Endpoints
- [ ] `phase-2-fastapi.md` — `/meta` Endpoint dokumentieren
- [ ] `DYNAMIC-SYSTEM.md` — Migrationsleitfaden (ausführlich)

## Auswirkungen auf andere Phasen

- **Phase 3** (Next.js Setup): unverändert, aber nutzt nun `useGrenzConfig()`
- **Phase 4** (Check-Layer Form): nutzt `config` für Validierung
- **Phase 5** (Querschnitt): nutzt `config.y_vals` für Achse
- **Phase 6** (Explorer): nutzt `config.grenzen` für Filter-Dropdown
- **Phase 7** (3D-Viz): nutzt `config.farben` für Farbcodierung

## Zusammenfassung der Vorteile

| Aspekt | Vorteil |
|--------|---------|
| Flexibilität | Beliebige Dateiformate, beliebiges Gitter |
| Maintainability | Keine Code-Änderungen für neue Datenquellen |
| Typsicherheit | `GridConfig` dokumentiert Struktur |
| Performance | Hook cacht → nur eine `/meta` Anfrage |
| Fehlerbehandlung | `_check_ready()` Guard verhindert 503-Fehler |

## Dateipfade

- Backend: `/home/emad-almousa/src/uni/geolayer/backend/`
- Frontend: `/home/emad-almousa/src/uni/geolayer/frontend/`
- Docs: `/home/emad-almousa/src/uni/geolayer/docs/`
