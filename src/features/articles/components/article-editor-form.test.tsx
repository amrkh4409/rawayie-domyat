import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ArticleEditorForm } from "./article-editor-form";
import type { ArticleAdminView } from "@/types/api/article";
import type { CategoryView } from "@/types/api/category";
import type { TagView } from "@/types/api/tag";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock("@/providers/session-provider", () => ({
  useSession: () => ({ user: { id: "u1", role: "AUTHOR" }, isLoading: false }),
}));

const mockReplace = vi.hoisted(() => vi.fn());
const mockRefresh = vi.hoisted(() => vi.fn());

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({
    replace: (...args: unknown[]) => mockReplace(...args),
    refresh: () => mockRefresh(),
  }),
  Link: ({ children, href, className }: { children: React.ReactNode; href: string; className?: string }) => (
    <a href={href} className={className}>{children}</a>
  ),
}));

const mockUpdateArticle = vi.hoisted(() => vi.fn());
const mockSubmitArticle = vi.hoisted(() => vi.fn());

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/lib/api/articles", () => ({
  updateArticle: (...args: unknown[]) => mockUpdateArticle(...args),
  submitArticle: (id: string) => mockSubmitArticle(id),
}));

vi.mock("./category-picker", () => ({
  CategoryPicker: ({ value }: { value?: string }) => (
    <div data-testid="cat-picker">{value ?? "none"}</div>
  ),
}));

vi.mock("./tag-picker", () => ({
  TagPicker: () => <div data-testid="tag-picker" />,
}));

vi.mock("@/features/media/components/cover-image-picker", () => ({
  CoverImagePicker: () => <div data-testid="cover-picker" />,
}));

import { toast } from "sonner";

const toastSuccess = toast.success as ReturnType<typeof vi.fn>;

const CATEGORIES: CategoryView[] = [
  { id: "cat1", slug: "news", parentId: null, order: 1, name: "أخبار", description: "", isFallbackLocale: false },
];

const INITIAL_TAGS: TagView[] = [
  { id: "tg1", slug: "damietta", name: "دمياط", isFallbackLocale: false },
];

const ARTICLE: ArticleAdminView = {
  id: "a1",
  slug: "test-article",
  status: "DRAFT",
  authorId: "u1",
  categoryId: null,
  coverImageId: null,
  translations: [
    { locale: "AR", title: "عنوان عربي", excerpt: "مقتطف", content: "محتوى عربي", readingTimeMinutes: null },
    { locale: "EN", title: "English Title", excerpt: "", content: "English body", readingTimeMinutes: null },
  ],
  tagIds: ["tg1"],
  isComplete: false,
  publishedAt: null,
  scheduledAt: null,
  isFeatured: false,
};

function renderForm(article = ARTICLE) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <ArticleEditorForm
        article={article}
        categories={CATEGORIES}
        initialTags={INITIAL_TAGS}
      />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  mockUpdateArticle.mockResolvedValue({ id: "a1", status: "DRAFT" });
  mockSubmitArticle.mockResolvedValue({ id: "a1", status: "PENDING_REVIEW" });
  Object.defineProperty(window, "confirm", {
    value: vi.fn(() => true),
    configurable: true,
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("ArticleEditorForm", () => {
  it("renders the full write surface", () => {
    renderForm();

    expect(screen.getByText("canSubmit")).toBeTruthy();
    expect(screen.getByRole("tab", { name: "englishTab" })).toBeTruthy();
    expect(screen.getByTestId("cat-picker")).toBeTruthy();
    expect(screen.getByTestId("tag-picker")).toBeTruthy();
    expect(screen.getByTestId("cover-picker")).toBeTruthy();
    expect(screen.getByRole("button", { name: "save" })).toBeTruthy();
  });

  it("editing the AR title does not clear the EN content on save", async () => {
    renderForm();

    const arTitle = screen.getByLabelText("title");
    fireEvent.change(arTitle, { target: { value: "عنوان عربي معدل" } });

    act(() => void screen.getByRole("button", { name: "save" }).click());
    await act(async () => {});

    expect(mockUpdateArticle).toHaveBeenCalledTimes(1);
    const body = mockUpdateArticle.mock.calls[0][1] as ArticleDraftBody;

    expect(body.translations).toHaveLength(2);
    expect(body.translations.find((t) => t.locale === "AR")?.title).toBe(
      "عنوان عربي معدل",
    );
    // the EN translation must be intact — field-array indices stayed stable
    expect(body.translations.find((t) => t.locale === "EN")?.content).toBe(
      "English body",
    );
    expect(body.translations.find((t) => t.locale === "EN")?.title).toBe(
      "English Title",
    );
    expect(toastSuccess).toHaveBeenCalledWith("saved");
  });

  it("shows the missing-translation warning when EN title is empty but still saves the DRAFT", async () => {
    renderForm();

    fireEvent.mouseDown(screen.getByRole("tab", { name: "englishTab" }), {
      button: 0,
    });
    const enTitle = screen.getByLabelText("title");
    expect((enTitle as HTMLInputElement).value).toBe("English Title");
    fireEvent.change(enTitle, { target: { value: "" } });

    expect(screen.getByText("missingTranslation")).toBeTruthy();

    act(() => void screen.getByRole("button", { name: "save" }).click());
    await act(async () => {});

    // client must NOT over-block beyond the warning — the save still fires
    expect(mockUpdateArticle).toHaveBeenCalledTimes(1);
    const body = mockUpdateArticle.mock.calls[0][1] as ArticleDraftBody;
    expect(body.translations.find((t) => t.locale === "EN")?.title).toBe("");
  });

  it("autosaves the latest payload ~25s after the last edit", async () => {
    renderForm();

    const arTitle = screen.getByLabelText("title");
    fireEvent.change(arTitle, { target: { value: "مسودة تلقائية" } });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(25_000);
    });

    expect(mockUpdateArticle).toHaveBeenCalledTimes(1);
    const body = mockUpdateArticle.mock.calls[0][1] as ArticleDraftBody;
    expect(body.translations.find((t) => t.locale === "AR")?.title).toBe(
      "مسودة تلقائية",
    );
    expect(body.translations.find((t) => t.locale === "EN")?.content).toBe(
      "English body",
    );
    expect(body.tagIds).toEqual(["tg1"]);
  });

  it("flags missing EN translation on mount when the article has none", () => {
    renderForm({
      ...ARTICLE,
      translations: [
        {
          locale: "AR",
          title: "عنوان عربي",
          excerpt: null,
          content: "محتوى عربي",
          readingTimeMinutes: null,
        },
      ],
    });

    expect(screen.getByText("missingTranslation")).toBeTruthy();
  });
});

type ArticleDraftBody = {
  translations: { locale: "AR" | "EN"; title: string; content: string }[];
  tagIds: string[];
};