# Geolayer-Dokumentation

Dies ist die zentrale Dokumentation für das Geolayer-Projekt — eine web-basierte Bodenschicht-Analyse-Anwendung.

## Schnelleinstieg

Sind Sie neu im Projekt? Beginnen Sie hier:

1. **[USER-GUIDE.md](USER-GUIDE.md)** — Wie man die App benutzt
2. **[ARCHITECTURE.md](ARCHITECTURE.md)** — Wie das System aufgebaut ist
3. **[DATASET-SWITCHER.md](DATASET-SWITCHER.md)** — Datei-Upload zur Laufzeit (neu!)
4. **[DYNAMIC-SYSTEM.md](DYNAMIC-SYSTEM.md)** — Wie das dynamische System funktioniert

## Für verschiedene Rollen

### Benutzer

- [USER-GUIDE.md](USER-GUIDE.md) — Installation, Bedienung, API-Referenz
- [ARCHITECTURE.md](ARCHITECTURE.md) — Systemübersicht

### Entwickler

- [ARCHITECTURE.md](ARCHITECTURE.md) — Architektur und Datenfluss
- [DYNAMIC-SYSTEM.md](DYNAMIC-SYSTEM.md) — Technische Details der Umstellung
- `implementations/phases/` — Phasen-Dokumentation (Phase 1-8)

### DevOps / Betrieb

- [USER-GUIDE.md](USER-GUIDE.md) → "Installation und Start"
- [ARCHITECTURE.md](ARCHITECTURE.md) → "Backend (`main.py` — FastAPI Server)"
- ENV-Variable: `LAYER_DATA_FILE` für eigene Datenquellen

## Dokumente im Überblick

### Hauptdokumente

| Datei | Zielgruppe | Inhalt |
|-------|-----------|--------|
| **USER-GUIDE.md** | Alle | Installation, Bedienung, API-Referenz, Troubleshooting |
| **ARCHITECTURE.md** | Entwickler | Architektur, Datenflusss, Komponenten-Übersicht |
| **DYNAMIC-SYSTEM.md** | Entwickler | Umstellung zu dynamischem System, Migration Guide |
| **DATASET-SWITCHER.md** | Entwickler/PowerUser | Dataset-Upload zur Laufzeit, pub/sub Hook, UI-Komponenten |

### Phasen-Dokumentation

`implementations/phases/` enthält Dokumentation für jede Entwicklungsphase:

- `phase-1-check-layer-py.md` — Kern-Logik (Python)
- `phase-2-fastapi.md` — Backend (FastAPI)
- `phase-3-nextjs-setup.md` — Frontend-Setup (Next.js)
- `phase-4-check-layer-form.md` — Gauß-Punkt-Form
- `phase-5-querschnitt.md` — Querschnitt-Visualisierung
- `phase-6-explorer.md` — Daten-Explorer
- `phase-7-3d-viz.md` — 3D-Visualisierung (geplant)
- `phase-8-dynamic-system.md` — Dynamisches System (aktuelle Phase)

## Schlüsselkonzepte

### GridConfig — Modellmetadaten

`GridConfig` Dataclass speichert alle erkannten Metadaten der Eingabedatei:

```python
@dataclass
class GridConfig:
    grenzen: list[str]                              # Grenzen-Namen
    schicht_grenzen: dict[str, tuple[str, str]]     # Schichtzuordnung
    x_vals: list[float]                             # x-Koordinaten
    y_vals: list[float]                             # y-Koordinaten
    x_min, x_max, y_min, y_max, z_min, z_max: float # Bereiche
```

### ModelBounds — Frontend-Äquivalent

Frontend nutzt `ModelBounds` Interface (TypeScript):

```typescript
interface ModelBounds {
  x_min, x_max, y_min, y_max, z_min, z_max: number;
  x_vals: number[];
  y_vals: number[];
  grenzen: string[];
  schichten: string[];
  farben: Record<string, string>;
}
```

### /meta Endpoint

Neuer Backend-Endpoint, der `ModelBounds` zurückgibt — Frontend lädt ihn einmalig mit dem Hook `useGrenzConfig()`:

```
GET /meta → { x_min, x_max, ..., grenzen, schichten, farben }
```

## Datenflusss

```
1. Startup
   ├─ Backend: startet ohne Daten (non-fatal)
   └─ Frontend: Homepage ohne Datei → zwei-Zustand Design

2. Benutzer-Upload
   ├─ Benutzer: Datei hochladen (Drag & Drop oder Datei-Picker)
   ├─ Frontend: POST /upload
   ├─ Backend: lese_daten() + GridConfig aktualisieren
   ├─ Frontend: invalidateGrenzConfig() → GET /meta
   └─ Frontend: Redirect zu /explorer

3. Benutzer-Input
   ├─ Benutzer: gibt Koordinaten ein (auf /check-layer oder /explorer)
   ├─ Frontend: benutzt ModelBounds für UI-Validierung
   └─ Frontend: sendet an Backend

4. Backend-Berechnung
   ├─ Backend: empfängt Koordinaten
   ├─ Backend: nutzt data + GridConfig
   ├─ Backend: interpoliert / prüft Schicht
   └─ Backend: sendet Ergebnis

5. Frontend-Anzeige
   ├─ Frontend: erhält Ergebnis
   ├─ Frontend: benutzt ModelBounds für Farben/Formatierung
   └─ Frontend: zeigt an
```

## Dynamische Aspekte

Das System ist jetzt **vollständig dynamisch**:

| Komponente | Dynamik |
|------------|---------|
| Grenzen | Beliebig viele, aus Datei erkannt |
| Gitter | Beliebige x/y-Auflösung |
| Koordinaten-Bereiche | Automatisch aus Daten berechnet |
| Farben | Bekannte aus Palette, unbekannte per HSL |
| Schicht-Zuordnung | Automatisch aus consecutive Grenzen |

Siehe [DYNAMIC-SYSTEM.md](DYNAMIC-SYSTEM.md) für Details.

## Häufig gestellte Fragen

### Wie lade ich eine andere Datei?

**Neu (empfohlen):** Nutzen Sie die UI!
1. Klick auf "Dataset" in der Navigation
2. Datei hochladen (Drag & Drop oder Dateiauswahl)
3. Fertig — kein Neustart nötig

**Alt:** ENV-Variable (braucht Neustart)
```bash
export LAYER_DATA_FILE=/pfad/zur/daten.txt
python main.py
```

Siehe [DATASET-SWITCHER.md](DATASET-SWITCHER.md) für Details.

### Wie funktioniert das `useGrenzConfig()` Hook?

Es lädt `/meta` einmalig und cacht das Ergebnis. Mehrere Komponenten → nur eine API-Anfrage.

Siehe [DYNAMIC-SYSTEM.md](DYNAMIC-SYSTEM.md) → "Frontend-Seite" → "`useGrenzConfig()` Hook — neu".

### Wie wird interpoliert?

Bilineare Interpolation mit dynamischen Gitter-Werten (nicht hardcodiert). Nutzt `bisect` zum Finden von Intervallen.

Siehe [DYNAMIC-SYSTEM.md](DYNAMIC-SYSTEM.md) → "Interpolation — dynamisch".

### Wie werden neue Grenzen farbig?

Bekannte Grenzen (TOP, F, AC2, AS1, AS2, DC) nutzen vordefinierte Farben. Unbekannte bekommen automatische Farben per HSL-Farbkreis.

Siehe `liste_schichten(config)` in `check_layer.py`.

## Entwicklungs-Workflow

1. **Feature planen**: Welche Datei/Komponente ändert sich?
2. **Backend testen**: `python -m pytest backend/test_check_layer.py`
3. **Frontend testen**: `npm test` im `frontend/` Ordner
4. **Doku aktualisieren**: Welche `.md`-Dateien müssen angepasst werden?

Siehe auch `ARCHITECTURE.md` → "Datenflusss" für den Überblick.

## Dateipfade (absolute Pfade)

```
/home/emad-almousa/src/uni/geolayer/
├── layer boundaries.txt           ← Standard-Datendatei
├── backend/
│   ├── main.py                    ← FastAPI Server
│   ├── check_layer.py             ← Kern-Logik
│   └── requirements.txt
├── frontend/
│   ├── lib/
│   │   ├── api.ts                 ← API-Wrapper
│   │   ├── types.ts               ← TypeScript-Interfaces
│   │   └── useGrenzConfig.ts       ← React Hook
│   ├── components/                ← React-Komponenten
│   ├── app/                       ← Seiten
│   └── package.json
└── docs/
    ├── README.md                  ← Diese Datei
    ├── ARCHITECTURE.md            ← Architektur
    ├── DYNAMIC-SYSTEM.md          ← Umstellung
    ├── USER-GUIDE.md              ← Benutzer-Handbuch
    └── implementations/phases/    ← Phasen-Doku
```

## Kontakt & Support

Fragen zur Dokumentation?
- Prüfe die relevante `.md`-Datei
- Siehe Troubleshooting in [USER-GUIDE.md](USER-GUIDE.md)
- Prüfe die Phase-Doku in `implementations/phases/`

## Versionshistorie

- **Phase 9** (aktuell) — Homepage-Redesign
  - Zwei-Zustand Homepage Design: "Datei fehlt" vs "Datei geladen"
  - Prominente Upload-Zone mit Drag & Drop beim ersten Start
  - Redirect zu /explorer nach erfolgreichem Upload
  - localStorage merkt sich zuletzt geladene Datei
  - Explorer Summary-Bar: Messpunkt-Zähler, Schichten-Zähler, z-Bereich
  - Text-Suchfeld im Explorer (nach Schicht, x, y, z)
  - Farbige linke Ränder in Datentabelle (pro Zeile)
  - `useGrenzConfig()` Error-State Handling (non-blocking)
  - DatasetBanner auf Homepage suppressed

- **Phase 8+** — Datensatz-Switcher
  - `GET /status` — Dateiladestate
  - `POST /upload` — Datei hochladen + wechseln
  - UI-Komponenten: DatasetPicker, DatasetBanner, Navigation-Button
  - `useDatasetStatus()` Hook mit pub/sub
  - Non-fatal Startup (Backend startet auch ohne Default-Datei)

- **Phase 8** — Dynamisches Schichtsystem
  - `GridConfig` Dataclass
  - `/meta` Endpoint
  - `useGrenzConfig()` Hook
  - Beliebige Gitter-Größen
  
- **Phase 7** — 3D-Visualisierung (geplant)
- **Phase 6** — Daten-Explorer
- **Phase 5** — Querschnitt
- **Phase 4** — Check-Layer Form
- **Phase 3** — Next.js Setup
- **Phase 2** — FastAPI Backend
- **Phase 1** — Check-Layer Python

---

**Dokumentation Version**: Phase 9 (Homepage-Redesign)  
**Zuletzt aktualisiert**: 2026-11-28
