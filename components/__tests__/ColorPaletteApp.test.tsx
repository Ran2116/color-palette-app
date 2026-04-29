import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ColorPaletteApp from "../ColorPaletteApp";

// Stub heavy child components to keep tests focused on orchestration
vi.mock("../ColorPicker", () => ({
  default: ({ onAdd, disabled }: { onAdd: (h: string) => void; disabled: boolean }) => (
    <div>
      <button onClick={() => onAdd("#ff0000")} disabled={disabled} data-testid="add-btn">
        Add Color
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
        <span key={s.id} data-testid="swatch">
          {s.hex}
        </span>
      ))}
    </div>
  ),
}));

describe("ColorPaletteApp", () => {
  it("defaults to manual mode with ColorPicker visible", () => {
    render(<ColorPaletteApp />);
    expect(screen.getByTestId("add-btn")).toBeInTheDocument();
    expect(screen.queryByTestId("extract-add-btn")).not.toBeInTheDocument();
  });

  it("switches to ImageUploader when Extract from Image tab is clicked", async () => {
    render(<ColorPaletteApp />);
    await userEvent.click(screen.getByRole("tab", { name: /extract from image/i }));
    expect(screen.getByTestId("extract-add-btn")).toBeInTheDocument();
    expect(screen.queryByTestId("add-btn")).not.toBeInTheDocument();
  });

  it("switches back to ColorPicker when Pick Manually tab is clicked", async () => {
    render(<ColorPaletteApp />);
    await userEvent.click(screen.getByRole("tab", { name: /extract from image/i }));
    await userEvent.click(screen.getByRole("tab", { name: /pick manually/i }));
    expect(screen.getByTestId("add-btn")).toBeInTheDocument();
  });

  it("PaletteStrip is always visible regardless of mode", async () => {
    render(<ColorPaletteApp />);
    expect(screen.getByTestId("palette-strip")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("tab", { name: /extract from image/i }));
    expect(screen.getByTestId("palette-strip")).toBeInTheDocument();
  });

  it("adding a color in manual mode persists when switching to extract mode", async () => {
    render(<ColorPaletteApp />);
    await userEvent.click(screen.getByTestId("add-btn"));
    expect(screen.getAllByTestId("swatch")).toHaveLength(1);
    await userEvent.click(screen.getByRole("tab", { name: /extract from image/i }));
    expect(screen.getAllByTestId("swatch")).toHaveLength(1);
  });

  it("disables add buttons in both modes when palette is full (10 swatches)", async () => {
    render(<ColorPaletteApp />);
    for (let i = 0; i < 10; i++) {
      await userEvent.click(screen.getByTestId("add-btn"));
    }
    expect(screen.getByTestId("add-btn")).toBeDisabled();
    await userEvent.click(screen.getByRole("tab", { name: /extract from image/i }));
    expect(screen.getByTestId("extract-add-btn")).toBeDisabled();
  });
});
