import { describe, it, expect } from "vitest";
import { resolveColor, FALLBACK_COLORS, GRENZEN } from "../components/grenzeColors";

describe("resolveColor", () => {
  it("returns farben value when grenze is in farben map", () => {
    const farben = { TOP: "#ff0000" };
    expect(resolveColor("TOP", farben)).toBe("#ff0000");
  });

  it("falls back to FALLBACK_COLORS when farben is not provided", () => {
    expect(resolveColor("TOP")).toBe(FALLBACK_COLORS.TOP);
  });

  it("falls back to FALLBACK_COLORS when grenze not in farben", () => {
    expect(resolveColor("TOP", {})).toBe(FALLBACK_COLORS.TOP);
  });

  it("returns an HSL color for unknown grenzen", () => {
    const color = resolveColor("UNKNOWN_LAYER");
    expect(color).toMatch(/^hsl\(\d+, 60%, 45%\)$/);
  });

  it("returns deterministic colors for the same input", () => {
    expect(resolveColor("CUSTOM")).toBe(resolveColor("CUSTOM"));
  });
});

describe("GRENZEN", () => {
  it("contains known layer names", () => {
    expect(GRENZEN).toContain("TOP");
    expect(GRENZEN).toContain("F");
    expect(GRENZEN).toContain("DC");
  });
});
