---
title: "feat: Image Color Extraction — Mode 3"
type: feat
status: active
date: 2026-04-29
origin: docs/brainstorms/color-palette-picker-requirements.md
---

# feat: Image Color Extraction — Mode 3

## Overview

Add image-upload color extraction to the existing color palette app. Users can upload a photo or artwork, the server extracts up to 6 dominant swatches via `node-vibrant`, and users selectively add extracted colors to the shared palette. The manual picker (Mode 1) is preserved behind a mode tab. All swatches — manual or extracted — flow into the same `usePalette` hook and can be copied from the existing `PaletteStrip` copy button.

## Problem Frame

Artists and designers often want to pull a color palette from reference imagery (photos, paintings, brand assets). Mode 3 lets them upload an image and see its dominant colors labeled by role (Vibrant, Muted, DarkVibrant, etc.), then hand-pick which ones to add to their working palette. The existing copy-to-clipboard flow in `PaletteStrip` already handles exporting — Mode 3 adds a new input path, not a new output path.

(see origin: docs/brainstorms/color-palette-picker-requirements.md)

## Requirements Trace

- R1. User can upload an image (JPEG, PNG, WebP, AVIF, GIF) and trigger color extraction
- R2. Server extracts up to 6 named dominant swatches from the image using `node-vibrant`
- R3. Extracted swatches are presented as candidate colors the user can selectively add to the palette
- R4. Existing manual picker (Mode 1) remains fully functional alongside Mode 3
- R5. Swatches added from an image respect the existing 10-swatch cap enforced by `usePalette`
- R6. Users can copy palette hex codes after adding extracted colors (existing copy button, no new UI)
- R7. Upload errors (invalid file type, too large, server failure) surface inline without crashing the app

## Scope Boundaries

- No Mode 2 (palette generation from seed) — that is separate future work
- No auto-adding all extracted swatches at once — the user selects which to add
- No persistent storage of uploaded images or extracted palettes
- No client-side extraction (no `node-vibrant/browser`) — server Route Handler only
- No selective copy UI (checkboxes per swatch) — copy button copies all palette swatches as before
- File size limit: 10 MB (default `proxyClientMaxBodySize`) — no need to raise this for typical images

## Context & Research

### Relevant Code and Patterns

- `hooks/usePalette.ts` — `add(hex: string)`, `isFull`, `swatches: Swatch[]`; already guards the 10-swatch cap; Mode 3 calls `add()` the same way the manual picker does
- `components/ColorPaletteApp.tsx` — `"use client"` boundary; owns `usePalette` and renders children; will grow a `mode` state and a tab switcher
- `components/ColorPaletteApp.module.css` — responsive layout with CSS custom properties; new tab/mode styles go here
- `lib/color-utils.ts` — pattern for pure utility functions in `lib/`; new `lib/vibrant-utils.ts` follows this shape
- `app/` — no Route Handlers yet; `app/api/` directory does not exist and must be created
- `vitest.config.ts` + `vitest-setup.ts` — Vitest with jsdom; tests live in `__tests__/` subdirectories
- `next.config.ts` — currently empty; requires `serverExternalPackages` addition

### External References

- node-vibrant v4 API: `import { Vibrant } from "node-vibrant/node"` (Node entry point, not bare import)
- node-vibrant swatch properties: `.hex`, `.population`, `.titleTextColor` (direct property access, not getter methods)
- Six named swatches: Vibrant, DarkVibrant, LightVibrant, Muted, DarkMuted, LightMuted — any may be `null`
- Next.js `serverExternalPackages`: required to prevent bundler from inlining node-vibrant's jimp internals
- node-vibrant + jimp: no native dependencies (removed canvas in v4) but does not support WebP/AVIF natively — sharp pre-processing bridges the gap
- sharp: pure pre-processing step for format normalization and downsizing before vibrant; not in package.json yet

## Key Technical Decisions

- **Server-side extraction via Route Handler, not Server Action:** Binary file uploads are more natural in a Route Handler (`request.formData()`) than a Server Action; Route Handlers return plain JSON responses that the client component consumes via `fetch`
- **`node-vibrant/node` entry point:** The bare `node-vibrant` import resolves the browser bundle; the `node-vibrant/node` import is required for Route Handler (Node.js) context
- **`serverExternalPackages: ["node-vibrant"]` in `next.config.ts`:** Prevents the Next.js bundler from inlining node-vibrant's jimp internals, which use Node.js-specific file system APIs
- **sharp as format normalizer:** jimp (node-vibrant's image decoder) does not support WebP or AVIF; sharp pre-converts these formats to JPEG and also resizes images wider than 1200px to cap memory use and extraction time. Sharp is not yet installed and must be added.
- **User selects extracted swatches:** Node-vibrant returns up to 6 swatches; auto-adding all could overflow the 10-swatch cap and removes user control. Extracted swatches are shown as a candidate row; each has its own "Add" button.
- **Shared palette state:** Extracted swatches feed into the same `usePalette.add()` as the manual picker — no new state model needed. The existing `PaletteStrip` copy button handles export.
- **Mode tab in `ColorPaletteApp`:** A two-tab toggle ("Pick Manually" / "Extract from Image") controls which input panel is visible. `PaletteStrip` is always visible regardless of mode.

## Open Questions

### Resolved During Planning

- **node-vibrant v3 vs v4:** Use v4 (latest, published 2026-01-27). v4 API uses direct property access (`.hex`) not getters (`.getHex()`); uses jimp not canvas. Confirmed.
- **Client-side vs server-side extraction:** Server-side (see decision above). Confirmed by origin document.
- **Auto-add vs user selection:** User selects — preserves 10-swatch cap intent and user control.
- **WebP/AVIF support:** sharp normalizes to JPEG before passing to node-vibrant. Sharp must be added to dependencies.
- **Copy UX for extracted colors:** No change — existing `PaletteStrip` copy button covers it; users choose which extracted swatches to add, then copy the palette.

### Deferred to Implementation

- **Exact drag-and-drop zone styling:** Whether the upload zone shows a dashed border, icon, or pulsing animation is a visual detail.
- **Loading indicator shape:** Spinner, skeleton, or opacity pulse during extraction request.
- **Swatch selection interaction:** Whether clicking a candidate swatch adds it immediately or shows a highlight toggle first.
- **`sharp` version to install:** Confirm latest compatible version with Next.js 15 / Node 18.

## High-Level Technical Design

> *This illustrates the intended approach and is directional guidance for review, not implementation specification. The implementing agent should treat it as context, not code to reproduce.*

```mermaid
sequenceDiagram
    participant U as User
    participant IA as ImageUploader (client)
    participant RH as Route Handler<br/>/api/extract-palette
    participant SH as sharp (format normalize)
    participant NV as node-vibrant/node
    participant PA as ColorPaletteApp<br/>(usePalette)

    U->>IA: Upload image file
    IA->>IA: Preview image
    U->>IA: Click "Extract Colors"
    IA->>RH: POST /api/extract-palette (multipart: image)
    RH->>RH: Validate file (type, size)
    RH->>SH: Convert to JPEG + resize ≤1200px
    SH-->>RH: processedBuffer
    RH->>NV: Vibrant.from(processedBuffer).getPalette()
    NV-->>RH: palette (up to 6 named swatches, some may be null)
    RH->>RH: Filter nulls, sort by population, serialize hex + name
    RH-->>IA: { swatches: [{ hex, name, population }] }
    IA->>IA: Display candidate swatches
    U->>IA: Click "Add" on swatch(es)
    IA->>PA: usePalette.add(hex) per selected swatch
    PA->>PA: Append to palette (capped at 10)
    U->>PA: Click "Copy hex codes" (existing button)
```

## Implementation Units

- [ ] **Unit 1: Dependencies and next.config.ts**

**Goal:** Install `node-vibrant` and `sharp`; configure `next.config.ts` so the bundler externalizes node-vibrant.

**Requirements:** Prerequisite for all other units.

**Dependencies:** None.

**Files:**
- Modify: `package.json` (add `node-vibrant`, `sharp` to `dependencies`)
- Modify: `next.config.ts` (add `serverExternalPackages`)

**Approach:**
- Install `node-vibrant` (v4) and `sharp`
- In `next.config.ts`, add `serverExternalPackages: ["node-vibrant"]`
- Sharp does not need a types package (ships its own bundled types)
- `@types/node-vibrant` is not needed — node-vibrant v4 bundles its own TypeScript declarations

**Test expectation:** none — configuration only; no behavior to verify at this step.

**Verification:**
- `npm run dev` starts without errors after install
- TypeScript resolves `import { Vibrant } from "node-vibrant/node"` without type errors

---

- [ ] **Unit 2: lib/vibrant-utils.ts — Swatch Serialization Utility**

**Goal:** Define the `ExtractedSwatch` type and the server-side function that converts a node-vibrant `Palette` object into a sorted, filtered array of `ExtractedSwatch`.

**Requirements:** R2

**Dependencies:** Unit 1

**Files:**
- Create: `lib/vibrant-utils.ts`
- Create: `lib/__tests__/vibrant-utils.test.ts`

**Approach:**
- `ExtractedSwatch` type: `{ hex: string; name: string; population: number }` — this type is shared between the server utility and the client-side fetch response; export it for use in both the Route Handler and `ImageUploader`
- The six swatch names to check: `Vibrant`, `DarkVibrant`, `LightVibrant`, `Muted`, `DarkMuted`, `LightMuted`
- Function `paletteToSwatches(palette: Palette): ExtractedSwatch[]`:
  - Iterates the six named keys in order
  - Skips `null` swatches
  - Maps each to `{ hex: swatch.hex, name: swatchKey, population: swatch.population }`
  - Sorts descending by `population` (most dominant color first)
- This utility is server-only code (lives in `lib/`) but only the type is imported client-side; the function itself is only called from the Route Handler

**Patterns to follow:** `lib/color-utils.ts` — named export, pure function, no framework imports.

**Test scenarios:**
- Happy path: palette with all 6 non-null swatches → returns array of 6 `ExtractedSwatch`, sorted by population descending
- Null swatches filtered: palette where 3 swatches are null → returns only 3 items
- All null: palette where all swatches are null → returns empty array `[]`
- Sort order: palette with Muted having highest population → Muted appears first in output regardless of key order
- Hex format: each item in output has `hex` matching the swatch's `.hex` value (e.g. `"#aabbcc"`)

**Verification:**
- All test scenarios pass with `npm test`

---

- [ ] **Unit 3: app/api/extract-palette/route.ts — Route Handler**

**Goal:** Build the POST Route Handler that accepts an image upload, processes it through sharp and node-vibrant, and returns extracted swatches as JSON.

**Requirements:** R1, R2, R7

**Dependencies:** Unit 1, Unit 2

**Files:**
- Create: `app/api/extract-palette/route.ts`
- Create: `app/api/extract-palette/__tests__/route.test.ts`

**Approach:**
- Export an async `POST(request: NextRequest)` function (no `GET` export)
- Parse with `request.formData()`; get the `"image"` field as a `File`
- Validation (return 400 on failure):
  - File is present
  - `file.type` is one of: `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `image/avif`, `image/tiff`
  - `file.size > 0`
- Convert to `Buffer` via `Buffer.from(await file.arrayBuffer())`
- Sharp pre-processing for all formats (not just non-JPEG): resize to max 1200px wide (no upscale) and convert to JPEG — this handles WebP/AVIF and also caps memory use for large JPEGs
- `Vibrant.from(processedBuffer).getPalette()` from `node-vibrant/node`
- Convert palette with `paletteToSwatches(palette)` from `lib/vibrant-utils.ts`
- Return `NextResponse.json({ swatches })` with status 200
- Wrap extraction in try/catch; return 500 with `{ error: "Extraction failed" }` on any exception

**Patterns to follow:** No existing Route Handler pattern — follow Next.js 15 App Router convention with `NextRequest` / `NextResponse`.

**Test scenarios:**
- Happy path: mock `Vibrant.from().getPalette()` returning a palette with 3 non-null swatches → response is 200 with `swatches` array of length 3
- Missing file: formData with no `image` field → 400 response with error message
- Invalid type: formData with `image` of type `text/plain` → 400 response
- Empty file: formData with `image` of size 0 → 400 response
- Extraction error: `Vibrant.from().getPalette()` throws → 500 response with `{ error: "Extraction failed" }`
- Integration: sorted order — `paletteToSwatches` output is ordered by population (tested in Unit 2; Route Handler passes the output through without re-sorting)

**Verification:**
- Manual test: `curl -X POST /api/extract-palette -F "image=@/path/to/photo.jpg"` returns 200 with swatches array
- Manual test with WebP: same `curl` with a `.webp` file returns 200 (confirms sharp bridge works)
- Error paths: missing file → 400; corrupt data → 500

---

- [ ] **Unit 4: ImageUploader Component**

**Goal:** Build the image upload panel — file input with drag-and-drop, image preview, extraction trigger, candidate swatch display, and per-swatch add buttons.

**Requirements:** R1, R3, R5, R7

**Dependencies:** Unit 2 (`ExtractedSwatch` type), Unit 3 (Route Handler endpoint)

**Files:**
- Create: `components/ImageUploader.tsx`
- Create: `components/ImageUploader.module.css`
- Create: `components/__tests__/ImageUploader.test.tsx`

**Approach:**
- Props: `{ onAdd: (hex: string) => void; isFull: boolean }` — same shape as `ColorPicker`'s `onAdd` / `disabled` props, so `ColorPaletteApp` can pass them without a separate adapter
- Local state:
  - `file: File | null` — selected image
  - `previewUrl: string | null` — `URL.createObjectURL(file)` for the `<img>` preview; revoke on next file selection or unmount
  - `status: "idle" | "loading" | "done" | "error"` — controls button and feedback display
  - `extractedSwatches: ExtractedSwatch[]` — results from last extraction
  - `errorMessage: string | null`
- Upload zone: `<label>` wrapping a hidden `<input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif">` — drag-and-drop events on the label (`onDragOver`, `onDrop`) set `file` state
- Image preview: shown below the upload zone when `file` is set; `<img src={previewUrl} alt="upload preview">`
- "Extract Colors" button: disabled when `file === null || status === "loading"`; on click, constructs `FormData`, `fetch`es `POST /api/extract-palette`, parses JSON, sets `extractedSwatches`
- Candidate swatch row: maps `extractedSwatches` to a row of candidate swatch cards — each shows a color block, the swatch name, and the hex code; an "Add" button calls `onAdd(swatch.hex)`, disabled when `isFull`
- Error display: when `status === "error"`, shows `errorMessage` inline below the extract button
- "All added" micro-state: when `isFull` is true, "Add" buttons are all disabled with a brief label indicating the palette is full

**Patterns to follow:**
- CSS Modules + CSS custom properties, no inline styles (except color block background: `style={{ background: swatch.hex }}`)
- `useCallback` for event handlers
- `useEffect` for `URL.revokeObjectURL` cleanup on `previewUrl` change

**Test scenarios:**
- Happy path: file selected → extract button enabled; after mock fetch returns swatches, candidate row renders with correct hex values and names
- Empty state: no file selected → extract button disabled, no candidate row visible
- Loading state: fetch in progress → extract button shows loading indicator and is disabled
- Add swatch: clicking "Add" on a candidate card calls `onAdd` with that swatch's hex
- Palette full: `isFull=true` → all "Add" buttons disabled
- Error state: fetch returns 400 or 500 → `status === "error"`, error message visible
- Drag and drop: dropping a file onto the zone sets `file` state and shows preview
- File type restriction: `accept` attribute limits to supported image types (verify attribute is set correctly)
- Preview cleanup: selecting a second file revokes the first object URL (verify `revokeObjectURL` is called)

**Verification:**
- Upload a JPEG → extract button appears → click extract → candidate swatches appear with hex codes
- Upload a WebP → same flow works (confirms sharp bridge in Route Handler)
- With a full palette (10 swatches), "Add" buttons are disabled
- File drag-and-drop works in browser on desktop

---

- [ ] **Unit 5: ColorPaletteApp — Mode Tab Switcher**

**Goal:** Add a two-tab toggle to `ColorPaletteApp` that switches between the manual picker and the image extractor, with `PaletteStrip` always visible.

**Requirements:** R4, R5, R6

**Dependencies:** Units 1–4

**Files:**
- Modify: `components/ColorPaletteApp.tsx`
- Modify: `components/ColorPaletteApp.module.css`
- Create: `components/__tests__/ColorPaletteApp.test.tsx`

**Approach:**
- Add `mode: "manual" | "extract"` state, initialized to `"manual"`
- Tab bar renders two buttons ("Pick Manually" and "Extract from Image"); active tab has a distinct visual treatment (background or underline using CSS custom properties)
- Render `<ColorPicker … />` when `mode === "manual"`; render `<ImageUploader … />` when `mode === "extract"`
- Both branches pass `onAdd={add}` and `disabled` / `isFull` from `usePalette()` — `ImageUploader` uses `isFull`, `ColorPicker` uses `isFull` as `disabled` (existing behavior)
- `PaletteStrip` is always rendered below the tab+input area, regardless of mode
- Switching tabs does not clear the palette — `usePalette` state is unaffected by mode change
- Switching tabs does not reset `ImageUploader` local state (extracted swatches remain visible if the user switches away and back) — `ImageUploader` is not unmounted, but hidden via CSS (`display: none` or conditional render with key-stable identity). **Implementation note:** conditional render (mount/unmount) is simpler but loses local state on tab switch; CSS-based hiding preserves it. The implementer should choose the simpler approach for v1 — state loss on tab switch is acceptable.

**Patterns to follow:** Existing `ColorPaletteApp.tsx` structure; CSS Modules for tab styles.

**Test scenarios:**
- Default: renders with `mode === "manual"` → `ColorPicker` visible, `ImageUploader` not visible
- Tab switch: clicking "Extract from Image" tab → `ImageUploader` visible, `ColorPicker` not visible
- Tab switch back: clicking "Pick Manually" → `ColorPicker` visible again
- Palette shared: adding a color in manual mode then switching to extract mode → palette swatches still visible in `PaletteStrip`
- Palette cap applies across modes: with 10 swatches, switching to extract mode → "Add" buttons in `ImageUploader` are disabled

**Verification:**
- Full end-to-end flow: upload image → extract → add swatches → switch to manual mode → add more colors → copy hex codes
- Existing manual picker flow continues to work without regression

## System-Wide Impact

- **Interaction graph:** `ColorPaletteApp` gains a `mode` state and a new child (`ImageUploader`). `usePalette` is unchanged. `PaletteStrip`, `Swatch`, and `ColorPicker` are unchanged. The Route Handler (`app/api/extract-palette/route.ts`) is a new surface with no side effects on existing components.
- **Error propagation:** Extraction errors are local to `ImageUploader` — they set component state and display an inline message. They do not propagate to `usePalette`, `PaletteStrip`, or any shared state. `navigator.clipboard` errors from the existing copy button are already handled.
- **State lifecycle risks:** `ImageUploader` creates an object URL with `URL.createObjectURL`. Failure to revoke on cleanup causes memory leaks — `useEffect` cleanup must call `URL.revokeObjectURL`. Palette state continues to live in React `useState` and resets on page refresh (unchanged from v1).
- **Unchanged invariants:** `usePalette` hook interface (`add`, `remove`, `reorder`, `isFull`, `swatches`) is not modified. `PaletteStrip` props interface is not modified. `ColorPicker` props interface is not modified. The 10-swatch cap is enforced by the hook, not the input component.
- **API surface parity:** The Route Handler is a new surface. It must validate file type server-side even though the client `<input accept>` limits types — the client-side restriction can be bypassed.

## Risks & Dependencies

| Risk | Mitigation |
|---|---|
| node-vibrant jimp OOM on very large JPEG | sharp pre-processing resizes to ≤1200px wide before extraction; cap upload at 10MB |
| WebP/AVIF not supported by jimp | sharp converts all formats to JPEG before passing to node-vibrant |
| `serverExternalPackages` misconfiguration causes bundler errors | Add `node-vibrant` to the list in `next.config.ts` before any Route Handler import |
| All 6 swatches return null (low-color or greyscale image) | `ImageUploader` shows a "No colors extracted — try a more colorful image" message when `extractedSwatches.length === 0` after a successful extraction |
| Object URL memory leak in ImageUploader | `useEffect` cleanup revokes the URL when `previewUrl` changes or component unmounts |
| `navigator.clipboard` already handled in v1 | No new clipboard risk — existing PaletteStrip copy is unchanged |
| sharp native binaries may fail in CI | Add `sharp` to `dependencies` (not `devDependencies`); verify CI environment supports it |

## Documentation / Operational Notes

- `node-vibrant` must be in `serverExternalPackages` — forgetting this causes cryptic bundler errors, not a clean missing-import error
- The Route Handler must use `import { Vibrant } from "node-vibrant/node"` — the bare `"node-vibrant"` import resolves the browser bundle and will fail at runtime in a Node.js context
- Color extraction results are non-deterministic across platforms (expected node-vibrant behavior); extracted hex values may differ between local macOS and a Linux production container
- `navigator.clipboard.writeText` (copy button) requires HTTPS in production — documented in v1 plan, unchanged

## Sources & References

- **Origin document:** [docs/brainstorms/color-palette-picker-requirements.md](docs/brainstorms/color-palette-picker-requirements.md)
- v1 plan: [docs/plans/2026-04-15-001-feat-color-palette-picker-v1-plan.md](docs/plans/2026-04-15-001-feat-color-palette-picker-v1-plan.md)
- node-vibrant v4: https://github.com/Vibrant-Colors/node-vibrant
- node-vibrant Get Started guide: https://vibrant.dev/guides/get-started/
- Next.js `serverExternalPackages`: https://nextjs.org/docs/app/api-reference/config/next-config-js/serverExternalPackages
- sharp documentation: https://sharp.pixelplumbing.com/
