import { Skeleton } from "@/components/ui/skeleton";
import { ArticleGridSkeleton } from "@/components/shared/skeletons";

export default function ArticlesLoading() {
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

      {/* 2. Filter Bar Skeleton */}
      <div className="h-14 w-full rounded-2xl border border-border/60 bg-card/60 p-2 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-hidden">
          <Skeleton className="h-9 w-20 rounded-full shrink-0" />
          <Skeleton className="h-9 w-24 rounded-full shrink-0" />
          <Skeleton className="h-9 w-28 rounded-full shrink-0" />
          <Skeleton className="h-9 w-24 rounded-full shrink-0 hidden sm:block" />
        </div>
        <Skeleton className="h-9 w-32 rounded-full shrink-0" />
      </div>

      {/* 3. 3-Column Editorial Grid Skeleton */}
      <ArticleGridSkeleton count={9} />

      {/* 4. Pagination Skeleton */}
      <div className="flex justify-center items-center gap-2 pt-6">
        <Skeleton className="h-10 w-24 rounded-full" />
        <Skeleton className="h-10 w-10 rounded-full" />
        <Skeleton className="h-10 w-10 rounded-full" />
        <Skeleton className="h-10 w-24 rounded-full" />
      </div>
    </div>
  );
}