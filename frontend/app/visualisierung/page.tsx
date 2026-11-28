"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { getOberflaeche, checkLayer } from "@/lib/api";
import type { OberflaeceData, Grenze, LayerResponse } from "@/lib/types";
import { LAYER_COLORS, GRENZEN_LISTE } from "@/lib/types";
import type { Data as PlotlyData } from "plotly.js";

// SSR-safe Plotly import
const Plot = dynamic(() => import("react-plotly.js"), { ssr: false });

interface GpResult {
  x: number;
  y: number;
  z: number;
  layer: string;
}

export default function VisualisierungPage() {
  const [activeGrenzen, setActiveGrenzen] = useState<Set<Grenze>>(
    new Set(GRENZEN_LISTE)
  );
  const [aufloesung, setAufloesung] = useState(25);
  const [surfaces, setSurfaces] = useState<Map<Grenze, OberflaeceData>>(new Map());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // GP input
  const [gpInput, setGpInput] = useState("100, 0, -5\n50, 30, -15");
  const [gpResults, setGpResults] = useState<GpResult[]>([]);
  const [gpLoading, setGpLoading] = useState(false);
  const [gpError, setGpError] = useState<string | null>(null);

  async function loadSurfaces(grenzen: Set<Grenze>, res: number) {
    setLoading(true);
    setError(null);
    try {
      const results = await Promise.all(
        [...grenzen].map((g) => getOberflaeche(g, res))
      );
      const map = new Map<Grenze, OberflaeceData>();
      results.forEach((d) => map.set(d.grenze as Grenze, d));
      setSurfaces(map);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Backend nicht erreichbar");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSurfaces(activeGrenzen, aufloesung);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function toggleGrenze(g: Grenze) {
    setActiveGrenzen((prev) => {
      const next = new Set(prev);
      if (next.has(g)) next.delete(g);
      else next.add(g);
      return next;
    });
  }

  async function handleGpCheck() {
    setGpLoading(true);
    setGpError(null);
    const lines = gpInput.split("\n").filter((l) => l.trim());
    const results: GpResult[] = [];
    for (const line of lines) {
      const parts = line.split(",").map((s) => parseFloat(s.trim()));
      if (parts.length < 3 || parts.some(isNaN)) continue;
      const [x, y, z] = parts;
      try {
        const res: LayerResponse = await checkLayer(x, y, z);
        results.push({ x, y, z, layer: res.layer });
      } catch {
        results.push({ x, y, z, layer: "Fehler" });
      }
    }
    setGpResults(results);
    setGpLoading(false);
  }

  // Build Plotly traces
  const traces: object[] = [];
  activeGrenzen.forEach((g) => {
    const s = surfaces.get(g);
    if (!s) return;
    traces.push({
      type: "surface",
      x: s.x_vals,
      y: s.y_vals,
      z: s.z_grid,
      name: g,
      colorscale: [[0, LAYER_COLORS[g] ?? "#888"], [1, LAYER_COLORS[g] ?? "#888"]],
      showscale: false,
      opacity: 0.4,
      hovertemplate: `${g}<br>x=%{x:.1f}m<br>y=%{y:.1f}m<br>z=%{z:.2f}m<extra></extra>`,
    });
  });

  // GP scatter
  if (gpResults.length > 0) {
    traces.push({
      type: "scatter3d",
      x: gpResults.map((r) => r.x),
      y: gpResults.map((r) => r.y),
      z: gpResults.map((r) => r.z),
      mode: "markers",
      marker: {
        size: 6,
        color: gpResults.map((r) => LAYER_COLORS[r.layer] ?? "red"),
      },
      text: gpResults.map((r) => `${r.layer} (${r.x}, ${r.y}, ${r.z})`),
      hovertemplate: "%{text}<extra></extra>",
      name: "Gauß-Punkte",
    });
  }

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">3D-Visualisierung</h1>

      <div className="flex gap-6">
        {/* Controls */}
        <div className="w-52 flex-shrink-0">
          <div className="bg-white rounded-lg border border-gray-200 p-4 mb-4">
            <h3 className="text-xs font-semibold text-gray-500 uppercase mb-3">Grenzflächen</h3>
            <ul className="flex flex-col gap-2">
              {GRENZEN_LISTE.map((g) => (
                <li key={g} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id={`g-${g}`}
                    checked={activeGrenzen.has(g)}
                    onChange={() => toggleGrenze(g)}
                    className="cursor-pointer"
                  />
                  <label htmlFor={`g-${g}`} className="flex items-center gap-1.5 cursor-pointer text-sm text-gray-700">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: LAYER_COLORS[g] }}
                    />
                    {g}
                  </label>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4 mb-4">
            <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">
              Auflösung: {aufloesung}
            </label>
            <input
              type="range"
              min={10}
              max={50}
              value={aufloesung}
              onChange={(e) => setAufloesung(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <button
            onClick={() => loadSurfaces(activeGrenzen, aufloesung)}
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-2 rounded text-sm transition-colors"
          >
            {loading ? "Lädt…" : "Neu laden"}
          </button>
        </div>

        {/* Plot */}
        <div className="flex-1 min-h-[500px]">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded p-4 text-sm mb-4">
              {error}
            </div>
          )}
          {traces.length > 0 ? (
            <Plot
              data={traces as PlotlyData[]}
              layout={{
                autosize: true,
                paper_bgcolor: "#1a1a2e",
                scene: {
                  xaxis: { title: { text: "x [m]" }, color: "#ccc" },
                  yaxis: { title: { text: "y [m]" }, color: "#ccc" },
                  zaxis: { title: { text: "z [m]" }, color: "#ccc" },
                  bgcolor: "#1a1a2e",
                },
                showlegend: true,
                legend: { font: { color: "#ccc" }, bgcolor: "#2d2d4e" },
                margin: { l: 0, r: 0, t: 10, b: 0 },
              }}
              config={{ responsive: true }}
              style={{ width: "100%", height: "500px" }}
              useResizeHandler
            />
          ) : (
            <div className="flex items-center justify-center h-64 bg-gray-900 rounded-lg text-gray-400 text-sm">
              {loading ? "Lädt Oberflächen…" : "Grenzflächen auswählen und Neu laden klicken"}
            </div>
          )}
        </div>
      </div>

      {/* GP input */}
      <div className="mt-8 bg-white rounded-lg border border-gray-200 p-5">
        <h2 className="text-base font-semibold text-gray-800 mb-3">Gauß-Punkte prüfen</h2>
        <p className="text-sm text-gray-500 mb-3">
          Einen Punkt pro Zeile: <code className="bg-gray-100 px-1 rounded">x, y, z</code>
        </p>
        <div className="flex gap-3 mb-3">
          <textarea
            value={gpInput}
            onChange={(e) => setGpInput(e.target.value)}
            rows={4}
            className="flex-1 border border-gray-300 rounded px-3 py-2 text-sm font-mono resize-none"
            placeholder="100, 0, -5&#10;50, 30, -15"
          />
          <button
            onClick={handleGpCheck}
            disabled={gpLoading}
            className="self-start bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white font-semibold px-4 py-2 rounded text-sm"
          >
            {gpLoading ? "…" : "Prüfen"}
          </button>
        </div>
        {gpError && <p className="text-red-600 text-sm mb-2">{gpError}</p>}
        {gpResults.length > 0 && (
          <table className="w-full text-sm border border-gray-200 rounded overflow-hidden">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-3 py-2 text-gray-600">x</th>
                <th className="text-left px-3 py-2 text-gray-600">y</th>
                <th className="text-left px-3 py-2 text-gray-600">z</th>
                <th className="text-left px-3 py-2 text-gray-600">Schicht</th>
              </tr>
            </thead>
            <tbody>
              {gpResults.map((r, i) => (
                <tr key={i} className="border-t border-gray-100">
                  <td className="px-3 py-2 font-mono">{r.x}</td>
                  <td className="px-3 py-2 font-mono">{r.y}</td>
                  <td className="px-3 py-2 font-mono">{r.z}</td>
                  <td className="px-3 py-2">
                    <span
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-white text-xs font-semibold"
                      style={{ backgroundColor: LAYER_COLORS[r.layer] ?? "#999" }}
                    >
                      {r.layer}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
