import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock("@/lib/api/dashboard", () => ({
  getDashboardOverview: vi.fn(),
}));

import type { Mock } from "vitest";
import { getDashboardOverview } from "@/lib/api/dashboard";
import type { DashboardOverview } from "@/types/api/dashboard";
import { OverviewCards } from "./overview-cards";

function sampleOverview(): DashboardOverview {
  return {
    articlesByStatus: [
      { status: "PUBLISHED", _count: 4 },
      { status: "DRAFT", _count: 2 },
    ],
    pendingComments: 7,
    totalUsers: 100,
  };
}

describe("OverviewCards", () => {
  it("renders the published/draft ratio and the two scalar counters", async () => {
    (getDashboardOverview as Mock).mockResolvedValue(sampleOverview());

    render(await OverviewCards());

    expect(screen.getByText("4 / 2")).toBeTruthy();
    expect(screen.getByText("7")).toBeTruthy();
    expect(screen.getByText("100")).toBeTruthy();
  });

  it("falls back to zero counters when a status is missing", async () => {
    (getDashboardOverview as Mock).mockResolvedValue({
      ...sampleOverview(),
      articlesByStatus: [{ status: "ARCHIVED", _count: 1 }],
    });

    render(await OverviewCards());

    expect(screen.getByText("0 / 0")).toBeTruthy();
  });
});