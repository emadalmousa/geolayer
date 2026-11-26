"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import LayerResult from "@/components/LayerResult";
import { checkLayer } from "@/lib/api";
import { useGrenzConfig } from "@/lib/useGrenzConfig";
import type { LayerResponse } from "@/lib/types";

interface RangeFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}

// Rundet einen Wert auf die nächste gültige Schrittweite und begrenzt die Nachkommastellen.
function roundToStep(v: number, step: number): number {
  const decimals = step < 1 ? String(step).split(".")[1]?.length ?? 0 : 0;
  return Number((Math.round(v / step) * step).toFixed(decimals));
}

// Kombiniert einen Schieberegler und ein Zahlenfeld, die sich gegenseitig synchronisieren.
function RangeField({ label, value, min, max, step, onChange }: RangeFieldProps) {
  const id = useId();
  const [text, setText] = useState(String(value));
  const [synced, setSynced] = useState(value);

  // Keeps partial input like "-" or "1." intact while still following slider changes.
  if (value !== synced) {
    setSynced(value);
    if (Number(text) !== value) setText(String(value));
  }

  const commit = (raw: string) => {
    setText(raw);
    const n = Number(raw);
    if (raw.trim() === "" || !Number.isFinite(n)) return;
    onChange(Math.max(min, Math.min(max, n)));
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-sm font-medium text-gray-700">
          {label}
        </label>
        <span className="text-xs text-gray-400">
          {min} … {max} m
        </span>
      </div>
      <div className="flex items-center gap-3">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(roundToStep(Number(e.target.value), step))}
          aria-label={`${label} Schieberegler`}
          className="flex-1 accent-blue-600"
        />
        <input
          id={id}
          type="number"
          min={min}
          max={max}
          step={step}
          value={text}
          onChange={(e) => commit(e.target.value)}
          onBlur={() => setText(String(value))}
          className="w-24 rounded-md border border-gray-300 bg-white px-2 py-1 text-right font-mono text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>
    </div>
  );
}

// Wandelt einen API-Fehler in eine verständliche deutsche Fehlermeldung für den Nutzer um.
function errorMessage(err: unknown): string {
  // fetch rejects with TypeError only on network failure; HTTP errors carry the backend detail.
  if (err instanceof TypeError || !(err instanceof Error)) {
    return "Backend nicht erreichbar. Läuft der Server auf http://localhost:8000?";
  }
  return `Gauß-Punkt ungültig oder außerhalb des Modellgebiets: ${err.message}`;
}

// Hauptseite der CheckLayer-Funktion mit Koordinateneingabe, API-Aufruf und Ergebnisanzeige.
export default function CheckLayerPage() {
  const { config, loading: configLoading, error: configError } = useGrenzConfig();
  const [x, setX] = useState(100);
  const [y, setY] = useState(0);
  const [z, setZ] = useState(-10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ data: LayerResponse; z: number } | null>(null);

  useEffect(() => {
    if (!config) return;
    setX(Math.round((config.x_min + config.x_max) / 2));
    setY(Math.round((config.y_min + config.y_max) / 2));
    setZ(Math.round(((config.z_min + config.z_max) / 2) * 10) / 10);
  }, [config]);

  // Sendet das Formular ab, ruft die API auf und speichert das Ergebnis oder den Fehler.
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data = await checkLayer(x, y, z);
      setResult({ data, z });
    } catch (err) {
      setResult(null);
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 text-gray-900">
      <header className="mb-6">
        <h1 className="text-2xl font-bold">CheckLayer</h1>
        <p className="text-sm text-gray-500">
          Bestimmt die Bodenschicht eines Gauß-Punktes (x, y, z).
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(280px,360px)_1fr] gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-5 rounded-xl bg-white p-6 shadow-sm border border-gray-200"
          aria-label="Gauß-Punkt Eingabe"
        >
          {configLoading && (
            <div className="text-sm text-gray-400">Lade Konfiguration…</div>
          )}
          {configError && (
            <div role="alert" className="text-sm text-red-500">Konfig-Fehler: {configError}</div>
          )}
          <RangeField
            label="x [m]"
            value={x}
            min={config?.x_min ?? 0}
            max={config?.x_max ?? 200}
            step={1}
            onChange={setX}
          />
          <RangeField
            label="y [m]"
            value={y}
            min={config?.y_min ?? -66}
            max={config?.y_max ?? 66}
            step={1}
            onChange={setY}
          />
          <RangeField
            label="z [m]"
            value={z}
            min={Math.floor((config?.z_min ?? -50) - 2)}
            max={Math.ceil((config?.z_max ?? 5) + 1)}
            step={0.1}
            onChange={setZ}
          />
          <button
            type="submit"
            disabled={loading}
            className="mt-2 inline-flex items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
          >
            {loading && (
              <span
                className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
                aria-hidden="true"
              />
            )}
            {loading ? "Wird berechnet…" : "Schicht bestimmen"}
          </button>
        </form>

        <section aria-live="polite" className="min-h-[200px]">
          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}
          {!error && result && config && (
            <LayerResult result={result.data} z={result.z} config={config} />
          )}
          {!error && !result && !loading && (
            <div className="flex h-full min-h-[200px] items-center justify-center rounded-xl border-2 border-dashed border-gray-300 text-sm text-gray-400">
              Koordinaten eingeben und „Schicht bestimmen“ klicken.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
