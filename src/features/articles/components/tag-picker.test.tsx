import { useState } from "react";
import { describe, expect, it, vi, beforeEach, beforeAll } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { TagPicker } from "./tag-picker";
import type { TagView } from "@/types/api/tag";

vi.mock("next-intl", () => ({
  useLocale: () => "ar",
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      tags: "الوسوم",
      tagsPlaceholder: "ابحث أو أنشئ وسمًا...",
      maxTagsReached: "الحد الأقصى 10 وسوم",
    };
    return map[key] ?? key;
  },
}));

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

const mockCreateTag = vi.fn();
const mockGetTags = vi.fn();

vi.mock("@/lib/api/tags", () => ({
  createTag: (...args: unknown[]) => mockCreateTag(...args),
  getTags: (...args: unknown[]) => mockGetTags(...args),
}));

import { toast } from "sonner";

const toastError = toast.error as ReturnType<typeof vi.fn>;

// Radix Popover + cmdk both rely on browser APIs jsdom lacks.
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

const tag = (id: string, name: string): TagView => ({
  id,
  slug: id.slice(3),
  name,
  isFallbackLocale: false,
});

const tag1011 = [tag("c_010", "عشرة"), tag("c_011", "أحد عشر")];

function createClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

function Harness({ initial = [] }: { initial?: TagView[] }) {
  const [tags, setTags] = useState<TagView[]>(initial);
  return <TagPicker selectedTags={tags} onChange={setTags} />;
}

function renderPicker(initial: TagView[] = [], client = createClient()) {
  return render(
    <QueryClientProvider client={client}>
      <Harness initial={initial} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockGetTags.mockResolvedValue({ items: [] });
});

describe("TagPicker", () => {
  it("shows a '+ create' row for a query with no matches; creating adds the tag and clears the search", async () => {
    const client = createClient();
    const invalidate = vi.spyOn(client, "invalidateQueries").mockResolvedValue();

    renderPicker([], client);

    fireEvent.click(screen.getByRole("button", { name: /الوسوم/ }));
    const input = screen.getByPlaceholderText("ابحث أو أنشئ وسمًا...");
    fireEvent.change(input, { target: { value: "zz" } });

    await waitFor(() => {
      expect(screen.getByText('+ "zz"')).toBeTruthy();
    });

    mockCreateTag.mockResolvedValue({
      id: "c_new",
      slug: "new-tag",
      translations: [
        { locale: "AR", name: "zz" },
        { locale: "EN", name: "zz-en" },
      ],
      isComplete: false,
    });

    fireEvent.click(screen.getByText('+ "zz"'));

    // Bilingual Dialog opens
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "createTagAction" })).toBeTruthy();
    });

    const enInput = screen.getByLabelText(/nameEn/);
    fireEvent.change(enInput, { target: { value: "zz-en" } });

    fireEvent.click(screen.getByRole("button", { name: "createTagAction" }));

    await waitFor(() => {
      expect(mockCreateTag).toHaveBeenCalledWith({
        translations: [
          { locale: "AR", name: "zz" },
          { locale: "EN", name: "zz-en" },
        ],
      });
      expect(screen.getByText("zz")).toBeTruthy();
    });

    expect(invalidate).toHaveBeenCalled();
  });

  it("selecting an existing tag toggles it into the selected list", async () => {
    mockGetTags.mockResolvedValue({ items: [tag("c_001", "شواطئ")] });

    renderPicker();

    fireEvent.click(screen.getByRole("button", { name: /الوسوم/ }));
    await waitFor(() => {
      expect(screen.getByText("شواطئ")).toBeTruthy();
    });

    fireEvent.click(screen.getByText("شواطئ"));
    await waitFor(() => {
      expect(
        screen.getAllByRole("button", { name: /Remove شواطئ/ }),
      ).toHaveLength(1);
    });
  });

  it("blocks an 11th tag with the maxTagsReached toast instead of adding it", async () => {
    const initial = Array.from(
      { length: 9 },
      (_, i) => tag(`c_00${i + 1}`, `وسم ${i + 1}`),
    );
    mockGetTags.mockResolvedValue({ items: tag1011 });

    renderPicker(initial);

    fireEvent.click(screen.getByRole("button", { name: /الوسوم/ }));
    await waitFor(() => expect(screen.getByText("عشرة")).toBeTruthy());

    fireEvent.click(screen.getByText("عشرة"));
    await waitFor(() => {
      expect(
        (screen.getByRole("button", { name: /الوسوم/ }) as HTMLButtonElement)
          .disabled,
      ).toBe(true);
    });

    fireEvent.click(screen.getByText("أحد عشر"));

    expect(toastError).toHaveBeenCalledTimes(1);
    expect(toastError).toHaveBeenCalledWith("الحد الأقصى 10 وسوم");
    expect(
      screen.getAllByRole("button", { name: /Remove وسم \d+/ }),
    ).toHaveLength(9);
    expect(
      screen.getAllByRole("button", { name: /Remove عشرة/ }),
    ).toHaveLength(1);
    expect(
      screen.queryAllByRole("button", { name: /Remove أحد عشر/ }),
    ).toHaveLength(0);
  });
});