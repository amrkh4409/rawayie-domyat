import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => "ar",
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/api/users", () => ({
  getUsers: vi.fn(),
}));

import { getUsers } from "@/lib/api/users";
import type { Mock } from "vitest";
import { LatestUsersWidget } from "./latest-users-widget";

function renderWithQueryClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

describe("LatestUsersWidget", () => {
  it("requests exactly 5 users and renders them", async () => {
    (getUsers as Mock).mockResolvedValue({
      items: [
        { id: "u1", name: "User 1", email: "u1@test.com", role: "ADMIN", createdAt: "2026-09-01T10:00:00Z" },
        { id: "u2", name: "User 2", email: "u2@test.com", role: "EDITOR", createdAt: "2026-09-02T10:00:00Z" },
        { id: "u3", name: "User 3", email: "u3@test.com", role: "AUTHOR", createdAt: "2026-09-03T10:00:00Z" },
        { id: "u4", name: "User 4", email: "u4@test.com", role: "READER", createdAt: "2026-09-04T10:00:00Z" },
        { id: "u5", name: "User 5", email: "u5@test.com", role: "SUPER_ADMIN", createdAt: "2026-09-05T10:00:00Z" },
      ],
      total: 5,
      page: 1,
      limit: 5,
      totalPages: 1,
    });

    renderWithQueryClient(<LatestUsersWidget />);

    expect(getUsers).toHaveBeenCalledWith({ page: 1, limit: 5 });
    expect(await screen.findByText("User 1")).toBeTruthy();
    expect(screen.getByText("User 5")).toBeTruthy();
    expect(screen.getByText("latestUsersSubtitle")).toBeTruthy();
  });
});
