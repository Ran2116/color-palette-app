import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ColorPaletteApp from "../ColorPaletteApp";

vi.mock("../ColorPicker", () => ({
  default: ({ onAdd, disabled }: { onAdd: (h: string) => void; disabled: boolean }) => (
    <div>
      <button onClick={() => onAdd("#ff0000")} disabled={disabled} data-testid="add-btn">
        Add Color
      </button>
    </div>
  ),
}));

vi.mock("../PaletteGenerator", () => ({
  default: ({
    seeds,
    onAdd,
    isFull,
  }: {
    seeds: string[];
    onAdd: (hex: string) => void;
    isFull: boolean;
  }) => (
    <div data-testid="palette-generator" data-seeds={seeds.join(",")} data-full={String(isFull)}>
      <button onClick={() => onAdd("#334455")} data-testid="generate-add-btn">
        Generate Add
      </button>
    </div>
  ),
}));

vi.mock("../ImageUploader", () => ({
  default: ({ onAdd, isFull }: { onAdd: (h: string) => void; isFull: boolean }) => (
    <div>
      <button onClick={() => onAdd("#aabbcc")} disabled={isFull} data-testid="extract-add-btn">
        Add Extracted
      </button>
    </div>
  ),
}));

vi.mock("../PaletteStrip", () => ({
  default: ({ swatches }: { swatches: { id: string; hex: string }[] }) => (
    <div data-testid="palette-strip">
      {swatches.map((s) => (
        <span key={s.id} data-testid="swatch">{s.hex}</span>
      ))}
    </div>
  ),
}));

describe("ColorPaletteApp", () => {
  describe("tab navigation", () => {
    it("defaults to manual mode", () => {
      render(<ColorPaletteApp />);
      expect(screen.getByTestId("add-btn")).toBeInTheDocument();
      expect(screen.queryByTestId("palette-generator")).not.toBeInTheDocument();
      expect(screen.queryByTestId("extract-add-btn")).not.toBeInTheDocument();
    });

    it("switches to Generate tab", async () => {
      render(<ColorPaletteApp />);
      await userEvent.click(screen.getByRole("tab", { name: "Generate" }));
      expect(screen.getByTestId("palette-generator")).toBeInTheDocument();
      expect(screen.queryByTestId("add-btn")).not.toBeInTheDocument();
    });

    it("switches to Extract from Image tab", async () => {
      render(<ColorPaletteApp />);
      await userEvent.click(screen.getByRole("tab", { name: /extract from image/i }));
      expect(screen.getByTestId("extract-add-btn")).toBeInTheDocument();
      expect(screen.queryByTestId("add-btn")).not.toBeInTheDocument();
    });

    it("switches back to Manual from Generate", async () => {
      render(<ColorPaletteApp />);
      await userEvent.click(screen.getByRole("tab", { name: "Generate" }));
      await userEvent.click(screen.getByRole("tab", { name: /pick manually/i }));
      expect(screen.getByTestId("add-btn")).toBeInTheDocument();
    });

    it("PaletteStrip is always visible across all tabs", async () => {
      render(<ColorPaletteApp />);
      expect(screen.getByTestId("palette-strip")).toBeInTheDocument();
      await userEvent.click(screen.getByRole("tab", { name: "Generate" }));
      expect(screen.getByTestId("palette-strip")).toBeInTheDocument();
      await userEvent.click(screen.getByRole("tab", { name: /extract from image/i }));
      expect(screen.getByTestId("palette-strip")).toBeInTheDocument();
    });
  });

  describe("seeds passed to PaletteGenerator", () => {
    it("passes empty seeds when palette is empty", async () => {
      render(<ColorPaletteApp />);
      await userEvent.click(screen.getByRole("tab", { name: "Generate" }));
      expect(screen.getByTestId("palette-generator")).toHaveAttribute("data-seeds", "");
    });

    it("passes all palette colors as seeds after adding colors", async () => {
      render(<ColorPaletteApp />);
      await userEvent.click(screen.getByTestId("add-btn"));
      await userEvent.click(screen.getByRole("tab", { name: "Generate" }));
      expect(screen.getByTestId("palette-generator")).toHaveAttribute(
        "data-seeds",
        "#ff0000"
      );
    });
  });

  describe("palette cap", () => {
    it("disables add buttons in all modes when palette is full (10 swatches)", async () => {
      render(<ColorPaletteApp />);
      for (let i = 0; i < 10; i++) {
        await userEvent.click(screen.getByTestId("add-btn"));
      }
      expect(screen.getByTestId("add-btn")).toBeDisabled();
      await userEvent.click(screen.getByRole("tab", { name: /extract from image/i }));
      expect(screen.getByTestId("extract-add-btn")).toBeDisabled();
    });
  });

  describe("state persists across tab switches", () => {
    it("swatches added in Manual mode are still there after switching tabs", async () => {
      render(<ColorPaletteApp />);
      await userEvent.click(screen.getByTestId("add-btn"));
      expect(screen.getAllByTestId("swatch")).toHaveLength(1);
      await userEvent.click(screen.getByRole("tab", { name: /extract from image/i }));
      expect(screen.getAllByTestId("swatch")).toHaveLength(1);
    });
  });
});
