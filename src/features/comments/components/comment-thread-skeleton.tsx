import { Skeleton } from "@/components/ui/skeleton";

export function CommentThreadSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 2 }).map((_, i) => (
        <div
          key={i}
          className="rounded-xl border border-border/50 bg-card/60 p-3.5 sm:p-4 space-y-2.5"
        >
          {/* Author meta */}
          <div className="flex items-center gap-3">
            <Skeleton className="size-9 sm:size-10 rounded-full" />
            <div className="space-y-1.5 flex-1">
              <Skeleton className="h-3.5 w-28 rounded-lg" />
              <Skeleton className="h-2.5 w-20 rounded-lg" />
            </div>
          </div>

          {/* Comment text */}
          <div className="space-y-2 pt-1">
            <Skeleton className="h-3.5 w-full rounded-lg" />
            <Skeleton className="h-3.5 w-4/5 rounded-lg" />
          </div>

          {/* Actions */}
          <div className="pt-2 border-t border-border/30 flex gap-2">
            <Skeleton className="h-6 w-14 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

