import { describe, it, expect } from "vitest";
import { isValidHex } from "../color-utils";

describe("isValidHex", () => {
  it("accepts 6-digit hex with #", () => {
    expect(isValidHex("#ff5733")).toBe(true);
  });

  it("accepts 3-digit hex with #", () => {
    expect(isValidHex("#f57")).toBe(true);
  });

  it("accepts hex without #", () => {
    expect(isValidHex("ff5733")).toBe(true);
  });

  it("accepts black and white", () => {
    expect(isValidHex("#000000")).toBe(true);
    expect(isValidHex("#ffffff")).toBe(true);
  });

  it("rejects partial hex", () => {
    expect(isValidHex("#ff")).toBe(false);
  });

  it("rejects non-hex characters", () => {
    expect(isValidHex("#zzzzzz")).toBe(false);
  });

  it("rejects empty string", () => {
    expect(isValidHex("")).toBe(false);
  });

  it("rejects random string", () => {
    expect(isValidHex("not-a-color")).toBe(false);
  });
});
