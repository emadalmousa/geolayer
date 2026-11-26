"use client";

import Link from "next/link";
import { useGrenzConfig } from "@/lib/useGrenzConfig";
import { resolveColor } from "@/components/grenzeColors";

const featureCards = [
  {
    href: "/check-layer",
    icon: "🔍",
    title: "CheckLayer",
    description:
      "Bestimme die Bodenschicht an einem beliebigen (x, y, z)-Punkt mit interpolierten Schichtgrenzen.",
  },
];

// Zeigt die Startseite mit einer Übersicht der Funktionen und einer Schichtlegende an.
export default function HomePage() {
  const { config, error } = useGrenzConfig();

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-3">
        Bodenschicht-Analyse für TBM-Simulation
      </h1>
      <p className="text-gray-600 mb-2 text-base leading-relaxed">
        Ein <strong>Gauß-Punkt</strong> ist ein diskreter Messpunkt aus einer Finite-Elemente-Simulation,
        der die lokalen Bodeneigenschaften an einer bestimmten (x, y, z)-Koordinate repräsentiert.
      </p>
      <p className="text-gray-600 mb-8 text-base leading-relaxed">
        Diese Anwendung analysiert interpolierte Schichtgrenzen aus Gauß-Punkt-Messdaten,
        ermöglicht die Schichtbestimmung für beliebige Koordinaten und stellt die
        Bodenschichten interaktiv in 2D und 3D dar.
      </p>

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
