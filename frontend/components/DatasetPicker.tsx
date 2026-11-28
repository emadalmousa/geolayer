"use client";

import { useRef, useState } from "react";
import { API_BASE } from "@/lib/api/index";

interface DatasetPickerProps {
  onLoaded: (filename: string) => void;
}

// Kleines Popup-Fenster in der Navigation zum schnellen Wechseln des Datensatzes
export function DatasetPicker({ onLoaded }: DatasetPickerProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dragCounterRef = useRef(0);

  // Lädt eine neue Datei hoch und meldet nach erfolgreichem Upload den Dateinamen zurück
  async function uploadFile(file: File) {
    if (!file.name.endsWith(".txt")) {
      setError("Nur .txt-Dateien werden unterstützt");
      return;
    }
    setLoading(true);
    setError(null);
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await fetch(`${API_BASE}/upload`, { method: "POST", body: form });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: res.statusText }));
        throw new Error((err as { detail?: string }).detail ?? "Upload fehlgeschlagen");
      }
      onLoaded(file.name);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unbekannter Fehler");
    } finally {
      setLoading(false);
    }
  }

  // Verarbeitet eine per Drag-and-Drop abgelegte Datei
  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    dragCounterRef.current = 0;
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) uploadFile(file);
  }

  return (
    <div className="absolute left-full top-0 ml-2 w-72 bg-white border border-gray-200 rounded-lg shadow-xl p-4 z-50">
      <p className="text-sm font-medium text-gray-700 mb-3">Datensatz laden</p>
      <div
        className={`border-2 border-dashed rounded-lg p-5 text-center cursor-pointer transition-colors ${
          isDragging
            ? "border-blue-400 bg-blue-50"
            : "border-gray-300 hover:border-blue-300 hover:bg-gray-50"
        }`}
        onDragEnter={(e) => {
          e.preventDefault();
          dragCounterRef.current += 1;
          setIsDragging(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={() => {
          dragCounterRef.current -= 1;
          if (dragCounterRef.current === 0) setIsDragging(false);
        }}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <p className="text-2xl mb-1">📂</p>
        <p className="text-sm text-gray-500">
          {loading ? "Wird geladen…" : "Datei hierher ziehen"}
        </p>
        <p className="text-xs text-gray-400 mt-1">oder klicken · .txt</p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".txt"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) uploadFile(f);
        }}
      />
      {error && (
        <p className="mt-3 text-xs text-red-600 bg-red-50 rounded p-2 leading-relaxed">
          {error}
        </p>
      )}
    </div>
  );
}
