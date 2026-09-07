import { describe, expect, it, vi, beforeEach, beforeAll } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { UserTable } from "./user-table";
import { getUsers } from "@/lib/api/users";
import { formatDate } from "@/lib/utils/format-date";
import type { AdminUserListItem } from "@/types/api/user";
import type { NormalizedList } from "@/types/api/envelopes";

function withQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

beforeAll(() => {
  if (typeof ResizeObserver === "undefined") {
    class RO {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    globalThis.ResizeObserver = RO;
  }
  if (typeof Element.prototype.scrollIntoView !== "function") {
    Element.prototype.scrollIntoView = () => {};
  }
});

vi.mock("@/lib/api/users", () => ({ getUsers: vi.fn() }));

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => "ar",
}));

const routerMocks = vi.hoisted(() => ({
  replace: vi.fn(),
  push: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => routerMocks,
  usePathname: () => "/admin/users",
  Link: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={String(href)}>{children}</a>
  ),
}));

const getUsersMock = getUsers as ReturnType<typeof vi.fn>;

const users: AdminUserListItem[] = [
  {
    id: "u_1",
    name: "سارة",
    email: "sara@example.com",
    role: "AUTHOR",
    avatarUrl: null,
    isActive: true,
    isBanned: false,
    createdAt: "2026-01-05T00:00:00Z",
  },
  {
    id: "u_2",
    name: "أحمد",
    email: "ahmed@example.com",
    role: "ADMIN",
    avatarUrl: null,
    isActive: false,
    isBanned: true,
    createdAt: "2026-02-10T00:00:00Z",
  },
];

function list(page = 1, totalPages = 1): NormalizedList<AdminUserListItem> {
  return {
    items: users,
    page,
    limit: 20,
    total: users.length,
    totalPages,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  getUsersMock.mockResolvedValue(list());
});

describe("UserTable", () => {
  it("shows the table skeleton while loading", () => {
    getUsersMock.mockReturnValue(new Promise(() => {}));
    withQuery(<UserTable />);
    // TableSkeleton is aria-hidden, so query it off the a11y tree.
    expect(document.querySelector('[data-slot="table"]')).toBeTruthy();
  });

  it("renders user rows with locale-formatted join dates", async () => {
    withQuery(<UserTable />);

    expect(await screen.findByText("سارة")).toBeTruthy();
    expect(screen.getByText("sara@example.com")).toBeTruthy();
    expect(screen.getByText("أحمد")).toBeTruthy();
    expect(
      screen.getByText(formatDate(users[0].createdAt, "ar")),
    ).toBeTruthy();
  });

  it("links each user to its admin detail page", async () => {
    withQuery(<UserTable />);
    const link = await screen.findByRole("link", { name: "سارة" });
    expect(link.getAttribute("href")).toBe("/admin/users/u_1");
  });

  it("renders an EmptyState when no users match", async () => {
    getUsersMock.mockResolvedValue({ ...list(), items: [] });
    withQuery(<UserTable />);

    expect(await screen.findByText("title")).toBeTruthy();
  });

  it("shows pagination when there is more than one page", async () => {
    getUsersMock.mockResolvedValue(list(1, 3));
    withQuery(<UserTable />);

    const nextBtn = await screen.findByRole("button", { name: "next" });
    expect(nextBtn).toBeTruthy();

    fireEvent.click(nextBtn);
    expect(routerMocks.push).toHaveBeenCalledWith("/admin/users?page=2", {
      scroll: false,
    });
  });

  it("navigates to page when a page number button is clicked", async () => {
    getUsersMock.mockResolvedValue(list(1, 3));
    withQuery(<UserTable />);

    const page2Btn = await screen.findByRole("button", { name: "2" });
    expect(page2Btn).toBeTruthy();

    fireEvent.click(page2Btn);
    expect(routerMocks.push).toHaveBeenCalledWith("/admin/users?page=2", {
      scroll: false,
    });
  });

  it("queries with the debounced search term", async () => {
    withQuery(<UserTable />);
    await waitFor(() => expect(getUsersMock).toHaveBeenCalled());

    fireEvent.change(screen.getByPlaceholderText("search"), {
      target: { value: "sara" },
    });

    await waitFor(
      () =>
        expect(getUsersMock).toHaveBeenCalledWith(
          expect.objectContaining({ search: "sara" }),
        ),
      { timeout: 2000 },
    );
  });

  it("filters by a selected role", async () => {
    withQuery(<UserTable />);
    await waitFor(() => expect(getUsersMock).toHaveBeenCalled());

    fireEvent.click(screen.getByRole("combobox"));
    fireEvent.click(screen.getByRole("option", { name: "EDITOR" }));

    await waitFor(() =>
      expect(getUsersMock).toHaveBeenCalledWith(
        expect.objectContaining({ role: "EDITOR" }),
      ),
    );
  });
});