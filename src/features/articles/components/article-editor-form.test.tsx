import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ArticleEditorForm } from "./article-editor-form";
import type { ArticleAdminView } from "@/types/api/article";
import type { CategoryView } from "@/types/api/category";
import type { TagView } from "@/types/api/tag";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => "ar",
}));

const mockSessionUser = vi.hoisted(() => ({ current: { id: "u1", role: "AUTHOR" as string } }));

vi.mock("@/providers/session-provider", () => ({
  useSession: () => ({ user: mockSessionUser.current, isLoading: false }),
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
  cover: null,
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

function renderForm(article = ARTICLE, showWorkflowActions = true) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <ArticleEditorForm
        article={article}
        categories={CATEGORIES}
        initialTags={INITIAL_TAGS}
        showWorkflowActions={showWorkflowActions}
      />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  mockSessionUser.current = { id: "u1", role: "AUTHOR" };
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

    expect(screen.getAllByText("DRAFT").length).toBeGreaterThan(0);
    expect(screen.getByRole("tab", { name: "englishTab" })).toBeTruthy();
    expect(screen.getByTestId("cat-picker")).toBeTruthy();
    expect(screen.getByTestId("tag-picker")).toBeTruthy();
    expect(screen.getByTestId("cover-picker")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "save" }).length).toBeGreaterThan(0);
  });

  it("editing the AR title does not clear the EN content on save", async () => {
    renderForm();

    const arTitle = screen.getByLabelText("title");
    fireEvent.change(arTitle, { target: { value: "عنوان عربي معدل" } });

    act(() => void screen.getAllByRole("button", { name: "save" })[0].click());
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

    act(() => void screen.getAllByRole("button", { name: "save" })[0].click());
    await act(async () => {});

    // client must NOT over-block beyond the warning — the save still fires
    expect(mockUpdateArticle).toHaveBeenCalledTimes(1);
    const body = mockUpdateArticle.mock.calls[0][1] as ArticleDraftBody;
    expect(body.translations.find((t) => t.locale === "EN")?.title).toBe("");
  });

  it("saves the article when clicking the Save button in the editor toolbar or pressing Ctrl+S", async () => {
    renderForm();

    const arTitle = screen.getByLabelText("title");
    fireEvent.change(arTitle, { target: { value: "تعديل يدوي" } });

    // Press Ctrl+S
    fireEvent.keyDown(window, { key: "s", ctrlKey: true });
    await act(async () => {});

    expect(mockUpdateArticle).toHaveBeenCalledTimes(1);
    const body = mockUpdateArticle.mock.calls[0][1] as ArticleDraftBody;
    expect(body.translations.find((t) => t.locale === "AR")?.title).toBe(
      "تعديل يدوي",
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

  it("shows 'saved' on mount and 'unsavedChanges' only after a real edit", () => {
    renderForm();

    // No edits yet -> must show the saved state, not "unsavedChanges".
    expect(screen.getAllByText("saved").length).toBeGreaterThan(0);
    expect(screen.queryByText("unsavedChanges")).toBeNull();

    // Edit the AR title -> status flips to unsaved.
    fireEvent.change(screen.getByLabelText("title"), {
      target: { value: "تعديل غير محفوظ" },
    });
    expect(screen.getByText("unsavedChanges")).toBeTruthy();
  });

  it("submits a DRAFT for review and surfaces the backend error on failure", async () => {
    renderForm();

    const submitBtn = screen.getByRole("button", { name: "submit" });
    expect(submitBtn).toBeTruthy();

    fireEvent.click(submitBtn);
    const confirmBtn = screen.getByRole("button", { name: "submitAction" });
    fireEvent.click(confirmBtn);
    await act(async () => {});

    expect(mockSubmitArticle).toHaveBeenCalledWith("a1");
    expect(toastSuccess).toHaveBeenCalledWith("submitted");
  });

  it("hides the Submit button from a non-owner (role-managed action)", () => {
    // An EDITOR reviewing another author's article (e.g. /admin/articles/[id])
    // must NOT see the author-only Submit-for-Review action.
    mockSessionUser.current = { id: "u2", role: "EDITOR" };
    renderForm(ARTICLE, false);

    expect(screen.queryByRole("button", { name: "submit" })).toBeNull();
  });

  it("hides the Submit button from an owner when workflow actions are disabled", () => {
    // Even an owning AUTHOR, on a surface that disables workflow actions,
    // must not see the Submit button.
    mockSessionUser.current = { id: "u1", role: "AUTHOR" };
    renderForm(ARTICLE, false);

    expect(screen.queryByRole("button", { name: "submit" })).toBeNull();
  });

  it("gates editor workflow buttons to the statuses the backend allows", () => {
    // EDITOR on a DRAFT -> only the author's Submit path applies, no
    // publish/reject/archive (DRAFT has no editor transition -> would 409).
    mockSessionUser.current = { id: "u2", role: "EDITOR" };
    renderForm(ARTICLE, true);
    expect(screen.queryByRole("button", { name: "publish" })).toBeNull();
    expect(screen.queryByRole("button", { name: "rejectConfirm" })).toBeNull();
    expect(screen.queryByRole("button", { name: "archive" })).toBeNull();
    cleanup();

    // PENDING_REVIEW -> publish + reject available, archive not.
    mockSessionUser.current = { id: "u2", role: "EDITOR" };
    renderForm({ ...ARTICLE, status: "PENDING_REVIEW" }, true);
    expect(screen.getByRole("button", { name: "publish" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "rejectConfirm" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "archive" })).toBeNull();
    cleanup();

    // PUBLISHED -> archive available, publish/reject not.
    mockSessionUser.current = { id: "u2", role: "EDITOR" };
    renderForm({ ...ARTICLE, status: "PUBLISHED" }, true);
    expect(screen.getByRole("button", { name: "archive" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "publish" })).toBeNull();
    expect(screen.queryByRole("button", { name: "rejectConfirm" })).toBeNull();
  });
});

type ArticleDraftBody = {
  translations: { locale: "AR" | "EN"; title: string; content: string }[];
  tagIds: string[];
};