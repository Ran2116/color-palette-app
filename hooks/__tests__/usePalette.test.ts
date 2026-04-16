import { describe, it, expect, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { usePalette } from "../usePalette";

describe("usePalette", () => {
  describe("initial state", () => {
    it("starts with empty swatches", () => {
      const { result } = renderHook(() => usePalette());
      expect(result.current.swatches).toHaveLength(0);
    });

    it("starts with isFull = false", () => {
      const { result } = renderHook(() => usePalette());
      expect(result.current.isFull).toBe(false);
    });
  });

  describe("add", () => {
    it("adds a swatch with the given hex", () => {
      const { result } = renderHook(() => usePalette());
      act(() => result.current.add("#ff5733"));
      expect(result.current.swatches).toHaveLength(1);
      expect(result.current.swatches[0].hex).toBe("#ff5733");
    });

    it("assigns a unique id to each swatch", () => {
      const { result } = renderHook(() => usePalette());
      act(() => {
        result.current.add("#ff5733");
        result.current.add("#ff5733");
      });
      const [a, b] = result.current.swatches;
      expect(a.id).not.toBe(b.id);
    });

    it("allows duplicate colors", () => {
      const { result } = renderHook(() => usePalette());
      act(() => {
        result.current.add("#aabbcc");
        result.current.add("#aabbcc");
      });
      expect(result.current.swatches).toHaveLength(2);
    });

    it("caps at 10 swatches", () => {
      const { result } = renderHook(() => usePalette());
      act(() => {
        for (let i = 0; i < 12; i++) {
          result.current.add(`#${String(i).padStart(6, "0")}`);
        }
      });
      expect(result.current.swatches).toHaveLength(10);
    });

    it("sets isFull when at 10 swatches", () => {
      const { result } = renderHook(() => usePalette());
      act(() => {
        for (let i = 0; i < 10; i++) {
          result.current.add(`#ff${String(i).padStart(4, "0")}`);
        }
      });
      expect(result.current.isFull).toBe(true);
    });
  });

  describe("remove", () => {
    it("removes a swatch by id", () => {
      const { result } = renderHook(() => usePalette());
      act(() => result.current.add("#ff5733"));
      const id = result.current.swatches[0].id;
      act(() => result.current.remove(id));
      expect(result.current.swatches).toHaveLength(0);
    });

    it("removes only the targeted swatch", () => {
      const { result } = renderHook(() => usePalette());
      act(() => {
        result.current.add("#111111");
        result.current.add("#222222");
        result.current.add("#333333");
      });
      const targetId = result.current.swatches[1].id;
      act(() => result.current.remove(targetId));
      expect(result.current.swatches).toHaveLength(2);
      expect(result.current.swatches.map((s) => s.hex)).toEqual([
        "#111111",
        "#333333",
      ]);
    });

    it("does nothing for an unknown id", () => {
      const { result } = renderHook(() => usePalette());
      act(() => result.current.add("#ff5733"));
      act(() => result.current.remove("unknown-id"));
      expect(result.current.swatches).toHaveLength(1);
    });
  });

  describe("reorder", () => {
    it("moves a swatch from one position to another", () => {
      const { result } = renderHook(() => usePalette());
      act(() => {
        result.current.add("#111111");
        result.current.add("#222222");
        result.current.add("#333333");
      });
      const [a, , c] = result.current.swatches;
      // Move first swatch to last position
      act(() => result.current.reorder(a.id, c.id));
      expect(result.current.swatches.map((s) => s.hex)).toEqual([
        "#222222",
        "#333333",
        "#111111",
      ]);
    });

    it("does nothing if activeId is unknown", () => {
      const { result } = renderHook(() => usePalette());
      act(() => {
        result.current.add("#111111");
        result.current.add("#222222");
      });
      const before = result.current.swatches.map((s) => s.id);
      act(() => result.current.reorder("bad-id", result.current.swatches[1].id));
      expect(result.current.swatches.map((s) => s.id)).toEqual(before);
    });
  });
});
