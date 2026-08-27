import { Skeleton } from "@/components/ui/skeleton";
import { ListSkeleton } from "@/components/shared/skeletons";

/** Article-shell skeleton mirroring the detail page's h1 → meta → prose shape. */
export default function Loading() {
  return (
    <article className="mx-auto max-w-2xl py-8" aria-hidden>
      <Skeleton className="h-10 w-4/5" />
      <div className="mt-3 flex items-center gap-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-44" />
        <Skeleton className="h-4 w-16" />
      </div>
      <div className="mt-8">
        <ListSkeleton rows={8} className="h-4" />
      </div>
    </article>
  );
}