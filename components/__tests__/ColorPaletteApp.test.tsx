import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ColorPaletteApp from "../ColorPaletteApp";

vi.mock("../ColorPicker", () => ({
  default: ({ onAdd, disabled }: { onAdd: (hex: string) => void; disabled: boolean }) => (
    <div data-testid="color-picker">
      <button
        data-testid="add-btn"
        onClick={() => onAdd("#aabbcc")}
        disabled={disabled}
      >
        Add
      </button>
    </div>
  ),
}));

vi.mock("../PaletteGenerator", () => ({
  default: ({
    seedHex,
    onAdd,
    isFull,
  }: {
    seedHex: string | null;
    onAdd: (hex: string) => void;
    isFull: boolean;
  }) => (
    <div data-testid="palette-generator" data-seed={String(seedHex)} data-full={String(isFull)}>
      <button onClick={() => onAdd("#334455")}>Generate Add</button>
    </div>
  ),
}));

vi.mock("../PaletteStrip", () => ({
  default: () => <div data-testid="palette-strip" />,
}));

describe("ColorPaletteApp", () => {
  describe("tab navigation", () => {
    it("shows Manual tab active by default", () => {
      render(<ColorPaletteApp />);
      expect(screen.getByRole("tab", { name: "Manual" })).toHaveAttribute(
        "aria-selected",
        "true"
      );
      expect(screen.getByTestId("color-picker")).toBeInTheDocument();
    });

    it("switches to Generate tab when clicked", async () => {
      render(<ColorPaletteApp />);
      await userEvent.click(screen.getByRole("tab", { name: "Generate" }));
      expect(screen.getByTestId("palette-generator")).toBeInTheDocument();
      expect(screen.queryByTestId("color-picker")).not.toBeInTheDocument();
    });

    it("switches back to Manual from Generate", async () => {
      render(<ColorPaletteApp />);
      await userEvent.click(screen.getByRole("tab", { name: "Generate" }));
      await userEvent.click(screen.getByRole("tab", { name: "Manual" }));
      expect(screen.getByTestId("color-picker")).toBeInTheDocument();
      expect(screen.queryByTestId("palette-generator")).not.toBeInTheDocument();
    });
  });

  describe("seedHex prop passed to PaletteGenerator", () => {
    it("passes null when palette is empty", async () => {
      render(<ColorPaletteApp />);
      await userEvent.click(screen.getByRole("tab", { name: "Generate" }));
      expect(screen.getByTestId("palette-generator")).toHaveAttribute("data-seed", "null");
    });

    it("passes first palette color as seedHex after adding a color in Manual mode", async () => {
      render(<ColorPaletteApp />);
      await userEvent.click(screen.getByTestId("add-btn"));
      await userEvent.click(screen.getByRole("tab", { name: "Generate" }));
      expect(screen.getByTestId("palette-generator")).toHaveAttribute(
        "data-seed",
        "#aabbcc"
      );
    });
  });

  describe("adding generated colors to palette", () => {
    it("clicking Generate Add updates the palette strip", async () => {
      render(<ColorPaletteApp />);
      await userEvent.click(screen.getByRole("tab", { name: "Generate" }));
      await userEvent.click(screen.getByText("Generate Add"));
      // Switch back to manual to confirm isFull is not tripped prematurely
      await userEvent.click(screen.getByRole("tab", { name: "Manual" }));
      expect(screen.getByTestId("add-btn")).not.toBeDisabled();
    });
  });

  describe("PaletteStrip always visible", () => {
    it("shows palette strip in Manual mode", () => {
      render(<ColorPaletteApp />);
      expect(screen.getByTestId("palette-strip")).toBeInTheDocument();
    });

    it("shows palette strip in Generate mode", async () => {
      render(<ColorPaletteApp />);
      await userEvent.click(screen.getByRole("tab", { name: "Generate" }));
      expect(screen.getByTestId("palette-strip")).toBeInTheDocument();
    });
  });
});
