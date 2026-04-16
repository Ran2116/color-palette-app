---
title: Color Palette Picker — Requirements
date: 2026-04-15
status: draft
---

## Overview

A creative/art web app built on Next.js where users can build, generate, and extract color palettes. The palette picker is the core interactive feature.

## Goals

- Let users manually compose colors into a palette and copy the result for use elsewhere
- (Later) Generate harmonious palettes from a seed color using color theory
- (Later) Extract a palette from an uploaded image

## Scope — v1 (Manual Picker)

Build the manual color picking mode first. It establishes the shared color state and UI shell that the other two modes will plug into.

**In scope:**
- A color picker panel (always visible) where users can select a color via hue/saturation/lightness controls or hex input
- Add the selected color as a swatch to the in-progress palette (up to 10 swatches)
- View, drag-to-reorder, and remove swatches from the palette
- Display the palette as a row of color swatches
- Copy all hex values to clipboard in one action

**Out of scope for v1:**
- Image extraction (Mode 3)
- Palette generation from seed (Mode 2)
- Named palettes or user accounts
- Saving, persisting, or sharing palettes across sessions

## Decisions Made

| Decision | Choice | Reason |
|----------|--------|--------|
| Manual picker library | `react-colorful` | Tiny, no deps, fully customizable — critical for a creative app where picker UX is part of the product |
| Color manipulation | `chroma.js` | Best color science depth (LAB/LCH), good harmony generation for future Mode 2 |
| Image extraction (future) | `node-vibrant` | Named swatches (Vibrant, Muted, etc.) map well to palette UX; will run server-side in a Next.js Route Handler |
| Drag-and-drop | `dnd-kit` | Touch-capable, accessible, ~10kb — preferred over positional buttons for a creative tool |
| Stack | Next.js | Right choice for future shareable URL support and server-side image processing in Mode 3 |
| Build order | Manual → Generate → Extract | Foundation-first; other modes share color state |

## Interaction Details

**Picker panel:** Always visible alongside the palette. No open/close toggle in v1.

**Adding a color:** Click an "Add" button while the picker shows the desired color. Button is disabled when the palette is at the 10-swatch limit.

**Palette limit:** Maximum 10 swatches. When the limit is reached, the Add button is disabled and a brief label indicates the limit.

**Reordering:** Drag swatches to reorder using `dnd-kit`. Works on desktop and touch.

**Removing:** Each swatch has a remove button. No confirmation dialog — removal is immediate. No undo in v1.

**Duplicate colors:** Allowed. A user may add the same color twice intentionally.

**Hex input:** Live-validates as the user types. Invalid hex values show an inline error and prevent adding until corrected; the picker canvas state is unaffected.

**Empty palette state:** Shows a placeholder prompt ("Pick a color and click Add to start your palette") until the first swatch is added.

**Copy to clipboard:** A "Copy hex codes" button copies all swatch values as a newline-separated list of hex codes (e.g., `#FF5733\n#33FF57\n...`).

## Single Palette Model

v1 supports one working palette per session — no naming, no multiple palettes. State lives in React component state and is lost on page refresh. Named palettes and persistence come with a later version.

## Future Modes

**Mode 2 — Generate from seed:** User picks a base color, selects a harmony rule (complementary, triadic, analogous, etc.), and gets a generated palette. Powered by `chroma.js`.

**Mode 3 — Extract from image:** User uploads a photo or artwork; app extracts dominant swatches using `node-vibrant` running server-side in a Next.js Route Handler and presents them as a palette.

## Success Criteria (v1)

- User can open the app, select a color, and add it to the palette in one obvious interaction
- User can copy all palette hex codes to their clipboard
- Picker and palette work on desktop; mobile is a stretch goal for v1
- Minimum accessibility: all controls are keyboard-reachable (WCAG 2.1 AA target)
