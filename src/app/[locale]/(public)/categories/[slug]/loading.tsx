import { Skeleton } from "@/components/ui/skeleton";
import { ArticleCardSkeletonGrid } from "@/components/shared/skeletons";

export default function Loading() {
  return (
    <div className="space-y-6 py-8" aria-hidden>
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      <ArticleCardSkeletonGrid count={9} />
    </div>
  );
}