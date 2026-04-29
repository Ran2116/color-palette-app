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

// Must exactly match the keys of the Palette interface from @vibrant/color.
const SWATCH_NAMES = [
  "Vibrant",
  "DarkVibrant",
  "LightVibrant",
  "Muted",
  "DarkMuted",
  "LightMuted",
] as const;

const HEX_RE = /^#[0-9a-fA-F]{3,8}$/;

export function paletteToSwatches(palette: VibrantPalette): ExtractedSwatch[] {
  return SWATCH_NAMES.flatMap((name) => {
    const swatch = palette[name];
    if (!swatch || !HEX_RE.test(swatch.hex)) return [];
    return [{ hex: swatch.hex, name, population: swatch.population }];
  }).sort((a, b) => b.population - a.population);
}
