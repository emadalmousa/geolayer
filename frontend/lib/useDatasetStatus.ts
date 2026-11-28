"use client";

import { useState, useEffect, useCallback } from "react";
import { API_BASE } from "./api/index";

interface DatasetStatus {
  loaded: boolean;
  filename: string | null;
  refetch: () => void;
}

// Module-level shared state — same singleton pattern as useGrenzConfig.
// All hook instances share one cache and one set of listeners so a refetch
// triggered by the upload picker also updates the banner.
let _cached: { loaded: boolean; filename: string | null } | null = null;
let _inflight: Promise<void> | null = null;
let _generation = 0;
const _listeners = new Set<() => void>();

// Fragt den Ladestatus der Datei beim Server ab und benachrichtigt alle Listener
function _fetch() {
  if (_inflight) return;
  const gen = ++_generation;
  _inflight = fetch(`${API_BASE}/status`)
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (data && gen === _generation) {
        _cached = { loaded: data.loaded as boolean, filename: data.filename as string | null };
        _listeners.forEach((cb) => cb());
      }
    })
    .catch(() => {})
    .finally(() => { _inflight = null; });
}

// Gibt zurück ob eine Datei geladen ist, wie sie heißt und eine Funktion zum Neu-Laden
export function useDatasetStatus(): DatasetStatus {
  const [status, setStatus] = useState<{ loaded: boolean; filename: string | null }>(
    _cached ?? { loaded: false, filename: null }
  );

  useEffect(() => {
    const update = () => { if (_cached) setStatus({ ..._cached }); };
    _listeners.add(update);
    if (_cached) {
      update();
    } else {
      _fetch();
    }
    return () => { _listeners.delete(update); };
  }, []);

  const refetch = useCallback(() => {
    _cached = null;
    _inflight = null;
    ++_generation;
    _fetch();
  }, []);

  return { loaded: status.loaded, filename: status.filename, refetch };
}
