import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

import { StatCard } from "./stat-card";

describe("StatCard", () => {
  it("renders a numeric value", () => {
    render(<StatCard label="Total users" value={42} />);

    expect(screen.getByText("Total users")).toBeTruthy();
    expect(screen.getByText("42")).toBeTruthy();
  });

  it("renders a string value", () => {
    render(<StatCard label="Status" value="Pending review" />);

    expect(screen.getByText("Status")).toBeTruthy();
    expect(screen.getByText("Pending review")).toBeTruthy();
  });

  it("renders the label muted and the value bold", () => {
    render(<StatCard label="Views" value={1000} />);

    const label = screen.getByText("Views");
    const value = screen.getByText("1000");
    expect(label.className).toContain("text-muted-foreground");
    expect(value.className).toContain("font-bold");
  });
});
