"use client";

import { useState, useRef } from "react";
import { usePalette } from "@/hooks/usePalette";
import ColorPicker from "./ColorPicker";
import PaletteGenerator from "./PaletteGenerator";
import PaletteStrip from "./PaletteStrip";
import styles from "./ColorPaletteApp.module.css";

type Mode = "manual" | "generate";

export default function ColorPaletteApp() {
  const { swatches, add, remove, reorder, isFull } = usePalette();
  const [mode, setMode] = useState<Mode>("manual");
  const addButtonRef = useRef<HTMLButtonElement>(null);

  const seedHex = swatches[0]?.hex ?? null;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Color Palette</h1>
        <p className={styles.subtitle}>
          Pick colors and build your palette
        </p>
      </header>

      <div className={styles.layout}>
        <section className={styles.modePanel} aria-label="Color tools">
          <div className={styles.tabs} role="tablist" aria-label="Mode">
            <button
              role="tab"
              aria-selected={mode === "manual"}
              className={`${styles.tab}${mode === "manual" ? ` ${styles.tabActive}` : ""}`}
              onClick={() => setMode("manual")}
            >
              Manual
            </button>
            <button
              role="tab"
              aria-selected={mode === "generate"}
              className={`${styles.tab}${mode === "generate" ? ` ${styles.tabActive}` : ""}`}
              onClick={() => setMode("generate")}
            >
              Generate
            </button>
          </div>

          {mode === "manual" && (
            <ColorPicker onAdd={add} disabled={isFull} />
          )}
          {mode === "generate" && (
            <PaletteGenerator seedHex={seedHex} onAdd={add} isFull={isFull} />
          )}
        </section>

        <section className={styles.palettePanel} aria-label="Palette">
          <p className={styles.panelLabel}>
            Palette{" "}
            <span aria-live="polite" aria-atomic="true">
              ({swatches.length} / 10)
            </span>
          </p>
          <PaletteStrip
            swatches={swatches}
            onRemove={remove}
            onReorder={reorder}
            addButtonRef={addButtonRef}
          />
        </section>
      </div>
    </div>
  );
}
