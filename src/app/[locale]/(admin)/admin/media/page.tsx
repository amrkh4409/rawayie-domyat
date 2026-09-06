import { Suspense } from "react";
import { AdminMediaManager } from "@/features/media/components/admin-media-manager";
import { ArticleCardSkeletonGrid } from "@/components/shared/skeletons";

export default function AdminMediaPage() {
  return (
    <Suspense fallback={<ArticleCardSkeletonGrid count={8} />}>
      <AdminMediaManager />
    </Suspense>
  );
}
