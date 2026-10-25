import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MapPlaceEditorPanel } from "@/features/map/components/map-place-editor-panel";
import type { PlaceCategoryView } from "@/types/api/place-category";

const messagesDir = join(process.cwd(), "src", "messages");

function loadMessages(locale: "ar" | "en"): Record<string, any> {
  return JSON.parse(
    readFileSync(join(messagesDir, `${locale}.json`), "utf8"),
  );
}

const mockCategories: PlaceCategoryView[] = [
  {
    id: "c1",
    name: "معالم سياحية",
    description: null,
    slug: "landmarks",
    icon: "landmark",
    color: "#2563eb",
    parentId: null,
    order: 1,
    isFallbackLocale: false,
    placeCount: 5,
  },
];

describe("Place Editor Bilingual Translations Parity (AR & EN)", () => {
  const ar = loadMessages("ar");
  const en = loadMessages("en");

  const expectedStudioPlaceKeys = [
    "newPlace",
    "editPlace",
    "studioBadge",
    "pointLocationOnMap",
    "changeLocation",
    "latLabel",
    "lngLabel",
    "verifiedHint",
    "arabicTab",
    "englishTab",
    "namePlaceholderAr",
    "addressPlaceholderAr",
    "shortDescPlaceholderAr",
    "descPlaceholderAr",
    "namePlaceholderEn",
    "addressPlaceholderEn",
    "shortDescPlaceholderEn",
    "descPlaceholderEn",
    "uploadMediaTitle",
    "mediaFileLimits",
    "chooseImage",
    "uploading",
    "orExternalUrl",
    "externalUrlPlaceholder",
    "attachedMedia",
    "mediaItem",
    "noMediaYet",
    "mediaHint",
    "mediaTitlePlaceholder",
    "arabicNameRequired",
    "categoryRequired",
    "saveFailed",
    "uploadFailed",
    "add",
    "remaining",
    "editPrefix",
    "stepBasic",
    "stepContent",
    "stepContact",
    "stepMedia",
    "prevStep",
    "nextStep",
    "save",
    "saving",
    "completeness",
    "cancel",
    "confirmDelete",
    "backToPlaces",
  ];

  const expectedMapKeys = [
    "addPlace",
    "editPlace",
    "save",
    "close",
    "placeNotFound",
    "dragPinToAdjustLocation",
    "confirmLocationAndReturn",
    "unsavedChangesTitle",
    "unsavedChangesMessage",
    "continueEditing",
    "discardChanges",
  ];

  it("ensures all required place editor buttons and labels exist in ar.json under studio.places", () => {
    expectedStudioPlaceKeys.forEach((key) => {
      expect(
        ar.studio.places[key],
        `Missing "${key}" in ar.json under studio.places`,
      ).toBeDefined();
      expect(typeof ar.studio.places[key]).toBe("string");
      expect(ar.studio.places[key].length).toBeGreaterThan(0);
    });
  });

  it("ensures all required place editor buttons and labels exist in en.json under studio.places", () => {
    expectedStudioPlaceKeys.forEach((key) => {
      expect(
        en.studio.places[key],
        `Missing "${key}" in en.json under studio.places`,
      ).toBeDefined();
      expect(typeof en.studio.places[key]).toBe("string");
      expect(en.studio.places[key].length).toBeGreaterThan(0);
    });
  });

  it("ensures map keys for place add/edit workflow exist in both ar.json and en.json", () => {
    expectedMapKeys.forEach((key) => {
      expect(ar.map[key], `Missing "${key}" in ar.json under map`).toBeDefined();
      expect(en.map[key], `Missing "${key}" in en.json under map`).toBeDefined();
    });
  });

  it("verifies key buttons have proper English and Arabic translations", () => {
    // Quick Save button
    expect(ar.map.save).toBe("حفظ");
    expect(en.map.save).toBe("Save");

    // Stepper buttons
    expect(ar.studio.places.nextStep).toBe("الخطوة التالية");
    expect(en.studio.places.nextStep).toBe("Next Step");

    expect(ar.studio.places.prevStep).toBe("الخطوة السابقة");
    expect(en.studio.places.prevStep).toBe("Previous Step");

    // Location button
    expect(ar.studio.places.changeLocation).toBe("تغيير الموقع");
    expect(en.studio.places.changeLocation).toBe("Change Location");

    // Image upload buttons
    expect(ar.studio.places.chooseImage).toBe("اختيار صورة");
    expect(en.studio.places.chooseImage).toBe("Choose Image");

    expect(ar.studio.places.uploading).toBe("جارٍ الرفع...");
    expect(en.studio.places.uploading).toBe("Uploading...");

    // External add button
    expect(ar.studio.places.add).toBe("إضافة");
    expect(en.studio.places.add).toBe("Add");

    // Unsaved changes dialog buttons
    expect(ar.map.discardChanges).toBe("تجاهل التغييرات");
    expect(en.map.discardChanges).toBe("Discard Changes");

    expect(ar.map.continueEditing).toBe("متابعة التعديل");
    expect(en.map.continueEditing).toBe("Continue Editing");
  });
});
