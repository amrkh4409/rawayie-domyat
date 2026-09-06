import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { CoverImagePicker } from "./cover-image-picker";
import { MediaUploader } from "./media-uploader";

function withQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      uploadImage: "رفع صورة",
      saving: "جارٍ الحفظ...",
      unsupportedType: "الملفات المسموحة: JPEG أو PNG أو WebP فقط",
      tooLarge: "حجم الملف أكبر من 5 ميجابايت",
      uploadFailed: "فشل رفع الملف. حاول مرة أخرى.",
      coverImage: "صورة الغلاف",
    };
    return map[key] ?? key;
  },
}));

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

vi.mock("next/image", () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => (
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img {...props} />
  ),
}));

const { mockUploadMedia } = vi.hoisted(() => ({ mockUploadMedia: vi.fn() }));
const { mockGetMediaById } = vi.hoisted(() => ({ mockGetMediaById: vi.fn() }));
vi.mock("@/lib/api/media", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@/lib/api/media")>();
  return { ...mod, uploadMedia: mockUploadMedia, getMediaById: mockGetMediaById };
});

import { toast } from "sonner";

const toastError = toast.error as ReturnType<typeof vi.fn>;

const VALID_PNG = new File([new Blob(["fake-png"])], "cover.png", {
  type: "image/png",
});

beforeEach(() => {
  vi.clearAllMocks();
  mockUploadMedia.mockResolvedValue({
    id: "m_cover_1",
    url: "https://cdn.rawayie.test/covers/cover-1.webp",
    mimetype: "image/webp",
    size: 2048,
    width: 1200,
    height: 675,
    uploadedByName: "Samir",
    createdAt: "",
  });
});

describe("MediaUploader", () => {
  it("uploads a valid PNG and reports the resolved media up", async () => {
    const onUploaded = vi.fn();
    withQuery(<MediaUploader onUploaded={onUploaded} />);

    // The hidden input has no label; reach it via the input selector.
    const input = document.querySelector("input[type=file]") as HTMLInputElement;
    fireEvent.change(input, { target: { files: [VALID_PNG] } });

    await waitFor(() => {
      expect(mockUploadMedia).toHaveBeenCalledTimes(1);
      expect(mockUploadMedia).toHaveBeenCalledWith(VALID_PNG);
      expect(onUploaded).toHaveBeenCalledWith({
        id: "m_cover_1",
        url: "https://cdn.rawayie.test/covers/cover-1.webp",
        mimetype: "image/webp",
        size: 2048,
        width: 1200,
        height: 675,
        uploadedByName: "Samir",
        createdAt: "",
      });
    });
  });

  it("rejects a GIF client-side with a toast and never uploads", async () => {
    const onUploaded = vi.fn();
    withQuery(<MediaUploader onUploaded={onUploaded} />);

    const input = document.querySelector("input[type=file]") as HTMLInputElement;
    fireEvent.change(input, {
      target: { files: [new File([new Blob(["gif"])], "anim.gif", { type: "image/gif" })] },
    });

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith("الملفات المسموحة: JPEG أو PNG أو WebP فقط");
    });
    expect(mockUploadMedia).not.toHaveBeenCalled();
    expect(onUploaded).not.toHaveBeenCalled();
  });

  it("shows real uploadFailed copy (not a stray key) when upload rejects", async () => {
    mockUploadMedia.mockRejectedValue(new Error("network down"));
    withQuery(<MediaUploader onUploaded={() => {}} />);

    const input = document.querySelector("input[type=file]") as HTMLInputElement;
    fireEvent.change(input, { target: { files: [VALID_PNG] } });

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith("فشل رفع الملف. حاول مرة أخرى.");
    });
    expect(toastError).not.toHaveBeenCalledWith("uploadFailed");
  });

  it("rejects an oversized PNG with a toast and never uploads", async () => {
    withQuery(<MediaUploader onUploaded={() => {}} />);

    const big = new File(
      [new Blob([new ArrayBuffer(6 * 1024 * 1024)])],
      "big.png",
      { type: "image/png" },
    );
    const input = document.querySelector("input[type=file]") as HTMLInputElement;
    fireEvent.change(input, { target: { files: [big] } });

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith("حجم الملف أكبر من 5 ميجابايت");
    });
    expect(mockUploadMedia).not.toHaveBeenCalled();
  });
});

describe("CoverImagePicker", () => {
  it("previews the uploaded image and reports id + url", async () => {
    const onChange = vi.fn();
    withQuery(<CoverImagePicker onChange={onChange} />);

    const input = document.querySelector("input[type=file]") as HTMLInputElement;
    fireEvent.change(input, { target: { files: [VALID_PNG] } });

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith(
        "m_cover_1",
        "https://cdn.rawayie.test/covers/cover-1.webp",
      );
    });

const preview = document.querySelector("img");
    expect(preview).toBeTruthy();
    expect((preview as HTMLImageElement).src).toContain(
      "https://cdn.rawayie.test/covers/cover-1.webp",
    );
  });

  it("shows the existing cover preview when editing an article with one", async () => {
    mockGetMediaById.mockResolvedValue({
      id: "existing_cover",
      url: "https://cdn.rawayie.test/covers/existing-cover.webp",
      mimetype: "image/webp",
      size: 4096,
      width: 1600,
      height: 900,
      uploadedByName: "Samir",
      createdAt: "",
    });

    const onChange = vi.fn();
    withQuery(<CoverImagePicker coverImageId="existing_cover" onChange={onChange} />);

    await waitFor(() => {
      expect(mockGetMediaById).toHaveBeenCalledWith("existing_cover");
      const preview = document.querySelector("img");
      expect(preview).toBeTruthy();
      expect((preview as HTMLImageElement).src).toContain(
        "https://cdn.rawayie.test/covers/existing-cover.webp",
      );
    });

    // Hydration does not re-report onChange (the form already owns the id)
    expect(onChange).not.toHaveBeenCalled();
  });
});
