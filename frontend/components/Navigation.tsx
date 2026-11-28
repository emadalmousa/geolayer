"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useGrenzConfig } from "@/lib/useGrenzConfig";
import { useDatasetStatus } from "@/lib/useDatasetStatus";
import { resolveColor } from "@/components/grenzeColors";
import { DatasetPicker } from "@/components/DatasetPicker";

const navLinks = [
  { href: "/", label: "Startseite" },
  { href: "/explorer", label: "Messpunkte" },
  { href: "/check-layer", label: "CheckLayer" },
  { href: "/querschnitt", label: "Querschnitt" },
  { href: "/visualisierung", label: "Visualisierung" },
];

// Zeigt die Seitennavigation mit Links und einer Legende der Bodenschichtfarben an.
export default function Navigation() {
  const pathname = usePathname();
  const { config, error } = useGrenzConfig();
  const [pickerOpen, setPickerOpen] = useState(false);
  const { loaded, filename, refetch } = useDatasetStatus();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pickerOpen) return;
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [pickerOpen]);

  const legendItems = config
    ? config.schichten.map((s) => ({ name: s, color: config.farben[s] ?? resolveColor(s) }))
    : [];

  return (
    <nav className="flex flex-col h-full bg-gray-900 text-white p-4 gap-1">
      <div className="mb-6">
        <h2 className="text-sm font-bold uppercase tracking-widest text-gray-400 mb-1">
          TBM-Analyse
        </h2>
      </div>

      <ul className="flex flex-col gap-1 flex-1">
        {navLinks.map(({ href, label }) => {
          const isActive = pathname === href;
          const isHome = href === "/";
          const disabled = !loaded && !isHome;
          return (
            <li key={href}>
              {disabled ? (
                <span
                  title="Erst eine gültige Datei hochladen"
                  className="block px-3 py-2 rounded text-sm text-gray-600 cursor-not-allowed select-none"
                >
                  {label}
                </span>
              ) : (
                <Link
                  href={href}
                  aria-current={isActive ? "page" : undefined}
                  className={`block px-3 py-2 rounded text-sm transition-colors ${
                    isActive
                      ? "bg-blue-600 text-white font-semibold"
                      : "text-gray-300 hover:bg-gray-700 hover:text-white"
                  }`}
                >
                  {label}
                </Link>
              )}
            </li>
          );
        })}
      </ul>

      <div ref={containerRef} className="relative mt-2 mb-2">
        <button
          onClick={() => setPickerOpen((o) => !o)}
          className={`w-full flex items-center gap-2 px-3 py-2 rounded text-sm text-left transition-colors ${
            loaded
              ? "text-gray-300 hover:bg-gray-700"
              : "text-amber-400 hover:bg-gray-700"
          }`}
          title={filename ?? "Keine Datei geladen"}
        >
          <span aria-hidden="true">📂</span>
          <span className="truncate flex-1 text-xs font-mono">
            {filename ?? "Keine Datei"}
          </span>
          <span className="text-gray-500 text-xs flex-shrink-0">▾</span>
        </button>
        {pickerOpen && (
          <DatasetPicker
            onLoaded={(_filename: string) => {
              refetch();
              setPickerOpen(false);
            }}
          />
        )}
      </div>

      <div className="mt-auto pt-4 border-t border-gray-700">
        <p className="text-xs text-gray-500 mb-2 uppercase tracking-wider">
          Schichten
        </p>
        {legendItems.length === 0 ? (
          <p className="text-xs text-gray-600">
            {error ? "Nicht verfügbar" : "Wird geladen…"}
          </p>
        ) : (
          <ul className="flex flex-col gap-1">
            {legendItems.map(({ name, color }) => (
              <li key={name} className="flex items-center gap-2 text-xs text-gray-400">
                <span
                  className="inline-block w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: color }}
                  aria-hidden="true"
                />
                {name}
              </li>
            ))}
          </ul>
        )}
      </div>
    </nav>
  );
}
