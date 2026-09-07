import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { MessagesSquare, Sparkles } from "lucide-react";

import { ModerationQueueTable } from "@/features/comments/components/moderation-queue-table";
import { FadeInUp } from "@/components/shared/gsap-animations";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.nav");
  return { title: t("comments") };
}

export default async function AdminCommentsPage() {
  const t = await getTranslations("admin.comments");

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
      <div className="space-y-8">
        {/* Header Banner */}
        <FadeInUp>
          <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-br from-primary/10 via-card to-accent/15 p-6 sm:p-8 shadow-xs">
            <div className="absolute top-0 end-0 size-64 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 border border-primary/20 px-3 py-1 text-xs font-semibold text-primary">
                  <Sparkles className="size-3.5" />
                  <span>إدارة التفاعل والمجتمع</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-heading text-foreground">
                  {t("queueTitle")}
                </h1>
                <p className="text-sm text-muted-foreground max-w-xl">
                  مراجعة تعليقات القراء والموافقة على النشر أو التصنيف كمحتوى غير مرغوب فيه (سبام).
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground bg-background/70 px-4 py-2 rounded-2xl border border-border/60">
                <MessagesSquare className="size-4 text-primary" />
                <span>مراجعة فورية</span>
              </div>
            </div>
          </div>
        </FadeInUp>

        {/* Moderation Queue Table / Cards */}
        <FadeInUp delay={0.1}>
          <ModerationQueueTable />
        </FadeInUp>
      </div>
    </div>
  );
}
