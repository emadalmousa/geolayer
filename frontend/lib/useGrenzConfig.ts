"use client";

import { useState, useEffect } from "react";
import { getModelBounds } from "./api/index";
import type { ModelBounds } from "./types";

interface GrenzConfigState {
  config: ModelBounds | null;
  loading: boolean;
  error: string | null;
}

// Singleton-Cache: vermeidet mehrfache /meta-Requests auch bei parallelem Mount mehrerer Komponenten
let _cachedConfig: ModelBounds | null = null;
let _inflightPromise: Promise<ModelBounds> | null = null;

// Lädt die Modellkonfiguration einmalig vom Backend und cached sie.
export function useGrenzConfig(): GrenzConfigState {
  // Initialer State ist immer loading:true damit Server- und Client-Render übereinstimmen.
  // Der Cache wird erst im useEffect gelesen, da useState synchron auf Server und Client gleich sein muss.
  const [state, setState] = useState<GrenzConfigState>({
    config: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    if (_cachedConfig) {
      setState({ config: _cachedConfig, loading: false, error: null });
      return;
    }
    let cancelled = false;
    if (!_inflightPromise) {
      _inflightPromise = getModelBounds();
    }
    _inflightPromise
      .then((cfg) => {
        _cachedConfig = cfg;
        if (!cancelled) setState({ config: cfg, loading: false, error: null });
      })
      .catch((e: Error) => {
        _inflightPromise = null;
        if (!cancelled) setState({ config: null, loading: false, error: e.message });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
