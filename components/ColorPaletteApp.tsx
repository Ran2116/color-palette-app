"use client";

import { useRef } from "react";
import { usePalette } from "@/hooks/usePalette";
import ColorPicker from "./ColorPicker";
import PaletteStrip from "./PaletteStrip";
import styles from "./ColorPaletteApp.module.css";

export default function ColorPaletteApp() {
  const { swatches, add, remove, reorder, isFull } = usePalette();
  const addButtonRef = useRef<HTMLButtonElement>(null);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Color Palette</h1>
        <p className={styles.subtitle}>
          Pick colors and build your palette
        </p>
      </header>

      <div className={styles.layout}>
        <section className={styles.pickerPanel} aria-label="Color picker">
          <p className={styles.panelLabel}>Picker</p>
          <ColorPicker onAdd={add} disabled={isFull} />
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
