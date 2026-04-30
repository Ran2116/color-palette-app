import chroma from "chroma-js";

export function isValidHex(value: string): boolean {
  return chroma.valid(value);
}

export function isFullHex(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}
