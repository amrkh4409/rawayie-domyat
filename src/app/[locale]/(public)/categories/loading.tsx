import { Skeleton } from "@/components/ui/skeleton";
import { CategoryGridSkeleton } from "@/components/shared/skeletons";

export default function CategoriesLoading() {
  return (
    <div
      className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8"
      aria-hidden
    >
      {/* 1. Hero Header Skeleton */}
      <div className="flex flex-col gap-3 border-b border-border/70 pb-8">
        <Skeleton className="h-6 w-28 rounded-full" />
        <Skeleton className="h-10 sm:h-12 w-64 sm:w-80 rounded-xl" />
        <Skeleton className="h-5 w-3/4 max-w-xl rounded-lg" />
      </div>

      {/* 2. Responsive 3-Column Categories Grid Skeleton */}
      <CategoryGridSkeleton count={6} />
    </div>
  );
}
