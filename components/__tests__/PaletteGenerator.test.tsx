import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PaletteGenerator from "../PaletteGenerator";

vi.mock("@/lib/palette-generation", () => ({
  generateFromSeeds: vi.fn(),
}));

import { generateFromSeeds } from "@/lib/palette-generation";
const mockGenerateFromSeeds = vi.mocked(generateFromSeeds);

const defaultProps = {
  seeds: ["#ff5733"],
  onAdd: vi.fn(),
  isFull: false,
};

beforeEach(() => {
  vi.clearAllMocks();
  mockGenerateFromSeeds.mockReturnValue(["#33aaff", "#aaffaa"]);
});

describe("PaletteGenerator", () => {
  describe("empty state", () => {
    it("shows prompt when seeds is empty", () => {
      render(<PaletteGenerator {...defaultProps} seeds={[]} />);
      expect(
        screen.getByText("Add colors to your palette first to generate harmonies.")
      ).toBeInTheDocument();
    });

    it("hides rule buttons when seeds is empty", () => {
      render(<PaletteGenerator {...defaultProps} seeds={[]} />);
      expect(screen.queryByText("Complementary")).not.toBeInTheDocument();
    });
  });

  describe("with seed colors", () => {
    it("renders rule buttons when seeds has colors", () => {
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

    it("shows seed count label", () => {
      render(<PaletteGenerator {...defaultProps} seeds={["#ff0000", "#00ff00"]} />);
      expect(screen.getByText("2 seed colors")).toBeInTheDocument();
    });

    it("shows singular label for one seed", () => {
      render(<PaletteGenerator {...defaultProps} />);
      expect(screen.getByText("1 seed color")).toBeInTheDocument();
    });
  });

  describe("rule selection", () => {
    it("calls generateFromSeeds with all seeds and chosen rule", async () => {
      const seeds = ["#ff5733", "#33aaff"];
      render(<PaletteGenerator {...defaultProps} seeds={seeds} />);
      await userEvent.click(screen.getByText("Complementary"));
      expect(mockGenerateFromSeeds).toHaveBeenCalledWith(seeds, "complementary");
    });

    it("renders candidate swatches returned by generateFromSeeds", async () => {
      render(<PaletteGenerator {...defaultProps} />);
      await userEvent.click(screen.getByText("Triadic"));
      expect(screen.getByLabelText("Add #33aaff to palette")).toBeInTheDocument();
      expect(screen.getByLabelText("Add #aaffaa to palette")).toBeInTheDocument();
    });

    it("clears previous candidates when a different rule is clicked", async () => {
      mockGenerateFromSeeds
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

    it("shows 'no colors found' when generateFromSeeds returns []", async () => {
      mockGenerateFromSeeds.mockReturnValue([]);
      render(<PaletteGenerator {...defaultProps} />);
      await userEvent.click(screen.getByText("Complementary"));
      expect(
        screen.getByText("No harmonious colors found for these seeds.")
      ).toBeInTheDocument();
    });
  });

  describe("isFull", () => {
    it("disables all Add buttons when isFull is true", async () => {
      render(<PaletteGenerator {...defaultProps} isFull={true} />);
      await userEvent.click(screen.getByText("Complementary"));
      const addButtons = screen.getAllByRole("button", { name: /Add #/i });
      addButtons.forEach((btn) => expect(btn).toBeDisabled());
    });

    it("shows palette full message when isFull is true and candidates are shown", async () => {
      render(<PaletteGenerator {...defaultProps} isFull={true} />);
      await userEvent.click(screen.getByText("Complementary"));
      expect(screen.getByRole("alert")).toHaveTextContent("Palette is full");
    });
  });

  describe("seeds going empty while candidates are shown", () => {
    it("clears candidates and shows empty-state when seeds becomes []", async () => {
      const { rerender } = render(<PaletteGenerator {...defaultProps} />);
      await userEvent.click(screen.getByText("Complementary"));
      expect(screen.getByRole("list")).toBeInTheDocument();

      rerender(<PaletteGenerator {...defaultProps} seeds={[]} />);
      expect(screen.queryByRole("list")).not.toBeInTheDocument();
      expect(
        screen.getByText("Add colors to your palette first to generate harmonies.")
      ).toBeInTheDocument();
    });
  });
});
