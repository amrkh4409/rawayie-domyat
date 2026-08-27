import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import type { CategoryView } from "@/types/api/category";

/**
 * Horizontal scroll wrapper (no visible scrollbar) for the homepage
 * "browse categories" row. Hidden entirely when zero categories (§18:
 * "Section hidden if zero categories").
 */
export function CategoryPillRow({
  categories,
}: {
  categories: CategoryView[];
}) {
  if (categories.length === 0) return null;

  return (
    <div className="scrollbar-hide flex gap-2 overflow-x-auto">
      {categories.map((c) => (
        <Link key={c.id} href={`/categories/${c.slug}`}>
          <Badge variant="secondary" className="whitespace-nowrap px-4 py-1.5">
            {c.name}
          </Badge>
        </Link>
      ))}
    </div>
  );
}