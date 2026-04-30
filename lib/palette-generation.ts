import chroma from "chroma-js";
import { isFullHex } from "./color-utils";

export type HarmonyRule = "complementary" | "triadic" | "analogous";

const HUE_OFFSETS: Record<HarmonyRule, number[]> = {
  complementary: [180],
  triadic: [120, 240],
  analogous: [30, 60, -30, -60],
};

export function generatePalette(seedHex: string, rule: HarmonyRule): string[] {
  let seed: chroma.Color;
  try {
    seed = chroma(seedHex);
  } catch {
    return [];
  }

  const [L, C, H] = seed.lch();
  if (isNaN(H)) return [];

  return HUE_OFFSETS[rule]
    .map((offset) => {
      try {
        return chroma.lch(L, C, H + offset).hex();
      } catch {
        return "";
      }
    })
    .filter(isFullHex);
}
