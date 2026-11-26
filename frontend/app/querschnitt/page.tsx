"use client";

import { useEffect, useId, useState } from "react";
import CrossSection from "@/components/CrossSection";
import { getQuerschnitt } from "@/lib/api";
import { useGrenzConfig } from "@/lib/useGrenzConfig";
import { type QuerschnittResponse } from "@/lib/types";
import { resolveColor } from "@/components/grenzeColors";

const X_STEP = 10;
const X_MAX = 200;
const PROFILE_COUNT = X_MAX / X_STEP + 1;

function plNumber(x: number): number {
  return x / X_STEP + 1;
}

export default function QuerschnittPage() {
  const sliderId = useId();
  const selectId = useId();
  const { config } = useGrenzConfig();
  const [x, setX] = useState(60);
  const [data, setData] = useState<QuerschnittResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getQuerschnitt(x)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setData(null);
        setError(
          err instanceof TypeError || !(err instanceof Error)
            ? "Backend nicht erreichbar. Läuft der Server auf http://localhost:8000?"
            : err.message
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [x]);

  const snap = (v: number) => setX(Math.max(0, Math.min(X_MAX, Math.round(v / X_STEP) * X_STEP)));
  const punkte = data ? [...data.punkte].sort((a, b) => a.y - b.y) : [];

  return (
    <div className="p-8 text-gray-900">
      <header className="mb-6">
        <h1 className="text-2xl font-bold">Querschnitt-Ansicht</h1>
        <p className="text-sm text-gray-500">
          Schichtgrenzen entlang y bei festem x.
        </p>
      </header>

      <section className="mb-6 flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm md:flex-row md:items-center">
        <div className="flex flex-1 flex-col gap-1.5">
          <label htmlFor={sliderId} className="text-sm font-medium text-gray-700">
            Querschnitt PL-{plNumber(x)} (x = {x} m)
          </label>
          <input
            id={sliderId}
            type="range"
            min={0}
            max={X_MAX}
            step={X_STEP}
            value={x}
            onChange={(e) => snap(Number(e.target.value))}
            className="w-full accent-blue-600"
          />
          <div className="flex justify-between text-xs text-gray-400">
            <span>0 m</span>
            <span>{X_MAX} m</span>
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={selectId} className="text-sm font-medium text-gray-700">
            Profil
          </label>
          <select
            id={selectId}
            value={x}
            onChange={(e) => snap(Number(e.target.value))}
            className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {Array.from({ length: PROFILE_COUNT }, (_, i) => i * X_STEP).map((xv) => (
              <option key={xv} value={xv}>
                PL-{plNumber(xv)} (x = {xv} m)
              </option>
            ))}
          </select>
        </div>
      </section>

      {error && (
        <div role="alert" className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <section
        aria-busy={loading}
        className="relative mb-6 rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
      >
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-white/60">
            <span
              className="h-6 w-6 animate-spin rounded-full border-2 border-blue-600 border-t-transparent"
              aria-label="Lädt"
            />
          </div>
        )}
        {data && config ? (
          <CrossSection punkte={data.punkte} config={config} />
        ) : (
          <div className="flex h-[420px] items-center justify-center text-sm text-gray-400">
            {loading ? "Lädt…" : "Keine Daten"}
          </div>
        )}
      </section>

      {data && (
        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <h2 className="border-b border-gray-200 bg-gray-50 px-4 py-2 text-sm font-semibold text-gray-700">
            Rohdaten PL-{plNumber(data.x)} (x = {data.x} m)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-gray-600">
                <tr>
                  <th scope="col" className="px-3 py-2 text-right font-medium">y [m]</th>
                  {(config?.grenzen ?? []).map((g) => (
                    <th key={g} scope="col" className="px-3 py-2 text-right font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="inline-block h-2 w-2 rounded-full"
                          style={{ backgroundColor: resolveColor(g, config?.farben) }}
                          aria-hidden="true"
                        />
                        {g}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {punkte.map((p) => (
                  <tr key={p.y} className="border-t border-gray-100 hover:bg-gray-50">
                    <td className="px-3 py-1.5 text-right font-mono tabular-nums">{p.y.toFixed(1)}</td>
                    {(config?.grenzen ?? []).map((g) => (
                      <td key={g} className="px-3 py-1.5 text-right font-mono tabular-nums">
                        {(p[g] as number | undefined)?.toFixed(2) ?? "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
