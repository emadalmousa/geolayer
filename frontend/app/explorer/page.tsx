"use client";

import { useEffect, useMemo, useState } from "react";
import type { Messpunkt } from "@/lib/types";
import DataTable from "@/components/DataTable";
import { useGrenzConfig } from "@/lib/useGrenzConfig";
import { getMesspunkte, API_BASE } from "@/lib/api";

interface Filter {
  grenze: string;
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
}

async function fetchMesspunkte(
  filter: Filter,
  xRange: { min: number; max: number },
  zRange: { min: number; max: number }
): Promise<Messpunkt[]> {
  const data = await getMesspunkte({
    grenze: filter.grenze || undefined,
    x_min: filter.xMin !== xRange.min ? filter.xMin : undefined,
    x_max: filter.xMax !== xRange.max ? filter.xMax : undefined,
    z_min: filter.zMin !== zRange.min ? filter.zMin : undefined,
    z_max: filter.zMax !== zRange.max ? filter.zMax : undefined,
  });
  return data.punkte;
}

function exportCsv(rows: Messpunkt[], filter: Filter) {
  const header = "grenze,x,y,z";
  const lines = rows.map((p) => `${p.grenze},${p.x},${p.y},${p.z}`);
  const blob = new Blob([[header, ...lines].join("\n")], {
    type: "text/csv;charset=utf-8",
  });
  const name = `messpunkte_${filter.grenze || "alle"}_x${filter.xMin}-${filter.xMax}_z${filter.zMin}-${filter.zMax}.csv`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ExplorerPage() {
  const { config } = useGrenzConfig();

  const xRange = useMemo(
    () => ({ min: config?.x_min ?? 0, max: config?.x_max ?? 200 }),
    [config]
  );
  const zRange = useMemo(
    () => ({ min: Math.floor((config?.z_min ?? -50) - 1), max: Math.ceil((config?.z_max ?? 5) + 1) }),
    [config]
  );
  const grenzen = config?.grenzen ?? [];

  const defaultFilter = useMemo<Filter>(
    () => ({ grenze: "", xMin: xRange.min, xMax: xRange.max, zMin: zRange.min, zMax: zRange.max }),
    [xRange, zRange]
  );

  const [draft, setDraft] = useState<Filter>(defaultFilter);
  const [applied, setApplied] = useState<Filter>(defaultFilter);
  const [rows, setRows] = useState<Messpunkt[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  // Reduce instead of Math.min(...rows) to avoid call-stack overflow on large datasets.
  const zSpan = useMemo(() => {
    if (rows.length === 0) return null;
    return rows.reduce(
      (acc, r) => ({ min: Math.min(acc.min, r.z), max: Math.max(acc.max, r.z) }),
      { min: Infinity, max: -Infinity }
    );
  }, [rows]);

  const visibleRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((r) =>
      [r.grenze, String(r.x), String(r.y), String(r.z)].some((v) =>
        v.toLowerCase().includes(term)
      )
    );
  }, [rows, search]);

  async function load(filter: Filter) {
    setLoading(true);
    setError(null);
    try {
      const punkte = await fetchMesspunkte(filter, xRange, zRange);
      setRows(punkte);
      setApplied(filter);
      return punkte;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unbekannter Fehler");
      return null;
    } finally {
      setLoading(false);
    }
  }

  // Daten neu laden wenn config geladen wurde und Ranges sich geändert haben
  useEffect(() => {
    setDraft(defaultFilter);
    load(defaultFilter).then((punkte) => {
      if (punkte) setTotal(punkte.length);
    });
  }, [defaultFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Datentabelle</h1>
      <p className="text-gray-500 mb-6 text-sm">
        Alle Messpunkte der Schichtgrenzen — filtern, sortieren und exportieren.
      </p>

      {zSpan && config && (
        <div className="flex flex-wrap gap-6 px-5 py-3 bg-blue-50 border border-blue-100 rounded-lg mb-4 text-sm text-blue-800">
          <span><strong>{rows.length}</strong> Messpunkte</span>
          <span><strong>{config.schichten.length}</strong> Schichten</span>
          <span>
            z-Bereich: <strong>{zSpan.min.toFixed(1)}</strong> bis{" "}
            <strong>{zSpan.max.toFixed(1)} m</strong>
          </span>
        </div>
      )}

      <input
        type="search"
        aria-label="Messpunkte durchsuchen"
        placeholder="Suchen nach Schicht, x, y, z…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-blue-400"
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          load(draft);
        }}
        className="bg-white rounded-lg border border-gray-200 p-5 mb-6 grid grid-cols-1 md:grid-cols-3 gap-6"
      >
        <div>
          <label
            htmlFor="grenze"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Grenzfläche
          </label>
          <select
            id="grenze"
            value={draft.grenze}
            onChange={(e) =>
              setDraft({ ...draft, grenze: e.target.value })
            }
            className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Alle</option>
            {grenzen.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <RangePair
          label="x-Bereich"
          unit="m"
          range={xRange}
          step={1}
          min={draft.xMin}
          max={draft.xMax}
          onChange={(xMin, xMax) => setDraft({ ...draft, xMin, xMax })}
        />

        <RangePair
          label="z-Bereich"
          unit="m"
          range={zRange}
          step={0.5}
          min={draft.zMin}
          max={draft.zMax}
          onChange={(zMin, zMax) => setDraft({ ...draft, zMin, zMax })}
        />

        <div className="md:col-span-3 flex flex-wrap items-center gap-3 pt-2 border-t border-gray-100">
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 rounded bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
          >
            Filter anwenden
          </button>
          <button
            type="button"
            onClick={() => setDraft(defaultFilter)}
            className="px-4 py-2 rounded border border-gray-300 text-gray-700 text-sm hover:bg-gray-100"
          >
            Zurücksetzen
          </button>
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={() => exportCsv(rows, applied)}
            className="ml-auto px-4 py-2 rounded border border-gray-300 text-gray-700 text-sm hover:bg-gray-100 disabled:opacity-40"
          >
            Als CSV exportieren
          </button>
        </div>
      </form>

      <div className="flex items-center justify-between mb-3 text-sm">
        <span className="text-gray-600" aria-live="polite">
          {loading ? (
            "Lade Daten…"
          ) : (
            <>
              <strong className="text-gray-900">{rows.length}</strong>
              {total !== null && total !== rows.length && ` von ${total}`} Punkte
            </>
          )}
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error} — läuft das Backend auf {API_BASE}?
        </div>
      )}

      <DataTable rows={visibleRows} grenzen={grenzen} farben={config?.farben} />
    </div>
  );
}

function RangePair({
  label,
  unit,
  range,
  step,
  min,
  max,
  onChange,
}: {
  label: string;
  unit: string;
  range: { min: number; max: number };
  step: number;
  min: number;
  max: number;
  onChange: (min: number, max: number) => void;
}) {
  const id = label.replace(/\W/g, "");
  return (
    <fieldset>
      <legend className="block text-sm font-medium text-gray-700 mb-2">
        {label}{" "}
        <span className="font-mono text-gray-500 font-normal">
          {min} – {max} {unit}
        </span>
      </legend>
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-min`} className="flex items-center gap-2 text-xs text-gray-500">
          <span className="w-7">min</span>
          <input
            id={`${id}-min`}
            type="range"
            min={range.min}
            max={range.max}
            step={step}
            value={min}
            onChange={(e) => onChange(Math.min(Number(e.target.value), max), max)}
            className="flex-1 accent-blue-600"
          />
        </label>
        <label htmlFor={`${id}-max`} className="flex items-center gap-2 text-xs text-gray-500">
          <span className="w-7">max</span>
          <input
            id={`${id}-max`}
            type="range"
            min={range.min}
            max={range.max}
            step={step}
            value={max}
            onChange={(e) => onChange(min, Math.max(Number(e.target.value), min))}
            className="flex-1 accent-blue-600"
          />
        </label>
      </div>
    </fieldset>
  );
}
