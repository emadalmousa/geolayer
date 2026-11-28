"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useDatasetStatus } from "@/lib/useDatasetStatus";
import { useGrenzConfig, invalidateGrenzConfig } from "@/lib/useGrenzConfig";
import { resolveColor } from "@/components/grenzeColors";
import { API_BASE } from "@/lib/api/index";

const featureCards = [
  { href: "/check-layer", icon: "🔍", title: "CheckLayer", description: "Bestimme die Bodenschicht an einem beliebigen (x, y, z)-Punkt mit interpolierten Schichtgrenzen." },
  { href: "/explorer", icon: "📊", title: "Messpunkte", description: "Durchsuche und filtere alle Messpunkte. Suche nach Schicht, Koordinaten oder z-Bereich." },
  { href: "/querschnitt", icon: "📐", title: "Querschnitt", description: "Visualisiere die Schichthöhen für einen vertikalen Querschnitt bei einem gegebenen x-Wert." },
  { href: "/visualisierung", icon: "🗺️", title: "3D-Visualisierung", description: "Interaktive 3D-Darstellung der Schichtoberflächen als Höhenraster." },
];

function IntroText({ centered, lastMargin }: { centered: boolean; lastMargin: string }) {
  const align = centered ? " text-center" : "";
  return (
    <>
      <h1 className={`text-3xl font-bold text-gray-900 mb-3${align}`}>
        Bodenschicht-Analyse für TBM-Simulation
      </h1>
      <p className={`text-gray-600 mb-2 text-base leading-relaxed${align}`}>
        Ein <strong>Gauß-Punkt</strong> ist ein diskreter Messpunkt aus einer Finite-Elemente-Simulation,
        der die lokalen Bodeneigenschaften an einer bestimmten (x, y, z)-Koordinate repräsentiert.
      </p>
      <p className={`text-gray-600 ${lastMargin} text-base leading-relaxed${align}`}>
        Diese Anwendung analysiert interpolierte Schichtgrenzen aus Gauß-Punkt-Messdaten,
        ermöglicht die Schichtbestimmung für beliebige Koordinaten und stellt die
        Bodenschichten interaktiv in 2D und 3D dar.
      </p>
    </>
  );
}

const ALLOWED_EXTENSIONS = [".txt", ".csv"];

function getExtension(filename: string): string {
  const idx = filename.lastIndexOf(".");
  return idx >= 0 ? filename.slice(idx).toLowerCase() : "";
}

type UploadError =
  | { kind: "format"; ext: string }
  | { kind: "parse"; detail: string }
  | { kind: "size" }
  | { kind: "network" };

function UploadZone({ onLoaded }: { onLoaded: (filename: string) => void }) {
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploadError, setUploadError] = useState<UploadError | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // Counter needed because dragleave fires when moving over child elements.
  const dragCounterRef = useRef(0);

  async function uploadFile(file: File) {
    const ext = getExtension(file.name);
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setUploadError({ kind: "format", ext: ext || "(kein)" });
      return;
    }
    setLoading(true);
    setUploadError(null);
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await fetch(`${API_BASE}/upload`, { method: "POST", body: form });
      if (res.status === 413) { setUploadError({ kind: "size" }); return; }
      if (res.status === 422) {
        const err = await res.json().catch(() => ({ detail: "" }));
        setUploadError({ kind: "parse", detail: (err as { detail?: string }).detail ?? "" });
        return;
      }
      if (!res.ok) {
        setUploadError({ kind: "network" });
        return;
      }
      onLoaded(file.name);
    } catch {
      setUploadError({ kind: "network" });
    } finally {
      setLoading(false);
    }
  }

  function openPicker() {
    if (!loading) { setUploadError(null); inputRef.current?.click(); }
  }

  function clearErrorAndDrag() {
    setUploadError(null);
    dragCounterRef.current += 1;
    setIsDragging(true);
  }

  const hasError = uploadError !== null;

  const zoneClass = `rounded-2xl border-2 border-dashed p-14 flex flex-col items-center gap-5 cursor-pointer transition-all focus:outline-none focus:ring-2 ${
    loading
      ? "bg-white border-blue-200 opacity-70 pointer-events-none"
      : isDragging
        ? hasError
          ? "border-red-400 bg-red-50 shadow-lg"
          : "border-blue-500 bg-blue-50 shadow-lg"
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

function ErrorContent({ error }: { error: UploadError }) {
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

export default function HomePage() {
  const router = useRouter();
  const { loaded, filename, refetch } = useDatasetStatus();
  const { config, error } = useGrenzConfig();

  function handleLoaded(_uploadedFilename: string) {
    refetch();
    invalidateGrenzConfig();
    router.push("/explorer");
  }

  if (!loaded) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-8 bg-gray-50">
        <div className="max-w-2xl w-full">
          <IntroText centered lastMargin="mb-10" />
          <UploadZone onLoaded={handleLoaded} />
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <IntroText centered={false} lastMargin="mb-6" />

      {filename && (
        <div className="mb-8 flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-4 py-2 w-fit">
          <span className="text-green-600 text-sm" aria-hidden="true">✓</span>
          <span className="text-sm text-green-800 font-mono">{filename}</span>
          <span className="text-xs text-green-600 ml-1">geladen</span>
        </div>
      )}

      <h2 className="text-xl font-semibold text-gray-800 mb-4">Funktionen</h2>
      <div className="grid grid-cols-2 gap-4 mb-10">
        {featureCards.map(({ href, icon, title, description }) => (
          <Link
            key={href}
            href={href}
            className="block p-5 bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md hover:border-blue-400 transition-all"
          >
            <div className="text-2xl mb-2" aria-hidden="true">{icon}</div>
            <h3 className="text-base font-semibold text-gray-900 mb-1">{title}</h3>
            <p className="text-sm text-gray-500 leading-relaxed">{description}</p>
          </Link>
        ))}
      </div>

      <h2 className="text-xl font-semibold text-gray-800 mb-4">Bodenschichten</h2>
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th scope="col" className="text-left px-4 py-3 text-gray-600 font-medium">Farbe</th>
              <th scope="col" className="text-left px-4 py-3 text-gray-600 font-medium">Kürzel</th>
              <th scope="col" className="text-left px-4 py-3 text-gray-600 font-medium">Tiefenbereich</th>
            </tr>
          </thead>
          <tbody>
            {config ? (
              config.schichten.map((schicht, idx) => (
                <tr key={schicht} className="border-b border-gray-100 last:border-0">
                  <td className="px-4 py-3">
                    <span
                      className="inline-block w-5 h-5 rounded"
                      style={{ backgroundColor: config.farben[schicht] ?? resolveColor(schicht) }}
                      aria-hidden="true"
                    />
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-gray-800">{schicht}</td>
                  <td className="px-4 py-3 text-gray-500 font-mono text-xs">
                    {config.grenzen[idx]} → {schicht}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-gray-400 text-sm">
                  {error ? `Schichtinformationen nicht verfügbar: ${error}` : "Lade Schichtinformationen…"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
