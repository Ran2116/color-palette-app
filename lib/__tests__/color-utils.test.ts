import { describe, it, expect } from "vitest";
import { isValidHex, isFullHex } from "../color-utils";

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

describe("isFullHex", () => {
  it("accepts 6-digit hex with #", () => {
    expect(isFullHex("#ff5733")).toBe(true);
  });

  it("accepts uppercase hex", () => {
    expect(isFullHex("#FF5733")).toBe(true);
  });

  it("accepts black and white", () => {
    expect(isFullHex("#000000")).toBe(true);
    expect(isFullHex("#ffffff")).toBe(true);
  });

  it("rejects 3-digit hex", () => {
    expect(isFullHex("#f57")).toBe(false);
  });

  it("rejects hex without #", () => {
    expect(isFullHex("ff5733")).toBe(false);
  });

  it("rejects empty string", () => {
    expect(isFullHex("")).toBe(false);
  });

  it("rejects random string", () => {
    expect(isFullHex("not-a-color")).toBe(false);
  });
});
