import type { CategoryView } from "@/types/api/category";

export interface CategoryTreeNode extends CategoryView {
  children: CategoryTreeNode[];
}

/**
 * §39.8 — the backend returns a flat category list (no nested children), so
 * the client builds the tree itself from parentId. Root nodes are those with
 * a null/missing parent; children nest under their parent. Tree is ordered
 * recursively by the `order` field.
 */
export function buildCategoryTree(
  categories: CategoryView[],
): CategoryTreeNode[] {
  const byId = new Map<string, CategoryTreeNode>(
    categories.map((c) => [c.id, { ...c, children: [] }]),
  );
  const roots: CategoryTreeNode[] = [];

  for (const category of categories) {
    const node = byId.get(category.id)!;
    if (category.parentId && byId.has(category.parentId)) {
      byId.get(category.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const sortByOrder = (nodes: CategoryTreeNode[]) => {
    nodes.sort((a, b) => a.order - b.order);
    nodes.forEach((n) => sortByOrder(n.children));
  };
  sortByOrder(roots);

  return roots;
}