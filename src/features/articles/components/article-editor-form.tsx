"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTranslations, useLocale } from "next-intl";
import {
  Save,
  AlertCircle,
  Clock,
  Globe,
  Loader2,
  FolderOpen,
  Image as ImageIcon,
  Tag as TagIcon,
  ArrowLeft,
  ArrowRight,
  Settings,
  SlidersHorizontal,
  BarChart2,
  X,
  Check,
  FileText,
  Plus,
  Sparkles,
  Layers,
  ChevronDown,
  Info,
  Calendar,
  User,
  Hash,
} from "lucide-react";
import { gsap } from "gsap";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

import {
  updateArticle,
  createArticle,
  submitArticle,
  publishArticle,
  rejectArticle,
  archiveArticle,
} from "@/lib/api/articles";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { useRouter, Link } from "@/i18n/navigation";
import { useSession } from "@/providers/session-provider";
import { CategoryPicker } from "./category-picker";
import { TagPicker } from "./tag-picker";
import { RichTextEditor } from "./rich-text-editor";
import { CoverImagePicker } from "@/features/media/components/cover-image-picker";
import type {
  ArticleAdminView,
  ArticleTranslationInput,
  CreateArticleBody,
} from "@/types/api/article";
import type { CategoryView } from "@/types/api/category";
import type { TagView } from "@/types/api/tag";
import { articleDraftFormSchema } from "@/features/articles/schema";

type ArticleFormValues = z.infer<typeof articleDraftFormSchema>;

interface AutoResizeTitleProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  value?: string;
  error?: string;
  labelSrOnly?: string;
}

const AutoResizeTitle = React.forwardRef<
  HTMLTextAreaElement,
  AutoResizeTitleProps
>(
  (
    {
      id,
      value = "",
      placeholder,
      error,
      dir = "rtl",
      labelSrOnly,
      onChange,
      className,
      ...props
    },
    forwardedRef,
  ) => {
    const internalRef = useRef<HTMLTextAreaElement | null>(null);

    const adjustHeight = useCallback(() => {
      const el = internalRef.current;
      if (!el) return;
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight}px`;
    }, []);

    useEffect(() => {
      adjustHeight();
      window.addEventListener("resize", adjustHeight);
      return () => window.removeEventListener("resize", adjustHeight);
    }, [value, adjustHeight]);

    // Calculate line count and length for dynamic typography scaling
    const lines = (value || "").split("\n").length;
    const length = (value || "").length;

    const dynamicFontSize = useMemo(() => {
      if (lines >= 3 || length > 110) {
        return "text-xl sm:text-2xl md:text-3xl leading-snug";
      }
      if (lines === 2 || length > 45) {
        return "text-2xl sm:text-3xl md:text-4xl leading-tight";
      }
      return "text-3xl sm:text-4xl md:text-5xl leading-tight";
    }, [lines, length]);

    return (
      <div className="space-y-2">
        {labelSrOnly && (
          <Label htmlFor={id} className="sr-only">
            {labelSrOnly}
          </Label>
        )}
        <textarea
          id={id}
          dir={dir}
          ref={(el) => {
            internalRef.current = el;
            if (typeof forwardedRef === "function") {
              forwardedRef(el);
            } else if (forwardedRef && "current" in forwardedRef) {
              forwardedRef.current = el;
            }
          }}
          rows={1}
          value={value}
          onChange={(e) => {
            onChange?.(e);
            adjustHeight();
          }}
          className={cn(
            "w-full resize-none overflow-hidden border-b border-border/20 bg-transparent py-3 font-sans font-extrabold tracking-tight text-foreground transition-[font-size,height] duration-200 ease-out placeholder:text-muted-foreground/30 focus:border-primary/50 focus:outline-hidden",
            dynamicFontSize,
            dir === "ltr" ? "text-start" : "text-start",
            className,
          )}
          placeholder={placeholder}
          {...props}
        />
        {error && (
          <p
            className={cn(
              "text-xs font-semibold text-rose-500",
              dir === "ltr" ? "text-start" : "",
            )}
          >
            {error}
          </p>
        )}
      </div>
    );
  },
);
AutoResizeTitle.displayName = "AutoResizeTitle";

export interface ArticleEditorFormProps {
  article?: ArticleAdminView;
  categories: CategoryView[];
  initialTags: TagView[];
  isNew?: boolean;
  showWorkflowActions?: boolean;
  authorName?: string;
  isAdminReview?: boolean;
}

export function ArticleEditorForm({
  article,
  categories,
  initialTags,
  isNew = false,
  showWorkflowActions = true,
  authorName,
  isAdminReview = false,
}: ArticleEditorFormProps) {
  const t = useTranslations("studio.editor");
  const statusT = useTranslations("common.status.article");
  const locale = useLocale();
  const isRtl = locale === "ar";
  const router = useRouter();
  const { user } = useSession();

  const containerRef = useRef<HTMLFormElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  const [activeTab, setActiveTab] = useState<"AR" | "EN">("AR");

  // Format default values and ensure both AR and EN entries exist
  const defaultArticle: ArticleAdminView = {
    id: "",
    slug: "",
    status: "DRAFT",
    authorId: "",
    categoryId: null,
    coverImageId: null,
    cover: null,
    translations: [
      {
        locale: "AR",
        title: "",
        excerpt: "",
        content: " ",
        readingTimeMinutes: null,
      },
      {
        locale: "EN",
        title: "",
        excerpt: "",
        content: "",
        readingTimeMinutes: null,
      },
    ],
    tagIds: [],
    isComplete: false,
    publishedAt: null,
    scheduledAt: null,
    isFeatured: false,
  };

  const currentArticle = article || defaultArticle;

  const [isFeatured, setIsFeatured] = useState(() => currentArticle.isFeatured);
  const [selectedTags, setSelectedTags] = useState<TagView[]>(() => {
    return initialTags.filter((tag) => currentArticle.tagIds?.includes(tag.id));
  });

  const [autosaveStatus, setAutosaveStatus] = useState<
    "saved" | "saving" | "unsaved"
  >("saved");

  const arTranslation = currentArticle.translations?.find(
    (tr) => tr.locale === "AR",
  );
  const enTranslation = currentArticle.translations?.find(
    (tr) => tr.locale === "EN",
  ) || {
    locale: "EN" as const,
    title: "",
    excerpt: "",
    content: "",
    readingTimeMinutes: null,
  };

  const form = useForm<ArticleFormValues>({
    resolver: (values, context, options) => {
      // Filter out completely empty translations to allow saving draft translation gaps
      const cleaned = values.translations.filter(
        (tr) =>
          tr.title.trim().length > 0 ||
          tr.content.length > 0 ||
          (tr.excerpt && tr.excerpt.trim().length > 0),
      );

      const toValidate =
        cleaned.length > 0 ? cleaned : [values.translations[0]];

      return zodResolver(articleDraftFormSchema)(
        { ...values, translations: toValidate },
        context,
        options,
      );
    },
    defaultValues: {
      categoryId: currentArticle.categoryId || undefined,
      coverImageId: currentArticle.coverImageId || undefined,
      tagIds: currentArticle.tagIds || [],
      translations: [
        {
          locale: "AR",
          title: arTranslation?.title || "",
          excerpt: arTranslation?.excerpt || undefined,
          content: arTranslation?.content || "",
          readingTimeMinutes: arTranslation?.readingTimeMinutes || undefined,
        },
        {
          locale: "EN",
          title: enTranslation?.title || "",
          excerpt: enTranslation?.excerpt || undefined,
          content: enTranslation?.content || "",
          readingTimeMinutes: enTranslation?.readingTimeMinutes || undefined,
        },
      ],
    },
  });

  const { fields } = useFieldArray({
    control: form.control,
    name: "translations",
  });

  const arIndex = fields.findIndex((f) => f.locale === "AR");
  const enIndex = fields.findIndex((f) => f.locale === "EN");
  const showMissingWarning = !form
    .watch(`translations.${enIndex}.title`)
    ?.trim();

  // Calculate live stats (words, chars, reading time)
  const currentContent =
    form.watch(
      `translations.${activeTab === "AR" ? arIndex : enIndex}.content`,
    ) || "";
  const currentTitle =
    form.watch(
      `translations.${activeTab === "AR" ? arIndex : enIndex}.title`,
    ) || "";

  const stats = useMemo(() => {
    // Strip HTML tags for clean word & character count
    const textOnly = currentContent.replace(/<[^>]*>/g, " ").trim();
    const words = textOnly ? textOnly.split(/\s+/).filter(Boolean).length : 0;
    const chars = textOnly ? textOnly.length : 0;
    const estimatedMinutes = Math.max(1, Math.ceil(words / 200));
    return { words, chars, estimatedMinutes };
  }, [currentContent]);

  // GSAP entrance animation
  useEffect(() => {
    if (prefersReducedMotion || !containerRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".editor-animate",
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.45, stagger: 0.08, ease: "power2.out" },
      );
    }, containerRef);
    return () => ctx.revert();
  }, [prefersReducedMotion]);

  // Mutations
  const saveMutation = useMutation({
    onMutate: () => {
      setAutosaveStatus("saving");
    },
    mutationFn: (values: ArticleFormValues) => {
      const activeTranslations: ArticleTranslationInput[] = values.translations
        .filter((tr) => tr.content.length > 0)
        .map((tr) => ({
          locale: tr.locale,
          title: tr.title,
          content: tr.content,
          excerpt: tr.excerpt || undefined,
          readingTimeMinutes: tr.readingTimeMinutes || undefined,
        }));

      const translationsMapped =
        activeTranslations.map<ArticleTranslationInput>((tr) => ({
          locale: tr.locale,
          title: tr.title,
          content: tr.content,
          ...(tr.excerpt !== undefined && { excerpt: tr.excerpt }),
          ...(tr.readingTimeMinutes !== undefined && {
            readingTimeMinutes: tr.readingTimeMinutes,
          }),
        }));

      const payload: CreateArticleBody = {
        translations: translationsMapped,
      };

      if (values.categoryId) payload.categoryId = values.categoryId;
      if (values.coverImageId) payload.coverImageId = values.coverImageId;
      if (values.tagIds && values.tagIds.length > 0)
        payload.tagIds = values.tagIds;
      if (!isNew && isFeatured !== undefined) payload.isFeatured = isFeatured;

      if (isNew) {
        return createArticle(payload);
      } else {
        return updateArticle(currentArticle.id, payload);
      }
    },
    onSuccess: (data) => {
      setAutosaveStatus("saved");
      form.reset(form.getValues()); // Mark form as pristine
      toast.success(t("saved"));
      if (isNew && data?.id) {
        router.replace(`/studio/articles/${data.id}/edit`);
      }
    },
    onError: (error) => {
      setAutosaveStatus("unsaved");
      const errMsg = (error as Error)?.message || t("saveError");
      toast.error(errMsg);
    },
  });

  // Track form changes to mark status as unsaved (only for real edits, not
  // programmatic resets like the post-save form.reset()).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/incompatible-library
    const subscription = form.watch(() => {
      if (form.formState.isDirty) {
        setAutosaveStatus((prev) => (prev === "saving" ? prev : "unsaved"));
      }
    });
    return () => subscription.unsubscribe();
  }, [form, form.formState.isDirty]);

  // Workflow Mutations (Editor+ Actions)
  const [publishDialogOpen, setPublishDialogOpen] = useState(false);

  const publishMutation = useMutation({
    mutationFn: () => publishArticle(currentArticle.id),
    onSuccess: () => {
      toast.success(t("publishedSuccessfully"));
      setPublishDialogOpen(false);
      router.refresh();
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : t("publishError"));
    },
  });

  const archiveMutation = useMutation({
    mutationFn: () => archiveArticle(currentArticle.id),
    onSuccess: () => {
      toast.success(t("archivedSuccessfully"));
      router.refresh();
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : t("archiveError"));
    },
  });

  const [rejectReason, setRejectReason] = useState("");
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);

  const rejectMutation = useMutation({
    mutationFn: () => rejectArticle(currentArticle.id, rejectReason),
    onSuccess: () => {
      toast.success(t("rejectedSuccessfully"));
      setRejectDialogOpen(false);
      setRejectReason("");
      router.refresh();
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : t("rejectError"));
    },
  });

  const onSubmit = (values: ArticleFormValues) => {
    saveMutation.mutate(values);
  };

  // Author Submit-for-Review (owner only): DRAFT/REJECTED -> PENDING_REVIEW.
  const [submitDialogOpen, setSubmitDialogOpen] = useState(false);

  const submitMutation = useMutation({
    mutationFn: () => submitArticle(currentArticle.id),
    onSuccess: () => {
      toast.success(t("submitted"));
      setSubmitDialogOpen(false);
      router.refresh();
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : t("submitError"));
    },
  });

  // Keyboard shortcut for manual save (Ctrl+S / Cmd+S)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        form.handleSubmit(onSubmit)();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [form]);

  // Unsaved Changes browser warning (beforeunload)
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (form.formState.isDirty) {
        e.preventDefault();
        e.returnValue = t("beforeUnload");
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [form.formState.isDirty, t]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PUBLISHED":
        return {
          bg: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
          dot: "bg-emerald-500",
        };
      case "IN_REVIEW":
        return {
          bg: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
          dot: "bg-amber-500",
        };
      case "REJECTED":
        return {
          bg: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
          dot: "bg-rose-500",
        };
      case "ARCHIVED":
        return {
          bg: "bg-muted text-muted-foreground border-border/50",
          dot: "bg-muted-foreground",
        };
      default:
        return {
          bg: "bg-primary/10 text-primary border-primary/20",
          dot: "bg-primary",
        };
    }
  };

  // Right Sidebar Settings Content (Simple, Unboxed Design)
  const renderSidebarContent = () => {
    const statusStyle = getStatusBadge(isNew ? "DRAFT" : currentArticle.status);

    return (
      <div className="space-y-6">
        {/* Settings Panel Top Header (Desktop only, mobile has SheetHeader) */}
        <div className="hidden xl:flex items-center gap-2 border-b border-border/40 pb-3 font-bold text-xs sm:text-sm text-foreground">
          <Settings size={15} className="text-primary" />
          <span>{t("sheetTitle")}</span>
        </div>

        {/* ── 1. STATUS & STATE ── */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-foreground">
            {t("status")}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide uppercase",
              statusStyle.bg,
            )}
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", statusStyle.dot)} />
            {statusT(isNew ? "DRAFT" : currentArticle.status)}
          </span>
        </div>

        {/* Featured Toggle (Editor/Admin only on existing articles) */}
        {!isNew &&
          showWorkflowActions &&
          user &&
          (user.role === "EDITOR" ||
            user.role === "ADMIN" ||
            user.role === "SUPER_ADMIN") && (
            <>
              <div className="h-px w-full bg-border/60" />
              <label
                htmlFor="featured-switch"
                className="group flex cursor-pointer items-center justify-between"
              >
                <div className="space-y-0.5 pe-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-foreground transition-colors group-hover:text-primary">
                    <Sparkles size={13} className="text-amber-500" />
                    <span>{t("featured")}</span>
                  </span>
                  <p className="text-[10px] leading-tight text-muted-foreground">
                    {t("featuredDescription")}
                  </p>
                </div>
                <div className="relative inline-flex cursor-pointer items-center">
                  <input
                    id="featured-switch"
                    type="checkbox"
                    className="peer sr-only"
                    checked={isFeatured || false}
                    onChange={(e) => {
                      setIsFeatured(e.target.checked);
                      form.setValue("tagIds", [...form.getValues().tagIds], {
                        shouldDirty: true,
                      });
                    }}
                  />
                  <div className="peer h-5 w-9 rounded-full bg-muted peer-checked:bg-primary peer-focus:outline-hidden after:absolute after:start-[2px] after:top-[2px] after:h-4 after:w-4 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:after:translate-x-full peer-checked:after:border-white rtl:peer-checked:after:-translate-x-full dark:bg-muted-foreground/30"></div>
                </div>
              </label>
            </>
          )}

        <div className="h-px w-full bg-border/60" />

        {/* ── 2. CATEGORY ── */}
        <div className="space-y-2">
          <Label className="flex cursor-pointer items-center gap-1.5 text-xs font-bold text-foreground">
            <FolderOpen size={13} className="text-primary" />
            <span>{t("category")}</span>
          </Label>
          <CategoryPicker
            categories={categories}
            value={form.watch("categoryId") || undefined}
            onChange={(val) =>
              form.setValue("categoryId", val, { shouldDirty: true })
            }
          />
        </div>

        <div className="h-px w-full bg-border/60" />

        {/* ── 3. COVER IMAGE ── */}
        <div className="space-y-2">
          <Label className="flex cursor-pointer items-center gap-1.5 text-xs font-bold text-foreground">
            <ImageIcon size={13} className="text-primary" />
            <span>{t("coverImage")}</span>
          </Label>
          <CoverImagePicker
            coverImageId={form.watch("coverImageId") || undefined}
            onChange={(id) => {
              form.setValue("coverImageId", id, { shouldDirty: true });
            }}
          />
        </div>

        <div className="h-px w-full bg-border/60" />

        {/* ── 4. TAGS ── */}
        <div className="space-y-2">
          <Label className="flex cursor-pointer items-center gap-1.5 text-xs font-bold text-foreground">
            <TagIcon size={13} className="text-primary" />
            <span>{t("tags")}</span>
          </Label>
          <TagPicker
            selectedTags={selectedTags}
            onChange={(tags) => {
              setSelectedTags(tags);
              form.setValue(
                "tagIds",
                tags.map((t) => t.id),
                { shouldDirty: true },
              );
            }}
          />
        </div>

        <div className="h-px w-full bg-border/60" />

        {/* ── 5. READING TIME OVERRIDE ── */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label
              htmlFor="sidebar-reading-time"
              className="flex cursor-pointer items-center gap-1.5 text-xs font-bold text-foreground"
            >
              <Clock size={13} className="text-primary" />
              <span>{t("readingTime")}</span>
            </Label>
            <span className="font-mono text-[10px] text-muted-foreground">
              {stats.estimatedMinutes} {t("min")}
            </span>
          </div>
          <div className="relative flex items-center">
            <Input
              id="sidebar-reading-time"
              type="number"
              min={1}
              className="h-9 rounded-xl border-border/50 bg-card/40 pe-10 font-mono text-xs focus-visible:ring-primary/20"
              placeholder={t("readingTimeExample")}
              value={
                form.watch(
                  `translations.${activeTab === "AR" ? arIndex : enIndex}.readingTimeMinutes`,
                ) ?? ""
              }
              onChange={(e) => {
                const val =
                  e.target.value === "" || isNaN(Number(e.target.value))
                    ? undefined
                    : Number(e.target.value);
                form.setValue(
                  `translations.${activeTab === "AR" ? arIndex : enIndex}.readingTimeMinutes`,
                  val,
                  { shouldDirty: true },
                );
              }}
            />
            <span className="pointer-events-none absolute end-3 text-[11px] text-muted-foreground">
              {t("min")}
            </span>
          </div>
        </div>

        {/* ── 5. METADATA (Existing Articles) ── */}
        {!isNew && currentArticle.slug && (
          <>
            <div className="h-px w-full bg-border/60" />
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-foreground">
                <Info size={13} className="text-primary" />
                <span>{t("metadata")}</span>
              </div>
              <div className="space-y-1.5 text-muted-foreground">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-muted-foreground/70">
                    {t("slug")}:
                  </span>
                  <span className="max-w-[150px] truncate rounded-md border border-border/30 bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                    {currentArticle.slug}
                  </span>
                </div>
                {currentArticle.id && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-muted-foreground/70">
                      {t("articleId")}:
                    </span>
                    <span className="max-w-[150px] truncate rounded-md border border-border/30 bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                      {currentArticle.id}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <form
      ref={containerRef}
      onSubmit={form.handleSubmit(onSubmit)}
      className="flex min-h-screen w-full flex-col bg-background text-foreground"
      dir={isRtl ? "rtl" : "ltr"}
    >
      {/* ── TOP BAR HEADER (Full-Width Across Top) ────────────────────────── */}
      <header className="sticky top-0 z-30 w-full border-b border-border/40 bg-background/90 px-4 py-3 backdrop-blur-md sm:px-6">
        <div className="flex w-full items-center justify-between gap-4">
          {/* Left / Start: Back Link & Breadcrumbs */}
          <div className="flex items-center gap-3">
            <Link
              href={isAdminReview ? "/admin/articles" : "/studio/articles"}
              className="inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-xl border border-border/40 bg-muted/20 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-hidden"
              aria-label={
                isAdminReview ? t("backToArticles") : t("backToArticles")
              }
            >
              <ArrowLeft size={15} className="rtl:rotate-180" />
            </Link>

            <div className="hidden items-center gap-2 text-xs font-medium text-muted-foreground sm:flex">
              {isAdminReview ? (
                <>
                  <Link
                    href="/admin/dashboard"
                    className="transition-colors hover:text-foreground"
                  >
                    {t("studio") === "الاستوديو" ? "لوحة التحكم" : "Dashboard"}
                  </Link>
                  <span className="text-muted-foreground/30">/</span>
                  <Link
                    href="/admin/articles"
                    className="transition-colors hover:text-foreground"
                  >
                    {t("articles")}
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/studio/articles"
                    className="transition-colors hover:text-foreground"
                  >
                    {t("studio")}
                  </Link>
                  <span className="text-muted-foreground/30">/</span>
                  <Link
                    href="/studio/articles"
                    className="transition-colors hover:text-foreground"
                  >
                    {t("articles")}
                  </Link>
                </>
              )}
              <span className="text-muted-foreground/30">/</span>
              <span className="max-w-[140px] truncate font-bold text-foreground md:max-w-[240px]">
                {isNew ? t("newArticle") : currentTitle.trim() || t("untitled")}
              </span>
            </div>
          </div>

          {/* Right / End: Interactive Click-to-Save Status Badge + Workflow Action Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Simple Click-to-Save Button (styled like toolbar save button) */}
            <button
              type={isNew ? "submit" : "button"}
              name="save"
              aria-label={t("save")}
              data-testid="header-save-button"
              onClick={form.handleSubmit(onSubmit)}
              disabled={saveMutation.isPending}
              className={cn(
                "inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl border border-border/40 bg-muted/20 px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-35",
                autosaveStatus === "saving" && "animate-pulse",
              )}
            >
              {saveMutation.isPending || autosaveStatus === "saving" ? (
                <>
                  <Loader2
                    size={15}
                    className="shrink-0 animate-spin text-primary"
                  />
                  <span>{t("saving")}</span>
                </>
              ) : autosaveStatus === "unsaved" && form.formState.isDirty ? (
                <>
                  <Save size={15} className="shrink-0 text-amber-500" />
                  <span>{t("unsavedChanges")}</span>
                </>
              ) : (
                <>
                  <Check
                    size={15}
                    className="shrink-0 stroke-[2.5] text-emerald-500"
                  />
                  <span>{t("saved")}</span>
                </>
              )}
            </button>

            {/* Author Submit-for-Review (owner only per §2.2: no editor bypass).
                Gated purely on ownership (`user.id === authorId`) — the backend
                `submit` runs OwnerOrRolesGuard with NO @Roles, so only the
                owning author (including an admin who created the article) may
                submit; editors reviewing others' articles cannot. */}
            {!isNew &&
              showWorkflowActions &&
              currentArticle.id &&
              currentArticle.status === "DRAFT" &&
              user?.id === currentArticle.authorId && (
                <button
                  type="button"
                  onClick={() => setSubmitDialogOpen(true)}
                  disabled={submitMutation.isPending}
                  className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl border border-border/40 bg-muted/20 px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-35"
                >
                  {submitMutation.isPending ? (
                    <Loader2 size={15} className="animate-spin text-primary" />
                  ) : (
                    <ArrowRight size={15} className="rtl:rotate-180" />
                  )}
                  <span>{t("submit")}</span>
                </button>
              )}

            {/* Workflow Action Buttons for Editor/Admin */}
            {!isNew &&
              showWorkflowActions &&
              user &&
              (user.role === "EDITOR" ||
                user.role === "ADMIN" ||
                user.role === "SUPER_ADMIN") && (
                <>
                  {(currentArticle.status === "PENDING_REVIEW" ||
                    currentArticle.status === "SCHEDULED") && (
                    <button
                      type="button"
                      onClick={() => setPublishDialogOpen(true)}
                      disabled={publishMutation.isPending}
                      className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl border border-border/40 bg-muted/20 px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-35"
                    >
                      {publishMutation.isPending ? (
                        <Loader2
                          size={15}
                          className="animate-spin text-primary"
                        />
                      ) : (
                        <Sparkles size={15} />
                      )}
                      <span>{t("publish")}</span>
                    </button>
                  )}

                  {currentArticle.status === "PENDING_REVIEW" && (
                    <button
                      type="button"
                      onClick={() => setRejectDialogOpen(true)}
                      disabled={rejectMutation.isPending}
                      className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl border border-border/60 bg-muted/20 px-2.5 text-xs font-medium text-muted-foreground/90 transition-colors hover:bg-rose-500/6 hover:text-rose-600 dark:hover:text-rose-400 focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-35"
                    >
                      {rejectMutation.isPending ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <X size={15} />
                      )}
                      <span>{t("rejectConfirm")}</span>
                    </button>
                  )}

                  {(currentArticle.status === "PUBLISHED" ||
                    currentArticle.status === "SCHEDULED") && (
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(t("archiveConfirm"))) {
                          archiveMutation.mutate();
                        }
                      }}
                      disabled={archiveMutation.isPending}
                      className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl border border-border/60 px-2.5 text-xs font-medium text-muted-foreground/90 transition-colors hover:bg-muted/40 hover:text-foreground focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-35"
                    >
                      {archiveMutation.isPending ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <Layers size={15} />
                      )}
                      <span>{t("archive")}</span>
                    </button>
                  )}
                </>
              )}

            {/* Mobile / Tablet Settings Sheet Trigger & Content */}
            <Sheet>
              <SheetTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl border border-border/40 bg-muted/20 px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-hidden xl:hidden"
                  aria-label={t("sheetTitle")}
                >
                  <SlidersHorizontal size={15} />
                  <span className="hidden sm:inline">{t("sheetTitle")}</span>
                </button>
              </SheetTrigger>
              <SheetContent
                side={isRtl ? "left" : "right"}
                className="scrollbar-hide w-full overflow-y-auto p-6 sm:max-w-md"
                dir={isRtl ? "rtl" : "ltr"}
              >
                <SheetHeader className="mb-4 border-b border-border/40 pb-3 text-start">
                  <SheetTitle className="flex items-center gap-2 text-base font-bold">
                    <Settings size={18} className="text-primary" />
                    <span>{t("sheetTitle")}</span>
                  </SheetTitle>
                </SheetHeader>

                <div className="space-y-6 text-start">
                  {/* Full Article Settings (Cover Image, Category, Tags, Status, Scheduled Date, Slug, etc.) */}
                  {renderSidebarContent()}

                  <div className="h-px w-full bg-border/40" />

                  {/* Author & Editorial Review Metadata Card (Admin review surface only) */}
                  {isAdminReview && (
                    <div className="space-y-2 rounded-2xl border border-border/40 bg-card/60 p-3.5 text-xs shadow-2xs">
                      <span className="flex items-center justify-between text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                        <span>{t("author") || "المؤلف"}</span>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase",
                            getStatusBadge(
                              isNew ? "DRAFT" : currentArticle.status,
                            ).bg,
                          )}
                        >
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              getStatusBadge(
                                isNew ? "DRAFT" : currentArticle.status,
                              ).dot,
                            )}
                          />
                          {statusT(isNew ? "DRAFT" : currentArticle.status)}
                        </span>
                      </span>
                      <div className="flex items-center gap-2.5 pt-1">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-xs font-bold text-primary">
                          <User size={14} />
                        </div>
                        <div className="min-w-0 flex-1 text-start">
                          <p className="truncate text-xs font-bold text-foreground">
                            {authorName ||
                              (currentArticle.authorId
                                ? `مستخدم #${currentArticle.authorId.slice(0, 8)}`
                                : "محرر المنصة")}
                          </p>
                          <p className="truncate font-mono text-[10px] text-muted-foreground">
                            {currentArticle.slug
                              ? `@${currentArticle.slug}`
                              : currentArticle.id
                                ? `ID: ${currentArticle.id.slice(0, 8)}...`
                                : ""}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Document Stats for Mobile */}
                  <div className="space-y-2">
                    <span className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                      {t("documentStats")}
                    </span>
                    <div className="space-y-2.5 rounded-2xl border border-border/40 bg-card/60 p-3.5 text-xs shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">
                          {t("wordsCount", { count: stats.words })}
                        </span>
                        <span className="font-mono font-bold text-foreground">
                          {stats.words}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">
                          {t("charsCount", { count: stats.chars })}
                        </span>
                        <span className="font-mono font-bold text-foreground">
                          {stats.chars}
                        </span>
                      </div>
                      <div className="h-[1px] w-full bg-border/30" />
                      <div className="flex items-center justify-between text-muted-foreground">
                        <span className="flex items-center gap-1.5 text-xs font-semibold">
                          <Clock size={12} className="text-primary" />
                          <span>
                            {stats.estimatedMinutes} {t("min")}
                          </span>
                        </span>
                        <span className="text-[10px]">{t("readingTime")}</span>
                      </div>
                    </div>
                  </div>

                  {/* Quick Navigation Links */}
                  <div className="space-y-2 border-t border-border/40 pt-3">
                    {isAdminReview ? (
                      <>
                        <Link
                          href="/admin/articles"
                          className={cn(
                            buttonVariants({ variant: "outline", size: "sm" }),
                            "w-full justify-start gap-2 rounded-xl text-xs font-bold text-muted-foreground hover:text-foreground",
                          )}
                        >
                          <FileText size={14} className="text-primary" />
                          <span>{t("articles")}</span>
                        </Link>
                        <Link
                          href="/admin/dashboard"
                          className={cn(
                            buttonVariants({ variant: "ghost", size: "sm" }),
                            "w-full justify-start gap-2 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground",
                          )}
                        >
                          <BarChart2 size={14} />
                          <span>
                            {t("studio") === "الاستوديو"
                              ? "لوحة التحكم"
                              : "Dashboard"}
                          </span>
                        </Link>
                      </>
                    ) : (
                      <>
                        <Link
                          href="/studio/articles/new"
                          className={cn(
                            buttonVariants({ variant: "outline", size: "sm" }),
                            "w-full justify-start gap-2 rounded-xl text-xs font-bold text-muted-foreground hover:text-foreground",
                          )}
                        >
                          <Plus size={14} className="text-primary" />
                          <span>{t("newArticle")}</span>
                        </Link>
                        <Link
                          href="/studio/articles"
                          className={cn(
                            buttonVariants({ variant: "ghost", size: "sm" }),
                            "w-full justify-start gap-2 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground",
                          )}
                        >
                          <FileText size={14} />
                          <span>{t("backToMyArticles")}</span>
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* ── 3-PART MAIN EDITOR WORKSPACE UNDER THE HEADER ── */}
      <div className="flex min-h-[calc(100vh-61px)] w-full flex-1 flex-col items-stretch xl:flex-row">
        {/* 1. START / NAVIGATION SIDEBAR: Pinned flush to inline-start edge (Under Header) */}
        <aside className="editor-animate hidden shrink-0 border-e border-border/40 bg-card/15 p-5 xl:flex xl:w-64 xl:flex-col text-start">
          <div className="sticky top-20 space-y-6">
            {/* Simple Minimal Language Selector */}
            <div className="space-y-1.5">
              <span className="px-0.5 text-[11px] font-semibold text-muted-foreground">
                {t("language")}
              </span>
              <div className="grid grid-cols-2 rounded-xl border border-border/40 bg-muted/40 p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setActiveTab("AR")}
                  className={cn(
                    "cursor-pointer rounded-lg py-1.5 text-center font-bold transition-all",
                    activeTab === "AR"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t("arabicTab")}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("EN")}
                  className={cn(
                    "flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-center font-bold transition-all",
                    activeTab === "EN"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span>{t("englishTab")}</span>
                  {showMissingWarning && (
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  )}
                </button>
              </div>
            </div>

            {/* Author & Editorial Review Metadata Card (Admin review surface only) */}
            {isAdminReview && (
              <div className="space-y-2.5 rounded-2xl border border-border/40 bg-card/60 p-3.5 text-xs shadow-2xs">
                <span className="flex items-center justify-between text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                  <span>{t("author") || "المؤلف"}</span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide uppercase",
                      getStatusBadge(isNew ? "DRAFT" : currentArticle.status).bg,
                    )}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        getStatusBadge(isNew ? "DRAFT" : currentArticle.status)
                          .dot,
                      )}
                    />
                    {statusT(isNew ? "DRAFT" : currentArticle.status)}
                  </span>
                </span>

                <div className="flex items-center gap-2.5 pt-0.5">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-xs font-bold text-primary">
                    <User size={14} />
                  </div>
                  <div className="min-w-0 flex-1 text-start">
                    <p className="truncate text-xs font-bold text-foreground">
                      {authorName ||
                        (currentArticle.authorId
                          ? `مستخدم #${currentArticle.authorId.slice(0, 8)}`
                          : "محرر المنصة")}
                    </p>
                    <p className="truncate font-mono text-[10px] text-muted-foreground">
                      {currentArticle.slug
                        ? `@${currentArticle.slug}`
                        : currentArticle.id
                          ? `ID: ${currentArticle.id.slice(0, 8)}...`
                          : ""}
                    </p>
                  </div>
                </div>

                {/* Editorial Featured Toggle in Left Panel for Quick Review */}
                {!isNew &&
                  showWorkflowActions &&
                  (user?.role === "EDITOR" ||
                    user?.role === "ADMIN" ||
                    user?.role === "SUPER_ADMIN") && (
                    <div className="flex items-center justify-between border-t border-border/40 pt-2">
                      <span className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                        <Sparkles size={12} className="text-amber-500" />
                        <span>{t("featured")}</span>
                      </span>
                      <label className="relative inline-flex cursor-pointer items-center">
                        <input
                          type="checkbox"
                          className="peer sr-only"
                          checked={isFeatured || false}
                          onChange={(e) => {
                            setIsFeatured(e.target.checked);
                            form.setValue(
                              "tagIds",
                              [...form.getValues().tagIds],
                              {
                                shouldDirty: true,
                              },
                            );
                          }}
                        />
                        <div className="peer h-4 w-7 rounded-full bg-muted peer-checked:bg-primary peer-focus:outline-hidden after:absolute after:start-[2px] after:top-[2px] after:h-3 after:w-3 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:after:translate-x-full peer-checked:after:border-white rtl:peer-checked:after:-translate-x-full dark:bg-muted-foreground/30"></div>
                      </label>
                    </div>
                  )}
              </div>
            )}

            {/* Quick Stats Widget */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                {t("documentStats")}
              </span>
              <div className="space-y-2.5 rounded-2xl border border-border/40 bg-card/60 p-3.5 text-xs shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    {t("wordsCount", { count: stats.words })}
                  </span>
                  <span className="font-mono font-bold text-foreground">
                    {stats.words}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    {t("charsCount", { count: stats.chars })}
                  </span>
                  <span className="font-mono font-bold text-foreground">
                    {stats.chars}
                  </span>
                </div>
                <div className="h-[1px] w-full bg-border/30" />
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="flex items-center gap-1.5 text-xs font-semibold">
                    <Clock size={12} className="text-primary" />
                    <span>
                      {stats.estimatedMinutes} {t("min")}
                    </span>
                  </span>
                  <span className="text-[10px]">{t("readingTime")}</span>
                </div>
              </div>
            </div>

            {/* Quick Navigation Links */}
            <div className="space-y-1.5 pt-2 border-t border-border/40">
              {isAdminReview ? (
                <>
                  <Link
                    href="/admin/articles"
                    className={cn(
                      buttonVariants({ variant: "ghost", size: "sm" }),
                      "w-full justify-start gap-2 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <FileText size={14} />
                    <span>{t("articles")}</span>
                  </Link>
                  <Link
                    href="/admin/dashboard"
                    className={cn(
                      buttonVariants({ variant: "ghost", size: "sm" }),
                      "w-full justify-start gap-2 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <BarChart2 size={14} />
                    <span>
                      {t("studio") === "الاستوديو"
                        ? "لوحة التحكم"
                        : "Dashboard"}
                    </span>
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/studio/articles/new"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "w-full justify-start gap-2 rounded-xl text-xs font-bold text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <Plus size={14} className="text-primary" />
                    <span>{t("newArticle")}</span>
                  </Link>
                  <Link
                    href="/studio/articles"
                    className={cn(
                      buttonVariants({ variant: "ghost", size: "sm" }),
                      "w-full justify-start gap-2 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <FileText size={14} />
                    <span>{t("backToMyArticles")}</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        </aside>

        {/* 2. CENTER PANEL: Main Article Writing Canvas */}
        <main className="editor-animate relative min-w-0 flex-1 px-4 py-8 sm:px-8 lg:px-12">
          {/* Top scroll-fade overlay */}
          <div className="pointer-events-none sticky top-14 z-10 -mt-8 h-8 w-full bg-gradient-to-b from-background via-background/80 to-transparent transition-opacity" />

          <div className="mx-auto max-w-4xl space-y-6">
            {/* Unsaved changes warning message in center writing canvas */}
            {form.formState.isDirty && (
              <Alert className="flex items-center gap-3 rounded-2xl border-amber-500/20 bg-amber-500/5 py-3 text-amber-600 dark:text-amber-500">
                <AlertCircle size={16} className="shrink-0" />
                <div className="text-start">
                  <AlertTitle className="text-xs font-bold sm:text-sm">
                    {t("unsavedChanges")}
                  </AlertTitle>
                  <AlertDescription className="text-xs text-muted-foreground">
                    {t("unsavedChangesDescription")}
                  </AlertDescription>
                </div>
              </Alert>
            )}

            <Tabs
              value={activeTab}
              onValueChange={(val) => setActiveTab(val as "AR" | "EN")}
              className="w-full"
            >
              {/* Mobile / Tablet Tab switch header */}
              <div className="mb-6 flex items-center justify-between border-b border-border/30 pb-3 xl:hidden">
                <TabsList className="grid w-44 grid-cols-2 rounded-xl border border-border/40 bg-muted/40 p-1">
                  <TabsTrigger
                    value="AR"
                    className="cursor-pointer rounded-lg py-1 text-xs font-bold data-[state=active]:bg-background data-[state=active]:shadow-xs"
                  >
                    {t("arabicTab")}
                  </TabsTrigger>
                  <TabsTrigger
                    value="EN"
                    className="cursor-pointer rounded-lg py-1 text-xs font-bold data-[state=active]:bg-background data-[state=active]:shadow-xs"
                  >
                    {t("englishTab")}
                  </TabsTrigger>
                </TabsList>

                {showMissingWarning && (
                  <span className="flex items-center gap-1 text-[11px] font-medium text-amber-500">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
                    {t("missingTranslation")}
                  </span>
                )}
              </div>

              {/* Arabic Translation Canvas */}
              <TabsContent
                value="AR"
                className="mt-0 space-y-6 focus-visible:outline-hidden"
                dir="rtl"
              >
                {/* Large Auto-Resizing Document Title with dynamic font scaling */}
                <AutoResizeTitle
                  id="ar-title"
                  dir="rtl"
                  labelSrOnly={t("title")}
                  placeholder={t("titlePlaceholder")}
                  value={form.watch(`translations.${arIndex}.title`) || ""}
                  error={
                    form.formState.errors.translations?.[arIndex]?.title
                      ?.message
                  }
                  {...form.register(`translations.${arIndex}.title`)}
                />

                {/* Excerpt input (Subtle & Elegant) */}
                <div className="space-y-1.5 text-right [direction:rtl]">
                  <Label
                    htmlFor="ar-excerpt"
                    className="text-xs font-semibold text-muted-foreground/80"
                  >
                    {t("excerpt")}
                  </Label>
                  <textarea
                    id="ar-excerpt"
                    dir="rtl"
                    rows={2}
                    className="w-full resize-none rounded-xl border border-border/30 bg-card/30 p-3 text-right font-sans text-sm leading-relaxed text-foreground transition-colors [direction:rtl] placeholder:text-muted-foreground/35 focus:border-border/60 focus:bg-card/50 focus:outline-hidden sm:text-base"
                    placeholder={t("excerptPlaceholder")}
                    {...form.register(`translations.${arIndex}.excerpt`)}
                  />
                  {form.formState.errors.translations?.[arIndex]?.excerpt && (
                    <p className="text-xs font-medium text-rose-500">
                      {
                        form.formState.errors.translations[arIndex]?.excerpt
                          ?.message
                      }
                    </p>
                  )}
                </div>

                {/* Lexical Rich Text Editor */}
                <div className="space-y-2 pt-2 text-right [direction:rtl]">
                  <Label htmlFor="ar-content" className="sr-only">
                    {t("content")}
                  </Label>
                  <RichTextEditor
                    id="ar-content"
                    dir="rtl"
                    minHeight={460}
                    placeholder={t("contentPlaceholder")}
                    value={
                      form.getValues(`translations.${arIndex}.content`) || ""
                    }
                    onChange={(html) =>
                      form.setValue(`translations.${arIndex}.content`, html, {
                        shouldDirty: true,
                      })
                    }
                    onSave={() => form.handleSubmit(onSubmit)()}
                    isSaving={saveMutation.isPending}
                  />
                  {form.formState.errors.translations?.[arIndex]?.content && (
                    <p className="text-xs font-semibold text-rose-500">
                      {
                        form.formState.errors.translations[arIndex]?.content
                          ?.message
                      }
                    </p>
                  )}
                </div>
              </TabsContent>

              {/* English Translation Canvas */}
              <TabsContent
                value="EN"
                className="mt-0 space-y-6 focus-visible:outline-hidden"
                dir="ltr"
              >
                {/* Large Auto-Resizing Document Title with dynamic font scaling */}
                <AutoResizeTitle
                  id="en-title"
                  dir="ltr"
                  labelSrOnly={t("title")}
                  placeholder={t("titlePlaceholder")}
                  value={form.watch(`translations.${enIndex}.title`) || ""}
                  error={
                    form.formState.errors.translations?.[enIndex]?.title
                      ?.message
                  }
                  {...form.register(`translations.${enIndex}.title`)}
                />

                {/* Excerpt input */}
                <div className="space-y-1.5 text-left [direction:ltr]">
                  <Label
                    htmlFor="en-excerpt"
                    className="text-xs font-semibold text-muted-foreground/80"
                  >
                    {t("excerpt")}
                  </Label>
                  <textarea
                    id="en-excerpt"
                    dir="ltr"
                    rows={2}
                    className="w-full resize-none rounded-xl border border-border/30 bg-card/30 p-3 text-left font-sans text-sm leading-relaxed text-foreground transition-colors [direction:ltr] placeholder:text-muted-foreground/35 focus:border-border/60 focus:bg-card/50 focus:outline-hidden sm:text-base"
                    placeholder={t("excerptPlaceholder")}
                    {...form.register(`translations.${enIndex}.excerpt`)}
                  />
                  {form.formState.errors.translations?.[enIndex]?.excerpt && (
                    <p className="text-left text-xs font-medium text-rose-500">
                      {
                        form.formState.errors.translations[enIndex]?.excerpt
                          ?.message
                      }
                    </p>
                  )}
                </div>

                {/* Lexical Rich Text Editor */}
                <div className="space-y-2 pt-2 text-left [direction:ltr]">
                  <Label htmlFor="en-content" className="sr-only">
                    {t("content")}
                  </Label>
                  <RichTextEditor
                    id="en-content"
                    dir="ltr"
                    minHeight={460}
                    placeholder={t("contentPlaceholder")}
                    value={
                      form.getValues(`translations.${enIndex}.content`) || ""
                    }
                    onChange={(html) =>
                      form.setValue(`translations.${enIndex}.content`, html, {
                        shouldDirty: true,
                      })
                    }
                    onSave={() => form.handleSubmit(onSubmit)()}
                    isSaving={saveMutation.isPending}
                  />
                  {form.formState.errors.translations?.[enIndex]?.content && (
                    <p className="text-left text-xs font-semibold text-rose-500">
                      {
                        form.formState.errors.translations[enIndex]?.content
                          ?.message
                      }
                    </p>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </div>

          {/* Bottom scroll-fade overlay */}
          <div className="pointer-events-none sticky bottom-0 z-10 -mb-8 h-8 w-full bg-gradient-to-t from-background via-background/80 to-transparent transition-opacity" />
        </main>

        {/* 3. END / SETTINGS SIDEBAR: Pinned flush to inline-end edge (Under Header) */}
        <aside className="editor-animate hidden border-s border-border/40 bg-card/15 p-6 xl:block xl:w-80 xl:shrink-0 text-start">
          <div className="sticky top-20 space-y-6">
            {renderSidebarContent()}
          </div>
        </aside>
      </div>

      {/* Publish Confirmation Dialog for Editors/Admins */}
      <Dialog open={publishDialogOpen} onOpenChange={setPublishDialogOpen}>
        <DialogContent className="rounded-3xl p-6 sm:max-w-[440px]">
          <DialogHeader className="mb-2 text-start">
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-foreground">
              <Sparkles size={18} className="text-primary" />
              <span>{t("publishTitle")}</span>
            </DialogTitle>
            <DialogDescription className="mt-2 text-xs leading-relaxed text-muted-foreground">
              {t("publishDescription")}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 border-t border-border/40 pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-xl"
              onClick={() => setPublishDialogOpen(false)}
            >
              {t("publishCancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              className="rounded-xl gap-1.5"
              disabled={publishMutation.isPending}
              onClick={() => publishMutation.mutate()}
            >
              {publishMutation.isPending ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Sparkles size={14} />
              )}
              <span>{t("publishAction")}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Submit for Review Confirmation Dialog for Authors */}
      <Dialog open={submitDialogOpen} onOpenChange={setSubmitDialogOpen}>
        <DialogContent className="rounded-3xl p-6 sm:max-w-[440px]">
          <DialogHeader className="mb-2 text-start">
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-foreground">
              <ArrowRight size={18} className="text-primary rtl:rotate-180" />
              <span>{t("submitTitle")}</span>
            </DialogTitle>
            <DialogDescription className="mt-2 text-xs leading-relaxed text-muted-foreground">
              {t("submitDescription")}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 border-t border-border/40 pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-xl"
              onClick={() => setSubmitDialogOpen(false)}
            >
              {t("submitCancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              className="rounded-xl gap-1.5"
              disabled={submitMutation.isPending}
              onClick={() => submitMutation.mutate()}
            >
              {submitMutation.isPending ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <ArrowRight size={14} className="rtl:rotate-180" />
              )}
              <span>{t("submitAction")}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rejection Reason Dialog for Editors/Admins */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent className="rounded-3xl p-6 sm:max-w-[480px]">
          <DialogHeader className="mb-4 border-b border-border/40 pb-4 text-start">
            <DialogTitle className="text-lg font-bold text-foreground">
              {t("rejectTitle")}
            </DialogTitle>
            <DialogDescription className="mt-1 text-xs text-muted-foreground">
              {t("rejectDescription")}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5 text-start">
              <Label
                htmlFor="rejection-reason"
                className="text-xs font-semibold text-muted-foreground"
              >
                {t("rejectReason")}
              </Label>
              <textarea
                id="rejection-reason"
                rows={4}
                className="w-full resize-none rounded-xl border border-border/60 bg-transparent p-3 text-start font-sans text-sm transition-all focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-hidden"
                placeholder={t("rejectPlaceholder")}
                maxLength={500}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
              <div className="flex items-center justify-between px-1 text-[10px] text-muted-foreground">
                <span>{t("rejectMaxHint")}</span>
                <span
                  className={cn(
                    rejectReason.length > 500 && "font-bold text-rose-500",
                  )}
                >
                  {t("charCount", { current: rejectReason.length, max: 500 })}
                </span>
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2 border-t border-border/40 pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-xl"
              onClick={() => setRejectDialogOpen(false)}
            >
              {t("rejectCancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="rounded-xl"
              disabled={rejectMutation.isPending || !rejectReason.trim()}
              onClick={() => rejectMutation.mutate()}
            >
              {rejectMutation.isPending ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <X size={14} />
              )}
              <span>{t("rejectConfirm")}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  );
}
