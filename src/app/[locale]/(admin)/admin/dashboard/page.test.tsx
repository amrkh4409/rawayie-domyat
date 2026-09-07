import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => "en",
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    children,
  }: {
    href: string;
    children: React.ReactNode;
  }) => <a href={href}>{children}</a>,
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/admin/dashboard",
}));

const { roleState } = vi.hoisted(() => ({
  roleState: { value: "EDITOR" as string },
}));

const widgets = vi.hoisted(() => ({
  overviewCards: vi.fn(),
  topArticlesTable: vi.fn(),
  registrationsChart: vi.fn(),
}));

vi.mock("@/lib/auth/require-role", () => ({
  requireMinRole: async () => ({ role: roleState.value }),
}));

vi.mock("@/features/dashboard/components/overview-cards", () => ({
  OverviewCards: () => widgets.overviewCards(),
}));

vi.mock("@/features/dashboard/components/top-articles-table", () => ({
  TopArticlesTable: () => widgets.topArticlesTable(),
}));

vi.mock("@/features/dashboard/components/registrations-chart", () => ({
  RegistrationsChart: () => widgets.registrationsChart(),
}));

vi.mock("@/features/dashboard/components/latest-users-widget", () => ({
  LatestUsersWidget: () => <div>latest-users</div>,
}));

vi.mock("@/features/dashboard/components/latest-audit-log-widget", () => ({
  LatestAuditLogWidget: () => <div>latest-audit-log</div>,
}));

vi.mock("@/features/dashboard/components/media-status-widget", () => ({
  MediaStatusWidget: () => <div>media-status</div>,
}));

import AdminDashboardPage from "./page";

async function renderPage(locale: "ar" | "en" = "en") {
  return render(await AdminDashboardPage({ params: Promise.resolve({ locale }) }));
}

describe("AdminDashboardPage (§25 role-ceiling)", () => {
  afterEach(() => {
    cleanup();
    widgets.overviewCards.mockReset();
    widgets.topArticlesTable.mockReset();
    widgets.registrationsChart.mockReset();
  });

  it("shows Overview + Top Articles but NOT the registrations chart for EDITOR", async () => {
    roleState.value = "EDITOR";
    widgets.overviewCards.mockReturnValue(<div>overview-cards</div>);
    widgets.topArticlesTable.mockReturnValue(<div>top-articles-table</div>);
    widgets.registrationsChart.mockReturnValue(<div>registrations-chart</div>);

    await renderPage();

    expect(screen.getByText("title")).toBeTruthy();
    expect(screen.getByText("overview-cards")).toBeTruthy();
    expect(screen.getByText("top-articles-table")).toBeTruthy();
    expect(screen.queryByText("registrations-chart")).toBeNull();
    expect(widgets.registrationsChart).not.toHaveBeenCalled();
  });

  it("shows the registrations chart as well for ADMIN", async () => {
    roleState.value = "ADMIN";
    widgets.overviewCards.mockReturnValue(<div>overview-cards</div>);
    widgets.topArticlesTable.mockReturnValue(<div>top-articles-table</div>);
    widgets.registrationsChart.mockReturnValue(<div>registrations-chart</div>);

    await renderPage();

    expect(screen.getByText("overview-cards")).toBeTruthy();
    expect(screen.getByText("top-articles-table")).toBeTruthy();
    expect(screen.getByText("registrations-chart")).toBeTruthy();
  });

  it("shows it for SUPER_ADMIN too", async () => {
    roleState.value = "SUPER_ADMIN";
    widgets.overviewCards.mockReturnValue(<div>overview-cards</div>);
    widgets.topArticlesTable.mockReturnValue(<div>top-articles-table</div>);
    widgets.registrationsChart.mockReturnValue(<div>registrations-chart</div>);

    await renderPage();

    expect(screen.getByText("registrations-chart")).toBeTruthy();
  });

  it("streams each Suspense boundary independently — overview fallback paints while the table boundary resolves", async () => {
    roleState.value = "EDITOR";
    // Overview cards suspend; its own boundary must render the 4-skeleton
    // fallback while the top-articles boundary below it still renders.
    widgets.overviewCards.mockImplementation(() => {
      throw new Promise<never>(() => {});
    });
    widgets.topArticlesTable.mockReturnValue(<div>top-articles-table</div>);

    const { container } = await renderPage();

    expect(container.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(4);
    expect(screen.getByText("top-articles-table")).toBeTruthy();
  });
});