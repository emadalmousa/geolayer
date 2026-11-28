# Projekt-Struktur und Dateipfade

Kompletter Überblick über das Geolayer-Projekt — Verzeichnisse, Dateien, und ihre Rollen.

## Verzeichnis-Struktur

```
/home/emad-almousa/src/uni/geolayer/
├── layer boundaries.txt          ← Standard-Eingabedatei (Schichtdaten)
├── docs/
│   ├── README.md                 ← Dokumentations-Übersicht
│   ├── ARCHITECTURE.md           ← Systemarchitektur
│   ├── DYNAMIC-SYSTEM.md         ← Umstellung zum dynamischen System
│   ├── USER-GUIDE.md             ← Benutzer-Handbuch (Installation, Bedienung)
│   ├── API-REFERENCE.md          ← REST-API Referenz (alle Endpoints)
│   ├── STRUCTURE.md              ← Diese Datei (Dateipfade)
│   └── implementations/
│       └── phases/
│           ├── phase-1-check-layer-py.md
│           ├── phase-2-fastapi.md
│           ├── phase-3-nextjs-setup.md
���           ├── phase-4-check-layer-form.md
│           ├── phase-5-querschnitt.md
│           ├── phase-6-explorer.md
│           ├── phase-7-3d-viz.md (geplant)
│           ├── phase-8-dynamic-system.md
│           └── phase-9-homepage-redesign.md (aktuell)
│
├── backend/
│   ├── main.py                   ← FastAPI-Server
│   ├── check_layer.py            ← Kern-Logik (Interpolation, CheckLayer)
│   ├── requirements.txt           ← Python-Dependencies
│   └── (optional) tests/
│
└── frontend/
    ├── package.json              ← Node.js Dependencies
    ├── tsconfig.json             ← TypeScript-Konfiguration
    ├── next.config.ts            ← Next.js-Konfiguration
    ├── tailwind.config.ts        ← Tailwind CSS Config
    ├── lib/
    │   ├── api.ts                ← API-Wrapper (fetch Funktionen)
    │   ├── types.ts              ← TypeScript-Interfaces
    │   ├── useGrenzConfig.ts      ← React Hook (Singleton-Cache)
    │   └── (optional) grenzeColors.ts  ← Farbhelfer
    ├── components/
    │   ├── LayerResult.tsx        ← Schichtergebnis-Anzeige
    │   ├── CrossSection.tsx       ← Querschnitt-Diagramm
    │   ├── DataTable.tsx          ← Messpunkte-Tabelle
    │   └── Navigation.tsx         ← Navigations-Menü
    ├── app/
    │   ├── page.tsx              ← Startseite (/)
    │   ├── layout.tsx            ← Root-Layout
    │   ├── check-layer/
    │   │   └── page.tsx          ← Check-Layer Seite (/check-layer)
    │   ├── querschnitt/
    │   │   └── page.tsx          ← Querschnitt Seite (/querschnitt)
    │   └── explorer/
    │       └── page.tsx          ← Data Explorer (/explorer)
    ├── public/
    │   ├── next.svg              ← Icons/Assets
    │   ├── vercel.svg
    │   └── ...
    ├── node_modules/             ← Dependencies (auto-generated)
    ├── .gitignore
    ├── .next/                    ← Build-Output (auto-generated)
    └── README.md
```

## Absolute Dateipfade

### Backend

| Datei | Absoluter Pfad | Beschreibung |
|-------|---|---|
| FastAPI Server | `/home/emad-almousa/src/uni/geolayer/backend/main.py` | REST API + HTTP Server |
| Kern-Logik | `/home/emad-almousa/src/uni/geolayer/backend/check_layer.py` | Schichtberechnung, Interpolation |
| Dependencies | `/home/emad-almousa/src/uni/geolayer/backend/requirements.txt` | Python Packages |

### Frontend

| Datei | Absoluter Pfad | Beschreibung |
|-------|---|---|
| API-Wrapper | `/home/emad-almousa/src/uni/geolayer/frontend/lib/api.ts` | Fetch-Funktionen für alle Endpoints |
| TypeScript Types | `/home/emad-almousa/src/uni/geolayer/frontend/lib/types.ts` | Interfaces für API-Responses |
| Config Hook | `/home/emad-almousa/src/uni/geolayer/frontend/lib/useGrenzConfig.ts` | `/meta` Caching-Hook |
| LayerResult Comp. | `/home/emad-almousa/src/uni/geolayer/frontend/components/LayerResult.tsx` | Schicht-Ergebnis Anzeige |
| CrossSection Comp. | `/home/emad-almousa/src/uni/geolayer/frontend/components/CrossSection.tsx` | Querschnitt-Visualisierung |
| DataTable Comp. | `/home/emad-almousa/src/uni/geolayer/frontend/components/DataTable.tsx` | Messpunkte-Tabelle |
| Navigation Comp. | `/home/emad-almousa/src/uni/geolayer/frontend/components/Navigation.tsx` | Seiten-Navigation |
| Startseite | `/home/emad-almousa/src/uni/geolayer/frontend/app/page.tsx` | Landingpage (/) |
| Check-Layer Seite | `/home/emad-almousa/src/uni/geolayer/frontend/app/check-layer/page.tsx` | Schicht-Abfrage (/check-layer) |
| Querschnitt Seite | `/home/emad-almousa/src/uni/geolayer/frontend/app/querschnitt/page.tsx` | Querschnitt-Viewer (/querschnitt) |
| Explorer Seite | `/home/emad-almousa/src/uni/geolayer/frontend/app/explorer/page.tsx` | Daten-Explorer (/explorer) |
| Layout | `/home/emad-almousa/src/uni/geolayer/frontend/app/layout.tsx` | Root-Layout |
| Dependencies | `/home/emad-almousa/src/uni/geolayer/frontend/package.json` | Node.js Packages |
| TypeScript Config | `/home/emad-almousa/src/uni/geolayer/frontend/tsconfig.json` | TypeScript-Einstellungen |
| Next.js Config | `/home/emad-almousa/src/uni/geolayer/frontend/next.config.ts` | Next.js-Konfiguration |

### Daten

| Datei | Absoluter Pfad | Beschreibung |
|-------|---|---|
| Standard-Daten | `/home/emad-almousa/src/uni/geolayer/layer boundaries.txt` | Eingabedatei mit Schichtdaten |

### Dokumentation

| Datei | Absoluter Pfad | Beschreibung |
|-------|---|---|
| Doku-Index | `/home/emad-almousa/src/uni/geolayer/docs/README.md` | Dokumentations-Übersicht |
| Architektur | `/home/emad-almousa/src/uni/geolayer/docs/ARCHITECTURE.md` | Systemaufbau |
| Dynamik-Guide | `/home/emad-almousa/src/uni/geolayer/docs/DYNAMIC-SYSTEM.md` | Umstellung erklärt |
| Benutzer-Guide | `/home/emad-almousa/src/uni/geolayer/docs/USER-GUIDE.md` | Installation + Bedienung |
| API-Referenz | `/home/emad-almousa/src/uni/geolayer/docs/API-REFERENCE.md` | REST API Endpoints |
| Struktur-Doku | `/home/emad-almousa/src/uni/geolayer/docs/STRUCTURE.md` | Diese Datei |
| Phase 1 | `/home/emad-almousa/src/uni/geolayer/docs/implementations/phases/phase-1-check-layer-py.md` | Check-Layer Python |
| Phase 2 | `/home/emad-almousa/src/uni/geolayer/docs/implementations/phases/phase-2-fastapi.md` | FastAPI Backend |
| Phase 3 | `/home/emad-almousa/src/uni/geolayer/docs/implementations/phases/phase-3-nextjs-setup.md` | Next.js Frontend |
| Phase 4 | `/home/emad-almousa/src/uni/geolayer/docs/implementations/phases/phase-4-check-layer-form.md` | Check-Layer Form |
| Phase 5 | `/home/emad-almousa/src/uni/geolayer/docs/implementations/phases/phase-5-querschnitt.md` | Querschnitt |
| Phase 6 | `/home/emad-almousa/src/uni/geolayer/docs/implementations/phases/phase-6-explorer.md` | Data Explorer |
| Phase 7 | `/home/emad-almousa/src/uni/geolayer/docs/implementations/phases/phase-7-3d-viz.md` | 3D-Visualisierung (geplant) |
| Phase 8 | `/home/emad-almousa/src/uni/geolayer/docs/implementations/phases/phase-8-dynamic-system.md` | Dynamisches System |
| Phase 9 | `/home/emad-almousa/src/uni/geolayer/docs/implementations/phases/phase-9-homepage-redesign.md` | Homepage-Redesign (aktuell) |

## Environment-Variablen

### Backend

| Variable | Standard | Beispiel | Beschreibung |
|----------|----------|---------|-------------|
| `LAYER_DATA_FILE` | `../layer boundaries.txt` | `/home/.../daten.txt` | Pfad zur Eingabedatei |

**Verwendung:**
```bash
export LAYER_DATA_FILE=/absolute/path/to/daten.txt
python /home/emad-almousa/src/uni/geolayer/backend/main.py
```

### Frontend

Keine Environment-Variablen nötig (Backend-URL ist hardcoded auf `http://localhost:8000`).

## Versionen und Dependencies

### Backend: `requirements.txt`

```
fastapi
uvicorn[standard]
pydantic
numpy
```

### Frontend: `package.json`

```json
{
  "dependencies": {
    "react": "^18.x",
    "react-dom": "^18.x",
    "next": "^15.x"
  },
  "devDependencies": {
    "typescript": "^5.x",
    "tailwindcss": "^3.x"
  }
}
```

## Wichtige URLs

### Local Development

| Service | URL | Port |
|---------|-----|------|
| Frontend | `http://localhost:3000` | 3000 |
| Backend (API) | `http://localhost:8000` | 8000 |
| Backend (Docs) | `http://localhost:8000/docs` | 8000 |

### Wichtige Endpoints

- `GET http://localhost:8000/meta` — Modellmetadaten
- `POST http://localhost:8000/check-layer` — Schicht bestimmen
- `GET http://localhost:8000/profil?x=100&y=0` — Bodenprofil

Siehe [API-REFERENCE.md](API-REFERENCE.md) für alle Endpoints.

## Verzeichnis-Rollen

### `/backend/`

Alle Backend-Logik:
- `main.py` — REST API Server
- `check_layer.py` — Mathematik und Datenlogik
- `requirements.txt` — Dependencies

### `/frontend/`

Alle Frontend-Code:
- `lib/` — API-Wrapper, Types, Hooks
- `components/` — React-Komponenten (wiederverwendbar)
- `app/` — Seiten (App-Router)
- `public/` — Assets (Icons, etc.)
- `node_modules/` — Dependencies (auto-generated)

### `/docs/`

Alle Dokumentation:
- `README.md` — Start hier!
- `ARCHITECTURE.md` — Systemdesign
- `DYNAMIC-SYSTEM.md` — Phase 8 Details
- `DATASET-SWITCHER.md` — Runtime File Upload
- `USER-GUIDE.md` — Benutzer-Anleitung
- `API-REFERENCE.md` — Endpoint-Doku
- `STRUCTURE.md` — Diese Datei (Pfade)
- `implementations/phases/` — Phasen-Details (1-9)

### `/` (Root)

- `layer boundaries.txt` — Standard-Eingabedatei

## Git-Struktur (falls relevant)

```
.gitignore sollte enthalten:
- /backend/.venv
- /frontend/node_modules
- /frontend/.next
- /frontend/.env.local
- **/__pycache__
- **/*.pyc
```

## Workflow: Bearbeitung von Dateien

### Backend ändern

1. Bearbeite `/home/emad-almousa/src/uni/geolayer/backend/check_layer.py` oder `main.py`
2. Teste lokal: `python main.py`
3. Aktualisiere Doku: `/home/emad-almousa/src/uni/geolayer/docs/implementations/phases/phase-X.md`

### Frontend ändern

1. Bearbeite `/home/emad-almousa/src/uni/geolayer/frontend/lib/` oder `app/` oder `components/`
2. Teste lokal: `npm run dev`
3. Aktualisiere Doku: entsprechende `.md` Dateien

### Daten ändern

1. Neue Datei erstellen: `/pfad/zur/daten.txt`
2. Backend starten: `export LAYER_DATA_FILE=/pfad/zur/daten.txt && python main.py`
3. Frontend öffnet automatisch die neuen Daten

## Checkliste: Neue Datei hinzufügen

Wenn Sie eine neue Datei hinzufügen:

- [ ] Absolute Pfade verwenden (nicht relativ)
- [ ] TypeScript im Frontend: `.ts` oder `.tsx`
- [ ] Python im Backend: `.py`
- [ ] Komponenten: `PascalCase.tsx`
- [ ] Utilities: `camelCase.ts`
- [ ] Dokumentation aktualisieren: welche `.md` Datei ändert sich?
- [ ] Diese Datei (STRUCTURE.md) updaten, wenn neue Ordner

## Schnelle Links

- **Benutzer-Handbuch**: [USER-GUIDE.md](USER-GUIDE.md)
- **Architektur**: [ARCHITECTURE.md](ARCHITECTURE.md)
- **API-Referenz**: [API-REFERENCE.md](API-REFERENCE.md)
- **Aktuelle Phase**: [phase-9-homepage-redesign.md](implementations/phases/phase-9-homepage-redesign.md)
- **Alle Phasen**: [implementations/phases/](implementations/phases/)

---

**Dokumentation Version**: Phase 9 (Homepage-Redesign)  
**Zuletzt aktualisiert**: 2026-11-28  
**Projekt-Root**: `/home/emad-almousa/src/uni/PROJEKTMASTER/geolayer/`
