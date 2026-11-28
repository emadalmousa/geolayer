"use client";

import { useMemo, useState } from "react";
import type { Messpunkt } from "@/lib/types";
import { resolveColor } from "@/components/grenzeColors";

type SortKey = keyof Messpunkt;
type SortDir = "asc" | "desc";

const PAGE_SIZE = 20;

const COLUMNS: { key: SortKey; label: string; numeric: boolean }[] = [
  { key: "section", label: "Section",    numeric: false },
  { key: "grenze",  label: "Grenze",     numeric: false },
  { key: "x",       label: "x [m]",      numeric: true  },
  { key: "y",       label: "y [m]",      numeric: true  },
  { key: "z_abs",   label: "z_abs [m]",  numeric: true  },
  { key: "z_rel",   label: "z_rel [m]",  numeric: true  },
];

// Vergleicht zwei Messpunkte für die Sortierung, bei Grenzname nach geologischer Reihenfolge.
function compare(a: Messpunkt, b: Messpunkt, key: SortKey, grenzen: string[]): number {
  if (key === "grenze") {
    return grenzen.indexOf(a.grenze) - grenzen.indexOf(b.grenze);
  }
  if (key === "section") {
    return a.section.localeCompare(b.section);
  }
  return (a[key] as number) - (b[key] as number);
}

// Zeigt die Messpunkte als sortierbare, paginierte Tabelle mit Farbmarkierung der Grenzen an.
export default function DataTable({
  rows,
  grenzen,
  farben,
}: {
  rows: Messpunkt[];
  grenzen: string[];
  farben?: Record<string, string>;
}) {
  const [sortKey, setSortKey] = useState<SortKey>("grenze");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [page, setPage] = useState(1);

  const sorted = useMemo(() => {
    const factor = sortDir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => factor * compare(a, b, sortKey, grenzen));
  }, [rows, sortKey, sortDir, grenzen]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = sorted.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  // Wechselt die Sortierspalte oder dreht die Sortierreihenfolge um und springt zur ersten Seite.
  function toggleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
    setPage(1);
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            {COLUMNS.map(({ key, label, numeric }) => {
              const active = key === sortKey;
              return (
                <th
                  key={key}
                  scope="col"
                  aria-sort={
                    active
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                  className={`px-4 py-3 font-medium text-gray-600 ${
                    numeric ? "text-right" : "text-left"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleSort(key)}
                    className={`inline-flex items-center gap-1 hover:text-gray-900 ${
                      active ? "text-gray-900" : ""
                    }`}
                  >
                    {label}
                    <span
                      aria-hidden="true"
                      className={`text-xs ${active ? "opacity-100" : "opacity-30"}`}
                    >
                      {active && sortDir === "desc" ? "▼" : "▲"}
                    </span>
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {pageRows.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                Keine Punkte für die aktuellen Filter.
              </td>
            </tr>
          ) : (
            pageRows.map((p) => (
              <tr
                key={`${p.grenze}-${p.section}-${p.x}-${p.y}`}
                style={farben ? { borderLeft: `4px solid ${farben[p.grenze] ?? "#ccc"}` } : undefined}
                className="border-b border-gray-100 last:border-0 even:bg-gray-50"
              >
                <td className="px-4 py-2 font-mono text-gray-600 text-sm">
                  {p.section}
                </td>
                <td className="px-4 py-2">
                  <span className="inline-flex items-center gap-2 font-mono font-semibold text-gray-800">
                    <span
                      className="inline-block w-3 h-3 rounded-full"
                      style={{ backgroundColor: resolveColor(p.grenze) }}
                      aria-hidden="true"
                    />
                    {p.grenze}
                  </span>
                </td>
                <td className="px-4 py-2 text-right font-mono text-gray-700">
                  {p.x.toFixed(2)}
                </td>
                <td className="px-4 py-2 text-right font-mono text-gray-700">
                  {p.y.toFixed(2)}
                </td>
                <td className="px-4 py-2 text-right font-mono text-gray-700">
                  {p.z_abs.toFixed(2)}
                </td>
                <td className="px-4 py-2 text-right font-mono text-gray-700">
                  {p.z_rel.toFixed(2)}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <nav
        aria-label="Seitennavigation"
        className="flex items-center justify-between px-4 py-3 border-t border-gray-200 bg-gray-50 text-sm"
      >
        <span className="text-gray-500">
          Seite {currentPage} von {totalPages}
        </span>
        <div className="flex gap-1">
          <PageButton
            label="Erste Seite"
            disabled={currentPage === 1}
            onClick={() => setPage(1)}
          >
            «
          </PageButton>
          <PageButton
            label="Vorherige Seite"
            disabled={currentPage === 1}
            onClick={() => setPage(currentPage - 1)}
          >
            ‹
          </PageButton>
          <PageButton
            label="Nächste Seite"
            disabled={currentPage === totalPages}
            onClick={() => setPage(currentPage + 1)}
          >
            ›
          </PageButton>
          <PageButton
            label="Letzte Seite"
            disabled={currentPage === totalPages}
            onClick={() => setPage(totalPages)}
          >
            »
          </PageButton>
        </div>
      </nav>
    </div>
  );
}

// Stellt einen Navigationsknopf für die Seitenumschaltung der Tabelle dar.
function PageButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="px-3 py-1 rounded border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
    >
      {children}
    </button>
  );
}
