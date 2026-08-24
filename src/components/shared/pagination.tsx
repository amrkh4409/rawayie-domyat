"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import { usePathname, useRouter } from "@/i18n/navigation";

interface PaginationProps {
  page: number;
  /** undefined switches to "load more" mode for §39.10's bare-array endpoints */
  totalPages?: number;
  onLoadMore?: () => void;
}

export function Pagination({ page, totalPages, onLoadMore }: PaginationProps) {
  const t = useTranslations("common.pagination");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function goToPage(target: number) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(target));
    // scroll: false keeps list scroll position across page changes
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  }

  if (totalPages === undefined || totalPages <= 1) {
    return onLoadMore ? (
      <div className="py-6 flex justify-center">
        <Button variant="outline" onClick={onLoadMore}>
          {t("loadMore")}
        </Button>
      </div>
    ) : null;
  }

  return (
    <nav
      className="gap-2 py-6 flex items-center justify-center"
      aria-label={t("label")}
    >
      {/* Icons flip automatically under dir="rtl" — "previous" always reads
          as pointing toward the start of the reading direction. */}
      <Button
        variant="outline"
        size="icon"
        disabled={page <= 1}
        onClick={() => {
          goToPage(page - 1);
        }}
        aria-label={t("previous")}
      >
        <ChevronLeft className="rtl:rotate-180" />
      </Button>
      <span className="px-2 text-sm text-muted-foreground">
        {t("pageOf", { page, total: totalPages })}
      </span>
      <Button
        variant="outline"
        size="icon"
        disabled={page >= totalPages}
        onClick={() => {
          goToPage(page + 1);
        }}
        aria-label={t("next")}
      >
        <ChevronRight className="rtl:rotate-180" />
      </Button>
    </nav>
  );
}
