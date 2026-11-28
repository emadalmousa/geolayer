"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useDatasetStatus } from "@/lib/useDatasetStatus";
import { invalidateGrenzConfig } from "@/lib/useGrenzConfig";
import { API_BASE, resetDataset } from "@/lib/api/index";

// Zeigt den erklärenden Einleitungstext auf der Startseite an
function IntroText() {
  return (
    <>
      <h1 className="text-3xl font-bold text-gray-900 mb-3 text-center">
        Bodenschicht-Analyse für TBM-Simulation
      </h1>
      <p className="text-gray-600 mb-2 text-base leading-relaxed text-center">
        Ein <strong>Gauß-Punkt</strong> ist ein diskreter Messpunkt aus einer Finite-Elemente-Simulation,
        der die lokalen Bodeneigenschaften an einer bestimmten (x, y, z)-Koordinate repräsentiert.
      </p>
      <p className="text-gray-600 mb-10 text-base leading-relaxed text-center">
        Lade eine Messdatei um die Schichtgrenzen zu analysieren, Bodenschichten zu bestimmen
        und die Daten interaktiv in 2D und 3D darzustellen.
      </p>
    </>
  );
}

const ALLOWED_EXTENSIONS = [".txt", ".csv"];

// Gibt die Dateiendung eines Dateinamens in Kleinbuchstaben zurück
function getExtension(filename: string): string {
  const idx = filename.lastIndexOf(".");
  return idx >= 0 ? filename.slice(idx).toLowerCase() : "";
}

// Known layer names from this project — used for content validation heuristic.
const KNOWN_LAYERS = new Set(["top", "f", "ac2", "as1", "dc"]);

interface ContentValidation {
  validRows: number;
  totalDataLines: number;
  layersFound: string[];
  knownLayersFound: string[];
  firstDataLine: string | null;
  separator: "space" | "comma" | "semicolon" | "tab" | "unknown";
}

// Liest den Anfang einer Datei und prüft ob sie gültige Messpunktdaten enthält
async function validateContent(file: File): Promise<ContentValidation> {
  const text = await file.slice(0, 64 * 1024).text(); // first 64 KB is enough to judge
  const lines = text.split("\n");
  let validRows = 0;
  let totalDataLines = 0;
  let firstDataLine: string | null = null;
  let separator: ContentValidation["separator"] = "unknown";
  const layerSet = new Set<string>();

  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    totalDataLines++;
    if (firstDataLine === null) {
      firstDataLine = line.length > 60 ? line.slice(0, 60) + "…" : line;
      if (line.includes(","))      separator = "comma";
      else if (line.includes("\t")) separator = "tab";
      else if (line.includes(";")) separator = "semicolon";
      else                         separator = "space";
    }
    const parts = line.split(/\s+/);
    if (parts.length < 6) continue;
    const x = parseFloat(parts[1]);
    const y = parseFloat(parts[2]);
    const z = parseFloat(parts[3]);
    if (isNaN(x) || isNaN(y) || isNaN(z)) continue;
    validRows++;
    layerSet.add(parts[5]);
  }

  const layersFound = Array.from(layerSet).slice(0, 10);
  const knownLayersFound = layersFound.filter(l => KNOWN_LAYERS.has(l.toLowerCase()));
  return { validRows, totalDataLines, layersFound, knownLayersFound, firstDataLine, separator };
}

type UploadError =
  | { kind: "format"; ext: string }
  | { kind: "content"; v: ContentValidation }
  | { kind: "parse"; detail: string }
  | { kind: "size" }
  | { kind: "network" };

// Datei-Upload-Bereich der Drag-and-Drop und Dateiauswahl unterstützt
function UploadZone({ onLoaded, onError }: { onLoaded: (filename: string) => void; onError?: () => void }) {
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploadError, setUploadError] = useState<UploadError | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // Counter needed because dragleave fires when moving over child elements.
  const dragCounterRef = useRef(0);

  // Prüft die Datei, lädt sie hoch und meldet Erfolg oder Fehler zurück
  async function uploadFile(file: File) {
    const ext = getExtension(file.name);
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setUploadError({ kind: "format", ext: ext || "(kein)" });
      return;
    }
    setLoading(true);
    setUploadError(null);
    // Validate content before hitting the network.
    const v = await validateContent(file);
    if (v.validRows === 0 || v.knownLayersFound.length === 0) {
      setUploadError({ kind: "content", v });
      onError?.();
      setLoading(false);
      return;
    }
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await fetch(`${API_BASE}/upload`, { method: "POST", body: form });
      if (res.status === 413) { setUploadError({ kind: "size" }); onError?.(); return; }
      if (res.status === 422) {
        const err = await res.json().catch(() => ({ detail: "" }));
        setUploadError({ kind: "parse", detail: (err as { detail?: string }).detail ?? "" });
        onError?.();
        return;
      }
      if (!res.ok) {
        setUploadError({ kind: "network" });
        onError?.();
        return;
      }
      onLoaded(file.name);
    } catch {
      setUploadError({ kind: "network" });
      onError?.();
    } finally {
      setLoading(false);
    }
  }

  // Öffnet den Dateiauswahl-Dialog des Browsers
  function openPicker() {
    if (!loading) { setUploadError(null); inputRef.current?.click(); }
  }

  // Setzt den Fehlerzustand zurück und aktiviert den Drag-Modus
  function clearErrorAndDrag() {
    setUploadError(null);
    dragCounterRef.current += 1;
    setIsDragging(true);
  }

  const hasError = uploadError !== null;

  const isOrangeError = uploadError?.kind === "content";
  const zoneClass = `rounded-2xl border-2 border-dashed flex flex-col items-center gap-5 cursor-pointer transition-all focus:outline-none focus:ring-2 ${
    hasError ? "p-6" : "p-14"
  } ${
    loading
      ? "bg-white border-blue-200 opacity-70 pointer-events-none"
      : isDragging
        ? isOrangeError
          ? "border-orange-400 bg-orange-50 shadow-lg"
          : hasError
            ? "border-red-400 bg-red-50 shadow-lg"
            : "border-blue-500 bg-blue-50 shadow-lg"
        : isOrangeError
          ? "bg-orange-50 border-orange-300 hover:border-orange-400 hover:shadow-md focus:ring-orange-400"
          : hasError
            ? "bg-red-50 border-red-300 hover:border-red-400 hover:shadow-md focus:ring-red-400"
            : "bg-white border-blue-200 hover:border-blue-400 hover:bg-blue-50/40 hover:shadow-md focus:ring-blue-400"
  }`;

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        aria-label="Messdaten-Datei auswählen oder hierher ziehen"
        aria-busy={loading}
        className={zoneClass}
        onClick={openPicker}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openPicker(); }
        }}
        onDragEnter={(e) => { e.preventDefault(); clearErrorAndDrag(); }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={() => {
          dragCounterRef.current -= 1;
          if (dragCounterRef.current === 0) setIsDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          dragCounterRef.current = 0;
          setIsDragging(false);
          const file = e.dataTransfer.files[0];
          if (file) uploadFile(file);
        }}
      >
        {hasError ? (
          <ErrorContent error={uploadError} />
        ) : (
          <>
            <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center text-5xl" aria-hidden="true">
              📂
            </div>
            <div className="text-center">
              <p className="text-xl font-bold text-gray-800 mb-1">Messdatei auswählen</p>
              <p className="text-sm text-gray-500">Datei hierher ziehen oder auf den Button klicken</p>
              <p className="text-xs text-gray-400 mt-1">Erlaubte Formate: .txt, .csv</p>
            </div>
            <span
              className={`mt-1 px-8 py-3 rounded-lg text-base font-semibold shadow-sm transition-colors ${
                loading
                  ? "bg-blue-400 text-white cursor-not-allowed"
                  : "bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800"
              }`}
            >
              {loading ? "⏳ Wird geladen…" : "Datei auswählen"}
            </span>
          </>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".txt,.csv"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) uploadFile(f);
          e.target.value = "";
        }}
      />
    </div>
  );
}

const FORMAT_EXAMPLE = `# Jede Zeile: [id] [x] [y] [z] [col] [schicht]
# Leerzeilen und #-Kommentare werden ignoriert
1  10.0  20.0  -5.30  0  F
2  10.0  20.0  -8.10  0  AC2
3  15.0  20.0  -5.10  0  F
4  15.0  20.0  -7.95  0  AC2
5  10.0  25.0  -5.45  0  F`;

const SEPARATOR_LABEL: Record<string, string> = {
  comma: "Komma-getrennt (CSV)",
  semicolon: "Semikolon-getrennt",
  tab: "Tab-getrennt",
  space: "Leerzeichen-getrennt ✓",
  unknown: "unbekannt",
};

// Zeigt eine passende Fehlermeldung je nach Art des Upload-Fehlers an
function ErrorContent({ error }: { error: UploadError }) {
  if (error.kind === "content") {
    const { v } = error;
    const sepOk = v.separator === "space";
    const hasLayers = v.layersFound.length > 0;
    const knownLayerList = ["top", "F", "AC2", "AS1", "DC"];
    return (
      <div role="alert" className="w-full flex flex-col gap-4">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center text-4xl" aria-hidden="true">🔍</div>
          <p className="text-lg font-bold text-orange-800">
            {v.validRows === 0 ? "Dateiinhalt passt nicht zum Format" : "Keine bekannten Schichten erkannt"}
          </p>
          <p className="text-sm text-orange-600">
            {v.validRows === 0
              ? <>{v.totalDataLines} Zeilen gelesen — <strong>0 gültige Datenpunkte</strong> erkannt</>
              : <><strong>{v.validRows} Datenpunkte</strong> erkannt, aber keine bekannten Schichtnamen (top, F, AC2, AS1, DC)</>
            }
          </p>
        </div>

        {/* Side-by-side comparison */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="bg-red-50 border border-red-200 rounded-xl p-3">
            <p className="font-semibold text-red-700 mb-2 uppercase tracking-wide text-[10px]">Deine Datei</p>
            <div className="space-y-1 text-red-800">
              <div className="flex justify-between">
                <span>Trenner:</span>
                <span className={`font-mono ${sepOk ? "text-green-700" : "text-red-600 font-bold"}`}>
                  {SEPARATOR_LABEL[v.separator]}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Datenpunkte:</span>
                <span className="font-mono font-bold">{v.validRows}</span>
              </div>
              {v.firstDataLine && (
                <div className="mt-2">
                  <span className="text-red-500 text-[10px] uppercase">Erste Zeile:</span>
                  <div className="font-mono bg-red-100 rounded px-2 py-1 mt-1 break-all">{v.firstDataLine}</div>
                </div>
              )}
              {hasLayers && (
                <div className="mt-2">
                  <span className="text-red-500 text-[10px] uppercase">Schichten gefunden:</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {v.layersFound.map(l => (
                      <span key={l} className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                        KNOWN_LAYERS.has(l.toLowerCase()) ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                      }`}>{l}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-green-50 border border-green-200 rounded-xl p-3">
            <p className="font-semibold text-green-700 mb-2 uppercase tracking-wide text-[10px]">Erwartet</p>
            <div className="space-y-1 text-green-800">
              <div className="flex justify-between">
                <span>Trenner:</span>
                <span className="font-mono">Leerzeichen</span>
              </div>
              <div className="flex justify-between">
                <span>Spalten:</span>
                <span className="font-mono">≥ 6</span>
              </div>
              <div className="mt-2">
                <span className="text-green-600 text-[10px] uppercase">Beispielzeile:</span>
                <div className="font-mono bg-green-100 rounded px-2 py-1 mt-1 text-[10px] leading-relaxed">
                  1  10.0  20.0  -5.3  0  F
                </div>
              </div>
              <div className="mt-2">
                <span className="text-green-600 text-[10px] uppercase">Bekannte Schichten:</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {knownLayerList.map(l => (
                    <span key={l} className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                      v.knownLayersFound.map(k => k.toLowerCase()).includes(l.toLowerCase())
                        ? "bg-green-200 text-green-800 ring-1 ring-green-400"
                        : "bg-green-100 text-green-700"
                    }`}>{l}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="text-center">
          <span className="px-6 py-2 rounded-lg text-sm font-semibold bg-orange-600 text-white hover:bg-orange-700 transition-colors">
            Andere Datei wählen
          </span>
        </div>
      </div>
    );
  }

  if (error.kind === "parse") {
    return (
      <div role="alert" className="w-full flex flex-col items-center gap-4 text-center">
        <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center text-4xl" aria-hidden="true">
          ⚠️
        </div>
        <div>
          <p className="text-lg font-bold text-amber-800 mb-1">Dateiinhalt nicht erkannt</p>
          <p className="text-sm text-amber-700">
            {error.detail
              ? error.detail
              : "Die Datei enthält keine lesbaren Schichtgrenzen-Daten"}
          </p>
        </div>
        <div className="w-full text-left bg-white border border-amber-200 rounded-xl overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-2 bg-amber-50 border-b border-amber-200">
            <span className="text-xs font-semibold text-amber-700 uppercase tracking-wide">Erwartetes Format</span>
            <span className="ml-auto text-xs text-amber-500">.txt oder .csv</span>
          </div>
          <pre className="text-xs font-mono text-gray-700 px-4 py-3 leading-relaxed overflow-x-auto whitespace-pre">
            {FORMAT_EXAMPLE}
          </pre>
          <div className="px-4 py-2 bg-amber-50 border-t border-amber-200 text-xs text-amber-600">
            Mindestens 6 Spalten pro Zeile · Spalte 2–4: x, y, z · Spalte 6: Schichtname
          </div>
        </div>
        <span className="px-6 py-2 rounded-lg text-sm font-semibold bg-amber-600 text-white hover:bg-amber-700 transition-colors">
          Andere Datei wählen
        </span>
      </div>
    );
  }

  const details: { icon: string; title: string; hint: string } = (() => {
    switch (error.kind) {
      case "format":
        return {
          icon: "🚫",
          title: `"${error.ext}"-Dateien werden nicht unterstützt`,
          hint: "Erlaubte Formate: .txt oder .csv — klicke oder ziehe eine andere Datei",
        };
      case "size":
        return {
          icon: "📦",
          title: "Datei ist zu groß (max. 50 MB)",
          hint: "Bitte wähle eine kleinere Datei",
        };
      case "network":
        return {
          icon: "🔌",
          title: "Verbindung zum Server fehlgeschlagen",
          hint: "Läuft das Backend? Versuche es erneut",
        };
    }
  })();

  return (
    <div role="alert" className="text-center flex flex-col items-center gap-3">
      <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center text-5xl" aria-hidden="true">
        {details.icon}
      </div>
      <div>
        <p className="text-lg font-bold text-red-700 mb-1">{details.title}</p>
        <p className="text-sm text-red-500">{details.hint}</p>
      </div>
      <span className="mt-1 px-6 py-2 rounded-lg text-sm font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors">
        Erneut versuchen
      </span>
    </div>
  );
}

// Startseite der App mit Upload-Bereich und Weiterleitung nach erfolgreichem Upload
export default function HomePage() {
  const router = useRouter();
  const { loaded, filename, refetch } = useDatasetStatus();
  // Setzt den Server-Datensatz zurück wenn ein Upload-Fehler auftritt
  async function handleError() {
    try { await resetDataset(); } catch { /* ignore if backend unreachable */ }
    invalidateGrenzConfig();
    refetch();
  }

  // Aktualisiert den Status nach erfolgreichem Upload und leitet zum Explorer weiter
  function handleLoaded(_uploadedFilename: string) {
    refetch();
    invalidateGrenzConfig();
    router.push("/explorer");
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 bg-gray-50">
      <div className="max-w-2xl w-full">
        <IntroText />
        <UploadZone onLoaded={handleLoaded} onError={handleError} />
      </div>
    </div>
  );
}
