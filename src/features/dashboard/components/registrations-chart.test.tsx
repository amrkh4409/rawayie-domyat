import { cloneElement, ReactElement } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const { localeState } = vi.hoisted(() => ({
  localeState: { value: "en" as "ar" | "en" },
}));

const { queryState } = vi.hoisted(() => ({
  queryState: { data: null as import("@/types/api/dashboard").UserStats | null },
}));

vi.mock("next-intl", () => ({
  useLocale: () => localeState.value,
  useTranslations: () => (key: string) => key,
}));

vi.mock("@tanstack/react-query", () => ({
  useQuery: () => ({ data: queryState.data }),
}));

// jsdom has no layout engine, so ResponsiveContainer never measures and would
// render an empty div. Stub it with fixed dimensions so the LineChart renders.
vi.mock("recharts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("recharts")>();
  return {
    ...actual,
    ResponsiveContainer: ({
      children,
    }: {
      children: ReactElement<{ width?: number; height?: number }>;
    }) => (
      <div style={{ width: 600, height: 300 }}>
        {cloneElement(children, { width: 600, height: 300 })}
      </div>
    ),
  };
});

import { RegistrationsChart } from "./registrations-chart";

function sampleStats(): import("@/types/api/dashboard").UserStats {
  return {
    registrations: [
      { day: "2026-01-05", count: 3 },
      { day: "2026-01-12", count: 5 },
    ],
    activeAuthors: 9,
  };
}

describe("RegistrationsChart", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders nothing while the user-stats query is loading", () => {
    queryState.data = null;
    const { container } = render(<RegistrationsChart />);
    expect(container.firstChild).toBeNull();
  });

  it("renders active authors as a StatCard and formats X-axis dates for the en locale", () => {
    localeState.value = "en";
    queryState.data = sampleStats();
    const { container } = render(<RegistrationsChart />);

    expect(screen.getByText("9")).toBeTruthy();

    const line = container.querySelector(".recharts-line-curve");
    expect(line?.getAttribute("stroke")).toBe("var(--chart-1)");
    expect(line?.getAttribute("stroke")).not.toContain("#");

    // The X-axis tick must show the locale-formatted date, not the raw ISO day.
    expect(document.body.textContent).toContain("January 5, 2026");
  });

  it("formats X-axis dates per the active ar locale", () => {
    localeState.value = "ar";
    queryState.data = sampleStats();
    render(<RegistrationsChart />);

    expect(document.body.textContent).toContain("يناير");
  });
});