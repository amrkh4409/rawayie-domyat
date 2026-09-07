import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { AdminMediaManager } from "./admin-media-manager";

function withQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, params?: Record<string, unknown>) => {
    const map: Record<string, string> = {
      title: "مكتبة الوسائط",
      badge: "مكتبة الوسائط الرقمية",
      description: "استعراض وإدارة الصور والملفات المرفوعة",
      upload: "رفع",
      uploadMedia: "رفع صورة جديدة",
      cancelUpload: "إلغاء الرفع",
      dragDrop: "اسحب الصورة وأفلتها هنا",
      empty: "لا توجد وسائط بعد",
      delete: "حذف",
      deleteConfirm: "حذف هذا الملف؟",
      coverInUseWarning: "هذا الملف مستخدم كصورة غلاف",
      uploadedBy: `بواسطة ${params?.name ?? ""}`,
      dimensions: `${params?.width ?? ""} × ${params?.height ?? ""}`,
      altPlaceholder: "نص بديل توضيحي",
      altLabel: "النص البديل",
      noAlt: "بدون نص بديل",
      image: "الصورة",
      dimensionsLabel: "الأبعاد",
      uploader: "الرافع",
      actions: "الإجراءات",
      openNewTab: "فتح في نافذة جديدة",
      copiedUrl: "تم نسخ رابط الصورة بنجاح",
      copiedId: "تم نسخ معرّف الصورة بنجاح",
      inspect: "معاينة التفاصيل",
      copyUrl: "نسخ الرابط",
      viewGrid: "عرض شبكي",
      viewList: "عرض جدول",
      searchPlaceholder: "بحث في الوسائط",
      totalFiles: `${params?.count ?? ""} ملف`,
      maxSizeInfo: "الحد الأقصى 5 ميجابايت",
      detailsTitle: "تفاصيل الصورة",
      fileId: "معرّف الملف",
      directUrl: "الرابط المباشر",
      fileSize: "حجم الملف",
      format: "الصيغة",
      date: "تاريخ الرفع",
      refresh: "تحديث",
      perPage: "لكل صفحة",
      cancel: "إلغاء",
      close: "إغلاق",
      uploading: `جارٍ الرفع... ${params?.percent ?? ""}%`,
      processing: "اكتمل الرفع، جارٍ المعالجة...",
      uploadProgress: "تقدم الرفع",
    };
    return map[key] ?? key;
  },
  useLocale: () => "ar",
}));

vi.mock("@/components/shared/gsap-animations", () => ({
  FadeInUp: ({ children, className }: { children: ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  ),
  StaggerContainer: ({ children, className }: { children: ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  ),
}));

const mockPush = vi.fn();
vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => "/admin/media",
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/providers/session-provider", () => ({
  useSession: () => ({
    user: { id: "u_admin", name: "Admin", role: "ADMIN" },
  }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("next/image", () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => (
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img {...props} />
  ),
}));

const mockMediaItems = [
  {
    id: "med_1",
    url: "https://cdn.rawayie.test/media/photo-1.webp",
    mimetype: "image/webp",
    size: 1048576,
    width: 1920,
    height: 1080,
    alt: "ميناء دمياط القديم",
    uploadedByName: "أحمد كمال",
    createdAt: "2026-08-15T12:00:00Z",
  },
  {
    id: "med_2",
    url: "https://cdn.rawayie.test/media/photo-2.webp",
    mimetype: "image/webp",
    size: 512000,
    width: 800,
    height: 600,
    alt: "حلويات دمياط المشهورة",
    uploadedByName: "سارة محمد",
    createdAt: "2026-08-16T14:30:00Z",
  },
];

const mockGetMedia = vi.fn();
const mockUploadMedia = vi.fn();
const mockDeleteMedia = vi.fn();

vi.mock("@/lib/api/media", () => ({
  getMedia: () => mockGetMedia(),
  uploadMedia: (...args: unknown[]) => mockUploadMedia(...args),
  deleteMedia: (...args: unknown[]) => mockDeleteMedia(...args),
  validateMediaFile: () => null,
}));

beforeEach(() => {
  vi.clearAllMocks();
  mockGetMedia.mockResolvedValue({
    items: mockMediaItems,
    total: 2,
    page: 1,
    limit: 24,
    totalPages: 1,
  });
  // Mock clipboard API
  Object.assign(navigator, {
    clipboard: {
      writeText: vi.fn().mockResolvedValue(undefined),
    },
  });
});

describe("AdminMediaManager", () => {
  it("renders the hero banner, stats, and media cards in grid view", async () => {
    withQuery(<AdminMediaManager />);

    expect(screen.getByText("مكتبة الوسائط الرقمية")).toBeTruthy();
    expect(screen.getByText("استعراض وإدارة الصور والملفات المرفوعة")).toBeTruthy();

    await waitFor(() => {
      expect(screen.getByText("ميناء دمياط القديم")).toBeTruthy();
      expect(screen.getByText("حلويات دمياط المشهورة")).toBeTruthy();
    });
  });

  it("filters media items using the client-side search input", async () => {
    withQuery(<AdminMediaManager />);

    await waitFor(() => {
      expect(screen.getByText("ميناء دمياط القديم")).toBeTruthy();
    });

    const searchInput = screen.getByPlaceholderText("بحث في الوسائط");
    fireEvent.change(searchInput, { target: { value: "حلويات" } });

    expect(screen.queryByText("ميناء دمياط القديم")).toBeNull();
    expect(screen.getByText("حلويات دمياط المشهورة")).toBeTruthy();
  });

  it("toggles between grid view and table view", async () => {
    withQuery(<AdminMediaManager />);

    await waitFor(() => {
      expect(screen.getByText("ميناء دمياط القديم")).toBeTruthy();
    });

    const tableToggle = screen.getByLabelText("عرض جدول");
    fireEvent.click(tableToggle);

    // In table view, table headers are present
    expect(screen.getByText("الصورة")).toBeTruthy();
    expect(screen.getByText("الأبعاد")).toBeTruthy();
  });

  it("opens the detail lightbox modal when clicking inspect", async () => {
    withQuery(<AdminMediaManager />);

    await waitFor(() => {
      expect(screen.getByText("ميناء دمياط القديم")).toBeTruthy();
    });

    const inspectButtons = screen.getAllByLabelText("معاينة التفاصيل");
    fireEvent.click(inspectButtons[0]);

    expect(screen.getByText("تفاصيل الصورة")).toBeTruthy();
    expect(screen.getByDisplayValue("https://cdn.rawayie.test/media/photo-1.webp")).toBeTruthy();
  });

  it("copies image URL to clipboard when clicking copy link", async () => {
    withQuery(<AdminMediaManager />);

    await waitFor(() => {
      expect(screen.getByText("ميناء دمياط القديم")).toBeTruthy();
    });

    const copyButtons = screen.getAllByLabelText("نسخ الرابط");
    fireEvent.click(copyButtons[0]);

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      "https://cdn.rawayie.test/media/photo-1.webp",
    );
  });

  it("opens the upload studio, selects a file, and displays upload progress", async () => {
    let resolveUpload: (val: unknown) => void = () => {};
    mockUploadMedia.mockImplementation(
      (_file: File, _alt?: string, onProgress?: (p: number) => void) => {
        onProgress?.(45);
        return new Promise((resolve) => {
          resolveUpload = resolve;
        });
      },
    );

    // Mock URL.createObjectURL
    global.URL.createObjectURL = vi.fn(() => "blob:mock-preview");

    withQuery(<AdminMediaManager />);

    // Open the upload studio via hero button
    const openUploadButton = screen.getByText("رفع صورة جديدة");
    fireEvent.click(openUploadButton);

    expect(screen.getByText("اسحب الصورة وأفلتها هنا")).toBeTruthy();

    const file = new File(["dummy content"], "photo.png", { type: "image/png" });
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    Object.defineProperty(fileInput, "files", {
      value: [file],
      configurable: true,
    });
    fireEvent.change(fileInput);

    expect(screen.getByText(/photo\.png/)).toBeTruthy();

    // The hero button says "إلغاء الرفع", so use exact name match for submit button
    const submitButton = screen.getByRole("button", { name: /^رفع$/ });
    fireEvent.click(submitButton);

    // Progress bar should be visible with percentage
    await waitFor(() => {
      const pb = screen.getByRole("progressbar");
      expect(pb).toBeTruthy();
      expect(Number(pb.getAttribute("aria-valuenow"))).toBeGreaterThanOrEqual(5);
    });

    // Resolve upload
    resolveUpload({
      id: "med_new",
      url: "https://cdn.rawayie.test/media/new.webp",
      mimetype: "image/webp",
      size: 1000,
    });

    await waitFor(() => {
      expect(mockUploadMedia).toHaveBeenCalled();
    });
  });
});

