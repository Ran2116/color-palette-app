export interface ExtractedSwatch {
  hex: string;
  name: string;
  population: number;
}

interface VibrantSwatch {
  hex: string;
  population: number;
}

interface VibrantPalette {
  Vibrant: VibrantSwatch | null;
  DarkVibrant: VibrantSwatch | null;
  LightVibrant: VibrantSwatch | null;
  Muted: VibrantSwatch | null;
  DarkMuted: VibrantSwatch | null;
  LightMuted: VibrantSwatch | null;
}

const SWATCH_NAMES = [
  "Vibrant",
  "DarkVibrant",
  "LightVibrant",
  "Muted",
  "DarkMuted",
  "LightMuted",
] as const;

export function paletteToSwatches(palette: VibrantPalette): ExtractedSwatch[] {
  return SWATCH_NAMES.flatMap((name) => {
    const swatch = palette[name];
    if (!swatch) return [];
    return [{ hex: swatch.hex, name, population: swatch.population }];
  }).sort((a, b) => b.population - a.population);
}
