import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { DatasetBanner } from "../components/DatasetBanner";

// Mock useDatasetStatus so we can control the loaded state
vi.mock("../lib/useDatasetStatus", () => ({
  useDatasetStatus: vi.fn(),
}));

import { useDatasetStatus } from "../lib/useDatasetStatus";

const mockUseDatasetStatus = vi.mocked(useDatasetStatus);

describe("DatasetBanner", () => {
  it("renders a warning when no dataset is loaded", () => {
    mockUseDatasetStatus.mockReturnValue({ loaded: false, filename: null, refetch: vi.fn() });
    render(<DatasetBanner />);
    expect(screen.getByText(/Keine Datei geladen/)).toBeInTheDocument();
  });

  it("renders nothing when a dataset is loaded", () => {
    mockUseDatasetStatus.mockReturnValue({ loaded: true, filename: "test.txt", refetch: vi.fn() });
    const { container } = render(<DatasetBanner />);
    expect(container.firstChild).toBeNull();
  });
});
