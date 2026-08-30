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
