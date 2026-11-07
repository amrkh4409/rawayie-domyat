import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { UserMenu } from "./user-menu";

const mockPush = vi.fn();
const mockLogout = vi.fn().mockResolvedValue(undefined);
let mockUser: any = null;

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
  Link: ({ children, href, className, onClick }: any) => (
    <a href={href} className={className} onClick={onClick}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/api/auth", () => ({
  logout: () => mockLogout(),
}));

vi.mock("@/providers/session-provider", () => ({
  useSession: () => ({
    user: mockUser,
    refetch: vi.fn(),
  }),
}));

vi.mock("@/features/notifications/hooks/use-unread-count", () => ({
  useUnreadCount: () => ({ data: 3 }),
}));

vi.mock("next-intl", () => ({
  useLocale: () => "ar",
  useTranslations: () => (key: string, params?: any) => {
    const map: Record<string, string> = {
      "nav.login": "تسجيل الدخول",
      "nav.profile": "الملف الشخصي",
      "nav.profileDesc": "إدارة بياناتك وحسابك الشخصي",
      "nav.dashboard": "لوحة التحكم",
      "nav.dashboardDesc": "إدارة المنصة والمستخدمين والإحصائيات",
      "nav.myArticles": "الاستوديو",
      "nav.studioDesc": "كتابة ونشر المقالات والأماكن",
      "nav.bookmarks": "محفوظاتي",
      "nav.bookmarksDesc": "المقالات المحفوظة للقراءة لاحقاً",
      "nav.notifications": "الإشعارات",
      "nav.notificationsDesc": "التنبيهات والتحديثات المباشرة",
      "nav.security": "الإعدادات",
      "nav.securityDesc": "كلمة المرور وجلسات الدخول والأمان",
      "nav.logout": "تسجيل الخروج",
      "nav.account": "الحساب",
      "role.USER": "مستخدم",
      "role.EDITOR": "محرر",
      "role.ADMIN": "مدير",
      "role.SUPER_ADMIN": "مدير عام",
    };
    if (key === "nav.unreadCount") return `${params?.count} unread`;
    return map[key] ?? key;
  },
}));

function renderWithClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>,
  );
}

describe("UserMenu Mega Menu Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUser = null;
  });

  it("renders login button when user is not logged in", () => {
    renderWithClient(<UserMenu />);
    expect(screen.getByText("تسجيل الدخول")).toBeDefined();
  });

  it("renders user avatar button trigger when user is logged in", () => {
    mockUser = {
      id: "u1",
      name: "أحمد دمياط",
      email: "ahmed@example.com",
      role: "USER",
    };

    renderWithClient(<UserMenu />);
    const trigger = screen.getByRole("button", { name: "الملف الشخصي" });
    expect(trigger).toBeDefined();
    expect(screen.getByText("أ")).toBeDefined();
  });

  it("renders rich mega menu content with clean user header and cards on click", () => {
    mockUser = {
      id: "u2",
      name: "محمود المحرر",
      email: "editor@example.com",
      role: "EDITOR",
    };

    renderWithClient(<UserMenu />);
    const trigger = screen.getByRole("button", { name: "الملف الشخصي" });
    fireEvent.pointerDown(trigger, { button: 0 });

    // Verify user minimal header
    expect(screen.getByText("محمود المحرر")).toBeDefined();
    expect(screen.getByText("editor@example.com")).toBeDefined();
    expect(screen.getByText("محرر")).toBeDefined();

    // Verify rich cards
    expect(screen.getByText("الملف الشخصي")).toBeDefined();
    expect(screen.getByText("إدارة بياناتك وحسابك الشخصي")).toBeDefined();
    expect(screen.getByText("الاستوديو")).toBeDefined();
    expect(screen.getByText("كتابة ونشر المقالات والأماكن")).toBeDefined();
    expect(screen.getByText("محفوظاتي")).toBeDefined();
    expect(screen.getByText("الإشعارات")).toBeDefined();
    expect(screen.getByText("الإعدادات")).toBeDefined();

    // Verify unread badge
    expect(screen.getByText("3")).toBeDefined();

    // Verify full-width logout button
    expect(screen.getByText("تسجيل الخروج")).toBeDefined();
  });

  it("renders Admin Dashboard shortcut for ADMIN user", () => {
    mockUser = {
      id: "u3",
      name: "سارة المدير",
      email: "admin@example.com",
      role: "ADMIN",
    };

    renderWithClient(<UserMenu />);
    const trigger = screen.getByRole("button", { name: "الملف الشخصي" });
    fireEvent.pointerDown(trigger, { button: 0 });

    expect(screen.getByText("لوحة التحكم")).toBeDefined();
    expect(screen.getByText("إدارة المنصة والمستخدمين والإحصائيات")).toBeDefined();
  });
});
