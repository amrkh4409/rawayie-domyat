import { Skeleton } from "@/components/ui/skeleton";
import { ArticleGridSkeleton } from "@/components/shared/skeletons";

export default function SearchLoading() {
  return (
    <div
      className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8"
      aria-hidden
    >
      {/* 1. Header Skeleton */}
      <div className="flex flex-col gap-3 border-b border-border/70 pb-8">
        <Skeleton className="h-10 sm:h-12 w-48 sm:w-64 rounded-xl" />
        <Skeleton className="h-5 w-3/4 max-w-lg rounded-lg" />
      </div>

      {/* 2. Search Bar & Suggested Chips Skeleton */}
      <div className="flex flex-col gap-3">
        <div className="flex justify-center sm:justify-start">
          <Skeleton className="h-12 max-w-xl w-full rounded-full" />
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-28 rounded-full" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
      </div>

      {/* 3. Search Results Summary Skeleton */}
      <div className="space-y-6 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
          <Skeleton className="h-6 w-48 rounded-lg" />
          <Skeleton className="h-4 w-20 rounded" />
        </div>

        {/* 4. 3-Column Article Grid Skeleton */}
        <ArticleGridSkeleton count={6} />
      </div>
    </div>
  );
}
