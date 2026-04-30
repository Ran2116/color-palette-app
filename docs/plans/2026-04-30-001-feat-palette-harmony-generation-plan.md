---
title: "feat: Add Harmony-Based Palette Generation from Seed Colors"
type: feat
status: active
date: 2026-04-30
origin: docs/brainstorms/color-palette-picker-requirements.md
deepened: 2026-04-30
---

# feat: Add Harmony-Based Palette Generation from Seed Colors

## Overview

Add a new "Generate" mode (Mode 2) to the color palette app. When the user has one or more colors in their palette, they can switch to the Generate tab, pick a harmony rule (Complementary, Triadic, or Analogous), and see a row of suggested candidate colors derived from their existing palette using chroma.js LCH hue rotation. Candidates can then be added to the palette individually.

This uses chroma.js — already installed — to do the computation entirely client-side. No network call, no new dependencies, no loading state.

## Problem Frame

Users can already build palettes manually, but have no way to discover harmonious companions for the colors they've chosen. Mode 2 from the requirements doc addresses this: given a base color, apply a color theory rule to suggest complementary swatches. The user's first palette color serves as the primary seed for harmony computation.

## Requirements Trace

- R1. User can switch to a "Generate" tab from the existing mode switcher
- R2. When the current palette has at least one color, the user can select a harmony rule and see candidate swatches
- R3. Harmony rules to support: Complementary, Triadic, Analogous
- R4. Each candidate swatch can be individually added to the main palette via the existing `usePalette.add()` flow
- R5. Adding candidates respects the 10-swatch cap via `usePalette.isFull`
- R6. When the palette is empty, the Generate tab shows an empty-state prompt instead of controls

## Scope Boundaries

- Only the **first** palette color is used as the primary seed for harmony computation; multi-seed blending is deferred
- Split-complementary, tetradic, and other advanced harmony rules are not included in this iteration
- No server-side route handler — this is entirely client-side using chroma.js
- No saving, exporting, or naming of generated palettes
- No auto-regeneration when the palette changes mid-session; user re-clicks a rule to refresh candidates

## Context & Research

### Relevant Code and Patterns

- `hooks/usePalette.ts` — single source of truth for palette state; `add(hex)`, `remove(id)`, `reorder()`, `isFull` — all generation funnels through `add(hex)`
- `components/ColorPaletteApp.tsx` — owns `mode: "manual" | "extract"` state, tab switcher, and routes `onAdd`/`isFull` to whichever mode component is active
- `components/ImageUploader.tsx` — best pattern to mirror: `status` local state, candidate swatch row, per-swatch Add buttons, `isFull` guard, `role="alert"` inline errors
- `app/api/extract-palette/route.ts` — establishes Route Handler conventions (not needed here, but shows what to avoid duplicating)
- `lib/color-utils.ts` — sets the pattern for pure utility functions in `lib/`; co-located `__tests__/`
- `lib/vibrant-utils.ts` — sets the pattern for type-safe color serialization utilities

### Institutional Learnings

- **chroma.js was chosen in v1 specifically for harmony generation**: The requirements doc calls out "best color science depth (LAB/LCH), good harmony generation for future Mode 2" — this plan delivers on that intent
- **`usePalette` is the cap enforcer**: Do not add a secondary cap check in `PaletteGenerator`; pass `isFull` as a prop and disable Add buttons — let the hook be the single source of truth
- **Stale results on error**: `ImageUploader` has a known bug where stale swatches show alongside an error message because `setExtractedSwatches([])` isn't called on error. The `PaletteGenerator` must call `setCandidates([])` whenever switching rules, ensuring no stale state
- **No AbortController needed here**: Generation is synchronous chroma.js math; no fetch call means no unmount race or concurrent-request issue
- **Achromatic seed produces a NaN hue, not a named string**: When the seed is white/black/gray, `chroma(seedHex).lch()` returns `H = NaN`. `(NaN + 180) % 360` is still `NaN`, and `chroma.lch(L, C, NaN)` silently falls back to hue 0 — but since chroma C for a true achromatic is ~1e-5, the result rounds back to the same gray. The hex regex guard (`/^#[0-9a-fA-F]{6}$/`) will **not** catch this because the output is valid hex. The real guard is `isNaN(H)` in the utility; return `[]` when the seed is achromatic. Note: `chroma.lch().hex()` always produces a lowercase 6-digit hex — it never returns named color strings.
- **Hex validation: extend `lib/color-utils.ts`, do not duplicate**: `lib/color-utils.ts` already exports `isValidHex()`. Rather than adding an inline regex to `lib/palette-generation.ts`, add a `isFullHex(value: string): boolean` function to `color-utils.ts` that strictly enforces `#` + 6 digits — and reuse it. Keep validation logic in one place.

### External References

- chroma.js LCH API: `chroma(hex).lch()` returns `[L, C, H]`; `chroma.lch(L, C, H).hex()` constructs from LCH — use this for perceptually uniform hue rotation

## Key Technical Decisions

- **LCH color space for hue rotation (not HSL)**: LCH is perceptually uniform — two colors that differ by the same number of hue degrees look equally different to human eyes, unlike HSL. `chroma.js` already provides this. Rationale: produces more visually balanced harmony suggestions.
- **Client-side only**: chroma.js runs in the browser synchronously; no Route Handler, no API key, no latency. Keeps the feature instant and offline-capable.
- **First palette color as primary seed**: When the user has multiple palette colors, use `swatches[0].hex` as the seed. Multi-seed computation is a meaningful future enhancement but would add complexity without clear UX benefit in v1.
- **Synchronous, on-click generation**: Clicking a harmony rule button immediately computes and replaces the candidate row. No "Generate" button needed — the rule selection IS the action.
- **`seedHex: string | null` prop (not `string[]`)**: `ColorPaletteApp` passes `swatches[0]?.hex ?? null` to `PaletteGenerator` as a single nullable string, not an array. Passing the full array would imply the component can use multiple seeds (it cannot) and pushes a hidden indexing decision into the component. `null` when the palette is empty is explicit and makes the empty-state branch unambiguous. Multi-seed support will require a different utility signature when it ships and would not benefit from the array type today.

## Open Questions

### Resolved During Planning

- **Which color space for hue rotation?**: LCH — see Key Technical Decisions.
- **Achromatic seed produces NaN hue in LCH, not a named string**: `chroma("#808080").lch()` returns `H = NaN`; the hex validation regex won't fire because the output is still a valid 6-digit hex. The correct guard is `if (isNaN(H)) return []` before attempting hue rotation. This is specified in Unit 1.
- **Does switching the harmony rule clear previous candidates?**: Yes — rule selection immediately clears candidates and recomputes. This also applies when `seedHex` becomes `null` (user removes all palette colors while on the Generate tab) — the component must clear candidates and show the empty-state prompt.

### Deferred to Implementation

- **Exact candidate count per rule**: Analogous may return 2 or 4 candidates depending on the ±30°/±60° offsets — implementer decides based on visual testing with real palettes.
- **Exact candidate count per rule**: Analogous may return 2 or 4 candidates depending on ±30°/±60° offsets — implementer decides based on visual testing.
- **Achromatic seed UX**: When `isNaN(H)`, the utility returns `[]`. The component will show no candidates. Whether to show an explanatory message ("Your seed color has no hue — try a more saturated color") is left to the implementer's judgment.

## High-Level Technical Design

> *This illustrates the intended approach and is directional guidance for review, not implementation specification. The implementing agent should treat it as context, not code to reproduce.*

```
usePalette (hook)
  swatches[]: Swatch[]      ← source of seed
  add(hex), isFull

ColorPaletteApp (client component)
  mode: "manual" | "generate" | "extract"
  seedHex = swatches[0]?.hex ?? null
  ↓
  [mode === "generate"]
  PaletteGenerator
    props: { seedHex: string | null, onAdd, isFull }
    local state: selectedRule, candidates[]
    
    on rule click:
      if (seedHex === null) → noop (rule buttons hidden in this state)
      candidates = generatePalette(seedHex, selectedRule)
    
    renders:
      if seedHex === null → empty-state prompt ("Add colors to your palette first")
      else:
        Rule button group  (Complementary | Triadic | Analogous)
        Candidate swatch row (each with Add button, disabled if isFull)

lib/palette-generation.ts
  generatePalette(seedHex, rule) → string[]
  wraps chroma(seedHex) in try/catch → returns [] on invalid input
  extracts [L, C, H] via .lch()
  if isNaN(H) → returns []   ← achromatic guard
  shifts H by rule-defined offsets, calls chroma.lch(L, C, shiftedH).hex()
  filters results with isFullHex() from lib/color-utils.ts
    Complementary: +180°  → 1 color
    Triadic:       +120°, +240°  → 2 colors
    Analogous:     ±30°, ±60°   → 4 colors

lib/color-utils.ts (extend)
  add isFullHex(value: string): boolean  ← #[0-9a-fA-F]{6} strict check
```

## Implementation Units

- [ ] **Unit 1: Palette generation utility**

**Goal:** A pure `lib/palette-generation.ts` module that takes a seed hex and a harmony rule and returns an array of valid hex strings.

**Requirements:** R2, R3

**Dependencies:** None — chroma.js is already installed

**Files:**
- Create: `lib/palette-generation.ts`
- Create: `lib/__tests__/palette-generation.test.ts`

**Approach:**
- Export a `HarmonyRule` type (`"complementary" | "triadic" | "analogous"`) and a `generatePalette(seedHex: string, rule: HarmonyRule): string[]` function
- Wrap the `chroma(seedHex)` constructor in a try/catch — return `[]` on invalid input rather than letting the exception propagate into the component
- Use `.lch()` to get `[L, C, H]`; if `isNaN(H)` (achromatic seed), return `[]` immediately
- Shift H by rule-defined offsets, reconstruct with `chroma.lch(L, C, shiftedH).hex()`
- Filter output through `isFullHex()` from `lib/color-utils.ts` (extend that module with this strict 6-digit check rather than duplicating a regex here)
- Follow the exact pattern of `lib/color-utils.ts`: pure functions, no framework imports, named exports

**Also modify:** `lib/color-utils.ts` — add `isFullHex(value: string): boolean` (strict `#[0-9a-fA-F]{6}` check) and corresponding test cases in `lib/__tests__/color-utils.test.ts`

**Patterns to follow:**
- `lib/color-utils.ts` — module shape, test co-location, single-responsibility utilities
- `lib/vibrant-utils.ts` — named type exports

**Test scenarios:**
- Happy path: `generatePalette("#ff0000", "complementary")` → returns 1 color; assert the result is a valid 6-digit hex and its LCH hue is within ±5° of 180° away from the seed hue (do not assert `#00ffff` — that is the HSL complement, not LCH)
- Happy path: `generatePalette("#ff0000", "triadic")` → returns 2 colors; assert each is valid hex and hues are ~120° and ~240° from the seed hue in LCH
- Happy path: `generatePalette("#ff0000", "analogous")` → returns 4 colors at ±30° and ±60° offsets; all valid hex
- Edge case: `generatePalette("#808080", "complementary")` (achromatic seed, NaN hue in LCH) → returns `[]` without throwing
- Edge case: `generatePalette("#ffffff", "triadic")` (white) → returns `[]` without throwing
- Edge case: `generatePalette("not-a-color", "complementary")` → returns `[]` without throwing (try/catch guard)
- Edge case: `generatePalette("", "analogous")` → returns `[]` without throwing

**Verification:**
- `lib/__tests__/palette-generation.test.ts` passes with all test scenarios
- No imports of React, Next.js, or DOM APIs in `lib/palette-generation.ts`

---

- [ ] **Unit 2: PaletteGenerator component**

**Goal:** A new `components/PaletteGenerator.tsx` client component that renders the rule button group and candidate swatch row.

**Requirements:** R1, R2, R3, R4, R5, R6

**Dependencies:** Unit 1 (palette-generation utility)

**Files:**
- Create: `components/PaletteGenerator.tsx`
- Create: `components/PaletteGenerator.module.css`
- Create: `components/__tests__/PaletteGenerator.test.tsx`

**Approach:**
- Props: `{ seedHex: string | null; onAdd: (hex: string) => void; isFull: boolean }`
- Local state: `selectedRule: HarmonyRule | null` (null = no rule selected yet, no candidates shown), `candidates: string[]`
- Clicking a rule button: clear `candidates` first, then call `generatePalette(seedHex, rule)` and set `candidates`
- **Stale candidates when seed disappears**: When `seedHex` becomes `null` (user removes all palette colors while on this tab), the component must clear `candidates` and `selectedRule` and show the empty-state prompt. A `useEffect` on `seedHex` handles this: `if (seedHex === null) { setCandidates([]); setSelectedRule(null); }`
- Each candidate renders as a color swatch with the hex label and an Add button; Add button is disabled when `isFull`
- Empty state (`seedHex === null`): hide rule buttons, show "Add colors to your palette first to generate harmonies"
- No selected rule state: show rule buttons, show a prompt ("Pick a harmony rule to see suggestions")
- CSS pattern: CSS Module co-located, inline `style={{ background: hex }}` for swatch colors only — follow `Swatch.module.css` conventions

**Patterns to follow:**
- `components/ImageUploader.tsx` — candidate swatch row, local status state, isFull guard, inline error/empty state pattern
- `components/Swatch.tsx` — swatch appearance and inline color style

**Test scenarios:**
- Happy path: renders rule buttons when `seedHex` is a valid hex string
- Happy path: clicking "Complementary" calls `generatePalette` (mock it) and renders the returned candidate swatches
- Happy path: clicking a different rule immediately clears previous candidates before rendering new ones
- Happy path: each candidate swatch has an Add button; clicking it calls `onAdd(hex)` with the correct hex value
- Edge case: `isFull=true` → all Add buttons are disabled
- Edge case: `seedHex=null` → rule buttons hidden, empty-state prompt visible
- Edge case: no rule selected yet → no candidates shown, prompt visible ("Pick a harmony rule to see suggestions")
- Edge case: `generatePalette` returns `[]` (mocked, e.g., achromatic seed) → no candidate swatches shown, no crash
- Edge case: `seedHex` changes from a valid hex to `null` (user removes last palette color) → candidates clear and empty-state prompt appears (tests the `useEffect` guard)

**Verification:**
- All test scenarios in `components/__tests__/PaletteGenerator.test.tsx` pass
- Empty state and no-selection state render the correct prompts
- Candidate swatches appear after clicking a rule button

---

- [ ] **Unit 3: Wire Generate mode into ColorPaletteApp**

**Goal:** Add `"generate"` to the mode union and render `<PaletteGenerator>` as the third tab, passing the current palette's hex values as seeds.

**Requirements:** R1, R4, R5

**Dependencies:** Units 1 and 2

**Files:**
- Modify: `components/ColorPaletteApp.tsx`
- Modify: `components/ColorPaletteApp.module.css`
- Modify: `components/__tests__/ColorPaletteApp.test.tsx` (if it exists; add new test scenarios)

**Approach:**
- Extend the `Mode` type to `"manual" | "generate" | "extract"` (or create a union if it's currently inlined)
- Add a third tab button "Generate" between "Manual" and "Extract" (match planned build order: Manual → Generate → Extract)
- Derive `seedHex = swatches[0]?.hex ?? null` and pass to `<PaletteGenerator seedHex={seedHex} onAdd={add} isFull={isFull} />`
- Follow the exact existing tab rendering pattern — no new state shape needed
- **Add `vi.mock('../PaletteGenerator', ...)` to the existing test file** alongside the existing mocks for `ColorPicker` and `ImageUploader`. Without this, importing `PaletteGenerator` pulls in chroma.js in the jsdom test environment, which may cause the five existing tests to fail or slow significantly.

**Patterns to follow:**
- Existing `mode` state and tab button group in `ColorPaletteApp.tsx`
- How `<ImageUploader>` receives `onAdd` and `isFull` as props

**Test scenarios:**
- Happy path: clicking the "Generate" tab renders `<PaletteGenerator>` and hides the other mode components
- Happy path: `seedHex` derived from `swatches[0]?.hex` — after adding a color in Manual mode and switching to Generate, the mocked `PaletteGenerator` receives the correct non-null `seedHex` prop (assert via mock's received props, not via visible candidates)
- Happy path: switching from Generate to Manual and back renders `<PaletteGenerator>` again (not `<ColorPicker>`)
- Integration: clicking Add on a generated candidate (via the real `PaletteGenerator` in an integration-style test or via manual smoke test) calls `usePalette.add()` and the new swatch appears in `<PaletteStrip>`
- Edge case: palette is empty → `seedHex` is `null`; `<PaletteGenerator>` receives `null` (verify via mock props)

**Verification:**
- Three tabs visible in the app; each tab shows its correct mode component
- Palette colors added in Manual mode are available as seeds when switching to Generate
- Generating and adding a candidate swatch updates `PaletteStrip`

## System-Wide Impact

- **Interaction graph:** `ColorPaletteApp` is the only component touched at the integration layer; `usePalette`, `PaletteStrip`, `ColorPicker`, and `ImageUploader` are unchanged
- **Error propagation:** No network call means no async error path; the only failure mode is an edge case in `generatePalette` (achromatic seed or chroma.js unexpected output), handled by the hex validation guard in the utility
- **State lifecycle risks:** `candidates` is local to `PaletteGenerator` — switching modes unmounts the component and resets local state naturally. No stale candidate state can persist across mode switches.
- **API surface parity:** None — this feature adds no new API routes
- **Integration coverage:** Unit 3 test scenario "clicking Add on a candidate → appears in PaletteStrip" is the critical cross-layer check that unit tests alone won't prove; verify it manually or with an integration test
- **Unchanged invariants:** `usePalette` interface, `PaletteStrip`, `Swatch`, `ColorPicker`, `ImageUploader`, and `app/api/extract-palette/route.ts` are all unchanged

## Risks & Dependencies

| Risk | Mitigation |
|------|------------|
| Achromatic seed (gray/black/white) produces NaN hue in LCH, yielding identical-looking candidates | `isNaN(H)` guard in `generatePalette` returns `[]`; component shows no candidates (implementer may add an explanatory message) |
| `chroma(seedHex)` constructor throws on malformed input | try/catch in `generatePalette` returns `[]` rather than propagating to the component |
| Hue rotation of a low-chroma (gray-ish) seed produces visually indistinct candidates | Deferred; acceptable for v1 — user can pick a more saturated seed |
| Users expect multi-seed blending (all palette colors used, not just first) | Scope boundary is documented; single-seed is clearly simpler and ships faster |
| Existing `ColorPaletteApp` tests break when Unit 3 imports `PaletteGenerator` | Add `vi.mock('../PaletteGenerator')` to existing test file alongside other mocks |

## Sources & References

- **Origin document:** [docs/brainstorms/color-palette-picker-requirements.md](docs/brainstorms/color-palette-picker-requirements.md)
- Related plan (v1): [docs/plans/2026-04-15-001-feat-color-palette-picker-v1-plan.md](docs/plans/2026-04-15-001-feat-color-palette-picker-v1-plan.md)
- Related plan (Mode 3): [docs/plans/2026-04-29-001-feat-image-color-extraction-plan.md](docs/plans/2026-04-29-001-feat-image-color-extraction-plan.md)
- chroma.js LCH API: https://gka.github.io/chroma.js/#chroma-lch
