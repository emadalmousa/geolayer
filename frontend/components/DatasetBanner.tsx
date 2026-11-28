"use client";

import { usePathname } from "next/navigation";
import { useDatasetStatus } from "@/lib/useDatasetStatus";

// Zeigt einen Warnhinweis an wenn keine Datei geladen ist und man nicht auf der Startseite ist
export function DatasetBanner() {
  const { loaded } = useDatasetStatus();
  const pathname = usePathname();
  if (loaded || pathname === "/") return null;
  return (
    <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-sm text-amber-800 flex items-center gap-2">
      <span aria-hidden="true">⚠</span>
      <span>Keine Datei geladen — Datei über die Navigation hochladen</span>
    </div>
  );
}
