"use client";

import { useState, useEffect } from "react";
import { getModelBounds } from "./api/index";
import type { ModelBounds } from "./types";

interface GrenzConfigState {
  config: ModelBounds | null;
  loading: boolean;
  error: string | null;
}

// Singleton-Cache mit Pub/Sub — gleiches Muster wie useDatasetStatus.
// invalidateGrenzConfig() löscht den Cache und benachrichtigt alle Subscriber.
let _cachedConfig: ModelBounds | null = null;
let _error: string | null = null;
let _inflight: Promise<void> | null = null;
let _generation = 0;
const _listeners = new Set<() => void>();

function _fetch() {
  if (_inflight) return;
  const gen = ++_generation;
  _inflight = getModelBounds()
    .then((cfg) => {
      if (gen === _generation) {
        _cachedConfig = cfg;
        _error = null;
        _listeners.forEach((cb) => cb());
      }
    })
    .catch((err: unknown) => {
      if (gen === _generation) {
        _error = err instanceof Error ? err.message : "Unbekannter Fehler";
        _listeners.forEach((cb) => cb());
      }
    })
    .finally(() => {
      _inflight = null;
    });
}

export function invalidateGrenzConfig() {
  _cachedConfig = null;
  _error = null;
  _inflight = null;
  _fetch();
}

export function useGrenzConfig(): GrenzConfigState {
  const [state, setState] = useState<GrenzConfigState>({
    config: _cachedConfig,
    loading: _cachedConfig === null && _error === null,
    error: _error,
  });

  useEffect(() => {
    const update = () => {
      if (_cachedConfig) {
        setState({ config: _cachedConfig, loading: false, error: null });
      } else if (_error) {
        setState({ config: null, loading: false, error: _error });
      }
    };
    _listeners.add(update);
    if (_cachedConfig || _error) {
      update();
    } else {
      _fetch();
    }
    return () => { _listeners.delete(update); };
  }, []);

  return state;
}
