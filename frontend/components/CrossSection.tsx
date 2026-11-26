"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { resolveColor } from "@/components/grenzeColors";
import type { ModelBounds, QuerschnittPunkt } from "@/lib/types";

type ChartRow = { y: number } & Record<string, number | [number, number] | undefined>;

// Erzeugt gleichmäßig verteilte Achsenticks zwischen min und max, gerundet auf eine Nachkommastelle.
function generateTicks(min: number, max: number, count = 6): number[] {
  const step = (max - min) / (count - 1);
  return Array.from({ length: count }, (_, i) => Math.round((min + i * step) * 10) / 10);
}

// Zeigt den Querschnitt aller Bodenschichten als kombiniertes Flächen- und Liniendiagramm an.
export default function CrossSection({
  punkte,
  config,
}: {
  punkte: QuerschnittPunkt[];
  config: ModelBounds;
}) {
  const baender = config.grenzen.slice(1).map((unten, idx) => ({
    schicht: unten,
    oben: config.grenzen[idx],
    unten,
  }));

  // Gibt die Linienfarbe für eine Schichtgrenze zurück.
  function lineColor(g: string): string {
    return config.farben[g] ?? resolveColor(g, config.farben);
  }

  const zDomain: [number, number] = [config.z_min - 2, config.z_max + 2];

  const data: ChartRow[] = [...punkte]
    .sort((a, b) => a.y - b.y)
    .map((p) => {
      const row: ChartRow = { ...p };
      for (const { schicht, oben, unten } of baender) {
        row[`band_${schicht}`] = [p[unten], p[oben]];
      }
      return row;
    });

  return (
    <div role="img" aria-label="Querschnitt der Schichtgrenzen über y">
      <ResponsiveContainer width="100%" height={420}>
        <ComposedChart data={data} margin={{ top: 10, right: 24, bottom: 24, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="y"
            type="number"
            domain={[config.y_min, config.y_max]}
            ticks={generateTicks(config.y_min, config.y_max, 7)}
            label={{ value: "y [m]", position: "insideBottom", offset: -12 }}
          />
          <YAxis
            type="number"
            domain={zDomain}
            ticks={generateTicks(zDomain[0], zDomain[1])}
            allowDataOverflow
            label={{ value: "z [m]", angle: -90, position: "insideLeft" }}
          />
          <Tooltip
            formatter={(val) => [`${Number(val).toFixed(2)} m`]}
            labelFormatter={(label) => `y = ${label} m`}
          />
          <Legend verticalAlign="top" height={32} />
          {baender.map(({ schicht }) => (
            <Area
              key={`band_${schicht}`}
              type="linear"
              dataKey={`band_${schicht}`}
              name={schicht}
              fill={lineColor(schicht)}
              fillOpacity={0.35}
              stroke="none"
              isAnimationActive={false}
              legendType="none"
              activeDot={false}
            />
          ))}
          {config.grenzen.map((g) => (
            <Line
              key={g}
              type="linear"
              dataKey={g}
              name={g}
              stroke={lineColor(g)}
              strokeWidth={2}
              dot={{ r: 4, fill: lineColor(g), strokeWidth: 0 }}
              activeDot={{ r: 6 }}
              isAnimationActive={false}
            />
          ))}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
