import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ArticleShareDialog } from "./article-share-dialog";

// Mock next-intl hooks
vi.mock("next-intl", () => ({
  useLocale: () => "ar",
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      dialogTitle: "مشاركة المقال",
      customCaptions: "نصوص مخصصة",
      qrCode: "رمز الاستجابة السريعة",
      whatsapp: "واتساب",
      facebook: "فيسبوك",
      x: "منصة إكس",
      telegram: "تيليجرام",
      linkedin: "لينكد إن",
      instagram: "انستجرام",
      nativeShare: "مشاركة عبر الجهاز",
      copiedLinkToast: "تم نسخ الرابط",
      copiedInstagramToast: "تم نسخ كابشن إنستجرام",
      copiedWhatsAppToast: "تم نسخ رسالة واتساب",
      copiedFacebookToast: "تم نسخ منشور فيسبوك",
      scanQrHint: "امسح الرمز",
      preview: "معاينة النص:",
      copyLink: "نسخ الرابط",
      viewSnippet: "معاينة النص والهاشتاجات",
      hideSnippet: "إخفاء النص",
      viewQr: "عرض رمز QR",
      hideQr: "إخفاء رمز QR",
      copied: "تم النسخ!",
    };
    return map[key] ?? key;
  },
}));

// Mock sonner toast
vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

// Mock qrcode
vi.mock("qrcode", () => ({
  default: {
    toDataURL: vi.fn().mockResolvedValue("data:image/png;base64,mockqr"),
  },
}));

describe("ArticleShareDialog", () => {
  const sampleArticle = {
    title: "صناعة الحلويات الدمياطية",
    excerpt: "تعرف على تاريخ أشهر الحلويات في دمياط.",
    slug: "damietta-sweets",
    authorName: "فاطمة الدمياطي",
    categoryName: "تراث ومأكولات",
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders when open and displays direct app share links", () => {
    render(
      <ArticleShareDialog
        open={true}
        onOpenChange={vi.fn()}
        article={sampleArticle}
      />
    );

    expect(screen.getByText("مشاركة المقال")).toBeDefined();
    expect(screen.getByText("صناعة الحلويات الدمياطية")).toBeDefined();

    // Check direct apps
    expect(screen.getByText("واتساب")).toBeDefined();
    expect(screen.getByText("فيسبوك")).toBeDefined();
    expect(screen.getByText("منصة إكس")).toBeDefined();
    expect(screen.getByText("تيليجرام")).toBeDefined();
    expect(screen.getByText("لينكد إن")).toBeDefined();
  });

  it("toggles custom snippet view and displays formatted text", () => {
    render(
      <ArticleShareDialog
        open={true}
        onOpenChange={vi.fn()}
        article={sampleArticle}
      />
    );

    const toggleSnippetBtn = screen.getByText("معاينة النص والهاشتاجات");
    fireEvent.click(toggleSnippetBtn);

    // Verify preview snippet contains article title and custom captions header
    expect(screen.getAllByText(/صناعة الحلويات الدمياطية/).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("نصوص مخصصة")).toBeDefined();
  });
});

