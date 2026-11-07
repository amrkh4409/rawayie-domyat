import { describe, expect, it } from "vitest";

import {
  SITE_NAV,
  STUDIO_NAV,
  isNavActive,
  isNavbarVariant,
} from "./nav-config";

const site = (key: string) => SITE_NAV.find((i) => i.key === key)!;
const studio = (key: string) => STUDIO_NAV.find((i) => i.key === key)!;

describe("isNavActive", () => {
  it("matches home only on the exact root", () => {
    expect(isNavActive("/", site("home"))).toBe(true);
    expect(isNavActive("/articles", site("home"))).toBe(false);
  });

  it("matches a section and its children", () => {
    expect(isNavActive("/articles", site("articles"))).toBe(true);
    expect(isNavActive("/articles/some-slug", site("articles"))).toBe(true);
    expect(isNavActive("/articles-archive", site("articles"))).toBe(false);
  });

  it("ignores trailing slashes and query strings", () => {
    expect(isNavActive("/map/", site("map"))).toBe(true);
    expect(isNavActive("/places?page=2", site("places"))).toBe(true);
  });

  it("keeps studio overview exact", () => {
    expect(isNavActive("/studio", studio("overview"))).toBe(true);
    expect(isNavActive("/studio/media", studio("overview"))).toBe(false);
  });

  it("honours excludes (new article is not 'My articles')", () => {
    expect(isNavActive("/studio/articles", studio("articles"))).toBe(true);
    expect(isNavActive("/studio/articles/abc/edit", studio("articles"))).toBe(
      true,
    );
    expect(isNavActive("/studio/articles/new", studio("articles"))).toBe(false);
  });
});

describe("isNavbarVariant", () => {
  it("accepts known variants only", () => {
    expect(isNavbarVariant("capsule")).toBe(true);
    expect(isNavbarVariant("editorial")).toBe(true);
    expect(isNavbarVariant("minimal")).toBe(true);
    expect(isNavbarVariant("other")).toBe(false);
    expect(isNavbarVariant(undefined)).toBe(false);
  });
});

