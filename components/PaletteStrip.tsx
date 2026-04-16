"use client";

import { useState, useCallback, useRef, createRef } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  horizontalListSortingStrategy,
} from "@dnd-kit/sortable";
import Swatch from "./Swatch";
import type { Swatch as SwatchModel } from "@/hooks/usePalette";
import styles from "./PaletteStrip.module.css";

interface PaletteStripProps {
  swatches: SwatchModel[];
  onRemove: (id: string) => void;
  onReorder: (activeId: string, overId: string) => void;
  addButtonRef?: React.RefObject<HTMLButtonElement | null>;
}

type CopyStatus = "idle" | "copied" | "error";

export default function PaletteStrip({
  swatches,
  onRemove,
  onReorder,
  addButtonRef,
}: PaletteStripProps) {
  const [copyStatus, setCopyStatus] = useState<CopyStatus>("idle");
  const removeButtonRefs = useRef<Map<string, React.RefObject<HTMLButtonElement | null>>>(new Map());

  // Keep refs in sync with swatches
  swatches.forEach((s) => {
    if (!removeButtonRefs.current.has(s.id)) {
      removeButtonRefs.current.set(s.id, createRef<HTMLButtonElement | null>());
    }
  });

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (over && active.id !== over.id) {
        onReorder(String(active.id), String(over.id));
      }
    },
    [onReorder]
  );

  const handleRemove = useCallback(
    (id: string) => {
      const index = swatches.findIndex((s) => s.id === id);
      onRemove(id);

      // Focus management: after removal, focus next swatch's remove button,
      // then previous, then fallback to add button
      requestAnimationFrame(() => {
        const nextSwatch = swatches[index + 1] ?? swatches[index - 1];
        if (nextSwatch) {
          removeButtonRefs.current.get(nextSwatch.id)?.current?.focus();
        } else {
          addButtonRef?.current?.focus();
        }
        // Clean up stale ref
        removeButtonRefs.current.delete(id);
      });
    },
    [swatches, onRemove, addButtonRef]
  );

  const handleCopy = useCallback(async () => {
    const text = swatches.map((s) => s.hex).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus("copied");
      setTimeout(() => setCopyStatus("idle"), 2000);
    } catch {
      setCopyStatus("error");
      setTimeout(() => setCopyStatus("idle"), 3000);
    }
  }, [swatches]);

  return (
    <div className={styles.strip}>
      {swatches.length === 0 ? (
        <div className={styles.empty}>
          Pick a color and click Add to start your palette
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={swatches.map((s) => s.id)}
            strategy={horizontalListSortingStrategy}
          >
            <div className={styles.swatches}>
              {swatches.map((swatch) => (
                <Swatch
                  key={swatch.id}
                  id={swatch.id}
                  hex={swatch.hex}
                  onRemove={handleRemove}
                  removeButtonRef={removeButtonRefs.current.get(swatch.id)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      <div className={styles.actions}>
        {copyStatus !== "idle" && (
          <span
            className={`${styles.copyStatus}${copyStatus === "error" ? ` ${styles.copyError}` : ""}`}
            role="status"
            aria-live="polite"
          >
            {copyStatus === "copied" ? "Copied!" : "Copy failed"}
          </span>
        )}
        <button
          className={styles.copyButton}
          onClick={handleCopy}
          disabled={swatches.length === 0}
          aria-label="Copy all hex codes to clipboard"
        >
          Copy hex codes
        </button>
      </div>
    </div>
  );
}
