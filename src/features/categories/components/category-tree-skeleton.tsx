import { Skeleton } from "@/components/ui/skeleton";

export function CategoryTreeSkeleton() {
  return (
    <div className="space-y-3 animate-pulse" aria-label="جاري تحميل الأقسام...">
      {/* Root Item 1 */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/40 p-3 bg-muted/20">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <Skeleton className="size-8 rounded-xl shrink-0" />
          <div className="space-y-1.5 min-w-0 flex-1">
            <Skeleton className="h-4 w-36 rounded-md" />
            <Skeleton className="h-3 w-56 rounded-md opacity-60" />
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Skeleton className="h-5 w-10 rounded-lg" />
          <Skeleton className="size-8 rounded-lg" />
          <Skeleton className="size-8 rounded-lg" />
        </div>
      </div>

      {/* Nested Item 1.1 */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/30 p-3 bg-muted/10 ms-6 sm:ms-8">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <Skeleton className="size-8 rounded-xl shrink-0" />
          <div className="space-y-1.5 min-w-0 flex-1">
            <Skeleton className="h-4 w-28 rounded-md" />
            <Skeleton className="h-3 w-40 rounded-md opacity-60" />
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Skeleton className="h-5 w-10 rounded-lg" />
          <Skeleton className="size-8 rounded-lg" />
        </div>
      </div>

      {/* Nested Item 1.2 */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/30 p-3 bg-muted/10 ms-6 sm:ms-8">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <Skeleton className="size-8 rounded-xl shrink-0" />
          <div className="space-y-1.5 min-w-0 flex-1">
            <Skeleton className="h-4 w-32 rounded-md" />
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Skeleton className="h-5 w-10 rounded-lg" />
          <Skeleton className="size-8 rounded-lg" />
        </div>
      </div>

      {/* Root Item 2 */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/40 p-3 bg-muted/20">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <Skeleton className="size-8 rounded-xl shrink-0" />
          <div className="space-y-1.5 min-w-0 flex-1">
            <Skeleton className="h-4 w-44 rounded-md" />
            <Skeleton className="h-3 w-64 rounded-md opacity-60" />
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Skeleton className="h-5 w-10 rounded-lg" />
          <Skeleton className="size-8 rounded-lg" />
          <Skeleton className="size-8 rounded-lg" />
        </div>
      </div>

      {/* Root Item 3 */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/40 p-3 bg-muted/20">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <Skeleton className="size-8 rounded-xl shrink-0" />
          <div className="space-y-1.5 min-w-0 flex-1">
            <Skeleton className="h-4 w-40 rounded-md" />
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Skeleton className="h-5 w-10 rounded-lg" />
          <Skeleton className="size-8 rounded-lg" />
          <Skeleton className="size-8 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
