import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { NotificationPanel } from "./notification-panel";
import { NotificationBell } from "./notification-bell";
import type { NotificationView } from "@/types/api/notification";
import * as notificationsApi from "@/lib/api/notifications";

function withQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const mockPush = vi.fn();

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, params?: Record<string, unknown>) => {
    const map: Record<string, string> = {
      title: "الإشعارات",
      emptyTitle: "لا توجد إشعارات حالياً",
      emptyDescription: "أنت على اطلاع بكل جديد!",
      markAllRead: "تحديد الكل كمقروء",
      markRead: "تحديد كمقروء",
      newBadge: `${(params as any)?.count ?? ""} جديدة`,
      viewAll: "عرض جميع الإشعارات",
      "actions.viewArticle": "الانتقال إلى المقال",
      "actions.viewComment": "عرض التعليق",
      "actions.rejectionReason": "سبب الرفض:",
      "types.ARTICLE_PUBLISHED": "نُشر مقالك",
      "types.COMMENT_REPLY": "ردّ جديد على تعليقك",
      "types.COMMENT_REPLY_WITH_AUTHOR": `ردّ ${(params as any)?.author ?? ""} على تعليقك`,
      "types.ARTICLE_REJECTED": "تم رفض مقالك",
      "types.SYSTEM": "إشعار من النظام",
      "nav.unreadCount": `${(params as any)?.count ?? 0} إشعارات غير مقروءة`,
    };
    return map[key] ?? key;
  },
  useLocale: () => "ar",
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({ children, href, onClick, className }: any) => (
    <a href={href} onClick={onClick} className={className}>
      {children}
    </a>
  ),
  useRouter: () => ({ push: mockPush, refresh: vi.fn() }),
  usePathname: () => "/",
}));

vi.mock("@/providers/session-provider", () => ({
  useSession: () => ({
    user: { id: "user-1", email: "admin@rawayie.com", role: "ADMIN" },
    status: "authenticated",
  }),
}));

const mockItems: NotificationView[] = [
  {
    id: "notif-1",
    type: "ARTICLE_PUBLISHED",
    isRead: false,
    payload: { slug: "ras-el-bar-history", title: "تاريخ رأس البر" },
    createdAt: new Date().toISOString(),
  },
  {
    id: "notif-2",
    type: "COMMENT_REPLY",
    isRead: true,
    payload: {
      slug: "domyat-furniture",
      commentId: "comm-1",
      authorName: "أحمد حسن",
    },
    createdAt: new Date(Date.now() - 3600000).toISOString(),
  },
];

describe("NotificationPanel & NotificationBell", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders notification items in the panel and highlights unread count", async () => {
    vi.spyOn(notificationsApi, "getNotifications").mockResolvedValue({
      items: mockItems,
      total: 2,
      page: 1,
      limit: 8,
    });

    withQuery(<NotificationPanel unreadCount={1} />);

    expect(await screen.findByText("نُشر مقالك")).toBeTruthy();
    expect(screen.getByText("الإشعارات")).toBeTruthy();
    expect(screen.getByText("1 جديدة")).toBeTruthy();
    expect(screen.getByText(/تاريخ رأس البر/)).toBeTruthy();
    expect(screen.getByText("ردّ أحمد حسن على تعليقك")).toBeTruthy();
    expect(screen.getByText("عرض جميع الإشعارات")).toBeTruthy();
  });

  it("calls markAllRead when mark all as read button is clicked", async () => {
    vi.spyOn(notificationsApi, "getNotifications").mockResolvedValue({
      items: mockItems,
      total: 2,
      page: 1,
      limit: 8,
    });
    const markAllSpy = vi
      .spyOn(notificationsApi, "markAllRead")
      .mockResolvedValue({ count: 1 });

    withQuery(<NotificationPanel unreadCount={1} />);

    const markAllBtn = await screen.findByTitle("تحديد الكل كمقروء");
    fireEvent.click(markAllBtn);

    await waitFor(() => {
      expect(markAllSpy).toHaveBeenCalledTimes(1);
    });
  });

  it("renders empty state when there are no notifications", async () => {
    vi.spyOn(notificationsApi, "getNotifications").mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      limit: 8,
    });

    withQuery(<NotificationPanel unreadCount={0} />);

    expect(await screen.findByText("لا توجد إشعارات حالياً")).toBeTruthy();
    expect(screen.getByText("أنت على اطلاع بكل جديد!")).toBeTruthy();
  });

  it("navigates and marks unread notification on item click", async () => {
    vi.spyOn(notificationsApi, "getNotifications").mockResolvedValue({
      items: mockItems,
      total: 2,
      page: 1,
      limit: 8,
    });
    const markReadSpy = vi
      .spyOn(notificationsApi, "markRead")
      .mockResolvedValue({ id: "notif-1", isRead: true } as any);

    const onNavigate = vi.fn();
    withQuery(<NotificationPanel onNavigate={onNavigate} unreadCount={1} />);

    const item = await screen.findByText("نُشر مقالك");
    fireEvent.click(item.closest("[role='button']")!);

    await waitFor(() => {
      expect(markReadSpy).toHaveBeenCalledWith("notif-1");
    });
    expect(onNavigate).toHaveBeenCalled();
    expect(mockPush).toHaveBeenCalledWith("/articles/ras-el-bar-history");
  });

  it("renders NotificationBell badge when unreadCount > 0", async () => {
    vi.spyOn(notificationsApi, "getUnreadCount").mockResolvedValue({ count: 5 });

    withQuery(<NotificationBell />);

    expect(await screen.findByText("5")).toBeTruthy();
  });

  it("renders at most 8 latest notification items even if API returns more", async () => {
    const twelveItems: NotificationView[] = Array.from({ length: 12 }, (_, i) => ({
      id: `notif-${i + 1}`,
      type: "SYSTEM",
      isRead: true,
      payload: {},
      createdAt: new Date(Date.now() - i * 60000).toISOString(),
    }));

    vi.spyOn(notificationsApi, "getNotifications").mockResolvedValue({
      items: twelveItems,
      total: 12,
      page: 1,
      limit: 8,
    });

    withQuery(<NotificationPanel unreadCount={0} />);

    expect(await screen.findAllByRole("button", { name: "إشعار من النظام" })).toHaveLength(8);
  });
});
