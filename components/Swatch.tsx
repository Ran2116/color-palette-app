"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import styles from "./Swatch.module.css";

interface SwatchProps {
  id: string;
  hex: string;
  onRemove: (id: string) => void;
  removeButtonRef?: React.Ref<HTMLButtonElement>;
}

export default function Swatch({ id, hex, onRemove, removeButtonRef }: SwatchProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`${styles.swatch}${isDragging ? ` ${styles.dragging}` : ""}`}
    >
      <div
        className={styles.colorBlock}
        style={{ background: hex }}
        {...attributes}
        {...listeners}
        role="button"
        aria-label={`Color swatch ${hex}, drag to reorder`}
      />
      <span className={styles.hex}>{hex}</span>
      <button
        ref={removeButtonRef}
        className={styles.removeButton}
        onClick={() => onRemove(id)}
        aria-label={`Remove ${hex} from palette`}
      >
        ×
      </button>
    </div>
  );
}
