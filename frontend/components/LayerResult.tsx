import { resolveColor } from "@/components/grenzeColors";
import type { Grenze, LayerResponse, ModelBounds, Schicht } from "@/lib/types";

interface SchichtBand {
  schicht: Schicht;
  oben: Grenze;
  unten: Grenze;
}

interface ProfileScale {
  zTop: number;
  zBottom: number;
  pxPerM: number;
}

const PROFILE_WIDTH = 120;
const LABEL_WIDTH = 110;
const PAD_Y = 10;

interface LayerResultProps {
  result: LayerResponse;
  z: number;
  config: ModelBounds;
}

// Zeigt das Ergebnis der Schichtbestimmung mit Badge, Grenztabelle und vertikalem Profil an.
export default function LayerResult({ result, z, config }: LayerResultProps) {
  const schichten: SchichtBand[] = config.grenzen.slice(1).map((unten, idx) => ({
    schicht: unten,
    oben: config.grenzen[idx],
    unten,
  }));
  const zTop = config.z_max + 1;
  const zBottom = config.z_min - 2;
  // Caps the SVG height at ~400px so deep models still fit next to the table.
  const scale: ProfileScale = { zTop, zBottom, pxPerM: Math.min(8, 400 / (zTop - zBottom)) };

  return (
    <div className="flex flex-col gap-6">
      <LayerBadge
        layer={result.layer}
        message={result.message}
        color={config.farben[result.layer] ?? resolveColor(result.layer, config.farben)}
      />
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_auto] gap-6 items-start">
        <BoundaryTable
          boundaries={result.z_boundaries}
          z={z}
          layer={result.layer}
          grenzen={config.grenzen}
          schichten={schichten}
          farben={config.farben}
        />
        <VerticalProfile
          boundaries={result.z_boundaries}
          z={z}
          grenzen={config.grenzen}
          schichten={schichten}
          farben={config.farben}
          scale={scale}
        />
      </div>
    </div>
  );
}

// Zeigt den Schichtnamen als farbiges Badge zusammen mit der Ergebnismeldung an.
function LayerBadge({ layer, message, color }: { layer: Schicht; message: string; color: string }) {
  return (
    <div className="flex items-center gap-4">
      <span
        className="inline-flex items-center justify-center min-w-28 px-6 py-4 rounded-xl text-4xl font-bold text-white shadow-md"
        style={{ backgroundColor: color }}
        aria-label={`Schicht ${layer}`}
      >
        {layer}
      </span>
      <p className="text-gray-700 text-base">{message}</p>
    </div>
  );
}

// Zeigt alle Schichtgrenzen als Tabelle und hebt die Grenzen der aktuellen Schicht hervor.
function BoundaryTable({
  boundaries,
  z,
  layer,
  grenzen,
  schichten,
  farben,
}: {
  boundaries: Record<Grenze, number>;
  z: number;
  layer: Schicht;
  grenzen: Grenze[];
  schichten: SchichtBand[];
  farben: Record<string, string>;
}) {
  const bounding = schichten.find((s) => s.schicht === layer);
  return (
    <table className="w-full text-sm border-collapse bg-white rounded-lg overflow-hidden shadow-sm">
      <caption className="text-left text-sm font-semibold text-gray-700 mb-2">
        Grenzflächen am Punkt (x, y)
      </caption>
      <thead className="bg-gray-100 text-gray-600">
        <tr>
          <th scope="col" className="px-3 py-2 text-left font-medium">Grenze</th>
          <th scope="col" className="px-3 py-2 text-right font-medium">z-Wert [m]</th>
          <th scope="col" className="px-3 py-2 text-left font-medium">Lage des GP</th>
        </tr>
      </thead>
      <tbody>
        {grenzen.map((g) => {
          const zg = boundaries[g];
          if (zg === undefined) return null;
          const below = z < zg;
          const isBounding = bounding?.oben === g || bounding?.unten === g;
          return (
            <tr
              key={g}
              className={`border-t border-gray-100 ${isBounding ? "bg-amber-50 font-semibold" : ""}`}
            >
              <td className="px-3 py-1.5 font-mono">
                <span className="inline-flex items-center gap-2">
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: resolveColor(g, farben) }}
                    aria-hidden="true"
                  />
                  {g}
                </span>
              </td>
              <td className="px-3 py-1.5 text-right font-mono tabular-nums">{zg.toFixed(2)}</td>
              <td className={`px-3 py-1.5 ${below ? "text-gray-500" : "text-blue-700"}`}>
                {below ? "unterhalb" : "oberhalb"}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

// Wandelt einen z-Wert in eine SVG-y-Koordinate um, begrenzt auf den Darstellungsbereich.
function toY(zv: number, { zTop, zBottom, pxPerM }: ProfileScale): number {
  const clamped = Math.max(zBottom, Math.min(zTop, zv));
  return PAD_Y + (zTop - clamped) * pxPerM;
}

// Zeichnet das vertikale Bodenprofil als SVG mit Schichtbändern, Grenzlinien und dem Gauß-Punkt.
function VerticalProfile({
  boundaries,
  z,
  grenzen,
  schichten,
  farben,
  scale,
}: {
  boundaries: Record<Grenze, number>;
  z: number;
  grenzen: Grenze[];
  schichten: SchichtBand[];
  farben: Record<string, string>;
  scale: ProfileScale;
}) {
  const height = (scale.zTop - scale.zBottom) * scale.pxPerM + PAD_Y * 2;
  const width = PROFILE_WIDTH + LABEL_WIDTH;
  const gpY = toY(z, scale);
  const cx = PROFILE_WIDTH / 2;

  return (
    <figure className="flex flex-col items-start gap-2">
      <figcaption className="text-sm font-semibold text-gray-700">Vertikales Bodenprofil</figcaption>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Bodenprofil mit Gauß-Punkt bei z = ${z.toFixed(2)} m`}
        className="bg-white rounded-lg shadow-sm"
      >
        {schichten.map(({ schicht, oben, unten }) => {
          if (boundaries[oben] === undefined || boundaries[unten] === undefined) return null;
          const y1 = toY(boundaries[oben], scale);
          const y2 = toY(boundaries[unten], scale);
          const h = Math.max(0, y2 - y1);
          return (
            <g key={schicht}>
              <rect x={0} y={y1} width={PROFILE_WIDTH} height={h} fill={farben[schicht] ?? resolveColor(schicht, farben)} />
              {h >= 14 && (
                <text
                  x={8}
                  y={y1 + h / 2}
                  dominantBaseline="middle"
                  fontSize={11}
                  fontWeight={600}
                  fill="white"
                >
                  {schicht}
                </text>
              )}
            </g>
          );
        })}
        {grenzen.map((g) => {
          if (boundaries[g] === undefined) return null;
          const y = toY(boundaries[g], scale);
          return (
            <g key={g}>
              <line x1={0} x2={PROFILE_WIDTH + 4} y1={y} y2={y} stroke="#1f2937" strokeWidth={1} />
              <text
                x={PROFILE_WIDTH + 8}
                y={y}
                dominantBaseline="middle"
                fontSize={11}
                fill="#374151"
                fontFamily="var(--font-geist-mono), monospace"
              >
                {g} {boundaries[g].toFixed(2)}
              </text>
            </g>
          );
        })}
        <line
          x1={0}
          x2={PROFILE_WIDTH}
          y1={gpY}
          y2={gpY}
          stroke="#dc2626"
          strokeWidth={1.5}
          strokeDasharray="4 3"
        />
        <circle cx={cx} cy={gpY} r={6} fill="#dc2626" stroke="white" strokeWidth={2} />
      </svg>
    </figure>
  );
}
