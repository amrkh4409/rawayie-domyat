import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

/** Mirrors the §18 article card shape: cover image, meta line, title, excerpt. */
export function ArticleCardSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="aspect-video rounded-lg w-full" />
      <Skeleton className="h-3 w-1/3" />
      <div className="space-y-2">
        <Skeleton className="h-5 w-11/12" />
        <Skeleton className="h-5 w-2/3" />
      </div>
      <Skeleton className="h-3 w-full" />
    </div>
  );
}

export function ArticleCardSkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div
      className="gap-6 sm:grid-cols-2 lg:grid-cols-3 grid grid-cols-1"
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
