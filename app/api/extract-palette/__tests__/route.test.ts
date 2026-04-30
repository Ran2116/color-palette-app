import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockGetPalette, mockFrom, mockToBuffer, mockSharpChain } = vi.hoisted(() => {
  const mockGetPalette = vi.fn();
  const mockFrom = vi.fn().mockReturnValue({ getPalette: mockGetPalette });
  const mockToBuffer = vi.fn();
  const mockSharpChain = {
    resize: vi.fn().mockReturnThis(),
    jpeg: vi.fn().mockReturnThis(),
    toBuffer: mockToBuffer,
  };
  return { mockGetPalette, mockFrom, mockToBuffer, mockSharpChain };
});

vi.mock("node-vibrant/node", () => ({
  Vibrant: { from: mockFrom },
}));

vi.mock("sharp", () => ({ default: vi.fn().mockReturnValue(mockSharpChain) }));

import { POST } from "../route";
import type { NextRequest } from "next/server";

const defaultPalette = {
  Vibrant: { hex: "#ff0000", population: 300 },
  DarkVibrant: { hex: "#880000", population: 200 },
  LightVibrant: null,
  Muted: { hex: "#aa5555", population: 100 },
  DarkMuted: null,
  LightMuted: null,
};

function makeFile(type = "image/jpeg", size = 100) {
  const bytes = new Uint8Array(size).fill(0xff);
  const file = new File([bytes], "photo.jpg", { type });
  // jsdom's File does not implement arrayBuffer() — patch the instance
  file.arrayBuffer = () => Promise.resolve(bytes.buffer as ArrayBuffer);
  return file;
}

function makeNextRequest(formDataResult: FormData | null, rejectFormData = false): NextRequest {
  return {
    formData: rejectFormData
      ? () => Promise.reject(new Error("bad body"))
      : () => Promise.resolve(formDataResult ?? new FormData()),
  } as unknown as NextRequest;
}

describe("POST /api/extract-palette", () => {
  beforeEach(() => {
    mockGetPalette.mockResolvedValue(defaultPalette);
    mockFrom.mockReturnValue({ getPalette: mockGetPalette });
    mockToBuffer.mockResolvedValue(Buffer.from("processed"));
    mockSharpChain.resize.mockReturnThis();
    mockSharpChain.jpeg.mockReturnThis();
  });

  it("returns 200 with swatches for a valid JPEG upload", async () => {
    const fd = new FormData();
    fd.append("image", makeFile("image/jpeg"));
    const res = await POST(makeNextRequest(fd));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.swatches).toHaveLength(3);
    expect(body.swatches[0]).toMatchObject({ hex: "#ff0000", name: "Vibrant" });
  });

  it("returns 400 when no image field is provided", async () => {
    const res = await POST(makeNextRequest(new FormData()));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/no image/i);
  });

  it("returns 400 when image is empty (size 0)", async () => {
    const fd = new FormData();
    fd.append("image", makeFile("image/jpeg", 0));
    const res = await POST(makeNextRequest(fd));
    expect(res.status).toBe(400);
  });

  it("returns 400 for unsupported file type", async () => {
    const fd = new FormData();
    fd.append("image", makeFile("text/plain"));
    const res = await POST(makeNextRequest(fd));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/unsupported/i);
  });

  it("returns 400 when formData() rejects", async () => {
    const res = await POST(makeNextRequest(null, true));
    expect(res.status).toBe(400);
  });

  it("returns 500 when extraction throws", async () => {
    mockGetPalette.mockRejectedValueOnce(new Error("decode error"));
    const fd = new FormData();
    fd.append("image", makeFile("image/jpeg"));
    const res = await POST(makeNextRequest(fd));
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).toBe("Extraction failed");
  });

  it("returns 500 when sharp throws on corrupt content", async () => {
    mockToBuffer.mockRejectedValueOnce(new Error("Input buffer contains unsupported image format"));
    const fd = new FormData();
    fd.append("image", makeFile("image/jpeg"));
    const res = await POST(makeNextRequest(fd));
    expect(res.status).toBe(500);
  });

  it("accepts image/png", async () => {
    const fd = new FormData();
    fd.append("image", makeFile("image/png"));
    const res = await POST(makeNextRequest(fd));
    expect(res.status).toBe(200);
  });

  it("accepts image/webp", async () => {
    const fd = new FormData();
    fd.append("image", makeFile("image/webp"));
    const res = await POST(makeNextRequest(fd));
    expect(res.status).toBe(200);
  });

  it("accepts image/gif", async () => {
    const fd = new FormData();
    fd.append("image", makeFile("image/gif"));
    const res = await POST(makeNextRequest(fd));
    expect(res.status).toBe(200);
  });

  it("accepts image/avif", async () => {
    const fd = new FormData();
    fd.append("image", makeFile("image/avif"));
    const res = await POST(makeNextRequest(fd));
    expect(res.status).toBe(200);
  });

  it("does not reflect user-supplied file type in error response", async () => {
    const fd = new FormData();
    fd.append("image", makeFile("text/evil<script>"));
    const res = await POST(makeNextRequest(fd));
    const body = await res.json();
    expect(body.error).not.toContain("text/evil<script>");
    expect(body.error).toMatch(/unsupported/i);
  });
});
