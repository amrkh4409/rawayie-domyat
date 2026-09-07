import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function ArticleCardSkeleton() {
  return (
    <div className="bg-card border border-border/40 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row gap-6 items-start relative overflow-hidden w-full" aria-hidden>
      {/* Left skeleton image block */}
      <Skeleton className="w-full sm:w-48 h-32 rounded-xl shrink-0" />
      
      {/* Right content block */}
      <div className="flex-1 flex flex-col w-full space-y-4">
        <div className="flex items-center justify-between w-full">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-4 w-28" />
        </div>
        <Skeleton className="h-7 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <div className="flex items-center justify-between w-full pt-2">
          <Skeleton className="h-9 w-28 rounded-full" />
          <Skeleton className="h-4 w-8 rounded sm:hidden" />
        </div>
      </div>
    </div>
  );
}

export function ArticleCardSkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div
      className="flex flex-col gap-6"
      aria-hidden
    >
      {Array.from({ length: count }, (_, i) => (
        <ArticleCardSkeleton key={i} />
      ))}
    </div>
  );
}

/**
 * Real <table> skeleton matching the §25 admin-table structure, so column
 * proportions align once data loads.
 */
export function TableSkeleton({
  rows = 5,
  columns = 4,
}: {
  rows?: number;
  columns?: number;
}) {
  return (
    <div className="w-full" aria-hidden>
      <Table>
        <TableHeader>
          <TableRow>
            {Array.from({ length: columns }, (_, i) => (
              <TableHead key={i}>
                <Skeleton className="h-4 w-20" />
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: rows }, (_, r) => (
            <TableRow key={r}>
              {Array.from({ length: columns }, (_, c) => (
                <TableCell key={c}>
                  <Skeleton className="h-4 max-w-32 w-full" />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** Generic stacked-row placeholder for non-grid lists. */
export function ListSkeleton({
  rows = 4,
  className = "h-16",
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div className="gap-4 flex flex-col" aria-hidden>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className={`rounded-lg w-full ${className}`} />
      ))}
    </div>
  );
}

/**
 * Editorial vertical article card skeleton matching ArticleCard in public feeds.
 */
export function ArticleEditorialCardSkeleton() {
  return (
    <div
      className="relative flex flex-col h-full rounded-2xl border border-border/70 bg-card/80 overflow-hidden"
      aria-hidden
    >
      {/* Cover Image Placeholder */}
      <Skeleton className="aspect-[16/10] w-full rounded-none" />

      {/* Card Body */}
      <div className="flex flex-col flex-1 p-5 sm:p-6 space-y-3">
        {/* Author + Date Meta Row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Skeleton className="size-6 rounded-md" />
            <Skeleton className="h-3.5 w-24 rounded" />
          </div>
          <Skeleton className="h-3.5 w-16 rounded" />
        </div>

        {/* Title (2 lines) */}
        <div className="space-y-1.5 pt-1">
          <Skeleton className="h-5 w-full rounded" />
          <Skeleton className="h-5 w-3/4 rounded" />
        </div>

        {/* Excerpt (2 lines) */}
        <div className="space-y-1.5 pt-1">
          <Skeleton className="h-3.5 w-full rounded" />
          <Skeleton className="h-3.5 w-5/6 rounded" />
        </div>

        {/* Footer */}
        <div className="mt-auto pt-4 flex items-center justify-between border-t border-border/40">
          <Skeleton className="h-4 w-16 rounded" />
          <Skeleton className="h-4 w-20 rounded" />
        </div>
      </div>
    </div>
  );
}

/**
 * Responsive 3-column article grid skeleton matching ArticleGrid in /articles, /categories/[slug], and /search.
 */
export function ArticleGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8"
      aria-hidden
    >
      {Array.from({ length: count }, (_, i) => (
        <ArticleEditorialCardSkeleton key={i} />
      ))}
    </div>
  );
}

/**
 * Category card skeleton matching the card layout in /categories.
 */
export function CategoryCardSkeleton() {
  return (
    <div
      className="relative flex flex-col justify-between h-full bg-card border border-border/50 rounded-3xl p-6 sm:p-8 overflow-hidden space-y-6"
      aria-hidden
    >
      <div className="flex items-center justify-between">
        <Skeleton className="size-12 rounded-2xl" />
        <Skeleton className="size-5 rounded" />
      </div>

      <div className="space-y-2.5">
        <Skeleton className="h-7 w-3/5 rounded-lg" />
        <Skeleton className="h-4 w-full rounded" />
        <Skeleton className="h-4 w-5/6 rounded" />
        <Skeleton className="h-4 w-2/3 rounded" />
      </div>

      <div className="pt-5 border-t border-border/50">
        <Skeleton className="h-4 w-24 rounded" />
      </div>
    </div>
  );
}

/**
 * Responsive 3-column category grid skeleton matching /categories.
 */
export function CategoryGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8"
      aria-hidden
    >
      {Array.from({ length: count }, (_, i) => (
        <CategoryCardSkeleton key={i} />
      ))}
    </div>
  );
}

/**
 * Editorial landing page skeleton matching the visual layout of HomePage.
 */
export function LandingPageSkeleton() {
  return (
    <div className="w-full min-h-screen bg-background text-foreground space-y-20 pb-20" aria-hidden>
      {/* Hero Section Skeleton */}
      <section className="relative pt-28 sm:pt-36 pb-16 sm:pb-24 min-h-[75vh] md:min-h-[calc(100vh-90px)] flex items-center justify-center">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full flex flex-col items-center text-center space-y-8">
          {/* Logo Skeleton */}
          <Skeleton className="h-28 w-48 sm:h-36 sm:w-64 rounded-2xl" />

          {/* Headline & Subtitle Skeleton */}
          <div className="flex flex-col items-center space-y-4 w-full max-w-3xl">
            <Skeleton className="h-10 sm:h-14 w-4/5 max-w-2xl rounded-xl" />
            <Skeleton className="h-10 sm:h-14 w-3/5 max-w-lg rounded-xl" />
            <Skeleton className="h-5 sm:h-6 w-2/3 max-w-md rounded-lg mt-2" />
          </div>

          {/* Action Buttons Skeleton */}
          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-4">
            <Skeleton className="h-12 w-36 sm:w-40 rounded-full" />
            <Skeleton className="h-12 w-36 sm:w-40 rounded-full" />
          </div>
        </div>
      </section>

      {/* Features Section Skeleton */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
        <div className="flex flex-col items-center text-center space-y-3 max-w-2xl mx-auto">
          <Skeleton className="h-8 w-48 rounded-lg" />
          <Skeleton className="h-4 w-80 rounded" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="rounded-3xl border border-border/50 bg-card p-8 space-y-4">
              <Skeleton className="size-12 rounded-2xl" />
              <Skeleton className="h-6 w-3/4 rounded-lg" />
              <Skeleton className="h-4 w-full rounded" />
              <Skeleton className="h-4 w-5/6 rounded" />
            </div>
          ))}
        </div>
      </section>

      {/* Stats Section Skeleton */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="rounded-2xl border border-border/50 bg-card p-6 flex flex-col items-center text-center space-y-2">
              <Skeleton className="h-8 w-20 rounded-lg" />
              <Skeleton className="h-4 w-28 rounded" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
