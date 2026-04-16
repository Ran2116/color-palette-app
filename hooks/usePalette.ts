import { useState, useCallback } from "react";
import { arrayMove } from "@dnd-kit/sortable";

export interface Swatch {
  id: string;
  hex: string;
}

const MAX_SWATCHES = 10;

export interface UsePaletteReturn {
  swatches: Swatch[];
  add: (hex: string) => void;
  remove: (id: string) => void;
  reorder: (activeId: string, overId: string) => void;
  isFull: boolean;
}

export function usePalette(): UsePaletteReturn {
  const [swatches, setSwatches] = useState<Swatch[]>([]);

  const add = useCallback((hex: string) => {
    setSwatches((prev) => {
      if (prev.length >= MAX_SWATCHES) return prev;
      return [...prev, { id: crypto.randomUUID(), hex }];
    });
  }, []);

  const remove = useCallback((id: string) => {
    setSwatches((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const reorder = useCallback((activeId: string, overId: string) => {
    setSwatches((prev) => {
      const oldIndex = prev.findIndex((s) => s.id === activeId);
      const newIndex = prev.findIndex((s) => s.id === overId);
      if (oldIndex === -1 || newIndex === -1) return prev;
      return arrayMove(prev, oldIndex, newIndex);
    });
  }, []);

  return {
    swatches,
    add,
    remove,
    reorder,
    isFull: swatches.length >= MAX_SWATCHES,
  };
}
