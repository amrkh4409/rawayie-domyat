import { describe, expect, it } from "vitest";

import type { CategoryView } from "@/types/api/category";

import { buildCategoryTree } from "./category-tree";

function cat(
  partial: Partial<CategoryView> & Pick<CategoryView, "id" | "slug" | "name">,
): CategoryView {
  return {
    parentId: null,
    order: 0,
    description: null,
    isFallbackLocale: false,
    ...partial,
  };
}

describe("buildCategoryTree", () => {
  it("returns empty array for no categories", () => {
    expect(buildCategoryTree([])).toEqual([]);
  });

  it("nests children under their parentId", () => {
    const tree = buildCategoryTree([
      cat({ id: "parent", slug: "parent", name: "Parent", order: 1 }),
      cat({
        id: "child-a",
        slug: "child-a",
        name: "Child A",
        parentId: "parent",
        order: 2,
      }),
      cat({
        id: "child-b",
        slug: "child-b",
        name: "Child B",
        parentId: "parent",
        order: 1,
      }),
      cat({ id: "root", slug: "root", name: "Root", order: 0 }),
    ]);

    expect(tree).toHaveLength(2);
    expect(tree.map((n) => n.id)).toEqual(["root", "parent"]);

    const parent = tree.find((n) => n.id === "parent")!;
    expect(parent.children.map((n) => n.id)).toEqual(["child-b", "child-a"]);
  });

  it("treats categories with missing parents as roots", () => {
    const tree = buildCategoryTree([
      cat({ id: "a", slug: "a", name: "A", parentId: "ghost", order: 0 }),
      cat({ id: "b", slug: "b", name: "B", order: 1 }),
    ]);

    expect(tree.map((n) => n.id)).toEqual(["a", "b"]);
  });

  it("sorts recursively by order", () => {
    const tree = buildCategoryTree([
      cat({
        id: "grandparent",
        slug: "grandparent",
        name: "GP",
        order: 3,
      }),
      cat({
        id: "parent-2",
        slug: "parent-2",
        name: "P2",
        parentId: "grandparent",
        order: 2,
      }),
      cat({
        id: "parent-1",
        slug: "parent-1",
        name: "P1",
        parentId: "grandparent",
        order: 1,
      }),
    ]);

    const gp = tree[0];
    expect(gp.children.map((n) => n.id)).toEqual(["parent-1", "parent-2"]);
  });
});