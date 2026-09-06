import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  ALLOWED_MEDIA_TYPES,
  MAX_MEDIA_SIZE_BYTES,
  getMedia,
  uploadMedia,
  validateMediaFile,
} from "@/lib/api/media";
import { MediaFileValidationError } from "@/lib/api/errors";

function makeFile(name: string, type: string, bytes: number): File {
  return new File([new Blob([new Uint8Array(bytes)])], name, { type });
}

describe("validateMediaFile (§24)", () => {
  it("accepts a 2MB PNG", () => {
    const file = makeFile("photo.png", "image/png", 2 * 1024 * 1024);
    expect(validateMediaFile(file)).toBeNull();
  });

  it("accepts a 5MB WebP at the exact limit", () => {
    const file = makeFile("cover.webp", "image/webp", MAX_MEDIA_SIZE_BYTES);
    expect(validateMediaFile(file)).toBeNull();
  });

  it("rejects a .gif as unsupported", () => {
    const file = makeFile("anim.gif", "image/gif", 1024);
    expect(validateMediaFile(file)).toBe("unsupportedType");
  });

  it("rejects an unknown mimetype", () => {
    const file = makeFile("evil.exe", "application/x-msdownload", 1024);
    expect(validateMediaFile(file)).toBe("unsupportedType");
  });

  it("rejects a 6MB PNG as too large", () => {
    const file = makeFile("huge.png", "image/png", 6 * 1024 * 1024);
    expect(validateMediaFile(file)).toBe("tooLarge");
  });

  it("rejects any size over the exported limit", () => {
    const file = makeFile("jpg.jpg", "image/jpeg", MAX_MEDIA_SIZE_BYTES + 1);
    expect(validateMediaFile(file)).toBe("tooLarge");
  });
});

describe("uploadMedia pre-validation (§39.12)", () => {
  it("throws MediaFileValidationError for an unsupported type without fetching", () => {
    const file = makeFile("anim.gif", "image/gif", 1024);
    expect(() => uploadMedia(file)).toThrowError(MediaFileValidationError);
    expect(() => uploadMedia(file)).toThrowError(/image/i);
  });

  it("throws MediaFileValidationError for an oversized file without fetching", () => {
    const file = makeFile("huge.jpg", "image/jpeg", 6 * 1024 * 1024);
    try {
      uploadMedia(file);
      throw new Error("expected uploadMedia to throw");
    } catch (error) {
      expect(error).toBeInstanceOf(MediaFileValidationError);
      if (error instanceof MediaFileValidationError) {
        expect(error.code).toBe("tooLarge");
      }
    }
  });

  it("still refuses the empty/missing file case", () => {
    expect(() => uploadMedia(null as unknown as File)).toThrowError(
      "uploadMedia requires a non-empty file",
    );
  });

  it("exports the documented allow-list and 5MB limit", () => {
    expect(ALLOWED_MEDIA_TYPES).toEqual([
      "image/jpeg",
      "image/png",
      "image/webp",
    ]);
    expect(MAX_MEDIA_SIZE_BYTES).toBe(5 * 1024 * 1024);
  });
});

describe("getMedia pagination coercion (§39.13)", () => {
  beforeEach(() => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        data: { data: [], meta: { page: 1, limit: 20, total: 0, totalPages: 0 } },
        timestamp: "now",
      }),
      clone: function () {
        return this;
      },
    }) as unknown as typeof fetch;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("never forwards invalid pagination params to the backend", async () => {
    await getMedia({ page: -1, limit: NaN as unknown as number });

    const [url] = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(url).toContain("page=1");
    expect(url).toContain("limit=20");
  });

  it("coerces a non-integer / empty page to the default", async () => {
    await getMedia({ page: -0.5, limit: 0 });

    const [url] = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(url).toContain("page=1");
    expect(url).toContain("limit=20");
  });
});