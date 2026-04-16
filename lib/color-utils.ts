import chroma from "chroma-js";

/**
 * Returns true if the string is a valid full hex color (3 or 6 digit, with or without #).
 */
export function isValidHex(value: string): boolean {
  return chroma.valid(value);
}
