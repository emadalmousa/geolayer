import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { DatasetPicker } from "../components/DatasetPicker";

describe("DatasetPicker", () => {
  it("renders the drop zone text", () => {
    render(<DatasetPicker onLoaded={vi.fn()} />);
    expect(screen.getByText(/Datei hierher ziehen/)).toBeInTheDocument();
  });

  it("renders the file type hint", () => {
    render(<DatasetPicker onLoaded={vi.fn()} />);
    expect(screen.getByText(/\.txt/)).toBeInTheDocument();
  });

  it("renders the section title", () => {
    render(<DatasetPicker onLoaded={vi.fn()} />);
    expect(screen.getByText(/Datensatz laden/)).toBeInTheDocument();
  });

  it("contains a hidden file input accepting .txt", () => {
    const { container } = render(<DatasetPicker onLoaded={vi.fn()} />);
    const input = container.querySelector('input[type="file"]');
    expect(input).not.toBeNull();
    expect(input).toHaveAttribute("accept", ".txt");
  });
});
