import { describe, expect, it, vi, beforeEach, beforeAll } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { AuditLogTable } from "./audit-log-table";
import { getAuditLog } from "@/lib/api/dashboard";
import { formatDate } from "@/lib/utils/format-date";
import type { AuditLogEntry } from "@/types/api/dashboard";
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

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => "en",
}));

vi.mock("@/lib/api/dashboard", () => ({ getAuditLog: vi.fn() }));

const getAuditLogMock = getAuditLog as ReturnType<typeof vi.fn>;

let pageResults: Record<number, AuditLogEntry[]>;

function entry(i: number): AuditLogEntry {
  return {
    id: `entry_${i}`,
    actorId: `user_${i}`,
    action: `action_${i % 3}`,
    entityType: "article",
    entityId: `article_${i}`,
    metadata: null,
    ip: null,
    createdAt: "2026-03-01T00:00:00Z",
    actor: { id: `user_${i}`, name: `actor_${i}`, email: "a@example.com", role: "EDITOR" },
  };
}

function log(i: number): AuditLogEntry {
  return {
    id: `e_${i}`,
    actorId: null,
    action: "audit",
    entityType: "user",
    entityId: `u_${i}`,
    metadata: null,
    ip: null,
    createdAt: "2026-01-10T00:00:00Z",
    actor: null,
  };
}

function list(items: AuditLogEntry[]): NormalizedList<AuditLogEntry> {
  return {
    items,
    page: 1,
    limit: 20,
    total: undefined,
    totalPages: undefined,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  pageResults = {};
  getAuditLogMock.mockImplementation(
    async ({ page = 1 }: { page?: number } = {}) => list(pageResults[page] ?? []),
  );
});

describe("AuditLogTable (§39.10 load-more)", () => {
  it("shows a table skeleton while the first fetch is in flight", () => {
    getAuditLogMock.mockReturnValue(new Promise(() => {}));
    withQuery(<AuditLogTable />);

    expect(document.querySelector('[data-slot="table"]')).toBeTruthy();
  });

  it("renders entries with actor name and locale-formatted date", async () => {
    pageResults[1] = [entry(0)];
    withQuery(<AuditLogTable />);

    await screen.findByText("action_0");
    expect(screen.getByText("actor_0")).toBeTruthy();
    expect(screen.getByText("article")).toBeTruthy();
    expect(
      screen.getByText(formatDate("2026-03-01T00:00:00Z", "en")),
    ).toBeTruthy();
  });

  it("renders an EmptyState when there are no entries", async () => {
    pageResults[1] = [];
    withQuery(<AuditLogTable />);

    expect(await screen.findByText("empty.title")).toBeTruthy();
  });

  it("falls back to an em-dash for deleted actors", async () => {
    pageResults[1] = [log(0)];
    withQuery(<AuditLogTable />);

    await screen.findByText("audit");
    expect(screen.getByText("—")).toBeTruthy();
  });

  it("appends page 2 rather than replacing page 1", async () => {
    pageResults[1] = Array.from({ length: 20 }, (_, i) => entry(i));
    pageResults[2] = [entry(21)];
    withQuery(<AuditLogTable />);
    await waitFor(() =>
      expect(screen.getByText("actor_0")).toBeTruthy(),
    );

    fireEvent.click(screen.getByRole("button", { name: "loadMore" }));

    await waitFor(() =>
      expect(getAuditLogMock).toHaveBeenCalledWith({ page: 2 }),
    );
    expect(await screen.findByText("actor_21")).toBeTruthy();
    expect(screen.getByText("actor_0")).toBeTruthy();
  });

  it("hides the button once a page returns fewer than PAGE_SIZE_HINT items", async () => {
    pageResults[1] = Array.from({ length: 20 }, (_, i) => entry(i));
    pageResults[2] = Array.from({ length: 5 }, (_, i) => entry(20 + i));
    withQuery(<AuditLogTable />);

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "loadMore" })).toBeTruthy(),
    );
    fireEvent.click(screen.getByRole("button", { name: "loadMore" }));

    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "loadMore" })).toBeNull(),
    );
  });
});