"use client";

import { useState, useCallback, useRef, useId } from "react";
import { HexColorPicker, HexColorInput } from "react-colorful";
import { isValidHex } from "@/lib/color-utils";
import styles from "./ColorPicker.module.css";

interface ColorPickerProps {
  onAdd: (hex: string) => void;
  disabled?: boolean;
}

export default function ColorPicker({ onAdd, disabled = false }: ColorPickerProps) {
  const [color, setColor] = useState("#3b82f6");
  const [hasTyped, setHasTyped] = useState(false);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const inputId = useId();

  const handlePickerChange = useCallback((value: string) => {
    setColor(value);
    // Picker always yields valid hex — reset any typing error state
    setHasTyped(false);
  }, []);

  const handleInputChange = useCallback((value: string) => {
    setColor(value);
    setHasTyped(true);
  }, []);

  const handleAdd = useCallback(() => {
    if (!isValidHex(color) || disabled) return;
    onAdd(color.startsWith("#") ? color : `#${color}`);
    addButtonRef.current?.focus();
  }, [color, disabled, onAdd]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        handleAdd();
      }
    },
    [handleAdd]
  );

  const showError = hasTyped && !isValidHex(color);
  const canAdd = isValidHex(color) && !disabled;

  return (
    <div className={styles.picker}>
      <HexColorPicker color={color} onChange={handlePickerChange} />

      <div className={styles.hexRow}>
        <HexColorInput
          id={inputId}
          color={color}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          prefixed
          aria-label="Hex color value"
          aria-invalid={showError}
          aria-describedby={showError ? `${inputId}-error` : undefined}
          className={`${styles.hexInput}${showError ? ` ${styles.hexInputError}` : ""}`}
        />
        <button
          ref={addButtonRef}
          className={styles.addButton}
          onClick={handleAdd}
          disabled={!canAdd}
          aria-label={`Add color ${color} to palette`}
        >
          Add
        </button>
      </div>

      {showError && (
        <p id={`${inputId}-error`} className={styles.hexError} role="alert">
          Enter a valid hex color (e.g. #ff5733)
        </p>
      )}

      {disabled && (
        <p className={styles.limitNote}>Palette is full (10 colors max)</p>
      )}
    </div>
  );
}
