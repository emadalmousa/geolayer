"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useDatasetStatus } from "@/lib/useDatasetStatus";
import { useGrenzConfig, invalidateGrenzConfig } from "@/lib/useGrenzConfig";
import { resolveColor } from "@/components/grenzeColors";
import { API_BASE } from "@/lib/api/index";

const LAST_FILENAME_KEY = "lastDatasetFilename";

const featureCards = [
  { href: "/check-layer", icon: "🔍", title: "CheckLayer", description: "Bestimme die Bodenschicht an einem beliebigen (x, y, z)-Punkt mit interpolierten Schichtgrenzen." },
  { href: "/explorer", icon: "📊", title: "Daten-Explorer", description: "Durchsuche und filtere alle Messpunkte. Suche nach Schicht, Koordinaten oder exportiere als CSV." },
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

function UploadZone({ onLoaded }: { onLoaded: (filename: string) => void }) {
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // Counter needed because dragleave fires when moving over child elements.
  const dragCounterRef = useRef(0);

  async function uploadFile(file: File) {
    if (!file.name.endsWith(".txt")) {
      setError("Nur .txt-Dateien werden unterstützt");
      return;
    }
    setLoading(true);
    setError(null);
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await fetch(`${API_BASE}/upload`, { method: "POST", body: form });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: res.statusText }));
        throw new Error((err as { detail?: string }).detail ?? "Upload fehlgeschlagen");
      }
      onLoaded(file.name);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unbekannter Fehler");
    } finally {
      setLoading(false);
    }
  }

  function openPicker() {
    if (!loading) inputRef.current?.click();
  }

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        aria-label="Messdaten-Datei auswählen oder hierher ziehen"
        aria-busy={loading}
        className={`rounded-2xl border-2 border-dashed p-14 flex flex-col items-center gap-5 cursor-pointer transition-all focus:outline-none focus:ring-2 focus:ring-blue-400 ${
          isDragging
            ? "border-blue-500 bg-blue-50 shadow-lg"
            : "bg-white border-blue-200 hover:border-blue-400 hover:bg-blue-50/40 hover:shadow-md"
        }`}
        onClick={openPicker}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openPicker();
          }
        }}
        onDragEnter={(e) => {
          e.preventDefault();
          dragCounterRef.current += 1;
          setIsDragging(true);
        }}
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
        <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center text-5xl" aria-hidden="true">
          📂
        </div>
        <div className="text-center">
          <p className="text-xl font-bold text-gray-800 mb-1">Messdatei auswählen</p>
          <p className="text-sm text-gray-500">Datei hierher ziehen oder auf den Button klicken</p>
          <p className="text-xs text-gray-400 mt-1">Format: .txt (Gauß-Punkt Schichtgrenzen)</p>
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
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".txt"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) uploadFile(f);
          e.target.value = "";
        }}
      />
      {error && (
        <p role="alert" className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded px-4 py-3">
          {error}
        </p>
      )}
    </div>
  );
}

export default function HomePage() {
  const router = useRouter();
  const { loaded, filename, refetch } = useDatasetStatus();
  const { config, error } = useGrenzConfig();
  const [lastFilename, setLastFilename] = useState<string | null>(null);

  // localStorage is read in an effect so server and client initial renders match.
  useEffect(() => {
    const stored = localStorage.getItem(LAST_FILENAME_KEY);
    if (stored) setLastFilename(stored);
  }, []);

  function handleLoaded(uploadedFilename: string) {
    localStorage.setItem(LAST_FILENAME_KEY, uploadedFilename);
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
          {lastFilename && (
            <p className="mt-4 text-sm text-gray-500 text-center">
              Zuletzt verwendet: <span className="font-mono text-gray-700">{lastFilename}</span> — lade die Datei erneut hoch um fortzufahren
            </p>
          )}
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
