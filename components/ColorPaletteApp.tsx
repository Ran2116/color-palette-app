"use client";

import { useState, useRef } from "react";
import { usePalette } from "@/hooks/usePalette";
import ColorPicker from "./ColorPicker";
import ImageUploader from "./ImageUploader";
import PaletteStrip from "./PaletteStrip";
import styles from "./ColorPaletteApp.module.css";

type Mode = "manual" | "extract";

export default function ColorPaletteApp() {
  const { swatches, add, remove, reorder, isFull } = usePalette();
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const [mode, setMode] = useState<Mode>("manual");

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Color Palette</h1>
        <p className={styles.subtitle}>Build your palette manually or extract from an image</p>
      </header>

      <div className={styles.layout}>
        <section className={styles.pickerPanel} aria-label="Color input">
          <div className={styles.tabs} role="tablist" aria-label="Input mode">
            <button
              role="tab"
              aria-selected={mode === "manual"}
              className={`${styles.tab}${mode === "manual" ? ` ${styles.tabActive}` : ""}`}
              onClick={() => setMode("manual")}
            >
              Pick Manually
            </button>
            <button
              role="tab"
              aria-selected={mode === "extract"}
              className={`${styles.tab}${mode === "extract" ? ` ${styles.tabActive}` : ""}`}
              onClick={() => setMode("extract")}
            >
              Extract from Image
            </button>
          </div>

          {mode === "manual" ? (
            <ColorPicker onAdd={add} disabled={isFull} />
          ) : (
            <ImageUploader onAdd={add} isFull={isFull} />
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
