import { NextRequest, NextResponse } from "next/server";
import { Vibrant } from "node-vibrant/node";
import sharp from "sharp";
import { paletteToSwatches } from "@/lib/vibrant-utils";

const ACCEPTED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/tiff",
]);

export async function POST(request: NextRequest) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const file = formData.get("image");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No image provided" }, { status: 400 });
  }

  if (file.size === 0) {
    return NextResponse.json({ error: "Image file is empty" }, { status: 400 });
  }

  if (!ACCEPTED_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: `Unsupported file type: ${file.type}` },
      { status: 400 }
    );
  }

  try {
    const arrayBuffer = await file.arrayBuffer();
    const rawBuffer = Buffer.from(arrayBuffer);

    const processedBuffer = await sharp(rawBuffer)
      .resize({ width: 1200, withoutEnlargement: true })
      .jpeg({ quality: 90 })
      .toBuffer();

    const palette = await Vibrant.from(processedBuffer).getPalette();
    const swatches = paletteToSwatches(palette);

    return NextResponse.json({ swatches });
  } catch {
    return NextResponse.json({ error: "Extraction failed" }, { status: 500 });
  }
}
