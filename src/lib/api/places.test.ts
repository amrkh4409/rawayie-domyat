import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createPlace,
  deletePlace,
  getPlaceBySlug,
  getPlaces,
  reorderPlaceMedia,
  updatePlace,
} from "./places";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const envelope = <T>(data: T) => ({
  success: true,
  data,
  timestamp: "2026-01-01T00:00:00Z",
});

const mockPlace = {
  id: "cmfx0plc0001",
  slug: "ras-el-bar-lighthouse",
  status: "PUBLISHED",
  latitude: 31.5152,
  longitude: 31.8364,
  phone: "0572520000",
  email: null,
  website: null,
  facebook: null,
  instagram: null,
  googleMapsUrl: null,
  openingHours: null,
  isFeatured: true,
  isVerified: true,
  viewCount: 10,
  coverImageUrl: null,
  category: {
    id: "cmfx0cat0001",
    slug: "tourism",
    icon: "landmark",
    color: "#0284C7",
    name: "معالم وسياحة",
  },
  name: "منارة رأس البر",
  shortDescription: "نقطة التقاء النيل بالبحر",
  address: "اللسان، رأس البر",
  isFallbackLocale: false,
  mediaCount: { images: 2, videos: 1 },
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      jsonResponse(
        envelope({
          data: [mockPlace],
          meta: { total: 1, page: 1, limit: 20, totalPages: 1 },
        }),
      ),
    ),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("places api client", () => {
  it("getPlaces queries /places and normalizes the list", async () => {
    const result = await getPlaces({ categoryId: "tourism", locale: "AR" });
    expect(result.items).toHaveLength(1);
    expect(result.items[0].slug).toBe("ras-el-bar-lighthouse");
    expect(result.items[0].mediaCount).toEqual({ images: 2, videos: 1 });
    expect(result.total).toBe(1);
  });

  it("getPlaceBySlug fetches single place detail", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse(
          envelope({
            ...mockPlace,
            description: "وصف كامل للمنارة",
            extraInfo: null,
            media: [
              {
                id: "med-1",
                type: "IMAGE",
                provider: "EXTERNAL",
                url: "https://example.com/img.jpg",
                thumbnailUrl: null,
                title: "منظر",
                caption: null,
                sortOrder: 0,
                metadata: null,
              },
            ],
          }),
        ),
      ),
    );

    const result = await getPlaceBySlug("ras-el-bar-lighthouse", "AR");
    expect(result.slug).toBe("ras-el-bar-lighthouse");
    expect(result.media).toHaveLength(1);
    expect(result.description).toBe("وصف كامل للمنارة");
  });

  it("createPlace sends POST /places", async () => {
    let capturedMethod = "";
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url, init) => {
        capturedMethod = init?.method ?? "";
        return jsonResponse(envelope(mockPlace));
      }),
    );

    await createPlace({
      latitude: 31.5152,
      longitude: 31.8364,
      categoryId: "cmfx0cat0001",
      translations: [{ locale: "AR", name: "منارة رأس البر" }],
    });

    expect(capturedMethod).toBe("POST");
  });

  it("updatePlace sends PATCH /places/:id", async () => {
    let capturedUrl = "";
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url) => {
        capturedUrl = String(url);
        return jsonResponse(envelope(mockPlace));
      }),
    );

    await updatePlace("cmfx0plc0001", { isFeatured: true });
    expect(capturedUrl).toContain("/places/cmfx0plc0001");
  });

  it("deletePlace sends DELETE /places/:id", async () => {
    let capturedMethod = "";
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url, init) => {
        capturedMethod = init?.method ?? "";
        return new Response(null, { status: 204 });
      }),
    );

    await deletePlace("cmfx0plc0001");
    expect(capturedMethod).toBe("DELETE");
  });

  it("reorderPlaceMedia sends PATCH /places/:id/media/reorder", async () => {
    let capturedBody = "";
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url, init) => {
        capturedBody = String(init?.body);
        return jsonResponse(envelope({ success: true }));
      }),
    );

    await reorderPlaceMedia("cmfx0plc0001", ["med-2", "med-1"]);
    expect(capturedBody).toContain('"mediaIds":["med-2","med-1"]');
  });
});
