import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createPlaceCategory,
  deletePlaceCategory,
  getAdminPlaceCategories,
  getPlaceCategories,
  getPlaceCategoryBySlug,
  updatePlaceCategory,
} from "./place-categories";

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

const mockCategory = {
  id: "cmfx0cat0001",
  slug: "tourism",
  icon: "landmark",
  color: "#0284C7",
  parentId: null,
  order: 1,
  name: "معالم وسياحة",
  description: "أهم المعالم",
  isFallbackLocale: false,
  placeCount: 2,
};

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      jsonResponse(
        envelope({
          data: [mockCategory],
          meta: { total: 1, page: 1, limit: 50, totalPages: 1 },
        }),
      ),
    ),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("place-categories api client", () => {
  it("getPlaceCategories normalizes the list of categories", async () => {
    const result = await getPlaceCategories({ locale: "AR" });
    expect(result.items).toHaveLength(1);
    expect(result.items[0].slug).toBe("tourism");
    expect(result.items[0].placeCount).toBe(2);
    expect(result.total).toBe(1);
  });

  it("getPlaceCategoryBySlug calls detail endpoint", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse(envelope(mockCategory))),
    );

    const result = await getPlaceCategoryBySlug("tourism", "AR");
    expect(result.slug).toBe("tourism");
    expect(result.name).toBe("معالم وسياحة");
  });

  it("createPlaceCategory sends POST request", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url, init) => {
        expect(init?.method).toBe("POST");
        return jsonResponse(envelope(mockCategory));
      }),
    );

    const result = await createPlaceCategory({
      icon: "landmark",
      translations: [{ locale: "AR", name: "معالم" }],
    });
    expect(result).toBeDefined();
  });

  it("updatePlaceCategory sends PATCH request", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url, init) => {
        expect(init?.method).toBe("PATCH");
        return jsonResponse(envelope(mockCategory));
      }),
    );

    const result = await updatePlaceCategory("cmfx0cat0001", {
      icon: "landmark-updated",
    });
    expect(result).toBeDefined();
  });

  it("deletePlaceCategory sends DELETE request", async () => {
    let capturedMethod = "";
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url, init) => {
        capturedMethod = init?.method ?? "";
        return new Response(null, { status: 204 });
      }),
    );

    await deletePlaceCategory("cmfx0cat0001");
    expect(capturedMethod).toBe("DELETE");
  });
});
