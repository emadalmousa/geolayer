# Phase 9: Homepage-Redesign & Verbesserungen

## Zusammenfassung

Phase 9 verbessert die User Experience bei der Dateiladung und dem Explorer mit einem Zwei-Zustand Homepage-Design, verbesserter Fehlerbehandlung und zusätzlichen Funktionen im Explorer.

**Zielzustand:**
- Homepage passt sich an, ob Daten geladen sind oder nicht
- Upload-Zone ist prominent und benutzerfreundlich
- Explorer hat bessere Suche und Daten-Übersicht
- Error-Handling ist non-blocking und transparent

---

## Änderungen

### 1. Backend (`main.py`)

#### Startup ohne Auto-Load

**Alt (Phase 8):**
```python
# Automatisches Laden beim Start
_layer_data, _grid_config = lese_daten("../layer boundaries.txt")
```

**Neu (Phase 9):**
```python
# Backend startet ohne Datei
DATA_FILE = os.environ.get("LAYER_DATA_FILE")  # nur wenn explizit gesetzt
if DATA_FILE and os.path.exists(DATA_FILE):
    _layer_data, _grid_config = lese_daten(DATA_FILE)
else:
    logging.info("Kein LAYER_DATA_FILE — warte auf Upload über /upload")
    # Backend lädt weiter, wartet auf POST /upload
```

**Auswirkung:**
- Backend startet nicht mit Default-Datei
- `/status` gibt `{loaded: false, filename: null}` zurück
- `/meta` returniert HTTP 503 wenn keine Datei geladen
- ENV-Variable `LAYER_DATA_FILE` optional für Initialisierung

---

### 2. Frontend Homepage (`app/page.tsx`)

#### Zwei-Zustand Design

**State 1: Keine Datei geladen**
```
┌────────────────────────────────────────┐
│          Intro + Description            │
├────────────────────────────────────────┤
│    Prominent Upload Zone                │
│    - Drag & Drop Zone                   │
│    - "Datei auswählen" Button           │
│    - Datei-Format-Info (.txt)           │
├────────────────────────────────────────┤
│  "Zuletzt verwendet: filename.txt"      │
│  (localStorage Hinweis)                 │
└────────────────────────────────────────┘
```

**State 2: Datei geladen**
```
┌────────────────────────────────────────┐
│          Intro + Description            │
├────────────────────────────────────────┤
│  ✓ filename.txt geladen                 │
├────────────────────────────────────────┤
│          Feature Cards (4er Grid)       │
│  - CheckLayer                           │
│  - Daten-Explorer                       │
│  - Querschnitt                          │
│  - 3D-Visualisierung                    │
├────────────────────────────────────────┤
│        Schichttabelle                   │
│  (Farbe, Kürzel, Tiefenbereich)        │
└────────────────────────────────────────┘
```

**Code-Beispiel:**
```typescript
function HomePage() {
  const { loaded, filename } = useDatasetStatus();
  
  if (!loaded) {
    return <UploadZone onLoaded={handleLoaded} />;
  }
  
  return <FeatureCards />;  // Feature-Karten nach Upload
}
```

#### Upload-Zone mit Drag & Drop

```typescript
function UploadZone({ onLoaded }) {
  async function uploadFile(file: File) {
    if (!file.name.endsWith(".txt")) {
      setError("Nur .txt-Dateien werden unterstützt");
      return;
    }
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`${API_BASE}/upload`, { 
      method: "POST", 
      body: form 
    });
    // Bei Erfolg:
    onLoaded(file.name);  // -> Redirect zu /explorer
  }
  
  return (
    <div 
      onDrop={handleDrop}  // Drag & Drop
      onClick={openPicker} // Datei-Auswahl
    >
      <p>Datei hierher ziehen oder klicken</p>
      <button>Datei auswählen</button>
    </div>
  );
}
```

#### localStorage für "Zuletzt verwendet"

```typescript
const LAST_FILENAME_KEY = "lastDatasetFilename";

function handleLoaded(uploadedFilename: string) {
  localStorage.setItem(LAST_FILENAME_KEY, uploadedFilename);
  invalidateGrenzConfig();
  router.push("/explorer");
}

useEffect(() => {
  const stored = localStorage.getItem(LAST_FILENAME_KEY);
  if (stored) setLastFilename(stored);
}, []);

// UI:
{lastFilename && (
  <p>Zuletzt verwendet: {lastFilename}</p>
)}
```

#### DatasetBanner auf Homepage suppressed

```typescript
// In app/layout.tsx:
// DatasetBanner wird auf der Homepage NICHT gezeigt
// (da die Upload-Zone schon prominent ist)

{pathname !== '/' && <DatasetBanner />}
```

---

### 3. Explorer Page (`app/explorer/page.tsx`)

#### Summary-Bar

**Komponente:**
```typescript
{zSpan && config && (
  <div className="summary-bar">
    <span><strong>{rows.length}</strong> Messpunkte</span>
    <span><strong>{config.schichten.length}</strong> Schichten</span>
    <span>
      z-Bereich: <strong>{zSpan.min}</strong> bis <strong>{zSpan.max} m</strong>
    </span>
  </div>
)}
```

**Daten:**
- **Messpunkt-Zähler:** `rows.length` (gefilterte Ergebnisse)
- **Schichten-Zähler:** `config.schichten.length` (aus Metadaten)
- **z-Bereich:** min/max der aktuellen Tabelle

#### Text-Suchfeld

**Feature:**
```typescript
const [search, setSearch] = useState("");

const visibleRows = useMemo(() => {
  if (!search.trim()) return rows;
  const term = search.trim().toLowerCase();
  return rows.filter((r) =>
    [r.grenze, String(r.x), String(r.y), String(r.z_abs), String(r.z_rel), r.section].some((v) =>
      v.toLowerCase().includes(term)
    )
  );
}, [rows, search]);
```

**Suchfelder:**
- Grenze-Name (z.B. "F", "AC2")
- x-Koordinate (z.B. "100")
- y-Koordinate (z.B. "0")
- z_abs-Höhe (z.B. "-3")
- z_rel-Höhe (z.B. "0.5")
- section (z.B. "PL-1")

#### Farbige Zeilen-Ränder

**Code:**
```typescript
<tr className="border-l-4" style={{ borderLeftColor: config.farben[schicht] }}>
  <td>{schicht}</td>
  <td>{x}</td>
  ...
</tr>
```

**Visuell:**
```
┌─────────────────────────┐
│ ■ F     100.0  0   4.2  │  <- blauer linker Rand
├─────────────────────────┤
│ ■ AC2   100.0  0  2.8   │  <- brauner linker Rand
├─────────────────────────┤
│ ■ AS1   100.0  0 -0.5   │  <- grüner linker Rand
└─────────────────────────┘
```

---

### 4. useGrenzConfig.ts Error-State

#### Alt (Phase 8)

```typescript
// Problem: Infinite Loading bei Fehler
let _cachedConfig: ModelBounds | null = null;

_fetch()
  .then(cfg => {
    _cachedConfig = cfg;  // OK
  })
  .catch(err => {
    // Fehler wird IGNORIERT — Component bleibt bei "loading: true"
    // -> Infinite spinner
  });
```

#### Neu (Phase 9)

```typescript
let _cachedConfig: ModelBounds | null = null;
let _error: string | null = null;

_fetch()
  .then(cfg => {
    _cachedConfig = cfg;
    _error = null;  // Clear error
    _listeners.forEach(cb => cb());
  })
  .catch(err => {
    _error = err.message;  // Surfaced!
    _listeners.forEach(cb => cb());  // Notify all subscribers
  });

export function useGrenzConfig() {
  return {
    config: _cachedConfig,
    loading: _cachedConfig === null && _error === null,  // False wenn Error!
    error: _error,  // Exposed error message
  };
}
```

**UI-Verbrauch:**
```typescript
const { config, error } = useGrenzConfig();

if (error) {
  return <div>Fehler: {error}</div>;  // Show, don't block
}
```

---

## Dateistruktur (Phase 9)

```
backend/
├── main.py                      (Startup ohne Auto-Load)
├── check_layer.py               (unverändert)
└── requirements.txt

frontend/
├── lib/
│   ├── useGrenzConfig.ts        (Error-State Handling)
│   ├── useDatasetStatus.ts      (unverändert)
│   └── types.ts
├── components/
│   ├── DatasetBanner.tsx        (unverändert)
│   ├── DatasetPicker.tsx        (unverändert)
│   └── DataTable.tsx            (Farbige Zeilen-Ränder)
└── app/
    ├── page.tsx                 (Zwei-Zustand Homepage)
    ├── explorer/page.tsx        (Summary-Bar, Text-Suche)
    ├── check-layer/page.tsx     (unverändert)
    └── querschnitt/page.tsx     (unverändert)
```

---

## Verhalten

### Startup-Sequenz

1. **Backend startet ohne Datei:**
   ```
   INFO: Uvicorn running on http://127.0.0.1:8000
   INFO: Kein LAYER_DATA_FILE — warte auf Upload über /upload
   ```

2. **Frontend mounted Homepage:**
   ```
   useDatasetStatus() → GET /status → {loaded: false}
   → Render Upload-Zone
   ```

3. **User uploadt Datei:**
   ```
   POST /upload → Backend parst Datei
   → GET /meta erfolgreich → Feature-Karten + Schichttabelle
   → Redirect zu /explorer
   ```

### Mit ENV-Variable

Wenn Backend mit `LAYER_DATA_FILE` startet:
```bash
export LAYER_DATA_FILE=/pfad/zur/daten.txt
python main.py
```

Dann:
1. Backend lädt Datei beim Startup
2. Frontend sieht direkt geladen-State
3. Homepage zeigt Feature-Karten + Schichttabelle
4. Upload-Zone ist nicht sichtbar

---

## Fehlerszenarien

### Scenario 1: Backend startet ohne Datei, User uploadt ungültige Datei

```
User: Drag & Drop "data.xlsx"
Frontend: Warnung "Nur .txt-Dateien werden unterstützt"
Backend: (wird nie erreicht)
Result: Error-Message, Upload-Zone bleibt sichtbar
```

### Scenario 2: Backend hat keine Datei, User klickt auf /check-layer

```
Frontend: useGrenzConfig() → GET /meta → 503 error
Result: config.error ist nicht null
Komponenten zeigen Fehler statt Formulare
```

### Scenario 3: Datei uploaden während andere Tabs offene Seiten haben

```
User: Tab 1: Upload erfolgreich → Redirect zu /explorer
User: Tab 2: Noch auf /check-layer
      → useGrenzConfig() notified von neuen Daten
      → Formulare aktualisieren sich mit neuen Ranges
      → User sieht neue Daten ohne zu refreshen
```

---

## Technische Details

### POST /upload Response

**Success:**
```json
{
  "loaded": true,
  "filename": "meine_daten.txt"
}
```

**Error:**
```json
{
  "detail": "Datei-Parse-Fehler: ..."
}
```

### GET /status Response

```json
{
  "loaded": true,
  "filename": "layer boundaries.txt"
}
```

### GET /meta bei fehlender Datei

```
HTTP 503 Service Unavailable
{
  "detail": "Schichtdaten noch nicht geladen — bitte POST /upload"
}
```

---

## Tests

### Manuell testen

1. **Backend ohne Datei starten:**
   ```bash
   cd backend
   python main.py
   # Sollte: "Kein LAYER_DATA_FILE — warte auf Upload"
   ```

2. **Frontend öffnen:**
   ```bash
   http://localhost:3000
   # Sollte: Upload-Zone sichtbar
   ```

3. **Datei hochladen:**
   - Drag & Drop `.txt` Datei
   - Oder Klick "Datei auswählen"
   - Sollte: Redirect zu /explorer nach Upload

4. **Explorer-Features:**
   - Summary-Bar: Zähler + z-Bereich sichtbar
   - Text-Suche: Tippen → Tabelle filtert in Echtzeit
   - Zeilen-Farben: Jede Reihe hat farbigen linken Rand

5. **Error-Handling:**
   - Upload-Zone mit ungültigem Format
   - Sollte: Fehler-Meldung, kein Absturz

---

## Migration für Entwickler

Falls Sie Phase 8 Code haben und zu Phase 9 upgraden:

### Backend

**Alte Startup-Logik** (`main.py`):
```python
# Entfernen oder kommentieren:
_layer_data, _grid_config = lese_daten("../layer boundaries.txt")
```

**Neue Startup-Logik:**
```python
# Ersetzen mit:
DATA_FILE = os.environ.get("LAYER_DATA_FILE")
if DATA_FILE and os.path.exists(DATA_FILE):
    _layer_data, _grid_config = lese_daten(DATA_FILE)
else:
    logging.info("Kein LAYER_DATA_FILE — warte auf Upload")
```

### Frontend

**HomePage Update:**
- `page.tsx` jetzt mit Zwei-Zustand Logic
- Alte Komponenten müssen nicht angepasst werden

**useGrenzConfig Hook:**
- Alte Code: `const { config, loading } = useGrenzConfig()`
- Neu: `const { config, loading, error } = useGrenzConfig()`
- Error-Prüfung in UI hinzufügen: `if (error) { ... }`

---

## Performance-Auswirkungen

- **Explorer Summary:** Berechnet sich nur einmal pro Datensatz (useMemo)
- **Text-Suche:** Live-Filter mit O(n) Komplexität — OK für < 10k Punkte
- **Zeilen-Ränder:** CSS-basiert (keine JS-Overhead)
- **Error-State:** Non-blocking, kein Memory-Leak

---

## Referenzen

- Alte Phase: [phase-8-dynamic-system.md](phase-8-dynamic-system.md)
- Architecture: [../ARCHITECTURE.md](../../ARCHITECTURE.md)
- User Guide: [../USER-GUIDE.md](../../USER-GUIDE.md)

---

**Version**: 1.0 (Phase 9)  
**Datum**: 2026-11-28  
**Status**: Abgeschlossen
