import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PaletteGenerator from "../PaletteGenerator";

vi.mock("@/lib/palette-generation", () => ({
  generatePalette: vi.fn(),
}));

import { generatePalette } from "@/lib/palette-generation";
const mockGeneratePalette = vi.mocked(generatePalette);

const defaultProps = {
  seedHex: "#ff5733",
  onAdd: vi.fn(),
  isFull: false,
};

beforeEach(() => {
  vi.clearAllMocks();
  mockGeneratePalette.mockReturnValue(["#33aaff", "#aaffaa"]);
});

describe("PaletteGenerator", () => {
  describe("empty state", () => {
    it("shows prompt when seedHex is null", () => {
      render(<PaletteGenerator {...defaultProps} seedHex={null} />);
      expect(
        screen.getByText("Add colors to your palette first to generate harmonies.")
      ).toBeInTheDocument();
    });

    it("hides rule buttons when seedHex is null", () => {
      render(<PaletteGenerator {...defaultProps} seedHex={null} />);
      expect(screen.queryByText("Complementary")).not.toBeInTheDocument();
      expect(screen.queryByText("Triadic")).not.toBeInTheDocument();
      expect(screen.queryByText("Analogous")).not.toBeInTheDocument();
    });
  });

  describe("with a seed color", () => {
    it("renders rule buttons when seedHex is provided", () => {
      render(<PaletteGenerator {...defaultProps} />);
      expect(screen.getByText("Complementary")).toBeInTheDocument();
      expect(screen.getByText("Triadic")).toBeInTheDocument();
      expect(screen.getByText("Analogous")).toBeInTheDocument();
    });

    it("shows 'pick a rule' prompt before any rule is selected", () => {
      render(<PaletteGenerator {...defaultProps} />);
      expect(
        screen.getByText("Pick a harmony rule to see suggestions.")
      ).toBeInTheDocument();
    });

    it("shows no candidates before any rule is selected", () => {
      render(<PaletteGenerator {...defaultProps} />);
      expect(screen.queryByRole("list")).not.toBeInTheDocument();
    });
  });

  describe("rule selection", () => {
    it("calls generatePalette with seedHex and chosen rule on click", async () => {
      render(<PaletteGenerator {...defaultProps} />);
      await userEvent.click(screen.getByText("Complementary"));
      expect(mockGeneratePalette).toHaveBeenCalledWith("#ff5733", "complementary");
    });

    it("renders candidate swatches returned by generatePalette", async () => {
      render(<PaletteGenerator {...defaultProps} />);
      await userEvent.click(screen.getByText("Triadic"));
      expect(screen.getByLabelText("Add #33aaff to palette")).toBeInTheDocument();
      expect(screen.getByLabelText("Add #aaffaa to palette")).toBeInTheDocument();
    });

    it("clears previous candidates when a different rule is clicked", async () => {
      mockGeneratePalette
        .mockReturnValueOnce(["#111111"])
        .mockReturnValueOnce(["#222222", "#333333"]);

      render(<PaletteGenerator {...defaultProps} />);
      await userEvent.click(screen.getByText("Complementary"));
      expect(screen.getAllByRole("listitem")).toHaveLength(1);

      await userEvent.click(screen.getByText("Triadic"));
      expect(screen.getAllByRole("listitem")).toHaveLength(2);
      expect(screen.queryByLabelText("Add #111111 to palette")).not.toBeInTheDocument();
    });

    it("clicking Add calls onAdd with the correct hex", async () => {
      const onAdd = vi.fn();
      render(<PaletteGenerator {...defaultProps} onAdd={onAdd} />);
      await userEvent.click(screen.getByText("Analogous"));
      await userEvent.click(screen.getByLabelText("Add #33aaff to palette"));
      expect(onAdd).toHaveBeenCalledWith("#33aaff");
    });

    it("shows 'no colors found' when generatePalette returns []", async () => {
      mockGeneratePalette.mockReturnValue([]);
      render(<PaletteGenerator {...defaultProps} />);
      await userEvent.click(screen.getByText("Complementary"));
      expect(
        screen.getByText("No harmonious colors found for this seed.")
      ).toBeInTheDocument();
      expect(screen.queryByRole("list")).not.toBeInTheDocument();
    });
  });

  describe("isFull", () => {
    it("disables all Add buttons when isFull is true", async () => {
      render(<PaletteGenerator {...defaultProps} isFull={true} />);
      await userEvent.click(screen.getByText("Complementary"));
      const addButtons = screen.getAllByRole("button", { name: /Add #/i });
      addButtons.forEach((btn) => expect(btn).toBeDisabled());
    });

    it("shows palette full message when isFull is true", async () => {
      render(<PaletteGenerator {...defaultProps} isFull={true} />);
      await userEvent.click(screen.getByText("Complementary"));
      expect(screen.getByRole("alert")).toHaveTextContent("Palette is full");
    });
  });

  describe("seedHex going null while candidates are shown", () => {
    it("clears candidates and shows empty-state prompt when seedHex becomes null", async () => {
      const { rerender } = render(<PaletteGenerator {...defaultProps} />);
      await userEvent.click(screen.getByText("Complementary"));
      expect(screen.getByRole("list")).toBeInTheDocument();

      rerender(<PaletteGenerator {...defaultProps} seedHex={null} />);
      expect(screen.queryByRole("list")).not.toBeInTheDocument();
      expect(
        screen.getByText("Add colors to your palette first to generate harmonies.")
      ).toBeInTheDocument();
    });
  });
});
