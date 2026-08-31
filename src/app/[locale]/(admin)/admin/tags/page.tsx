"use client";

import { useEffect, useState } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Copy,
  Hash,
  LayoutGrid,
  List,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Tag as TagIcon,
  Tags,
  Trash2,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { FadeInUp } from "@/components/shared/gsap-animations";
import { useDebouncedCallback } from "@/hooks/use-debounced-callback";
import { createTag, deleteTag, getAdminTags } from "@/lib/api/tags";
import { ApiError } from "@/lib/api/errors";
import type { TagAdminView } from "@/types/api/tag";
import { cn } from "@/lib/utils";

function TagsSkeleton({ viewMode }: { viewMode: "grid" | "table" }) {
  if (viewMode === "grid") {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 animate-pulse">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center justify-between gap-3 rounded-2xl border border-border/40 p-3 bg-muted/20"
          >
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <Skeleton className="size-7 rounded-lg shrink-0" />
              <div className="space-y-1 min-w-0 flex-1">
                <Skeleton className="h-4 w-20 rounded-md" />
                <Skeleton className="h-3 w-14 rounded-md opacity-60" />
              </div>
            </div>
            <Skeleton className="size-7 rounded-lg shrink-0" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border/50 overflow-hidden animate-pulse">
      <div className="h-10 bg-muted/40 border-b border-border/50" />
      <div className="divide-y divide-border/30">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between p-3.5 gap-4">
            <Skeleton className="h-4 w-28 rounded-md" />
            <Skeleton className="h-4 w-20 rounded-md" />
            <Skeleton className="h-7 w-14 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminTagsPage() {
  const t = useTranslations("admin.tags");
  const locale = useLocale();
  const apiLocale = locale === "en" ? "EN" : "AR";
  const queryClient = useQueryClient();
  const ITEMS_PER_PAGE = 12;

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // Tag Modal State (Create)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [nameAr, setNameAr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [activeTab, setActiveTab] = useState<"ar" | "en">("ar");

  // Delete State
  const [deletingTag, setDeletingTag] = useState<TagAdminView | null>(null);

  const deferSearch = useDebouncedCallback((query: string) => {
    setDebouncedSearch(query.trim());
  }, 800);

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "tags", { search: debouncedSearch, page: currentPage }],
    queryFn: () =>
      getAdminTags({
        search: debouncedSearch || undefined,
        page: currentPage,
        limit: ITEMS_PER_PAGE,
      }),
    placeholderData: keepPreviousData,
  });

  const tags = data?.items ?? [];
  const total = data?.total ?? tags.length;
  const totalPages = data?.totalPages ?? 1;
  const validPage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) {
      const timer = window.setTimeout(() => setCurrentPage(totalPages), 0);
      return () => window.clearTimeout(timer);
    }
  }, [totalPages, currentPage]);

  const nameFor = (tag: TagAdminView) =>
    tag.translations.find((tr) => tr.locale === apiLocale)?.name ??
    tag.translations[0]?.name ??
    "";

  function handleError(err: unknown) {
    if (err instanceof ApiError) toast.error(err.message);
    else if (err instanceof Error) toast.error(err.message);
  }

  const saveMutation = useMutation({
    mutationFn: () => {
      const translations: { locale: "AR" | "EN"; name: string }[] = [];
      const trimmedAr = nameAr.trim();
      const trimmedEn = nameEn.trim();

      if (trimmedAr.length > 0) {
        translations.push({ locale: "AR", name: trimmedAr });
      }
      if (trimmedEn.length > 0) {
        translations.push({ locale: "EN", name: trimmedEn });
      }

      if (translations.length === 0) {
        throw new Error(t("nameRequiredError"));
      }

      return createTag({ translations });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "tags"] });
      toast.success(t("toastCreated"));
      closeModal();
    },
    onError: handleError,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteTag,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "tags"] });
      toast.success(t("toastDeleted"));
      setDeletingTag(null);
    },
    onError: handleError,
  });

  const openCreateModal = () => {
    setNameAr("");
    setNameEn("");
    setActiveTab("ar");
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setNameAr("");
    setNameEn("");
  };

  const handleCopySlug = (slug: string) => {
    navigator.clipboard.writeText(slug);
    toast.success(t("toastCopiedSlug", { slug }));
  };

  const hasValidInput = nameAr.trim().length > 0 || nameEn.trim().length > 0;

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
    deferSearch(value);
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setDebouncedSearch("");
    setCurrentPage(1);
  };

  const rangeFrom = (validPage - 1) * ITEMS_PER_PAGE + 1;
  const rangeTo = Math.min(validPage * ITEMS_PER_PAGE, total);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
      <div className="space-y-8">
        {/* Header Banner */}
        <FadeInUp>
        <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-br from-primary/10 via-card to-accent/15 p-6 sm:p-8 shadow-xs">
          <div className="absolute top-0 end-0 size-64 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 border border-primary/20 px-3 py-1 text-xs font-bold text-primary">
                <Sparkles className="size-3.5" />
                <span>{t("badge")}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-heading text-foreground">
                {t("title")}
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground max-w-xl leading-relaxed">
                {t("description")}
              </p>
            </div>

            {/* New Tag Action Button */}
            <Button
              type="button"
              onClick={openCreateModal}
              className="rounded-xl font-bold gap-2 border border-primary/50 bg-primary text-primary-foreground hover:bg-primary/90 transition-colors text-xs px-5 h-11 shrink-0"
              aria-label={t("newTag")}
            >
              <Plus className="size-4" />
              <span>{t("newTag")}</span>
            </Button>
          </div>
        </div>
      </FadeInUp>

      {/* Tags Content Card */}
      <FadeInUp delay={0.1}>
        <div className="rounded-3xl border border-border/60 bg-card p-5 sm:p-7 shadow-xs space-y-5">
          {/* Controls Bar: Stats, Search, View Switcher */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/60">
            <div className="flex items-center gap-2.5">
              <div className="size-8 flex items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
                <Tags className="size-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <span>{t("registeredTitle")}</span>
                  {data && (
                    <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-bold text-muted-foreground">
                      {total}
                    </span>
                  )}
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  {t("registeredHint")}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
              {/* Search Bar */}
              <div className="relative w-full sm:w-64">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder={t("searchPlaceholder")}
                  className="ps-8 pe-8 rounded-xl bg-background text-xs h-9"
                  aria-label={t("searchAria")}
                />
                {searchQuery && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleClearSearch}
                    className="absolute end-1.5 top-1/2 -translate-y-1/2 size-6 p-0 rounded-lg text-muted-foreground hover:text-foreground"
                    title={t("clearSearch")}
                  >
                    <X className="size-3" />
                  </Button>
                )}
              </div>

              {/* View Switcher Toggle */}
              <div className="flex items-center bg-muted/40 p-1 rounded-xl border border-border/60 shrink-0">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setViewMode("grid")}
                  className={`size-7 p-0 rounded-lg transition-all ${
                    viewMode === "grid"
                      ? "bg-background text-primary font-bold shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  title={t("viewGridTitle")}
                >
                  <LayoutGrid className="size-3.5" />
                  <span className="sr-only">{t("viewGrid")}</span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setViewMode("table")}
                  className={`size-7 p-0 rounded-lg transition-all ${
                    viewMode === "table"
                      ? "bg-background text-primary font-bold shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  title={t("viewTableTitle")}
                >
                  <List className="size-3.5" />
                  <span className="sr-only">{t("viewTable")}</span>
                </Button>
              </div>
            </div>
          </div>

          {/* Body: Loading / Empty / Content */}
          {isLoading || !data ? (
            <TagsSkeleton viewMode={viewMode} />
          ) : tags.length === 0 ? (
            debouncedSearch ? (
              <div className="flex flex-col items-center justify-center py-12 px-4 text-center rounded-2xl border border-dashed border-border/70 bg-muted/10 space-y-3">
                <div className="size-10 rounded-2xl bg-muted/60 flex items-center justify-center text-muted-foreground">
                  <Search className="size-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-foreground">{t("noResultsTitle")}</h3>
                  <p className="text-xs text-muted-foreground">
                    {t("noResultsDescription", { search: searchQuery })}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleClearSearch}
                  className="rounded-xl text-xs gap-1.5 border-border/80"
                >
                  <RotateCcw className="size-3.5" />
                  <span>{t("resetSearch")}</span>
                </Button>
              </div>
            ) : (
              <EmptyState
                icon={TagIcon}
                title={t("emptyTitle")}
                description={t("emptyDescription")}
              />
            )
          ) : viewMode === "grid" ? (
            /* Grid View */
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {tags.map((tag) => (
                <div
                  key={tag.id}
                  className="group relative flex items-center justify-between gap-2.5 rounded-2xl border border-border/50 bg-card p-3 transition-all hover:border-primary/40 hover:bg-accent/30 hover:shadow-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="size-8 flex items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                      <Hash className="size-4" />
                    </div>
                    <div className="flex flex-col min-w-0 flex-1">
                      <span className="font-bold text-xs sm:text-sm text-foreground truncate">
                        {nameFor(tag)}
                      </span>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="font-mono text-[10px] text-muted-foreground truncate max-w-[100px]">
                          {tag.slug}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCopySlug(tag.slug)}
                          className="size-4 p-0 rounded text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                          title={t("copySlug")}
                        >
                          <Copy className="size-2.5" />
                          <span className="sr-only">{t("copy")}</span>
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setDeletingTag(tag)}
                      className="size-7 p-0 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                      title={t("deleteBtnTitle")}
                    >
                      <Trash2 className="size-3.5" />
                      <span className="sr-only">{t("delete")}</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Table View */
            <div className="rounded-2xl border border-border/50 overflow-hidden">
              <Table>
                <TableHeader className="bg-muted/40">
                  <TableRow>
                    <TableHead className="font-bold text-foreground">{t("name")}</TableHead>
                    <TableHead className="font-bold text-foreground text-center">{t("slugColumn")}</TableHead>
                    <TableHead className="text-end font-bold text-foreground">{t("actionsColumn")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tags.map((tag) => (
                    <TableRow key={tag.id} className="hover:bg-accent/40 transition-colors">
                      <TableCell className="font-bold text-foreground">
                        <div className="inline-flex items-center gap-2 rounded-xl bg-primary/10 border border-primary/20 px-3 py-1 text-primary text-xs font-semibold">
                          <Hash className="size-3" />
                          <span>{nameFor(tag)}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground bg-muted/50 px-2.5 py-0.5 rounded-lg border border-border/40">
                          <span>{tag.slug}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCopySlug(tag.slug)}
                            className="size-4 p-0 rounded text-muted-foreground hover:text-foreground"
                            title={t("copySlug")}
                          >
                            <Copy className="size-2.5" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell className="text-end">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeletingTag(tag)}
                            className="rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/10 text-xs font-semibold gap-1.5"
                          >
                            <Trash2 className="size-3.5" />
                            <span>{t("delete")}</span>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-border/60">
              <p className="text-xs text-muted-foreground">
                {t("paginationRange", { from: rangeFrom, to: rangeTo, total })}
              </p>

              <nav className="flex items-center gap-1.5" aria-label={t("paginationNavAria")}>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={validPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="rounded-xl gap-1 text-xs font-bold border-border/80 h-8"
                >
                  <ChevronRight className="size-3.5 rtl:rotate-0 ltr:rotate-180" />
                  <span>{t("previous")}</span>
                </Button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setCurrentPage(pageNum)}
                      className={cn(
                        "size-8 rounded-xl text-xs font-bold transition-all border",
                        pageNum === validPage
                          ? "bg-primary text-primary-foreground border-primary font-extrabold shadow-2xs"
                          : "border-transparent hover:bg-accent text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {pageNum}
                    </button>
                  ))}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={validPage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-xl gap-1 text-xs font-bold border-border/80 h-8"
                >
                  <span>{t("next")}</span>
                  <ChevronLeft className="size-3.5 rtl:rotate-0 ltr:rotate-180" />
                </Button>
              </nav>
            </div>
          )}
        </div>
      </FadeInUp>

      {/* Create / Edit Tag Dialog */}
      <Dialog open={isModalOpen} onOpenChange={(open) => !open && closeModal()}>
        <DialogContent className="sm:max-w-md p-6">
          <DialogHeader className="mb-2 pb-3 border-b border-border text-start space-y-1">
            <DialogTitle className="font-heading text-lg font-bold flex items-center gap-2 text-foreground">
              <TagIcon className="size-5 text-primary" />
              <span>{t("newTag")}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {t("editDialogDescription")}
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (hasValidInput && !saveMutation.isPending) {
                saveMutation.mutate();
              }
            }}
            className="space-y-4"
          >
            {/* Language Tabs */}
            <Tabs
              value={activeTab}
              onValueChange={(val) => setActiveTab(val as "ar" | "en")}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-2 rounded-xl bg-muted/40 p-1 border border-border/60">
                <TabsTrigger
                  value="ar"
                  className="rounded-lg text-xs font-bold gap-1.5 data-active:bg-background data-active:text-primary transition-all"
                >
                  <span className="size-1.5 rounded-full bg-primary" />
                  <span>{t("tabAr")}</span>
                </TabsTrigger>
                <TabsTrigger
                  value="en"
                  className="rounded-lg text-xs font-bold gap-1.5 data-active:bg-background data-active:text-blue-500 transition-all"
                >
                  <span className="size-1.5 rounded-full bg-blue-500" />
                  <span>{t("tabEn")}</span>
                </TabsTrigger>
              </TabsList>

              {/* Arabic Tab */}
              <TabsContent
                value="ar"
                forceMount
                className={cn("space-y-3 pt-3", activeTab !== "ar" && "hidden")}
              >
                <div className="space-y-1.5">
                  <label htmlFor="tag-name-ar" className="text-xs font-bold text-foreground">
                    {t("nameArLabel")}
                  </label>
                  <Input
                    id="tag-name-ar"
                    value={nameAr}
                    onChange={(e) => setNameAr(e.target.value)}
                    placeholder={t("nameArPlaceholder")}
                    className="rounded-xl bg-background text-xs sm:text-sm"
                    aria-label={t("nameArAria")}
                    disabled={saveMutation.isPending}
                    autoFocus
                  />
                  <p className="text-[11px] text-muted-foreground">
                    {t("nameArHint")}
                  </p>
                </div>
              </TabsContent>

              {/* English Tab */}
              <TabsContent
                value="en"
                forceMount
                className={cn("space-y-3 pt-3", activeTab !== "en" && "hidden")}
              >
                <div className="space-y-1.5">
                  <label htmlFor="tag-name-en" className="text-xs font-bold text-foreground">
                    {t("nameEnLabel")}
                  </label>
                  <Input
                    id="tag-name-en"
                    value={nameEn}
                    onChange={(e) => setNameEn(e.target.value)}
                    placeholder={t("nameEnPlaceholder")}
                    className="rounded-xl bg-background text-xs sm:text-sm"
                    aria-label={t("nameEnAria")}
                    disabled={saveMutation.isPending}
                  />
                  <p className="text-[11px] text-muted-foreground">
                    {t("nameEnHint")}
                  </p>
                </div>
              </TabsContent>
            </Tabs>

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-border/60">
              <Button
                type="button"
                variant="outline"
                disabled={saveMutation.isPending}
                onClick={closeModal}
                className="rounded-xl px-4 text-xs font-semibold border-border/80 hover:bg-accent"
              >
                <span>{t("cancel")}</span>
              </Button>
              <Button
                type="submit"
                disabled={!hasValidInput || saveMutation.isPending}
                className="rounded-xl font-bold gap-1.5 border border-primary/50 bg-primary text-primary-foreground hover:bg-primary/90 px-5 text-xs transition-colors"
              >
                {saveMutation.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Plus className="size-4" />
                )}
                <span>
                  {saveMutation.isPending ? t("saving") : t("newTag")}
                </span>
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deletingTag)}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) {
            setDeletingTag(null);
          }
        }}
      >
        <DialogContent className="relative overflow-hidden sm:max-w-md p-6">
          <AlertTriangle
            className="absolute -end-4 -top-4 size-32 text-destructive/[0.07] -rotate-12 pointer-events-none select-none"
            aria-hidden="true"
          />

          <div className="relative z-10 space-y-4">
            <DialogHeader className="p-0 text-start space-y-1.5">
              <DialogTitle className="font-heading text-lg font-bold text-destructive flex items-center gap-2">
                <span className="size-2 rounded-full bg-destructive shrink-0" />
                <span>{t("deleteConfirm")}</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
                {t("deleteDescription")}
              </DialogDescription>
            </DialogHeader>

            {/* Tag preview card */}
            {deletingTag && (
              <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-4 space-y-1.5 text-xs text-start">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Hash className="size-4 text-destructive" />
                    <span className="font-bold text-sm text-foreground">{nameFor(deletingTag)}</span>
                  </div>
                  <span className="font-mono text-[11px] text-muted-foreground bg-background px-2 py-0.5 rounded-md border border-border/50">
                    {deletingTag.slug}
                  </span>
                </div>
              </div>
            )}

            <DialogFooter className="flex-row items-center justify-end gap-2.5 pt-2 border-t border-border/50">
              <Button
                type="button"
                variant="outline"
                disabled={deleteMutation.isPending}
                onClick={() => setDeletingTag(null)}
                className="rounded-xl px-4 text-xs font-semibold border-border/80 hover:bg-accent"
              >
                <span>{t("cancel")}</span>
              </Button>
              <Button
                variant="destructive"
                disabled={deleteMutation.isPending}
                onClick={() => deletingTag && deleteMutation.mutate(deletingTag.id)}
                className="rounded-xl font-bold gap-1.5 px-4 text-xs"
              >
                {deleteMutation.isPending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Trash2 className="size-3.5" />
                )}
                <span>{deleteMutation.isPending ? t("deleting") : t("delete")}</span>
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}