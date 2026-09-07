import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { NotificationsManager } from "./notifications-manager";
import type { NotificationView } from "@/types/api/notification";
import * as notificationsApi from "@/lib/api/notifications";

function withQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, params?: Record<string, unknown>) => {
    const map: Record<string, string> = {
      title: "الإشعارات",
      badge: "مركز التفاعل والأنشطة",
      description: "تابع كل جديد يخص مقالاتك وتعليقاتك",
      emptyTitle: "لا توجد إشعارات حالياً",
      emptyDescription: "أنت على اطلاع بكل جديد!",
      emptyFilteredTitle: "لا توجد نتائج مطابقة",
      emptyFilteredDescription: "لم نتمكن من العثور على أي إشعارات",
      markAllRead: "تحديد الكل كمقروء",
      markedAll: "تم تحديد جميع الإشعارات كمقروءة",
      markRead: "تحديد كمقروء",
      unread: "غير مقروء",
      read: "مقروء",
      searchPlaceholder: "البحث في الإشعارات والأنشطة...",
      "stats.total": "إجمالي الإشعارات",
      "stats.unread": "تنبيهات جديدة",
      "stats.allRead": "جميعها مقروءة",
      "tabs.all": "الكل",
      "tabs.unread": "غير مقروءة",
      "tabs.articles": "المقالات",
      "tabs.comments": "التعليقات",
      "tabs.system": "النظام",
      "actions.viewArticle": "الانتقال إلى المقال",
      "actions.viewComment": "عرض التعليق",
      "actions.viewDetails": "عرض التفاصيل",
      "actions.rejectionReason": "سبب الرفض:",
      "types.ARTICLE_PUBLISHED": "نُشر مقالك",
      "types.COMMENT_REPLY": "ردّ جديد على تعليقك",
      "types.COMMENT_REPLY_WITH_AUTHOR": `ردّ ${(params as any)?.author ?? ""} على تعليقك`,
      "types.ARTICLE_REJECTED": "تم رفض مقالك",
      "types.SYSTEM": "إشعار من النظام",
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
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/profile/notifications",
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const mockItems: NotificationView[] = [
  {
    id: "notif-1",
    type: "ARTICLE_PUBLISHED",
    isRead: false,
    payload: { slug: "ras-el-bar-history", title: "تاريخ رأس البر القديم" },
    createdAt: new Date().toISOString(),
  },
  {
    id: "notif-2",
    type: "COMMENT_REPLY",
    isRead: true,
    payload: {
      slug: "domyat-furniture",
      commentId: "comm-1",
      authorName: "كريم أحمد",
      title: "صناعة الأثاث في دمياط",
    },
    createdAt: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: "notif-3",
    type: "ARTICLE_REJECTED",
    isRead: false,
    payload: { slug: "draft-article", reason: "المحتوى يحتاج تدقيق لغوي" },
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
];

describe("NotificationsManager", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders notification items, total count, and unread count", () => {
    withQuery(
      <NotificationsManager
        initialItems={mockItems}
        initialUnreadCount={2}
        initialTotal={3}
        page={1}
        totalPages={1}
        locale="ar"
      />
    );

    expect(screen.getByText("الإشعارات")).toBeTruthy();
    expect(screen.getByText(/تاريخ رأس البر القديم/)).toBeTruthy();
    expect(screen.getByText(/كريم أحمد/)).toBeTruthy();
    expect(screen.getByText(/صناعة الأثاث في دمياط/)).toBeTruthy();
    expect(screen.getByText("المحتوى يحتاج تدقيق لغوي")).toBeTruthy();
  });

  it("filters notifications when unread tab is clicked", async () => {
    withQuery(
      <NotificationsManager
        initialItems={mockItems}
        initialUnreadCount={2}
        initialTotal={3}
        page={1}
        totalPages={1}
        locale="ar"
      />
    );

    const unreadTab = screen.getByRole("tab", { name: /غير مقروءة/ });
    fireEvent.click(unreadTab);

    expect(screen.getByText(/تاريخ رأس البر القديم/)).toBeTruthy();
    expect(screen.queryByText(/صناعة الأثاث في دمياط/)).toBeNull();
  });

  it("filters notifications by search query", async () => {
    withQuery(
      <NotificationsManager
        initialItems={mockItems}
        initialUnreadCount={2}
        initialTotal={3}
        page={1}
        totalPages={1}
        locale="ar"
      />
    );

    const searchInput = screen.getByPlaceholderText("البحث في الإشعارات والأنشطة...");
    fireEvent.change(searchInput, { target: { value: "تدقيق" } });

    expect(screen.getByText("المحتوى يحتاج تدقيق لغوي")).toBeTruthy();
    expect(screen.queryByText("تاريخ رأس البر القديم")).toBeNull();
  });

  it("optimistically marks all read on Mark All button click", async () => {
    const markAllSpy = vi.spyOn(notificationsApi, "markAllRead").mockResolvedValue({ count: 2 });

    withQuery(
      <NotificationsManager
        initialItems={mockItems}
        initialUnreadCount={2}
        initialTotal={3}
        page={1}
        totalPages={1}
        locale="ar"
      />
    );

    const markAllBtn = screen.getByRole("button", { name: /تحديد الكل كمقروء/ });
    fireEvent.click(markAllBtn);

    await waitFor(() => {
      expect(markAllSpy).toHaveBeenCalledTimes(1);
    });

    // Unread count should now display all caught up badge
    expect(screen.getByText("جميعها مقروءة")).toBeTruthy();
  });

  it("renders celebratory empty state when list is empty", () => {
    withQuery(
      <NotificationsManager
        initialItems={[]}
        initialUnreadCount={0}
        initialTotal={0}
        page={1}
        totalPages={1}
        locale="ar"
      />
    );

    expect(screen.getByText("لا توجد إشعارات حالياً")).toBeTruthy();
    expect(screen.getByText("أنت على اطلاع بكل جديد!")).toBeTruthy();
  });
});
