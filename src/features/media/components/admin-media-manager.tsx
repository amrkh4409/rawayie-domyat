"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { usePathname, useRouter } from "@/i18n/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  Calendar,
  Check,
  Copy,
  ExternalLink,
  Eye,
  FileImage,
  FolderOpen,
  Info,
  LayoutGrid,
  List,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
  User,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Pagination } from "@/components/shared/pagination";
import { ArticleCardSkeletonGrid } from "@/components/shared/skeletons";
import { FadeInUp } from "@/components/shared/gsap-animations";

import {
  deleteMedia,
  getMedia,
  uploadMedia,
  validateMediaFile,
} from "@/lib/api/media";
import { isApiError } from "@/lib/api/errors";
import type { MediaFileValidationCode } from "@/lib/api/errors";
import type { MediaResponseDto } from "@/types/api/media";
import { useSession } from "@/providers/session-provider";
import { cn } from "@/lib/utils";

function resolvePage(raw: string | null): number {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

function resolveLimit(raw: string | null): number {
  const n = Number(raw);
  return [12, 24, 48].includes(n) ? n : 24;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function AdminMediaManager() {
  const t = useTranslations("media");
  const ct = useTranslations("common.actions");
  const locale = useLocale();
  const isRtl = locale === "ar";
  const { user } = useSession();
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const page = resolvePage(searchParams.get("page"));
  const limit = resolveLimit(searchParams.get("limit"));

  // View state
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [searchFilter, setSearchFilter] = useState("");
  const [showUploader, setShowUploader] = useState(false);
  const [activeMediaDetail, setActiveMediaDetail] =
    useState<MediaResponseDto | null>(null);
  const [deletingMedia, setDeletingMedia] = useState<MediaResponseDto | null>(
    null,
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Upload Form State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [altInput, setAltInput] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Query Media
  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ["media", page, limit],
    queryFn: () => getMedia({ page, limit }),
  });

  // Editor/Admin can delete any media item (§7.1)
  const canDeleteAny =
    user && ["EDITOR", "ADMIN", "SUPER_ADMIN"].includes(user.role);

  // Upload Mutation with real-time progress
  const uploadMutation = useMutation({
    mutationFn: ({ file, alt }: { file: File; alt?: string }) =>
      uploadMedia(
        file,
        alt?.trim() ? alt.trim() : undefined,
        (percent) => setUploadProgress((prev) => Math.max(prev, percent)),
      ),
    onSuccess: () => {
      setUploadProgress(100);
      queryClient.invalidateQueries({ queryKey: ["media"] });
      toast.success(t("upload"));
      handleResetUpload();
    },
    onError: (err) => {
      setUploadProgress(0);
      toast.error(isApiError(err) ? err.message : t("uploadFailed"));
    },
  });

  // Simulated progress ticker during upload to provide immediate feedback
  useEffect(() => {
    if (!uploadMutation.isPending) return;
    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 90) return prev;
        return Math.min(90, prev + Math.floor(Math.random() * 8 + 4));
      });
    }, 250);

    return () => clearInterval(interval);
  }, [uploadMutation.isPending]);

  // Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteMedia(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["media"] });
      toast.success(t("delete"));
      setDeletingMedia(null);
    },
    onError: (err) => {
      toast.error(isApiError(err) ? err.message : t("uploadFailed"));
    },
  });

  // File Handlers
  const handleSelectFile = (file: File | undefined) => {
    if (!file) return;
    const invalid: MediaFileValidationCode | null = validateMediaFile(file);
    if (invalid) {
      toast.error(t(invalid));
      return;
    }
    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setFilePreviewUrl(objectUrl);
  };

  const handleResetUpload = () => {
    setSelectedFile(null);
    setFilePreviewUrl(null);
    setAltInput("");
    setShowUploader(false);
    setUploadProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmitUpload = () => {
    if (!selectedFile) return;
    setUploadProgress(5);
    uploadMutation.mutate({ file: selectedFile, alt: altInput });
  };

  // Copy link handler
  const handleCopyUrl = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    toast.success(t("copiedUrl"));
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCopyId = (id: string) => {
    navigator.clipboard.writeText(id);
    toast.success(t("copiedId"));
  };

  const updateLimit = (newLimit: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("limit", String(newLimit));
    params.set("page", "1");
    router.push(`${pathname}?${params.toString()}`);
  };

  // Filter items client-side by query (alt text, uploader, or id)
  const filteredItems = useMemo(() => {
    if (!data?.items) return [];
    if (!searchFilter.trim()) return data.items;
    const q = searchFilter.toLowerCase().trim();
    return data.items.filter(
      (item) =>
        item.alt?.toLowerCase().includes(q) ||
        item.uploadedByName?.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q),
    );
  }, [data?.items, searchFilter]);

  return (
    <div className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8 space-y-8">
      {/* ── 1. HERO BANNER ────────────────────────────────────────── */}
      <FadeInUp>
        <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-br from-primary/10 via-card to-accent/15 p-6 sm:p-8 shadow-xs">
          <div className="pointer-events-none absolute end-0 top-0 size-72 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2 text-start">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                <Sparkles className="size-3.5" />
                <span>{t("badge")}</span>
              </div>
              <h1 className="font-heading text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                {t("title")}
              </h1>
              <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {t("description")}
              </p>
            </div>

            {/* Quick Actions in Hero */}
            <div className="flex flex-wrap items-center gap-2.5 sm:self-start">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                disabled={isFetching}
                className="gap-2 rounded-xl border-border/60 bg-card/60 backdrop-blur-xs hover:bg-accent cursor-pointer"
              >
                <RotateCcw
                  className={cn("size-3.5", isFetching && "animate-spin")}
                />
                <span>{t("refresh")}</span>
              </Button>

              <Button
                type="button"
                size="sm"
                onClick={() => setShowUploader((prev) => !prev)}
                className="gap-2 rounded-xl bg-primary text-primary-foreground shadow-xs hover:bg-primary/90 cursor-pointer"
              >
                {showUploader ? (
                  <>
                    <X className="size-4" />
                    <span>{t("cancelUpload")}</span>
                  </>
                ) : (
                  <>
                    <Plus className="size-4" />
                    <span>{t("uploadMedia")}</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </FadeInUp>

      {/* ── 2. STATS & INFO BAR ───────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-border/50 bg-card/40 p-4 text-start">
          <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
            {t("title")}
          </p>
          <p className="mt-1 font-heading text-xl sm:text-2xl font-black text-foreground">
            {data?.total ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-border/50 bg-card/40 p-4 text-start">
          <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
            {t("format")}
          </p>
          <div className="mt-1 flex items-center gap-1.5 font-bold text-xs sm:text-sm text-foreground">
            <Badge variant="outline" className="font-mono text-[10px] uppercase">
              WebP
            </Badge>
            <span className="text-muted-foreground text-xs font-normal">
              (Auto)
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-border/50 bg-card/40 p-4 text-start">
          <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
            {t("maxSizeInfo")}
          </p>
          <p className="mt-1 font-bold text-xs sm:text-sm text-foreground">
            JPEG, PNG, WebP
          </p>
        </div>

        <div className="rounded-2xl border border-border/50 bg-card/40 p-4 text-start">
          <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
            {t("perPage")}
          </p>
          <div className="mt-1 flex items-center gap-1">
            {[12, 24, 48].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => updateLimit(n)}
                className={cn(
                  "cursor-pointer rounded-lg px-2 py-0.5 text-xs font-bold transition-all",
                  limit === n
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : "text-muted-foreground hover:bg-muted",
                )}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── 3. UPLOAD STUDIO ZONE (COLLAPSIBLE) ───────────────────── */}
      {showUploader && (
        <FadeInUp>
          <div className="rounded-3xl border border-primary/30 bg-card/70 p-6 shadow-md backdrop-blur-md">
            <div className="space-y-4 text-start">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <UploadCloud className="size-4" />
                  </div>
                  <div>
                    <h3 className="font-heading text-sm font-bold text-foreground">
                      {t("uploadMedia")}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {t("unsupportedType")} — {t("maxSizeInfo")}
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={handleResetUpload}
                  className="rounded-xl size-8"
                >
                  <X className="size-4" />
                </Button>
              </div>

              {/* Drag & Drop Area */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!uploadMutation.isPending) setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (!uploadMutation.isPending) {
                    handleSelectFile(e.dataTransfer.files[0]);
                  }
                }}
                className={cn(
                  "flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-8 text-center transition-all",
                  uploadMutation.isPending
                    ? "opacity-70 cursor-not-allowed border-border/50 bg-muted/10"
                    : "cursor-pointer",
                  isDragging
                    ? "border-primary bg-primary/5 scale-[1.005]"
                    : "border-border/70 hover:border-primary/50 bg-muted/20",
                )}
                onClick={() => {
                  if (!uploadMutation.isPending) {
                    fileInputRef.current?.click();
                  }
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={uploadMutation.isPending}
                  onChange={(e) => handleSelectFile(e.target.files?.[0])}
                />

                {filePreviewUrl ? (
                  <div className="flex flex-col items-center gap-3">
                    <div className="relative size-32 overflow-hidden rounded-2xl border border-border shadow-xs">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={filePreviewUrl}
                        alt="Preview"
                        className="size-full object-cover"
                      />
                    </div>
                    <p className="text-xs font-bold text-foreground">
                      {selectedFile?.name} ({formatBytes(selectedFile?.size || 0)})
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      <UploadCloud className="size-6" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs sm:text-sm font-semibold text-foreground">
                        {t("dragDrop")}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        JPEG, PNG, WebP ≤ 5MB
                      </p>
                    </div>
                  </>
                )}
              </div>

              {/* Optional Alt Text Input */}
              {selectedFile && (
                <div className="space-y-1.5 pt-2">
                  <Label htmlFor="media-alt-input" className="text-xs font-bold">
                    {t("altLabel")}
                  </Label>
                  <Input
                    id="media-alt-input"
                    value={altInput}
                    onChange={(e) => setAltInput(e.target.value)}
                    placeholder={t("altPlaceholder")}
                    className="rounded-xl text-xs h-9"
                    maxLength={150}
                    disabled={uploadMutation.isPending}
                  />
                  <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <Info className="size-3 text-muted-foreground shrink-0" />
                    <span>{t("altImmutableNotice")}</span>
                  </p>
                </div>
              )}

              {/* Real-time Upload Progress Bar */}
              {uploadMutation.isPending && (
                <div
                  role="status"
                  aria-live="polite"
                  className="rounded-2xl border border-primary/30 bg-primary/5 p-4 space-y-2.5 animate-in fade-in slide-in-from-top-1 duration-200"
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <div className="flex items-center gap-2 text-foreground">
                      <Loader2 className="size-4 animate-spin text-primary shrink-0" />
                      <span>
                        {uploadProgress < 100
                          ? t("uploading", { percent: uploadProgress })
                          : t("processing")}
                      </span>
                    </div>
                    <span className="font-mono font-bold text-primary tabular-nums">
                      {uploadProgress}%
                    </span>
                  </div>

                  {/* Progress Bar Track */}
                  <div
                    role="progressbar"
                    aria-valuenow={uploadProgress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={t("uploadProgress")}
                    className="relative h-2.5 w-full overflow-hidden rounded-full bg-muted/60"
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-primary/80 via-primary to-primary shadow-xs transition-all duration-300 ease-out"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>

                  {selectedFile && (
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span className="truncate max-w-[200px]">{selectedFile.name}</span>
                      <span className="font-mono text-[11px] shrink-0">
                        {formatBytes(Math.round((uploadProgress / 100) * selectedFile.size))} / {formatBytes(selectedFile.size)}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Upload Actions */}
              {selectedFile && (
                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleResetUpload}
                    disabled={uploadMutation.isPending}
                    className="rounded-xl text-xs"
                  >
                    {ct("cancel")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleSubmitUpload}
                    disabled={uploadMutation.isPending}
                    className="gap-2 rounded-xl text-xs bg-primary text-primary-foreground font-bold transition-all"
                  >
                    {uploadMutation.isPending ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" />
                        <span>
                          {uploadProgress < 100
                            ? `${uploadProgress}%`
                            : t("processing")}
                        </span>
                      </>
                    ) : (
                      <>
                        <UploadCloud className="size-3.5" />
                        <span>{t("upload")}</span>
                      </>
                    )}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </FadeInUp>
      )}

      {/* ── 4. SEARCH & CONTROLS TOOLBAR ─────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Client Search */}
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className="h-10 rounded-2xl bg-card/60 ps-9 pe-9 text-xs border-border/60 transition-all focus-visible:ring-primary/20"
          />
          {searchFilter && (
            <button
              type="button"
              onClick={() => setSearchFilter("")}
              className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {/* View Mode Toggle */}
        <div className="flex items-center gap-2 self-end sm:self-auto">
          <div className="flex items-center rounded-2xl border border-border/50 bg-card/60 p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              title={t("viewGrid")}
              aria-label={t("viewGrid")}
              className={cn(
                "cursor-pointer rounded-xl p-2 transition-all",
                viewMode === "grid"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <LayoutGrid className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              title={t("viewList")}
              aria-label={t("viewList")}
              className={cn(
                "cursor-pointer rounded-xl p-2 transition-all",
                viewMode === "table"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <List className="size-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ── 5. MEDIA CONTENT (GRID OR TABLE) ──────────────────────── */}
      {isLoading && <ArticleCardSkeletonGrid count={8} />}
      {isError && <ErrorState onRetry={() => refetch()} />}

      {!isLoading && !isError && filteredItems.length === 0 && (
        <EmptyState title={t("empty.title")} />
      )}

      {!isLoading && !isError && filteredItems.length > 0 && (
        <>
          {viewMode === "grid" ? (
            /* ── GRID CARDS VIEW ── */
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-6">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className="group relative overflow-hidden rounded-2xl border border-border/50 bg-card/60 transition-all duration-300 hover:border-primary/40 hover:shadow-md"
                >
                  {/* Thumbnail Image */}
                  <div className="relative aspect-square w-full bg-muted/40 overflow-hidden">
                    <Image
                      src={item.url}
                      alt={item.alt || t("noAlt")}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />

                    {/* Top Format & Size Badges */}
                    <div className="absolute start-2 top-2 z-10 flex items-center gap-1">
                      <span className="rounded-md bg-background/85 px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-foreground backdrop-blur-xs shadow-2xs border border-border/40">
                        WebP
                      </span>
                    </div>

                    {/* Hover Quick Action Overlay */}
                    <div className="absolute inset-0 z-20 flex items-center justify-center gap-1.5 bg-black/50 opacity-0 backdrop-blur-[2px] transition-opacity duration-200 group-hover:opacity-100">
                      <Button
                        type="button"
                        size="icon"
                        variant="secondary"
                        onClick={() => setActiveMediaDetail(item)}
                        title={t("inspect")}
                        aria-label={t("inspect")}
                        className="size-8 rounded-xl bg-background/90 text-foreground hover:bg-background cursor-pointer"
                      >
                        <Eye className="size-3.5" />
                      </Button>

                      <Button
                        type="button"
                        size="icon"
                        variant="secondary"
                        onClick={() => handleCopyUrl(item.url, item.id)}
                        title={t("copyUrl")}
                        aria-label={t("copyUrl")}
                        className="size-8 rounded-xl bg-background/90 text-foreground hover:bg-background cursor-pointer"
                      >
                        {copiedId === item.id ? (
                          <Check className="size-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="size-3.5" />
                        )}
                      </Button>

                      {canDeleteAny && (
                        <Button
                          type="button"
                          size="icon"
                          variant="destructive"
                          onClick={() => setDeletingMedia(item)}
                          title={t("delete")}
                          aria-label={t("delete")}
                          className="size-8 rounded-xl bg-destructive text-destructive-foreground cursor-pointer"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Card Metadata Footer */}
                  <div className="p-2.5 text-start space-y-1">
                    <p
                      className="truncate text-xs font-bold text-foreground"
                      title={item.alt || t("noAlt")}
                    >
                      {item.alt || (
                        <span className="text-muted-foreground font-normal italic">
                          {t("noAlt")}
                        </span>
                      )}
                    </p>

                    <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                      <span>
                        {item.width && item.height
                          ? `${item.width} × ${item.height}`
                          : formatBytes(item.size)}
                      </span>
                      <span className="truncate max-w-[80px]">
                        {item.uploadedByName}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* ── TABLE / LIST VIEW ── */
            <div className="overflow-hidden rounded-2xl border border-border/50 bg-card/60">
              <Table>
                <TableHeader>
                  <TableRow className="border-border/40 hover:bg-transparent">
                    <TableHead className="w-16 text-start">{t("image")}</TableHead>
                    <TableHead className="text-start">{t("altLabel")}</TableHead>
                    <TableHead className="text-start">{t("dimensionsLabel")}</TableHead>
                    <TableHead className="text-start">{t("fileSize")}</TableHead>
                    <TableHead className="text-start">{t("uploader")}</TableHead>
                    <TableHead className="text-end">{t("actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredItems.map((item) => (
                    <TableRow
                      key={item.id}
                      className="border-border/30 hover:bg-muted/30 transition-colors"
                    >
                      <TableCell className="text-start">
                        <div className="relative size-12 overflow-hidden rounded-xl border border-border/50 bg-muted/40">
                          <Image
                            src={item.url}
                            alt={item.alt || t("noAlt")}
                            fill
                            sizes="48px"
                            className="object-cover"
                          />
                        </div>
                      </TableCell>

                      <TableCell className="text-start font-medium text-xs">
                        <div className="space-y-0.5">
                          <p className="font-bold text-foreground">
                            {item.alt || (
                              <span className="text-muted-foreground font-normal italic">
                                {t("noAlt")}
                              </span>
                            )}
                          </p>
                          <p className="font-mono text-[10px] text-muted-foreground">
                            ID: {item.id.slice(0, 12)}...
                          </p>
                        </div>
                      </TableCell>

                      <TableCell className="text-start font-mono text-xs text-muted-foreground">
                        {item.width && item.height
                          ? `${item.width} × ${item.height}`
                          : "—"}
                      </TableCell>

                      <TableCell className="text-start font-mono text-xs text-muted-foreground">
                        {formatBytes(item.size)}
                      </TableCell>

                      <TableCell className="text-start text-xs text-muted-foreground">
                        {item.uploadedByName}
                      </TableCell>

                      <TableCell className="text-end">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={() => setActiveMediaDetail(item)}
                            title={t("inspect")}
                            className="size-8 rounded-xl cursor-pointer"
                          >
                            <Eye className="size-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={() => handleCopyUrl(item.url, item.id)}
                            title={t("copyUrl")}
                            className="size-8 rounded-xl cursor-pointer"
                          >
                            {copiedId === item.id ? (
                              <Check className="size-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="size-3.5" />
                            )}
                          </Button>
                          {canDeleteAny && (
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              onClick={() => setDeletingMedia(item)}
                              title={t("delete")}
                              className="size-8 rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Pagination */}
          {data?.totalPages && data.totalPages > 1 && (
            <div className="pt-4">
              <Pagination page={data.page} totalPages={data.totalPages} />
            </div>
          )}
        </>
      )}

      {/* ── 6. DETAIL LIGHTBOX MODAL ──────────────────────────────── */}
      <Dialog
        open={!!activeMediaDetail}
        onOpenChange={(o) => !o && setActiveMediaDetail(null)}
      >
        <DialogContent className="max-w-2xl rounded-3xl p-6">
          <DialogHeader className="text-start">
            <DialogTitle className="flex items-center gap-2 font-heading text-lg font-bold">
              <FileImage className="size-5 text-primary" />
              <span>{t("detailsTitle")}</span>
            </DialogTitle>
          </DialogHeader>

          {activeMediaDetail && (
            <div className="space-y-5 pt-2 text-start">
              {/* Full Image Preview Frame */}
              <div className="relative max-h-[380px] w-full overflow-hidden rounded-2xl border border-border/50 bg-black/40 flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeMediaDetail.url}
                  alt={activeMediaDetail.alt || t("noAlt")}
                  className="max-h-[360px] w-auto max-w-full object-contain"
                />
              </div>

              {/* Alt Text Banner */}
              <div className="rounded-2xl border border-border/40 bg-muted/20 p-3.5 text-xs">
                <span className="font-bold text-muted-foreground uppercase text-[10px] tracking-wider block mb-1">
                  {t("altLabel")}
                </span>
                <p className="font-medium text-foreground">
                  {activeMediaDetail.alt || (
                    <span className="italic text-muted-foreground">
                      {t("noAlt")}
                    </span>
                  )}
                </p>
              </div>

              {/* Metadata Grid */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
                <div className="space-y-0.5 rounded-xl border border-border/40 bg-muted/10 p-3">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase">
                    {t("dimensionsLabel")}
                  </span>
                  <p className="font-mono font-bold text-foreground">
                    {activeMediaDetail.width && activeMediaDetail.height
                      ? `${activeMediaDetail.width} × ${activeMediaDetail.height}`
                      : "—"}
                  </p>
                </div>

                <div className="space-y-0.5 rounded-xl border border-border/40 bg-muted/10 p-3">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase">
                    {t("fileSize")}
                  </span>
                  <p className="font-mono font-bold text-foreground">
                    {formatBytes(activeMediaDetail.size)}
                  </p>
                </div>

                <div className="space-y-0.5 rounded-xl border border-border/40 bg-muted/10 p-3">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase">
                    {t("format")}
                  </span>
                  <p className="font-mono font-bold text-foreground">
                    {activeMediaDetail.mimetype || "image/webp"}
                  </p>
                </div>

                <div className="space-y-0.5 rounded-xl border border-border/40 bg-muted/10 p-3">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase">
                    {t("uploader")}
                  </span>
                  <p className="truncate font-bold text-foreground">
                    {activeMediaDetail.uploadedByName}
                  </p>
                </div>
              </div>

              {/* Direct CDN Link Box */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">{t("directUrl")}</Label>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={activeMediaDetail.url}
                    className="h-9 rounded-xl font-mono text-xs bg-muted/30"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      handleCopyUrl(activeMediaDetail.url, activeMediaDetail.id)
                    }
                    className="gap-1.5 rounded-xl shrink-0 cursor-pointer"
                  >
                    <Copy className="size-3.5" />
                    <span>{t("copyUrl")}</span>
                  </Button>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 border-t border-border/40 pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setActiveMediaDetail(null)}
              className="rounded-xl"
            >
              {ct("close")}
            </Button>
            {activeMediaDetail && (
              <a
                href={activeMediaDetail.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3 py-1.5 text-xs font-bold text-foreground hover:bg-accent/80 transition-colors"
              >
                <span>{t("openNewTab")}</span>
                <ExternalLink className="size-3.5" />
              </a>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── 7. DELETE CONFIRMATION DIALOG ─────────────────────────── */}
      <Dialog
        open={!!deletingMedia}
        onOpenChange={(o) => !deleteMutation.isPending && !o && setDeletingMedia(null)}
      >
        <DialogContent className="max-w-md rounded-3xl p-6">
          <DialogHeader className="text-start">
            <DialogTitle className="flex items-center gap-2 font-heading text-lg font-bold text-destructive">
              <AlertTriangle className="size-5 text-destructive" />
              <span>{t("deleteConfirm")}</span>
            </DialogTitle>
            <DialogDescription className="pt-2 text-xs leading-relaxed text-muted-foreground">
              {t("coverInUseWarning")}
            </DialogDescription>
          </DialogHeader>

          {deletingMedia && (
            <div className="flex items-center gap-3 rounded-2xl border border-border/40 bg-muted/20 p-3 text-start">
              <div className="relative size-12 shrink-0 overflow-hidden rounded-xl border border-border bg-muted">
                <Image
                  src={deletingMedia.url}
                  alt={deletingMedia.alt || ""}
                  fill
                  className="object-cover"
                />
              </div>
              <div className="min-w-0 flex-1 text-xs">
                <p className="truncate font-bold text-foreground">
                  {deletingMedia.alt || t("noAlt")}
                </p>
                <p className="truncate font-mono text-[10px] text-muted-foreground">
                  {deletingMedia.id}
                </p>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 border-t border-border/40 pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={deleteMutation.isPending}
              onClick={() => setDeletingMedia(null)}
              className="rounded-xl"
            >
              {ct("cancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={deleteMutation.isPending}
              onClick={() => deletingMedia && deleteMutation.mutate(deletingMedia.id)}
              className="gap-1.5 rounded-xl font-bold"
            >
              {deleteMutation.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Trash2 className="size-3.5" />
              )}
              <span>{t("delete")}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
