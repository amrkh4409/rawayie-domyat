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
  total?: number;
  pageSize?: number;
  onLoadMore?: () => void;
}

export function Pagination({
  page,
  totalPages,
  total,
  pageSize = 12,
  onLoadMore,
}: PaginationProps) {
  const t = useTranslations("common.pagination");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function goToPage(target: number) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(target));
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

  const from = (page - 1) * pageSize + 1;
  const to = total !== undefined ? Math.min(page * pageSize, total) : page * pageSize;

  // Generate page numbers with window
  const pageNumbers: number[] = [];
  const delta = 2;
  const left = Math.max(1, page - delta);
  const right = Math.min(totalPages, page + delta);

  for (let i = left; i <= right; i++) {
    pageNumbers.push(i);
  }

  return (
    <nav
      className="py-8 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-border/60"
      aria-label={t("label")}
    >
      {/* Range summary */}
      <div className="text-xs sm:text-sm text-muted-foreground font-medium">
        {total !== undefined
          ? t("showingRange", { from, to, total })
          : t("pageOf", { page, total: totalPages })}
      </div>

      {/* Page controls */}
      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => goToPage(page - 1)}
          aria-label={t("previous")}
          className="rounded-lg h-9 px-3 gap-1 font-semibold"
        >
          <ChevronLeft className="size-4 rtl:rotate-180" />
          <span className="hidden sm:inline">{t("previous")}</span>
        </Button>

        <div className="flex items-center gap-1">
          {pageNumbers[0] > 1 && (
            <>
              <Button
                variant={page === 1 ? "default" : "outline"}
                size="icon-sm"
                onClick={() => goToPage(1)}
                className="rounded-lg"
              >
                1
              </Button>
              {pageNumbers[0] > 2 && (
                <span className="px-1 text-xs text-muted-foreground">…</span>
              )}
            </>
          )}

          {pageNumbers.map((num) => (
            <Button
              key={num}
              variant={num === page ? "default" : "outline"}
              size="icon-sm"
              onClick={() => goToPage(num)}
              className="rounded-lg font-bold"
            >
              {num}
            </Button>
          ))}

          {pageNumbers[pageNumbers.length - 1] < totalPages && (
            <>
              {pageNumbers[pageNumbers.length - 1] < totalPages - 1 && (
                <span className="px-1 text-xs text-muted-foreground">…</span>
              )}
              <Button
                variant={page === totalPages ? "default" : "outline"}
                size="icon-sm"
                onClick={() => goToPage(totalPages)}
                className="rounded-lg"
              >
                {totalPages}
              </Button>
            </>
          )}
        </div>

        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => goToPage(page + 1)}
          aria-label={t("next")}
          className="rounded-lg h-9 px-3 gap-1 font-semibold"
        >
          <span className="hidden sm:inline">{t("next")}</span>
          <ChevronRight className="size-4 rtl:rotate-180" />
        </Button>
      </div>
    </nav>
  );
}
