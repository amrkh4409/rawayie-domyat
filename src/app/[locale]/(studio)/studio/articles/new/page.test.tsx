import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => "ar",
}));

vi.mock("@/providers/session-provider", () => ({
  useSession: () => ({ user: { id: "u1", role: "AUTHOR" }, isLoading: false }),
}));

vi.mock("@/lib/api/categories", () => ({
  getCategories: () => Promise.resolve({ items: [] }),
}));

vi.mock("@/lib/api/tags", () => ({
  getTags: () => Promise.resolve({ items: [] }),
}));

const mockCreateArticle = vi.hoisted(() => vi.fn());
const mockReplace = vi.hoisted(() => vi.fn());

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
  Link: ({ children, href, className }: { children: React.ReactNode; href: string; className?: string }) => (
    <a href={href} className={className}>{children}</a>
  ),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/lib/api/articles", () => ({
  createArticle: (body: unknown) => mockCreateArticle(body),
}));

import { toast } from "sonner";
import NewArticlePage from "@/app/[locale]/(studio)/studio/articles/new/page";

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <NewArticlePage />
    </QueryClientProvider>,
  );
}

const toastError = toast.error as ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("NewArticlePage", () => {
  it("renders the naming form with an enabled submit button", () => {
    renderPage();
    expect(document.getElementById("ar-title")).toBeTruthy();
    const button = screen.getByRole("button", { name: "submit" });
    expect((button as HTMLButtonElement).disabled).toBe(false);
  });

  it("creates a blank-AR-content DRAFT with the typed title and replaces to its edit page", async () => {
    mockCreateArticle.mockResolvedValue({ id: "a1", status: "DRAFT" });
    renderPage();

    fireEvent.change(
      document.getElementById("ar-title") as HTMLInputElement,
      { target: { value: "منارة دمياط" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "submit" }));

    await vi.waitFor(() => {
      expect(mockCreateArticle).toHaveBeenCalledWith({
        translations: [{ locale: "AR", title: "منارة دمياط", content: " " }],
      });
    });
    await vi.waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/studio/articles/a1/edit");
    });
  });

  it("trims surrounding whitespace and skips submit on a blank title", async () => {
    renderPage();
    fireEvent.change(
      document.getElementById("ar-title") as HTMLInputElement,
      { target: { value: "   " } },
    );
    fireEvent.click(screen.getByRole("button", { name: "submit" }));
    expect(mockCreateArticle).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("surfaces backend errors as a toast and does not navigate", async () => {
    const error = new Error("translations.0.title must be longer than or equal to 1 characters");
    mockCreateArticle.mockRejectedValue(error);
    renderPage();

    fireEvent.change(
      document.getElementById("ar-title") as HTMLInputElement,
      { target: { value: "عنوان جيد" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "submit" }));

    await vi.waitFor(() => {
      expect(toastError).toHaveBeenCalledWith(error.message);
    });
    expect(mockReplace).not.toHaveBeenCalled();
  });
});