import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ImageUploader from "../ImageUploader";

const mockFetch = vi.fn();
global.fetch = mockFetch;

const mockCreateObjectURL = vi.fn().mockReturnValue("blob:mock-url");
const mockRevokeObjectURL = vi.fn();
global.URL.createObjectURL = mockCreateObjectURL;
global.URL.revokeObjectURL = mockRevokeObjectURL;

const defaultSwatches = [
  { hex: "#ff0000", name: "Vibrant", population: 300 },
  { hex: "#880000", name: "DarkVibrant", population: 200 },
];

function makeFetchSuccess(swatches = defaultSwatches) {
  return mockFetch.mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({ swatches }),
  });
}

function makeImageFile(name = "photo.jpg", type = "image/jpeg") {
  return new File(["data"], name, { type });
}

describe("ImageUploader", () => {
  const onAdd = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockCreateObjectURL.mockReturnValue("blob:mock-url");
  });

  it("renders upload zone and disabled extract button with no file", () => {
    render(<ImageUploader onAdd={onAdd} isFull={false} />);
    expect(screen.getByLabelText("Upload image")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /extract colors/i })).toBeDisabled();
  });

  it("enables extract button after a file is selected", async () => {
    render(<ImageUploader onAdd={onAdd} isFull={false} />);
    const input = screen.getByTestId("file-input");
    await userEvent.upload(input, makeImageFile());
    expect(screen.getByRole("button", { name: /extract colors/i })).not.toBeDisabled();
  });

  it("shows extracted swatch cards after successful extraction", async () => {
    makeFetchSuccess();
    render(<ImageUploader onAdd={onAdd} isFull={false} />);
    const input = screen.getByTestId("file-input");
    await userEvent.upload(input, makeImageFile());
    await userEvent.click(screen.getByRole("button", { name: /extract colors/i }));
    await waitFor(() => {
      expect(screen.getByText("Vibrant")).toBeInTheDocument();
      expect(screen.getByText("DarkVibrant")).toBeInTheDocument();
    });
  });

  it("calls onAdd with the correct hex when Add button clicked", async () => {
    makeFetchSuccess();
    render(<ImageUploader onAdd={onAdd} isFull={false} />);
    const input = screen.getByTestId("file-input");
    await userEvent.upload(input, makeImageFile());
    await userEvent.click(screen.getByRole("button", { name: /extract colors/i }));
    await waitFor(() => screen.getByLabelText(/add vibrant/i));
    await userEvent.click(screen.getByLabelText(/add vibrant/i));
    expect(onAdd).toHaveBeenCalledWith("#ff0000");
  });

  it("disables all candidate Add buttons when isFull is true", async () => {
    makeFetchSuccess();
    render(<ImageUploader onAdd={onAdd} isFull={true} />);
    const input = screen.getByTestId("file-input");
    await userEvent.upload(input, makeImageFile());
    await userEvent.click(screen.getByRole("button", { name: /extract colors/i }));
    await waitFor(() => screen.getByLabelText(/add vibrant/i));
    expect(screen.getByLabelText(/add vibrant/i)).toBeDisabled();
    expect(screen.getByLabelText(/add darkvibrant/i)).toBeDisabled();
  });

  it("shows error message when fetch fails with 4xx", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ error: "Unsupported file type: text/plain" }),
    });
    render(<ImageUploader onAdd={onAdd} isFull={false} />);
    const input = screen.getByTestId("file-input");
    await userEvent.upload(input, makeImageFile());
    await userEvent.click(screen.getByRole("button", { name: /extract colors/i }));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(/unsupported/i)
    );
  });

  it("shows error message when fetch throws (network error)", async () => {
    mockFetch.mockRejectedValue(new Error("Network failure"));
    render(<ImageUploader onAdd={onAdd} isFull={false} />);
    const input = screen.getByTestId("file-input");
    await userEvent.upload(input, makeImageFile());
    await userEvent.click(screen.getByRole("button", { name: /extract colors/i }));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(/server/i)
    );
  });

  it("shows 'no colors' message when extraction returns empty swatches", async () => {
    makeFetchSuccess([]);
    render(<ImageUploader onAdd={onAdd} isFull={false} />);
    const input = screen.getByTestId("file-input");
    await userEvent.upload(input, makeImageFile());
    await userEvent.click(screen.getByRole("button", { name: /extract colors/i }));
    await waitFor(() =>
      expect(screen.getByText(/no colors extracted/i)).toBeInTheDocument()
    );
  });

  it("shows loading state while fetch is in progress", async () => {
    let resolve!: (value: unknown) => void;
    mockFetch.mockReturnValue(new Promise((r) => (resolve = r)));
    render(<ImageUploader onAdd={onAdd} isFull={false} />);
    const input = screen.getByTestId("file-input");
    await userEvent.upload(input, makeImageFile());
    await userEvent.click(screen.getByRole("button", { name: /extract colors/i }));
    expect(screen.getByRole("button", { name: /extracting/i })).toBeDisabled();
    resolve({ ok: true, json: () => Promise.resolve({ swatches: [] }) });
  });

  it("revokes previous object URL when a new file is selected", async () => {
    render(<ImageUploader onAdd={onAdd} isFull={false} />);
    const input = screen.getByTestId("file-input");
    await userEvent.upload(input, makeImageFile("photo1.jpg"));
    await userEvent.upload(input, makeImageFile("photo2.jpg"));
    expect(mockRevokeObjectURL).toHaveBeenCalledWith("blob:mock-url");
  });
});
