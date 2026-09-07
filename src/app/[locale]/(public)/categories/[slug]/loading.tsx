import { Skeleton } from "@/components/ui/skeleton";
import { ArticleGridSkeleton } from "@/components/shared/skeletons";

export default function CategoryDetailLoading() {
  return (
    <div
      className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8"
      aria-hidden
    >
      {/* 1. Breadcrumb & Back Link Skeleton */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-14 rounded" />
          <Skeleton className="size-3 rounded-full" />
          <Skeleton className="h-4 w-20 rounded" />
          <Skeleton className="size-3 rounded-full" />
          <Skeleton className="h-4 w-28 rounded" />
        </div>
        <Skeleton className="h-4 w-28 rounded" />
      </div>

      {/* 2. Editorial Header Skeleton */}
      <div className="flex flex-col gap-3 border-b border-border/70 pb-8">
        <Skeleton className="h-6 w-28 rounded-full" />
        <Skeleton className="h-10 sm:h-12 w-64 sm:w-80 rounded-xl" />
        <Skeleton className="h-5 w-3/4 max-w-2xl rounded-lg" />
      </div>

      {/* 3. Toolbar Skeleton */}
      <div className="flex items-center justify-between border-b border-border/60 pb-4">
        <Skeleton className="h-9 w-36 rounded-full" />
        <Skeleton className="h-9 w-24 rounded-full" />
      </div>

      {/* 4. 3-Column Article Grid Skeleton */}
      <ArticleGridSkeleton count={9} />

      {/* 5. Pagination Skeleton */}
      <div className="flex justify-center items-center gap-2 pt-6">
        <Skeleton className="h-10 w-24 rounded-full" />
        <Skeleton className="h-10 w-10 rounded-full" />
        <Skeleton className="h-10 w-10 rounded-full" />
        <Skeleton className="h-10 w-24 rounded-full" />
      </div>
    </div>
  );
}