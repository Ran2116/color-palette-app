---
title: "feat: Color Palette Picker v1 — Manual Mode"
type: feat
status: active
date: 2026-04-15
origin: docs/brainstorms/color-palette-picker-requirements.md
---

# feat: Color Palette Picker v1 — Manual Mode

## Overview

Initialize the Next.js 15 color palette app and build v1 of the manual color picker: a color selection panel (`react-colorful`) paired with a sortable palette strip (`dnd-kit`) that users can populate, rearrange, and export as hex codes. The component architecture and palette state model established here are designed to accommodate Mode 2 (generate from seed) and Mode 3 (image extraction) without structural rework.

## Problem Frame

Artists and designers need a simple tool to compose a color palette and copy the results for use in their work. v1 delivers the manual picking flow: pick a color, add it to a growing palette, reorder or remove swatches, and copy all hex codes. No persistence, no accounts — in-memory session state only.

(see origin: docs/brainstorms/color-palette-picker-requirements.md)

## Requirements Trace

- R1. User can select a color via hue/saturation/lightness canvas controls or hex input
- R2. User can add the current color as a swatch to the palette (max 10 swatches)
- R3. User can drag-to-reorder swatches in the palette
- R4. User can remove individual swatches (immediate, no undo)
- R5. User can copy all hex codes to clipboard in one action
- R6. Palette shows an empty-state prompt when no swatches are present
- R7. All controls are keyboard-reachable (WCAG 2.1 AA)
- R8. dnd-kit sensors must not block touch scroll (mobile touch DnD is a stretch goal)

## Scope Boundaries

- No persistence — palette state resets on page refresh
- No named palettes or multi-palette management
- No palette generation (Mode 2) or image extraction (Mode 3)
- No user accounts or backend
- `chroma.js` installed now but used only for hex validation in v1; harmony generation is deferred

## Context & Research

### Project Structure (new repo — no existing patterns)

```
color-palette-app/
  app/
    layout.tsx            # root layout, global styles
    page.tsx              # server component — renders ColorPaletteApp
    globals.css
  components/
    ColorPaletteApp.tsx   # "use client" — interactive shell, owns palette state
    ColorPicker.tsx       # react-colorful picker + hex input + Add button
    PaletteStrip.tsx      # dnd-kit sortable row + empty state + copy button
    Swatch.tsx            # individual sortable swatch + remove button
  hooks/
    usePalette.ts         # palette state: Swatch[], add/remove/reorder
  lib/
    color-utils.ts        # hex validation via chroma.js
  public/
  package.json / tsconfig.json / next.config.ts
```

### Key Library Facts

- **react-colorful:** `HexColorPicker` and `HexColorInput` share a single `string` (hex) state via `color`/`onChange`. `onChange` fires only with a valid full hex — partial inputs are handled internally by the library. Types bundled; no `@types/` package needed.
- **dnd-kit:** `@dnd-kit/core` + `@dnd-kit/sortable`. `SortableContext` requires item ids to be `string | number`. `arrayMove` from `@dnd-kit/sortable` handles index-based reorder. Use `horizontalListSortingStrategy` for the swatch row.
- **Next.js 15 App Router:** `"use client"` propagates down the component tree — child components of a client component do not need their own directive. `app/page.tsx` stays a server component and renders `<ColorPaletteApp />`.
- **TouchSensor activation constraint:** `{ delay: 250, tolerance: 5 }` prevents DnD from interfering with scroll on touch devices.

### Institutional Learnings

None — clean slate project.

### External References

- react-colorful: https://github.com/omgovich/react-colorful
- dnd-kit Sortable: https://docs.dndkit.com/presets/sortable
- Next.js App Router: https://nextjs.org/docs/app

## Key Technical Decisions

- **`"use client"` boundary at `ColorPaletteApp.tsx`:** `app/page.tsx` stays a server component; all interactive state lives under one client boundary. This is idiomatic for Next.js 15 and makes future SSR additions (shareable URLs, Mode 3 server actions) easy to layer in.
- **Swatch data model is `{ id: string; hex: string }`:** dnd-kit requires stable unique ids per item. `id` is generated with `crypto.randomUUID()` on add. Hex stored as a 6-character string with `#` prefix (e.g., `"#aabbcc"`).
- **`usePalette` hook owns all palette state:** Keeps `ColorPaletteApp` thin and makes the state logic independently testable.
- **`chroma.js` for hex validation only in v1:** `chroma.valid(hex)` returns a boolean. The HSL canvas controls are handled natively by `react-colorful`'s `HexColorPicker` — `chroma.js` is not involved in color space conversion in v1. Heavy color science (LAB, harmony) is deferred to Mode 2.
- **`navigator.clipboard.writeText` for copy:** No library needed. Requires HTTPS in production (localhost is exempt).
- **No CSS framework prescribed:** The implementer should choose the simplest approach (CSS Modules or inline styles) to avoid adding an unplanned styling dependency.

## Open Questions

### Resolved During Planning

- **App Router vs Pages Router:** App Router — standard for Next.js 15, positions well for future URL sharing.
- **Single palette or multiple:** Single working palette in v1 (see origin).
- **Reorder mechanism:** Drag-and-drop via `dnd-kit` (see origin).
- **`node-vibrant` runtime boundary:** Server-side Route Handler — deferred to Mode 3 planning.

### Deferred to Implementation

- **Exact CSS layout:** Side-by-side vs. stacked layout of picker and palette strip.
- **Swatch size and hex label typography:** Visual design details.
- **HexColorInput error display:** Exact UI for the inline validation error (border, message, tooltip) — `HexColorInput` only calls `onChange` with valid hex, so the implementer may track a separate `inputError` flag or derive error state from `activeColor` validity.
- **`create-next-app` flags:** Implementer runs with TypeScript, ESLint, App Router; Tailwind and `src/` wrapper are optional.

## High-Level Technical Design

> *This illustrates the intended approach and is directional guidance for review, not implementation specification. The implementing agent should treat it as context, not code to reproduce.*

```mermaid
graph TD
    A["app/page.tsx\n(Server Component)"] --> B

    subgraph Client ["Client Boundary ('use client')"]
        B["ColorPaletteApp\n— picker color state\n— usePalette hook"]
        B --> C["ColorPicker\n— HexColorPicker\n— HexColorInput\n— Add button"]
        B --> D["PaletteStrip\n— DndContext\n— copy button\n— empty state"]
        D --> E["SortableContext\n(horizontal strategy)"]
        E --> F["Swatch × N\n— useSortable\n— remove button"]
    end

    subgraph Hooks
        G["usePalette\nswatches: Swatch[]\nadd / remove / reorder / isFull"]
    end

    subgraph Lib
        H["color-utils.ts\nchroma.js: isValidHex()"]
    end

    B <--> G
    C --> H
```

**State flow:**
1. `ColorPicker` holds `activeColor` (hex string) in local state, bound to both `HexColorPicker` and `HexColorInput`
2. Clicking Add calls `usePalette.add(activeColor)` — guarded by `isValidHex` and `!isFull`
3. `PaletteStrip` receives `swatches`, `remove`, and `reorder` from `usePalette` via `ColorPaletteApp`
4. `onDragEnd` in `PaletteStrip` calls `reorder(oldIndex, newIndex)` — `usePalette` applies `arrayMove` internally

## Implementation Units

- [ ] **Unit 1: Project Scaffolding**

**Goal:** Initialize the Next.js 15 app with TypeScript, install all dependencies, and create the folder structure.

**Requirements:** Prerequisite for all other units.

**Dependencies:** None.

**Files:**
- Create: `package.json`
- Create: `next.config.ts`
- Create: `tsconfig.json`
- Create: `app/layout.tsx`
- Create: `app/page.tsx`
- Create: `app/globals.css`
- Create: `components/` (placeholder, populated in later units)
- Create: `hooks/` (placeholder)
- Create: `lib/` (placeholder)

**Approach:**
- Run `create-next-app` with TypeScript and App Router; Tailwind optional
- Install: `react-colorful`, `chroma-js`, `@types/chroma-js`, `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`
- `app/page.tsx` renders a stub `<ColorPaletteApp />` (can be a placeholder div until Unit 5)
- `app/layout.tsx` is a minimal server component providing `<html>` and `<body>`

**Test expectation:** none — scaffolding only, no behavior to verify.

**Verification:**
- `npm run dev` starts without errors
- `http://localhost:3000` loads in the browser

---

- [ ] **Unit 2: Palette State Model and `usePalette` Hook**

**Goal:** Define the `Swatch` type and the `usePalette` hook that manages all palette mutations.

**Requirements:** R2, R3, R4

**Dependencies:** Unit 1

**Files:**
- Create: `hooks/usePalette.ts`
- Create: `lib/color-utils.ts`
- Test: `hooks/usePalette.test.ts`
- Test: `lib/color-utils.test.ts`

**Approach:**
- `Swatch` type: `{ id: string; hex: string }`
- `usePalette` returns: `{ swatches: Swatch[], add(hex: string): void, remove(id: string): void, reorder(oldIndex: number, newIndex: number): void, isFull: boolean }`
- `add`: generates id with `crypto.randomUUID()`, appends to array; no-ops silently when `swatches.length >= 10`
- `reorder`: applies `arrayMove` from `@dnd-kit/sortable` at the given indices
- `remove`: filters swatches by id
- `isFull`: derived as `swatches.length >= 10`
- `color-utils.ts` exports `isValidHex(hex: string): boolean` wrapping `chroma.valid(hex)`

**Patterns to follow:** Standard React custom hook — `useState` inside the hook, pure mutation functions returned as stable references.

**Test scenarios:**
- Happy path: `add("#ff0000")` → `swatches` has 1 item with `hex: "#ff0000"` and a non-empty string `id`
- Limit enforcement: calling `add` 11 times → `swatches.length` is exactly 10; `isFull` is `true` after the 10th add
- Remove: `remove(id)` on a 3-item palette → correct item gone, other 2 remain in original order
- Reorder: `reorder(0, 2)` on a 3-item palette → order matches `arrayMove([a, b, c], 0, 2)` result (`[b, c, a]`)
- Duplicate hex: `add("#ff0000")` twice → two swatches with `hex: "#ff0000"` but distinct `id` values
- `isValidHex`: `"#aabbcc"` → `true`; `"#GGG"` → `false`; `""` → `false`; document behavior for `"aabbcc"` (no `#` prefix) based on `chroma.valid` result

**Verification:**
- All test scenarios pass
- `isFull` transitions to `true` at exactly 10 swatches and prevents further adds

---

- [ ] **Unit 3: ColorPicker Component**

**Goal:** Build the color picker panel — react-colorful canvas, hex text input, inline validation, and the Add button.

**Requirements:** R1, R2, R7

**Dependencies:** Unit 1, Unit 2 (`isValidHex` from `color-utils`)

**Files:**
- Create: `components/ColorPicker.tsx`
- Test: `components/ColorPicker.test.tsx`

**Approach:**
- No `"use client"` directive needed here — `ColorPicker` is a child of the `ColorPaletteApp` client boundary and inherits it
- Props: `{ onAdd: (hex: string) => void; disabled: boolean }`
- Local state: `activeColor: string` (hex string, e.g. `"#aabbcc"`) initialized to a sensible default
- `HexColorPicker` and `HexColorInput` (both from `react-colorful`) both bind to `activeColor`; `HexColorInput` uses the `prefixed` prop
- Add button: calls `onAdd(activeColor)` on click; disabled when `!isValidHex(activeColor) || disabled`. `isValidHex` is imported from `lib/color-utils.ts`.
- When `disabled` is true (palette full), Add button is disabled and a brief "Palette full (10/10)" label appears near the button
- Inline validation error: shown when the active color is not a valid hex. **Validation trigger:** show error after the user has typed at least one character and the current value is not a valid full hex string (live, on each keystroke). Visual treatment (border colour, message text) remains an implementation detail.

**Patterns to follow:** react-colorful controlled pattern: `HexColorPicker color={activeColor} onChange={setActiveColor}` and `HexColorInput color={activeColor} onChange={setActiveColor} prefixed`.

**Test scenarios:**
- Happy path: rendered component contains a color picker canvas and a hex input
- Add button enabled: when `disabled=false` and `activeColor` is a valid hex, Add button is enabled
- Add button disabled (invalid): when `activeColor` is not a valid hex string, Add button is disabled
- Add button disabled (full): when `disabled=true` prop, Add button is disabled
- `onAdd` called: clicking Add fires `onAdd` with the current `activeColor` value
- Palette full label: when `disabled=true`, the "full" label is present in the DOM

**Verification:**
- Picker canvas updates color visually on drag
- Hex input accepts and reflects 6-character hex strings
- Add button fires `onAdd` with the correct value

---

- [ ] **Unit 4: PaletteStrip, Swatch, and Copy**

**Goal:** Build the palette display row — drag-to-reorder swatches, individual remove buttons, empty-state prompt, and the copy hex codes action.

**Requirements:** R3, R4, R5, R6, R8

**Dependencies:** Unit 1, Unit 2 (`Swatch` type)

**Files:**
- Create: `components/PaletteStrip.tsx`
- Create: `components/Swatch.tsx`
- Test: `components/PaletteStrip.test.tsx`

**Approach:**
- Props for `PaletteStrip`: `{ swatches: Swatch[]; onRemove: (id: string) => void; onReorder: (oldIndex: number, newIndex: number) => void }`
- Empty state: when `swatches.length === 0`, render the placeholder text "Pick a color and click Add to start your palette"
- dnd-kit setup in `PaletteStrip`:
  - `useSensors(useSensor(PointerSensor), useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }), useSensor(KeyboardSensor))`
  - `DndContext` with `onDragEnd` handler
  - `SortableContext` with `items={swatches.map(s => s.id)}` and `horizontalListSortingStrategy`
- `onDragEnd`: when `over` is non-null and `active.id !== over.id`, find old and new indices in `swatches` and call `onReorder(oldIndex, newIndex)`
- `Swatch` component: props `{ id: string; hex: string; onRemove: () => void }`. Internally calls `useSortable({ id })`, applies `setNodeRef`, `attributes`, `listeners`, and CSS transform. Renders a colored square showing `hex`, with a remove button.
- Copy button in `PaletteStrip`: calls `navigator.clipboard.writeText(swatches.map(s => s.hex).join("\n"))`; disabled when `swatches.length === 0`. **Success state:** button label changes to "Copied!" for 2 seconds, then reverts to "Copy hex codes".
- **Keyboard reorder interaction:** Space to pick up a swatch; Arrow Left / Arrow Right to move it one position; Space to drop; Escape to cancel. This is the dnd-kit `KeyboardSensor` default behaviour and must be confirmed working for WCAG 2.1 AA (R7).
- **Focus management on remove:** after removing swatch N, focus moves to the remove button of swatch N+1 if it exists; otherwise to swatch N-1's remove button; if the palette becomes empty, focus moves to the Add button in `ColorPicker`.
- **Mobile touch DnD:** if touch DnD is not fully implemented as part of the v1 stretch goal, exclude `TouchSensor` from the sensor list entirely — do not include it with an activation constraint as a "partial" implementation, as this can still block scroll.

**Patterns to follow:** dnd-kit sortable horizontal list pattern from research. Each `Swatch` handles its own `useSortable` internally.

**Test scenarios:**
- Happy path: render with 3 swatches → 3 swatch elements in the DOM with correct hex values displayed
- Empty state: render with `swatches=[]` → placeholder text visible, no swatch elements, copy button disabled
- Remove: clicking the remove button on a swatch calls `onRemove` with that swatch's `id`
- Reorder: simulating `onDragEnd` with `active.id = swatches[0].id` and `over.id = swatches[2].id` → calls `onReorder(0, 2)`
- Reorder no-op: `onDragEnd` where `active.id === over.id` → `onReorder` not called
- Copy: clicking "Copy hex codes" calls `navigator.clipboard.writeText` with `"#hex1\n#hex2\n#hex3"` (newline-joined)
- Copy disabled: copy button has `disabled` attribute when `swatches=[]`

**Verification:**
- Drag visually reorders swatches in the browser
- Remove button removes the correct swatch
- Copy button populates clipboard with newline-separated hex values (verify manually in browser)

---

- [ ] **Unit 5: App Shell and Page Integration**

**Goal:** Wire `ColorPicker` and `PaletteStrip` together inside `ColorPaletteApp` and connect it to `app/page.tsx`.

**Requirements:** R1–R8 (full integration)

**Dependencies:** Units 1–4

**Files:**
- Create: `components/ColorPaletteApp.tsx`
- Modify: `app/page.tsx`
- Test: `components/ColorPaletteApp.test.tsx`

**Approach:**
- `ColorPaletteApp.tsx` carries `"use client"` at the top
- Uses `usePalette()`: passes `{ swatches, remove, reorder }` to `PaletteStrip`; passes `{ onAdd: add, disabled: isFull }` to `ColorPicker`
- `app/page.tsx` stays a server component and simply imports and renders `<ColorPaletteApp />`
- Layout: side-by-side on viewports ≥768px (picker on left, palette strip on right); stacked (picker above, palette below) on narrower viewports.

**Test scenarios:**
- Integration: `ColorPaletteApp` renders both `ColorPicker` and `PaletteStrip` without errors
- Integration: calling `onAdd` in `ColorPicker` (with a valid hex) causes a new swatch to appear in `PaletteStrip`
- Integration: `isFull` becomes true when 10 swatches are present → `ColorPicker`'s Add button becomes disabled

**Verification:**
- Full user flow in the browser: pick a color → add → reorder → remove → copy hex codes
- `npm run build` completes with no TypeScript errors

## System-Wide Impact

- **Interaction graph:** All interactive behavior is contained within the `ColorPaletteApp` client subtree. `app/page.tsx` and `app/layout.tsx` are unaffected by palette state changes.
- **Error propagation:** No async operations except `navigator.clipboard.writeText`. Its rejection (permission denied) should be caught and handled gracefully — log or show a brief inline message; do not crash.
- **State lifecycle risks:** Palette state lives in React `useState` and resets on page refresh. This is intentional.
- **Unchanged invariants:** `app/layout.tsx` is not modified after scaffolding. Future modes (2 and 3) will add components or tabs inside `ColorPaletteApp` without changing the `ColorPicker`/`PaletteStrip` interface.
- **Future mode compatibility:** The `Swatch` type and `usePalette` hook are designed to accept swatches from any source. Modes 2 and 3 will call `usePalette.add()` with their own hex values — no structural rework anticipated.

## Risks & Dependencies

| Risk | Mitigation |
|------|------------|
| dnd-kit `TouchSensor` conflicts with page scroll | Use `activationConstraint: { delay: 250, tolerance: 5 }` on `TouchSensor` |
| `navigator.clipboard.writeText` requires HTTPS in production | Document in operational notes; localhost is exempt during development |
| `HexColorInput` does not expose raw input value for error display | Implementer tracks a separate `inputError` flag or derives error from `activeColor` validity — not a blocker |
| `crypto.randomUUID()` availability | Available in all modern browsers and Node 14.17+; no polyfill needed |

## Documentation / Operational Notes

- `navigator.clipboard.writeText` requires HTTPS in production. The app must be served over HTTPS before the copy feature works in a deployed environment.
- Future Mode 3 (`node-vibrant`) will run server-side in a Next.js Route Handler. It does not affect v1 client architecture.
- Mobile touch DnD should work out of the box with the `TouchSensor` activation constraint; verify manually on a touch device.

## Sources & References

- **Origin document:** [docs/brainstorms/color-palette-picker-requirements.md](docs/brainstorms/color-palette-picker-requirements.md)
- react-colorful: https://github.com/omgovich/react-colorful
- dnd-kit Sortable: https://docs.dndkit.com/presets/sortable
- Next.js App Router: https://nextjs.org/docs/app
