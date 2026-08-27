import { ArticleCardSkeletonGrid } from "@/components/shared/skeletons";

export default function Loading() {
  return (
    <div className="space-y-6 py-8">
      <div className="h-8 w-48 animate-pulse rounded bg-muted" />
      <ArticleCardSkeletonGrid count={9} />
    </div>
  );
}