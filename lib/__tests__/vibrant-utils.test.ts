import { describe, it, expect } from "vitest";
import { paletteToSwatches } from "../vibrant-utils";

function makeSwatch(hex: string, population: number) {
  return { hex, population };
}

const ALL_PRESENT = {
  Vibrant: makeSwatch("#ff0000", 100),
  DarkVibrant: makeSwatch("#880000", 200),
  LightVibrant: makeSwatch("#ff8888", 50),
  Muted: makeSwatch("#aa5555", 300),
  DarkMuted: makeSwatch("#552222", 80),
  LightMuted: makeSwatch("#ffcccc", 40),
};

describe("paletteToSwatches", () => {
  it("returns all 6 swatches when all present", () => {
    const result = paletteToSwatches(ALL_PRESENT);
    expect(result).toHaveLength(6);
  });

  it("sorts by population descending", () => {
    const result = paletteToSwatches(ALL_PRESENT);
    for (let i = 0; i < result.length - 1; i++) {
      expect(result[i].population).toBeGreaterThanOrEqual(result[i + 1].population);
    }
    expect(result[0].name).toBe("Muted"); // highest population = 300
  });

  it("filters null swatches", () => {
    const palette = { ...ALL_PRESENT, LightVibrant: null, DarkMuted: null };
    const result = paletteToSwatches(palette);
    expect(result).toHaveLength(4);
    expect(result.map((s) => s.name)).not.toContain("LightVibrant");
    expect(result.map((s) => s.name)).not.toContain("DarkMuted");
  });

  it("returns empty array when all swatches are null", () => {
    const palette = {
      Vibrant: null,
      DarkVibrant: null,
      LightVibrant: null,
      Muted: null,
      DarkMuted: null,
      LightMuted: null,
    };
    expect(paletteToSwatches(palette)).toEqual([]);
  });

  it("maps hex and name correctly", () => {
    const palette = {
      Vibrant: makeSwatch("#aabbcc", 10),
      DarkVibrant: null,
      LightVibrant: null,
      Muted: null,
      DarkMuted: null,
      LightMuted: null,
    };
    const result = paletteToSwatches(palette);
    expect(result).toHaveLength(1);
    expect(result[0].hex).toBe("#aabbcc");
    expect(result[0].name).toBe("Vibrant");
    expect(result[0].population).toBe(10);
  });
});
