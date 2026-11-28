# Dataset-Switcher — Dynamisches Laden von Schichtdaten

**Version:** Phase 9 (Homepage-Redesign)  
**Zuletzt aktualisiert:** 2026-11-28

## Überblick

Der **Dataset-Switcher** ermöglicht es, zur Laufzeit verschiedene `.txt` Layer-Dateien hochzuladen und zu wechseln, ohne den Server neu zu starten. Dies ersetzt die alte ENV-Variable-Methode.

**Was ist neu (Phase 8+):**
- `GET /status` — Aktuelle Dateiladestate
- `POST /upload` — Datei hochladen + wechseln
- UI-Komponenten für Dateiauswahl (Drag & Drop, Datei-Picker)
- Pub/Sub-Hook für Frontend-State-Management
- Non-fatal Startup: Backend lädt weiter auch wenn Default-Datei fehlt

**Verbesserungen (Phase 9):**
- Zwei-Zustand Homepage-Design (Upload-Zone vs. Feature-Karten)
- Error-State Handling in `useGrenzConfig.ts`
- localStorage speichert zuletzt geladenen Dateinamen
- DatasetBanner auf Homepage suppressed (Upload-Zone ist prominent)
- Explorer mit Summary-Bar und Text-Suche

## Architektur

```
┌─────────────────────────────────────┐
│ Frontend UI                         │
│ ├─ Navigation.tsx                   │
│ │  └─ Dataset-Button                │
│ ├─ DatasetPicker.tsx                │
│ │  └─ Drag & Drop + File Picker     │
│ ├─ DatasetBanner.tsx                │
│ │  └─ Warn-Banner (wenn leer)       │
│ └─ useDatasetStatus() Hook           │
│    └─ Pub/Sub + Polling             │
└─────────────────────────────────────┘
              ↓ HTTP (upload)
┌─────────────────────────────────────┐
│ Backend (FastAPI)                   │
│ ├─ GET /status                      │
│ │  └─ {"loaded": bool, ...}         │
│ ├─ POST /upload                     │
│ │  └─ Multipart File Upload         │
│ └─ Global State                     │
│    ├─ _layer_data                   │
│    ├─ _grid_config                  │
│    └─ _loaded_filename              │
└─────────────────────────────────────┘
              ↓
┌─────────────────────────────────────┐
│ Datei (layer boundaries.txt)        │
│ oder benutzerdefiniert              │
└─────────────────────────────────────┘
```

## Backend-Endpoints

### GET /status

Gibt an, ob Daten geladen sind und welche Datei aktiv ist.

**Response:**
```json
{
  "loaded": true,
  "filename": "layer boundaries.txt"
}
```

Wenn leer:
```json
{
  "loaded": false,
  "filename": null
}
```

**HTTP-Codes:**
- `200` — OK

### POST /upload

Neue `.txt` Datei hochladen und alte ersetzen.

**Request:** multipart/form-data
- Field-Name: `file`
- Max. Größe: 50 MB

**Response:**
```json
{
  "loaded": true,
  "filename": "meine_daten.txt"
}
```

**HTTP-Codes:**
- `200` — OK, Datei erfolgreich geladen
- `413` — Datei > 50 MB
- `422` — Parse-Fehler (ungültiges Format)

**Beispiel (cURL):**
```bash
curl -X POST http://localhost:8000/upload \
  -F "file=@meine_daten.txt"
```

## Backend-Implementierung

### Startup-Logik (non-fatal)

```python
@app.on_event("startup")
async def startup():
    global _layer_data, _grid_config, _loaded_filename
    if os.path.exists(DATA_FILE):
        try:
            _layer_data, _grid_config = lese_daten(DATA_FILE)
            _loaded_filename = os.path.basename(DATA_FILE)
        except Exception as e:
            logging.error(f"Fehler: {e}")
            raise
    else:
        # NICHT fataler Fehler — nur Warnung
        logging.warning(f"Default-Datei nicht gefunden: {DATA_FILE} — warte auf Upload.")
```

**Wichtig:** Wenn `layer boundaries.txt` fehlt:
- Backend startet NICHT fehlgeschlagen
- Logging zeigt eine Warnung
- `/status` gibt `{"loaded": false, "filename": null}` zurück
- Benutzer MUSS eine Datei hochladen

### Upload-Logik

```python
@app.post("/upload", response_model=StatusResponse)
async def upload(file: UploadFile = File(...)):
    global _layer_data, _grid_config, _loaded_filename
    
    # 1. Datei lesen (max. 50 MB)
    content = await file.read(_MAX_UPLOAD_BYTES + 1)
    if len(content) > _MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Datei zu groß (max. 50 MB)")
    
    # 2. In temp-Datei schreiben
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp.write(content)
        tmp_path = tmp.name
    
    try:
        # 3. Mit lese_daten() parsen
        new_data, new_config = lese_daten(tmp_path)
    except Exception as e:
        # Parse-Fehler → HTTP 422
        raise HTTPException(status_code=422, detail=f"Fehler beim Lesen: {e}")
    finally:
        # 4. Temp-Datei löschen
        os.unlink(tmp_path)
    
    # 5. Global State ersetzen
    _layer_data = new_data
    _grid_config = new_config
    _loaded_filename = file.filename or "unbekannt"
    
    # 6. Erfolg zurückgeben
    return StatusResponse(loaded=True, filename=_loaded_filename)
```

**Fehlerbehandlung:**
- Datei > 50 MB → HTTP 413 (Payload Too Large)
- Parsing-Fehler → HTTP 422 (Unprocessable Entity)
- Temp-Datei wird IMMER gelöscht (auch bei Fehler)

## Frontend-Implementierung

### Hook: useDatasetStatus

**Datei:** `frontend/lib/useDatasetStatus.ts`

Singleton-Hook mit pub/sub Pattern:

```typescript
interface DatasetStatus {
  loaded: boolean;
  filename: string | null;
}

export function useDatasetStatus() {
  const [status, setStatus] = useState<DatasetStatus>({
    loaded: false,
    filename: null,
  });

  // 1. Einmalig beim Mount: /status polling
  useEffect(() => {
    const poll = async () => {
      const response = await fetch('/api/status');
      const data = await response.json();
      setStatus(data);
      // Pub/Sub: alle Subscriber werden benachrichtigt
      subscribers.forEach(cb => cb(data));
    };
    poll();
  }, []);

  // 2. refetch() — invalidates cache + notifies all
  const refetch = async () => {
    const response = await fetch('/api/status');
    const data = await response.json();
    setStatus(data);
    subscribers.forEach(cb => cb(data));
  };

  // 3. Subscribe + Unsubscribe
  const subscribe = (callback) => {
    subscribers.add(callback);
    return () => subscribers.delete(callback);
  };

  return { status, refetch, subscribe };
}
```

**Verwendung:**
```typescript
const { status, refetch } = useDatasetStatus();

// Nach Upload:
await refetch(); // Aktualisiert alle Subscriber
```

### Komponente: DatasetPicker

**Datei:** `frontend/components/DatasetPicker.tsx`

Drag & Drop + File Picker Panel:

```typescript
export function DatasetPicker() {
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { refetch } = useDatasetStatus();

  const handleFile = async (file: File) => {
    // 1. Validierung: .txt?
    if (!file.name.endsWith('.txt')) {
      setError('Nur .txt Dateien erlaubt');
      return;
    }

    // 2. Upload
    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Upload fehlgeschlagen');
      }

      // 3. State aktualisieren (pub/sub)
      await refetch();
      setError(null);
      // Panel schließen
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    // Drag & Drop UI + File Picker Button
    // Error-Messages anzeigen
    // Loading-State während Upload
  );
}
```

### Komponente: DatasetBanner

**Datei:** `frontend/components/DatasetBanner.tsx`

Warn-Banner wenn keine Datei geladen:

```typescript
export function DatasetBanner() {
  const { status } = useDatasetStatus();

  if (status.loaded) {
    return null; // Nichts anzeigen
  }

  return (
    <div className="bg-amber-100 border border-amber-300 text-amber-900 p-4">
      <p>
        Keine Schichtdaten geladen. Bitte wählen Sie eine .txt Datei aus.
        <button onClick={openDatasetPicker}>
          Dataset wählen
        </button>
      </p>
    </div>
  );
}
```

Wird über allen Seiten angezeigt (in `layout.tsx`).

### Navigation-Button

**Datei:** `frontend/components/Navigation.tsx`

Dataset-Button mit Filename und farblichem Status:

```typescript
export function Navigation() {
  const { status } = useDatasetStatus();
  const [pickerOpen, setPickerOpen] = useState(false);

  return (
    <nav>
      <button
        onClick={() => setPickerOpen(true)}
        className={status.loaded ? 'bg-blue-500' : 'bg-orange-500'}
        title={status.filename || 'Keine Datei geladen'}
      >
        Dataset
        {status.filename && `: ${status.filename}`}
      </button>
      {pickerOpen && (
        <DatasetPicker onClose={() => setPickerOpen(false)} />
      )}
    </nav>
  );
}
```

Farben:
- **Blau** — Datei geladen
- **Orange** — Keine Datei

## Workflow

### Benutzer-Sicht

1. **App starten**
   ```
   Backend lädt (oder warnt wenn Default fehlt)
   Frontend startet, ruft useDatasetStatus() auf
   useDatasetStatus() pollst /status → zeigt Status
   ```

2. **Wenn keine Datei geladen**
   ```
   - DatasetBanner wird sichtbar (orange)
   - Navigation "Dataset" Button ist orange
   - Benutzer kann Dataset Panel nicht öffnen
   ```

3. **Datei hochladen**
   ```
   Klick: "Dataset" → Panel öffnet
   Drag & Drop oder Dateiauswahl: meine_daten.txt
   Upload startet (Loading-State)
   ```

4. **Nach erfolgreichem Upload**
   ```
   - Backend: _layer_data + _grid_config aktualisiert
   - Frontend: useDatasetStatus().refetch()
   - Alle Komponenten werden benachrichtigt (pub/sub)
   - DatasetBanner verschwindet
   - Navigation "Dataset" Button wird blau
   - Alle Formulare zeigen neue Bereiche (x_min, y_min, z_min, etc.)
   ```

### Entwickler-Sicht

**Neue Komponente bauen und Dataset-State abfragen:**

```typescript
import { useDatasetStatus } from '@/lib/useDatasetStatus';

export function MyComponent() {
  const { status, refetch, subscribe } = useDatasetStatus();

  // Status anzeigen
  if (!status.loaded) {
    return <p>Laden Sie zuerst einen Dataset hoch</p>;
  }

  return <p>Aktive Datei: {status.filename}</p>;
}
```

**Nach einem Upload aktualisieren:**

```typescript
const { refetch } = useDatasetStatus();

// Nach Upload:
await refetch();
// Alle Subscriber werden benachrichtigt
```

## Dateiformat (Requirements)

Die hochzuladende `.txt` Datei muss das gleiche Format wie `layer boundaries.txt` haben:

```
# Kommentare erlaubt
section x     y      z_abs    z_rel   layer
0       0     -66    5.5      -1.0    TOP
0       0     -66    4.2      -2.3    F
0       0     -66    2.8      -3.7    AC2
...
```

**Spalten:** `section x y z_abs z_rel layer`  
**Trennung:** Leerzeichen oder Tabs  
**Kommentare:** `#` am Anfang der Zeile  
**Leere Zeilen:** Werden ignoriert

Siehe [DATA-FORMAT.md](DATA-FORMAT.md) für Details.

## Migration (von alter Methode)

### Alt: ENV-Variable + Restart

```bash
export LAYER_DATA_FILE=/pfad/zur/daten.txt
python main.py
```

### Neu: Runtime-Upload (empfohlen)

```bash
# Backend starten
python main.py

# (Später: Datei hochladen über UI oder API)
curl -X POST http://localhost:8000/upload \
  -F "file=@/pfad/zur/daten.txt"
```

**Vorteile:**
- Kein Neustart nötig
- Mehrere Dateien ausprobieren
- Produktionsumgebungen: einfacher Datenwechsel

## Edge Cases & Fehlerbehandlung

### Datei größer als 50 MB

```
HTTP 413 Payload Too Large
detail: "Datei zu groß (max. 50 MB)"
```

**Lösung:** Datei komprimieren oder aufteilen (siehe DATA-FORMAT.md)

### Parse-Fehler (z.B. fehlende Spalten)

```
HTTP 422 Unprocessable Entity
detail: "Fehler beim Lesen der Datei: [Fehler-Beschreibung]"
```

**Lösung:** Dateiformat prüfen (muss 6 Spalten haben)

### Upload abgebrochen (Netzwerkfehler)

```
Frontend zeigt Error-Meldung
Backend-State bleibt unverändert (alte Datei aktiv)
```

**Lösung:** Erneut versuchen oder `GET /status` prüfen

### Backend gestartet ohne Default-Datei

```
Backend lädt weiter (non-fatal)
Logging: "Default-Datei nicht gefunden ... — warte auf Upload."
GET /status → {"loaded": false, "filename": null}
```

**Lösung:** Datei über UI hochladen

## Performance-Tipps

- **Dateigröße:** Unter 50 MB halten
- **Polling:** `useDatasetStatus()` pollst `/status` nur beim Mount (nicht kontinuierlich)
- **Pub/Sub:** Reduziert Re-Renders durch effizientes State-Management
- **Caching:** Frontend cacht Status zwischen Polls

## Troubleshooting

### "Datei zu groß" (HTTP 413)

Ihre Datei ist über 50 MB. Lösen Sie auf oder teilen Sie in Chunks.

### "Fehler beim Lesen der Datei" (HTTP 422)

Dateiformat prüfen:
1. 6 Spalten? (`section x y z_abs z_rel layer`)
2. Leerzeichen/Tabs Trennung?
3. Keine Spezialzeichen in Layer-Namen?

### Banner bleibt orange nach Upload

1. Prüfen Sie die Browser-Konsole auf Fehler
2. `curl http://localhost:8000/status` testen
3. Backend-Logs prüfen

### Alte Datei aktiv nach Upload

Backend ist möglicherweise abgestürzt. Prüfen Sie:
1. Backend noch laufen? (`curl http://localhost:8000/`)
2. Upload erfolgreich? (HTTP 200?)
3. Backend-Logs prüfen

---

**Weitere Infos:**
- [USER-GUIDE.md](USER-GUIDE.md) — Wie Benutzer das Feature nutzen
- [API-REFERENCE.md](API-REFERENCE.md) — `/status` und `/upload` Endpoints
- [ARCHITECTURE.md](ARCHITECTURE.md) — System-Übersicht
- [DATA-FORMAT.md](DATA-FORMAT.md) — Dateiformat-Spezifikation
