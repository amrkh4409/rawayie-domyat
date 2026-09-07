"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  Calendar,
  Check,
  Copy,
  ExternalLink,
  Eye,
  FileImage,
  ImageIcon,
  Info,
  LayoutGrid,
  List,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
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
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { FadeInUp, StaggerContainer } from "@/components/shared/gsap-animations";

import {
  deleteMedia,
  getMyMedia,
  uploadMedia,
  validateMediaFile,
} from "@/lib/api/media";
import { isApiError } from "@/lib/api/errors";
import type { MediaFileValidationCode } from "@/lib/api/errors";
import type { MediaResponseDto } from "@/types/api/media";
import { formatDate } from "@/lib/utils/format-date";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 24;

function resolvePage(raw: string | null): number {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

/**
 * Modern Author Studio Media Library.
 * Scoped to GET /media/mine with drag-and-drop uploader, real-time progress bar,
 * grid/table view modes, search filter, lightbox preview, and deletion dialog.
 */
export function StudioMediaLibrary() {
  const t = useTranslations("studio.myMedia");
  const mt = useTranslations("media");
  const ct = useTranslations("common.actions");
  const locale = useLocale();
  const isRtl = locale === "ar";
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();

  const page = resolvePage(searchParams.get("page"));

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

  // Query Author's Media
  const { data, isLoading, isError } = useQuery({
    queryKey: ["media", "mine", page, PAGE_SIZE],
    queryFn: () => getMyMedia({ page, limit: PAGE_SIZE }),
  });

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
      toast.success(mt("upload"));
      handleResetUpload();
    },
    onError: (err) => {
      setUploadProgress(0);
      toast.error(isApiError(err) ? err.message : mt("uploadFailed"));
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
      toast.success(t("deleteSuccess"));
      setDeletingMedia(null);
      if (activeMediaDetail) {
        setActiveMediaDetail(null);
      }
    },
    onError: (err) => {
      toast.error(isApiError(err) ? err.message : mt("uploadFailed"));
    },
  });

  // File Handlers
  const handleSelectFile = (file: File | undefined) => {
    if (!file) return;
    const invalid: MediaFileValidationCode | null = validateMediaFile(file);
    if (invalid) {
      toast.error(mt(invalid));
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

  const handleCopyUrl = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    toast.success(t("copiedUrl"));
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Client Search Filtering
  const filteredItems = useMemo(() => {
    if (!data?.items) return [];
    if (!searchFilter.trim()) return data.items;
    const q = searchFilter.toLowerCase().trim();
    return data.items.filter((item) => {
      const alt = (item.alt ?? "").toLowerCase();
      const id = item.id.toLowerCase();
      const filename = item.url.split("/").pop()?.toLowerCase() ?? "";
      return alt.includes(q) || id.includes(q) || filename.includes(q);
    });
  }, [data?.items, searchFilter]);

  return (
    <div className="space-y-6">
      {/* ── 1. STUDIO HEADER BANNER ───────────────────────────────────── */}
      <FadeInUp>
        <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-border/60 bg-gradient-to-br from-primary/15 via-card to-accent/20 p-4 sm:p-6 md:p-8 shadow-xs">
          <div className="pointer-events-none absolute end-0 top-0 size-80 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative z-10 flex flex-col gap-5 sm:gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5 sm:space-y-2 text-start">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                <FileImage className="size-3.5" />
                <span>{t("title")}</span>
              </div>
              <h1 className="font-heading text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
                {t("title")}
              </h1>
              <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {t("subtitle")}
              </p>
            </div>

            <Button
              type="button"
              onClick={() => setShowUploader((prev) => !prev)}
              className={cn(
                "gap-2 rounded-xl font-bold shadow-xs text-xs sm:self-start transition-all cursor-pointer w-full sm:w-auto justify-center h-9 sm:h-8",
                showUploader
                  ? "bg-muted text-foreground hover:bg-muted/80"
                  : "bg-primary text-primary-foreground hover:bg-primary/90",
              )}
            >
              {showUploader ? (
                <>
                  <X className="size-4" />
                  <span>{t("cancelUpload")}</span>
                </>
              ) : (
                <>
                  <Plus className="size-4" />
                  <span>{t("uploadAction")}</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </FadeInUp>

      {/* ── 2. UPLOADER COLLAPSIBLE SECTION WITH PROGRESS BAR ────────── */}
      {showUploader && (
        <FadeInUp>
          <div className="rounded-2xl sm:rounded-3xl border border-border/70 bg-card/95 p-4 sm:p-6 md:p-8 shadow-sm">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="font-heading text-base font-bold text-foreground sm:text-lg">
                  {mt("uploadMedia")}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {mt("maxSizeInfo")} • JPEG, PNG, WebP
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleResetUpload}
                disabled={uploadMutation.isPending}
                className="size-8 rounded-xl text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-4" />
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
              {/* Dropzone Area */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleSelectFile(e.dataTransfer.files?.[0]);
                }}
                onClick={() => {
                  if (!uploadMutation.isPending) {
                    fileInputRef.current?.click();
                  }
                }}
                className={cn(
                  "relative flex min-h-[170px] sm:min-h-[220px] flex-col items-center justify-center rounded-2xl border-2 border-dashed p-4 sm:p-6 text-center transition-all cursor-pointer md:col-span-6",
                  isDragging
                    ? "border-primary bg-primary/10 scale-[0.99]"
                    : selectedFile
                      ? "border-emerald-500/50 bg-emerald-500/5"
                      : "border-border/70 bg-muted/20 hover:border-primary/50 hover:bg-muted/30",
                  uploadMutation.isPending && "pointer-events-none opacity-60",
                )}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => handleSelectFile(e.target.files?.[0])}
                  disabled={uploadMutation.isPending}
                />

                {filePreviewUrl ? (
                  <div className="relative aspect-video w-full max-w-[280px] overflow-hidden rounded-xl border border-border/60 bg-black/5 shadow-2xs">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={filePreviewUrl}
                      alt="Selected preview"
                      className="size-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-2 text-center text-[10px] text-white">
                      {selectedFile?.name} ({formatBytes(selectedFile?.size || 0)})
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-3">
                    <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      <UploadCloud className="size-7" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-foreground sm:text-sm">
                        {mt("dragDrop")}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {mt("unsupportedType")}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Form Metadata & Actions */}
              <div className="flex flex-col justify-between space-y-4 md:col-span-6">
                <div className="space-y-4">
                  <div className="space-y-1.5 text-start">
                    <Label htmlFor="media-alt" className="text-xs font-bold text-foreground">
                      {mt("altLabel")}
                    </Label>
                    <Input
                      id="media-alt"
                      type="text"
                      placeholder={mt("altPlaceholder")}
                      value={altInput}
                      onChange={(e) => setAltInput(e.target.value)}
                      disabled={uploadMutation.isPending}
                      className="h-10 rounded-xl border-border/60 bg-background/50 text-xs"
                    />
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      {mt("altImmutableNotice")}
                    </p>
                  </div>

                  {/* Real-time Progress Bar */}
                  {uploadMutation.isPending && (
                    <div className="space-y-2 rounded-2xl border border-primary/20 bg-primary/5 p-4 text-start">
                      <div className="flex items-center justify-between text-xs font-bold text-primary">
                        <span className="flex items-center gap-2">
                          <Loader2 className="size-3.5 animate-spin" />
                          {uploadProgress < 100
                            ? mt("uploading", { percent: uploadProgress })
                            : mt("processing")}
                        </span>
                        <span className="font-mono">{uploadProgress}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-primary/15">
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-300 ease-out"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleResetUpload}
                    disabled={uploadMutation.isPending}
                    className="rounded-xl text-xs font-bold"
                  >
                    {ct("cancel")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleSubmitUpload}
                    disabled={!selectedFile || uploadMutation.isPending}
                    className="gap-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90"
                  >
                    {uploadMutation.isPending ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" />
                        <span>{mt("uploadProgress")}</span>
                      </>
                    ) : (
                      <>
                        <UploadCloud className="size-3.5" />
                        <span>{mt("upload")}</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </FadeInUp>
      )}

      {/* ── 3. SEARCH CONTROLS & VIEW SWITCHER ───────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
        <div className="relative w-full sm:max-w-md">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className="h-9 sm:h-10 rounded-2xl border-border/60 bg-card/60 ps-9 pe-9 text-xs transition-all focus-visible:ring-primary/20"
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

        <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
          {data && (
            <span className="text-xs text-muted-foreground font-semibold">
              {t("countOf", {
                shown: filteredItems.length,
                total: data.total ?? 0,
              })}
            </span>
          )}

          <div className="flex items-center rounded-2xl border border-border/60 bg-card/60 p-1">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={cn(
                "flex size-8 items-center justify-center rounded-xl transition-all cursor-pointer",
                viewMode === "grid"
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
              title={t("viewGrid")}
              aria-label={t("viewGrid")}
            >
              <LayoutGrid className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={cn(
                "flex size-8 items-center justify-center rounded-xl transition-all cursor-pointer",
                viewMode === "table"
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
              title={t("viewTable")}
              aria-label={t("viewTable")}
            >
              <List className="size-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ── 4. MEDIA CONTENT / GRID / TABLE / EMPTY STATES ───────────── */}
      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="aspect-square animate-pulse rounded-3xl border border-border/40 bg-muted/40"
            />
          ))}
        </div>
      ) : isError ? (
        <EmptyState title={t("empty.title")} description={mt("uploadFailed")} />
      ) : filteredItems.length === 0 ? (
        <FadeInUp>
          <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-border/70 bg-card/40 p-12 text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <UploadCloud className="size-7" />
            </div>
            <div className="space-y-1 max-w-sm">
              <h3 className="text-base font-bold text-foreground">
                {searchFilter ? mt("empty.title") : t("empty.title")}
              </h3>
              <p className="text-xs text-muted-foreground">
                {searchFilter
                  ? t("noSearchResults")
                  : t("emptyDescription")}
              </p>
            </div>

            {searchFilter ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSearchFilter("")}
                className="mt-2 rounded-xl text-xs font-bold"
              >
                {t("clearSearch")}
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={() => setShowUploader(true)}
                className="mt-2 gap-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90"
              >
                <Plus className="size-3.5" />
                <span>{t("empty.action")}</span>
              </Button>
            )}
          </div>
        </FadeInUp>
      ) : viewMode === "grid" ? (
        /* ── GRID CARDS VIEW ── */
        <StaggerContainer
          selector=".studio-media-card"
          className="grid grid-cols-2 gap-2.5 sm:gap-4 sm:grid-cols-3 lg:grid-cols-4"
          stagger={0.04}
        >
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="studio-media-card opacity-0 group relative flex flex-col justify-between overflow-hidden rounded-2xl sm:rounded-3xl border border-border/60 bg-card/80 transition-all duration-200 hover:border-primary/40 hover:bg-card hover:shadow-xs text-start"
            >
              {/* Thumbnail (Tap opens inspect lightbox) */}
              <div 
                onClick={() => setActiveMediaDetail(item)}
                className="relative aspect-square w-full overflow-hidden bg-muted/20 cursor-pointer"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.url}
                  alt={item.alt ?? ""}
                  className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />

                {/* Top badges */}
                <div className="absolute inset-x-2 top-2 flex items-center justify-between pointer-events-none">
                  <Badge
                    variant="secondary"
                    className="bg-black/60 backdrop-blur-xs text-[10px] font-mono text-white border-0"
                  >
                    {item.mimetype.split("/")[1]?.toUpperCase() || "WEBP"}
                  </Badge>
                  {item.width && item.height && (
                    <Badge
                      variant="secondary"
                      className="bg-black/60 backdrop-blur-xs text-[10px] font-mono text-white border-0"
                    >
                      {item.width}×{item.height}
                    </Badge>
                  )}
                </div>

                {/* Hover overlay actions */}
                <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/60 p-3 opacity-0 backdrop-blur-xs transition-opacity duration-200 group-hover:opacity-100">
                  <Button
                    type="button"
                    size="icon"
                    variant="secondary"
                    onClick={() => setActiveMediaDetail(item)}
                    title={t("inspect")}
                    aria-label={t("inspect")}
                    className="size-9 rounded-xl bg-white/20 text-white hover:bg-white/30 backdrop-blur-xs cursor-pointer"
                  >
                    <Eye className="size-4" />
                  </Button>

                  <Button
                    type="button"
                    size="icon"
                    variant="secondary"
                    onClick={() => handleCopyUrl(item.url, item.id)}
                    title={t("copyUrl")}
                    aria-label={t("copyUrl")}
                    className="size-9 rounded-xl bg-white/20 text-white hover:bg-white/30 backdrop-blur-xs cursor-pointer"
                  >
                    {copiedId === item.id ? (
                      <Check className="size-4 text-emerald-400" />
                    ) : (
                      <Copy className="size-4" />
                    )}
                  </Button>

                  <Button
                    type="button"
                    size="icon"
                    variant="destructive"
                    onClick={() => setDeletingMedia(item)}
                    title={ct("delete")}
                    aria-label={ct("delete")}
                    className="size-9 rounded-xl cursor-pointer"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>

              {/* Bottom metadata with mobile-friendly direct quick actions */}
              <div className="p-2.5 sm:p-3 space-y-1">
                <p className="text-xs font-bold text-foreground truncate" title={item.alt || t("noAlt")}>
                  {item.alt || t("noAlt")}
                </p>
                <div className="flex items-center justify-between text-[10px] text-muted-foreground gap-1">
                  <div className="flex items-center gap-1.5 truncate">
                    <span>{formatBytes(item.size)}</span>
                    <span className="hidden xs:inline">•</span>
                    <span className="hidden xs:inline">{formatDate(item.createdAt, locale as "ar" | "en")}</span>
                  </div>

                  {/* Mobile Quick Action Buttons (Always visible on touch screens) */}
                  <div className="flex items-center gap-0.5 sm:hidden shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(item.url, item.id)}
                      className="size-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/40 cursor-pointer"
                      title={t("copyUrl")}
                      aria-label={t("copyUrl")}
                    >
                      {copiedId === item.id ? (
                        <Check className="size-3 text-emerald-400" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingMedia(item)}
                      className="size-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                      title={ct("delete")}
                      aria-label={ct("delete")}
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </StaggerContainer>
      ) : (
        /* ── TABLE VIEW ── */
        <FadeInUp>
          <div className="overflow-hidden rounded-3xl border border-border/60 bg-card/80 shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs">
                <thead className="border-b border-border/50 bg-muted/30 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                  <tr>
                    <th className="p-4 text-start">{t("image")}</th>
                    <th className="p-4 text-start">{t("alt")}</th>
                    <th className="p-4 text-start">{t("dimensions")}</th>
                    <th className="p-4 text-start">{t("fileSize")}</th>
                    <th className="p-4 text-start">{t("uploadDate")}</th>
                    <th className="p-4 text-end">{ct("edit")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {filteredItems.map((item) => (
                    <tr
                      key={item.id}
                      className="group transition-colors hover:bg-muted/20 text-start"
                    >
                      <td className="p-4 w-16">
                        <div className="relative size-12 overflow-hidden rounded-xl border border-border/50 bg-muted/20">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.url}
                            alt={item.alt ?? ""}
                            className="size-full object-cover"
                          />
                        </div>
                      </td>

                      <td className="p-4 max-w-xs sm:max-w-md">
                        <p className="font-bold text-foreground truncate text-xs" title={item.alt || t("noAlt")}>
                          {item.alt || <span className="text-muted-foreground italic">{t("noAlt")}</span>}
                        </p>
                        <p className="text-[10px] text-muted-foreground font-mono truncate">
                          {item.url.split("/").pop()}
                        </p>
                      </td>

                      <td className="p-4 whitespace-nowrap font-mono text-[11px] text-muted-foreground">
                        {item.width && item.height
                          ? `${item.width} × ${item.height}`
                          : "—"}
                      </td>

                      <td className="p-4 whitespace-nowrap font-mono text-[11px] text-muted-foreground">
                        {formatBytes(item.size)}
                      </td>

                      <td className="p-4 whitespace-nowrap text-muted-foreground text-[11px]">
                        {formatDate(item.createdAt, locale as "ar" | "en")}
                      </td>

                      <td className="p-4 text-end whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setActiveMediaDetail(item)}
                            title={t("inspect")}
                            aria-label={t("inspect")}
                            className="size-8 rounded-xl text-muted-foreground hover:text-foreground cursor-pointer"
                          >
                            <Eye className="size-3.5" />
                          </Button>

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleCopyUrl(item.url, item.id)}
                            title={t("copyUrl")}
                            aria-label={t("copyUrl")}
                            className="size-8 rounded-xl text-muted-foreground hover:text-foreground cursor-pointer"
                          >
                            {copiedId === item.id ? (
                              <Check className="size-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="size-3.5" />
                            )}
                          </Button>

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeletingMedia(item)}
                            title={ct("delete")}
                            aria-label={ct("delete")}
                            className="size-8 rounded-xl text-destructive hover:bg-destructive/10 cursor-pointer"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </FadeInUp>
      )}

      {/* ── 5. PAGINATION ─────────────────────────────────────────── */}
      {data && data.totalPages && data.totalPages > 1 && (
        <FadeInUp className="pt-4 flex justify-center">
          <Pagination page={data.page} totalPages={data.totalPages} />
        </FadeInUp>
      )}

      {/* ── 6. DETAIL / LIGHTBOX INSPECT DIALOG ────────────────────── */}
      <Dialog
        open={Boolean(activeMediaDetail)}
        onOpenChange={(open) => {
          if (!open) setActiveMediaDetail(null);
        }}
      >
        <DialogContent className="max-w-2xl w-[95vw] sm:w-full rounded-2xl sm:rounded-3xl border-border/70 p-4 sm:p-6 md:p-8 max-h-[90vh] overflow-y-auto">
          <DialogHeader className="text-start">
            <DialogTitle className="font-heading text-lg font-bold text-foreground">
              {t("detailsTitle")}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {activeMediaDetail?.alt || t("noAlt")}
            </DialogDescription>
          </DialogHeader>

          {activeMediaDetail && (
            <div className="space-y-6">
              {/* Full Image Preview */}
              <div className="relative flex max-h-[380px] w-full items-center justify-center overflow-hidden rounded-2xl border border-border/50 bg-black/5 p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeMediaDetail.url}
                  alt={activeMediaDetail.alt ?? ""}
                  className="max-h-[350px] w-auto max-w-full rounded-xl object-contain shadow-sm"
                />
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-3 text-start sm:grid-cols-4">
                <div className="rounded-2xl border border-border/50 bg-muted/20 p-3">
                  <span className="text-[10px] text-muted-foreground block">{t("dimensions")}</span>
                  <span className="text-xs font-mono font-bold text-foreground">
                    {activeMediaDetail.width && activeMediaDetail.height
                      ? `${activeMediaDetail.width} × ${activeMediaDetail.height}`
                      : "—"}
                  </span>
                </div>
                <div className="rounded-2xl border border-border/50 bg-muted/20 p-3">
                  <span className="text-[10px] text-muted-foreground block">{t("fileSize")}</span>
                  <span className="text-xs font-mono font-bold text-foreground">
                    {formatBytes(activeMediaDetail.size)}
                  </span>
                </div>
                <div className="rounded-2xl border border-border/50 bg-muted/20 p-3">
                  <span className="text-[10px] text-muted-foreground block">{t("format")}</span>
                  <span className="text-xs font-mono font-bold text-foreground uppercase">
                    {activeMediaDetail.mimetype.split("/")[1]?.toUpperCase() || "WEBP"}
                  </span>
                </div>
                <div className="rounded-2xl border border-border/50 bg-muted/20 p-3">
                  <span className="text-[10px] text-muted-foreground block">{t("uploadDate")}</span>
                  <span className="text-xs font-bold text-foreground">
                    {formatDate(activeMediaDetail.createdAt, locale as "ar" | "en")}
                  </span>
                </div>
              </div>

              {/* Direct Link Box */}
              <div className="space-y-1.5 text-start">
                <Label className="text-xs font-bold text-foreground">{t("directUrl")}</Label>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={activeMediaDetail.url}
                    className="h-9 rounded-xl border-border/60 bg-muted/20 text-xs font-mono"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      handleCopyUrl(activeMediaDetail.url, activeMediaDetail.id)
                    }
                    className="gap-1.5 rounded-xl text-xs font-bold shrink-0"
                  >
                      {copiedId === activeMediaDetail.id ? (
                      <>
                        <Check className="size-3.5 text-emerald-500" />
                        <span>{t("copied")}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5" />
                        <span>{t("copyUrl")}</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between pt-2 border-t border-border/40">
            {activeMediaDetail && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => setDeletingMedia(activeMediaDetail)}
                className="gap-1.5 rounded-xl text-xs font-bold cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                <span>{ct("delete")}</span>
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setActiveMediaDetail(null)}
              className="rounded-xl text-xs font-bold cursor-pointer"
            >
              {ct("close")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── 7. DELETE CONFIRMATION DIALOG ──────────────────────────── */}
      <Dialog
        open={Boolean(deletingMedia)}
        onOpenChange={(open) => {
          if (!open) setDeletingMedia(null);
        }}
      >
        <DialogContent className="max-w-md w-[95vw] sm:w-full rounded-2xl sm:rounded-3xl border-border/70 p-4 sm:p-6 md:p-8">
          <DialogHeader className="text-start">
            <div className="mb-2 flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
              <AlertTriangle className="size-6" />
            </div>
            <DialogTitle className="font-heading text-lg font-bold text-foreground">
              {t("deleteConfirmTitle")}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
              {t("deleteConfirmMessage")}
            </DialogDescription>
          </DialogHeader>

          {deletingMedia && (
            <div className="flex items-center gap-3 rounded-2xl border border-border/50 bg-muted/20 p-3">
              <div className="relative size-12 overflow-hidden rounded-xl border border-border/60 bg-muted/30 shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={deletingMedia.url}
                  alt={deletingMedia.alt ?? ""}
                  className="size-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1 text-start">
                <p className="text-xs font-bold text-foreground truncate">
                  {deletingMedia.alt || t("noAlt")}
                </p>
                <p className="text-[10px] text-muted-foreground font-mono">
                  {formatBytes(deletingMedia.size)}
                </p>
              </div>
            </div>
          )}

          <DialogFooter className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDeletingMedia(null)}
              disabled={deleteMutation.isPending}
              className="rounded-xl text-xs font-bold cursor-pointer"
            >
              {ct("cancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => deletingMedia && deleteMutation.mutate(deletingMedia.id)}
              disabled={deleteMutation.isPending}
              className="gap-1.5 rounded-xl text-xs font-bold cursor-pointer"
            >
              {deleteMutation.isPending ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>{t("deleting")}</span>
                </>
              ) : (
                <>
                  <Trash2 className="size-3.5" />
                  <span>{ct("delete")}</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}