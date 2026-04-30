import { describe, it, expect } from "vitest";
import chroma from "chroma-js";
import { generatePalette, generateFromSeeds } from "../palette-generation";

function lchHue(hex: string): number {
  return chroma(hex).lch()[2];
}

// Returns the smallest angular difference between two hue angles (0–360).
function hueDiff(a: number, b: number): number {
  const diff = Math.abs(a - b) % 360;
  return diff > 180 ? 360 - diff : diff;
}

// A medium-saturation seed that stays in sRGB gamut after hue rotation,
// minimising the gamut-clamping hue shift that highly saturated colours cause.
const SEED = "#4477bb";

describe("generatePalette", () => {
  describe("complementary", () => {
    it("returns 1 valid 6-digit hex", () => {
      const results = generatePalette(SEED, "complementary");
      expect(results).toHaveLength(1);
      expect(results[0]).toMatch(/^#[0-9a-fA-F]{6}$/);
    });

    it("output hue is within 30° of the 180° target (accounting for gamut mapping)", () => {
      const results = generatePalette(SEED, "complementary");
      const seedHue = lchHue(SEED);
      expect(hueDiff(lchHue(results[0]), seedHue + 180)).toBeLessThan(30);
    });
  });

  describe("triadic", () => {
    it("returns 2 valid 6-digit hex strings", () => {
      const results = generatePalette(SEED, "triadic");
      expect(results).toHaveLength(2);
      results.forEach((hex) => expect(hex).toMatch(/^#[0-9a-fA-F]{6}$/));
    });

    it("output hues are within 30° of the 120° and 240° targets", () => {
      const results = generatePalette(SEED, "triadic");
      const seedHue = lchHue(SEED);
      expect(hueDiff(lchHue(results[0]), seedHue + 120)).toBeLessThan(30);
      expect(hueDiff(lchHue(results[1]), seedHue + 240)).toBeLessThan(30);
    });
  });

  describe("analogous", () => {
    it("returns 4 valid 6-digit hex strings", () => {
      const results = generatePalette(SEED, "analogous");
      expect(results).toHaveLength(4);
      results.forEach((hex) => expect(hex).toMatch(/^#[0-9a-fA-F]{6}$/));
    });

    it("output hues are within 20° of the ±30° and ±60° targets", () => {
      const results = generatePalette(SEED, "analogous");
      const seedHue = lchHue(SEED);
      const expectedOffsets = [30, 60, -30, -60];
      results.forEach((hex, i) => {
        expect(hueDiff(lchHue(hex), seedHue + expectedOffsets[i])).toBeLessThan(20);
      });
    });
  });

  describe("edge cases", () => {
    it("returns [] for achromatic seed #808080 (NaN hue in LCH)", () => {
      expect(generatePalette("#808080", "complementary")).toEqual([]);
    });

    it("returns [] for white (NaN hue in LCH)", () => {
      expect(generatePalette("#ffffff", "triadic")).toEqual([]);
    });

    it("returns [] for black (NaN hue in LCH)", () => {
      expect(generatePalette("#000000", "analogous")).toEqual([]);
    });

    it("returns [] for invalid input string without throwing", () => {
      expect(generatePalette("not-a-color", "complementary")).toEqual([]);
    });

    it("returns [] for empty string without throwing", () => {
      expect(generatePalette("", "analogous")).toEqual([]);
    });
  });
});

describe("generateFromSeeds", () => {
  it("returns results from all seeds combined", () => {
    const results = generateFromSeeds(["#4477bb", "#bb7744"], "complementary");
    expect(results.length).toBeGreaterThanOrEqual(2);
    results.forEach((hex) => expect(hex).toMatch(/^#[0-9a-fA-F]{6}$/));
  });

  it("deduplicates identical candidates across seeds", () => {
    // Same seed twice → same complement → should appear once
    const results = generateFromSeeds(["#4477bb", "#4477bb"], "complementary");
    const unique = new Set(results);
    expect(unique.size).toBe(results.length);
  });

  it("returns [] for empty seeds array", () => {
    expect(generateFromSeeds([], "complementary")).toEqual([]);
  });

  it("skips achromatic seeds and returns candidates from valid seeds only", () => {
    const results = generateFromSeeds(["#808080", "#4477bb"], "complementary");
    // #808080 contributes nothing; #4477bb contributes 1 complement
    expect(results).toHaveLength(1);
  });
});
