"use client";

import React, { useEffect, useRef, useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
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
  Settings,
  X,
  Check,
} from "lucide-react";
import { gsap } from "gsap";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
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
  publishArticle,
  rejectArticle,
  archiveArticle,
} from "@/lib/api/articles";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { useRouter, Link } from "@/i18n/navigation";
import { useSession } from "@/providers/session-provider";
import { WorkflowStatusStepper } from "@/features/articles/components/workflow-status-stepper";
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

// Form Zod Schemas matching backend constraints
import { articleDraftFormSchema } from "@/features/articles/schema";

type ArticleFormValues = z.infer<typeof articleDraftFormSchema>;

interface ArticleEditorFormProps {
  article?: ArticleAdminView;
  categories: CategoryView[];
  initialTags: TagView[];
  isNew?: boolean;
}

export function ArticleEditorForm({
  article,
  categories,
  initialTags,
  isNew = false,
}: ArticleEditorFormProps) {
  const t = useTranslations("studio.editor");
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
    // Match pre-existing tagIds to initialTags dictionary
    return initialTags.filter((tag) => currentArticle.tagIds?.includes(tag.id));
  });

  const [autosaveStatus, setAutosaveStatus] = useState<
    "saved" | "saving" | "unsaved"
  >("saved");

  // Format default values and ensure both AR and EN entries exist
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

  // GSAP animation
  useEffect(() => {
    if (prefersReducedMotion) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".editor-animate",
        { opacity: 0, y: 15 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.1, ease: "power3.out" },
      );
    }, containerRef);
    return () => ctx.revert();
  }, [prefersReducedMotion]);

  // Mutations
  const saveMutation = useMutation({
    mutationFn: (values: ArticleFormValues) => {
      // Filter out empty translations to satisfy DTO constraints and map them
      const activeTranslations: ArticleTranslationInput[] = values.translations
        .filter((tr) => tr.content.length > 0)
        .map((tr) => ({
          locale: tr.locale,
          title: tr.title,
          content: tr.content,
          excerpt: tr.excerpt || undefined,
          readingTimeMinutes: tr.readingTimeMinutes || undefined,
        }));

      const translationsMapped = activeTranslations.map<ArticleTranslationInput>(
        (tr) => ({
          locale: tr.locale,
          title: tr.title,
          content: tr.content,
          ...(tr.excerpt !== undefined && { excerpt: tr.excerpt }),
          ...(tr.readingTimeMinutes !== undefined && {
            readingTimeMinutes: tr.readingTimeMinutes,
          }),
        }),
      );

      const payload: CreateArticleBody = { translations: translationsMapped };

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

  // Workflow Mutations
  const publishMutation = useMutation({
    mutationFn: () => publishArticle(currentArticle.id),
    onSuccess: () => {
      toast.success(t("publishedSuccessfully"));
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

  // Autosave setup (25 seconds debounce)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/incompatible-library
    const subscription = form.watch(() => {
      setAutosaveStatus("unsaved");
    });
    return () => subscription.unsubscribe();
  }, [form]);

  useEffect(() => {
    if (autosaveStatus !== "unsaved") return;

    const timer = setTimeout(() => {
      const values = form.getValues();
      const arTitle = values.translations?.[arIndex]?.title?.trim();
      if (isNew && !arTitle) return;

      setAutosaveStatus("saving");
      saveMutation.mutate(values);
    }, 25000); // 25 seconds inactivity

    return () => clearTimeout(timer);
  }, [autosaveStatus, saveMutation, form, isNew, arIndex]);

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

  const onSubmit = (values: ArticleFormValues) => {
    saveMutation.mutate(values);
  };

  // Sidebar Content rendering
  const renderSidebarContent = () => (
    <div className="space-y-6 divide-y divide-border/20 lg:space-y-6 lg:divide-y-0">
      {/* Status & Stepper */}
      <div className="space-y-3 pb-6 lg:pb-0">
        <h4 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          {t("status")}
        </h4>
        {!isNew && (
          <WorkflowStatusStepper
            articleId={currentArticle.id}
            status={currentArticle.status}
          />
        )}
        {isNew && (
          <div className="flex items-center gap-2 rounded-2xl border border-border/40 bg-muted/20 p-4">
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-bold text-muted-foreground uppercase">
              DRAFT
            </span>
            <span className="text-xs text-muted-foreground">{t("blankDraft")}</span>
          </div>
        )}
      </div>

      {/* Featured Switch (Editor+ Only) */}
      {!isNew && user && (user.role === "EDITOR" || user.role === "ADMIN") && (
        <div className="pt-6 pb-6 lg:pt-0 lg:pb-0">
          <div className="flex items-center justify-between rounded-2xl border border-border/40 bg-muted/10 p-4">
            <div className="space-y-0.5">
              <Label className="text-sm font-semibold">
                {t("featured")}
              </Label>
              <p className="text-xs text-muted-foreground">
                {t("featuredDescription")}
              </p>
            </div>
            <div className="relative inline-flex cursor-pointer items-center">
              <input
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
              <div className="peer h-6 w-11 rounded-full bg-muted peer-checked:bg-primary peer-focus:outline-hidden after:absolute after:start-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:after:translate-x-full peer-checked:after:border-white rtl:peer-checked:after:-translate-x-full dark:bg-muted-foreground/30"></div>
            </div>
          </div>
        </div>
      )}

      {/* Category Select */}
      <div className="space-y-3 pt-6 pb-6 lg:pt-0 lg:pb-0">
        <h4 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          {t("category")}
        </h4>
        <CategoryPicker
          categories={categories}
          value={form.watch("categoryId") || undefined}
          onChange={(val) =>
            form.setValue("categoryId", val, { shouldDirty: true })
          }
        />
      </div>

      {/* Cover Image Picker */}
      <div className="space-y-3 pt-6 pb-6 lg:pt-0 lg:pb-0">
        <h4 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          {t("coverImage")}
        </h4>
        <CoverImagePicker
          coverImageId={form.watch("coverImageId") || undefined}
          onChange={(id) => {
            form.setValue("coverImageId", id, { shouldDirty: true });
          }}
        />
      </div>

      {/* Tags Select */}
      <div className="space-y-3 pt-6 lg:pt-0">
        <h4 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          {t("tags")}
        </h4>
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
    </div>
  );

  return (
    <form
      ref={containerRef}
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-8 pb-16"
    >
      {/* Sticky Header */}
      <header className="editor-header-animate sticky top-0 z-40 w-full border-b border-border/40 bg-background/95 px-4 py-4 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          {/* Left: Back Link & Breadcrumbs */}
          <div className="flex items-center gap-3">
            <Link
              href="/studio/articles"
              className="flex cursor-pointer items-center justify-center rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
              aria-label={t("backToArticles")}
            >
              <ArrowLeft size={18} className="rtl:rotate-180" />
            </Link>
            <div className="h-4 w-[1px] bg-border/60" />
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground sm:text-sm">
              <span>{t("studio")}</span>
              <span className="text-muted-foreground/40">/</span>
              <span>{t("articles")}</span>
              <span className="text-muted-foreground/40">/</span>
              <span className="max-w-[120px] truncate font-semibold text-foreground sm:max-w-[200px]">
                {isNew
                  ? t("newArticle")
                  : form.watch(
                      `translations.${activeTab === "AR" ? arIndex : enIndex}.title`,
                    ) ||
                    t("untitled")}
              </span>
            </div>
          </div>

          {/* Center: Status & Autosave Status */}
          <div className="hidden items-center gap-2.5 md:flex">
            {!isNew && (
              <>
                <span
                  className={cn(
                    "rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase sm:text-xs",
                    currentArticle.status === "PUBLISHED" &&
                      "border-emerald-500/20 bg-emerald-500/10 text-emerald-500 dark:bg-emerald-500/5",
                    currentArticle.status === "PENDING_REVIEW" &&
                      "border-sky-500/20 bg-sky-500/10 text-sky-500 dark:bg-sky-500/5",
                    currentArticle.status === "REJECTED" &&
                      "border-rose-500/20 bg-rose-500/10 text-rose-500 dark:bg-rose-500/5",
                    (currentArticle.status === "DRAFT" ||
                      currentArticle.status === "ARCHIVED") &&
                      "border-border bg-muted text-muted-foreground",
                    currentArticle.status === "SCHEDULED" &&
                      "border-primary/40 bg-primary/5 text-primary",
                  )}
                >
                  {currentArticle.status}
                </span>
                <div className="h-3 w-[1px] bg-border/60" />
              </>
            )}

            {/* Autosave Status */}
            {autosaveStatus === "saving" && (
              <span className="flex animate-pulse items-center gap-1.5 text-xs text-muted-foreground">
                <Loader2 size={12} className="animate-spin text-primary" />
                {t("saving")}
              </span>
            )}
            {autosaveStatus === "saved" && (
              <span className="flex items-center gap-1 text-xs font-medium text-emerald-500">
                ✓ {t("saved")}
              </span>
            )}
            {autosaveStatus === "unsaved" && (
              <span className="text-xs font-medium text-amber-500">
                {t("unsavedChanges")}
              </span>
            )}
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2">
            {/* Save / Create Draft button */}
            {isNew ? (
              <Button
                type="submit"
                name="submit"
                onClick={form.handleSubmit(onSubmit)}
                disabled={saveMutation.isPending}
                className="flex h-9 cursor-pointer items-center rounded-full bg-primary px-5 text-xs font-bold text-primary-foreground hover:bg-primary/90 sm:text-sm"
              >
                {saveMutation.isPending ? (
                  <Loader2 size={14} className="me-1.5 animate-spin" />
                ) : (
                  <Save size={14} className="me-1.5" />
                )}
                <span>{t("submit")}</span>
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                name="save"
                onClick={form.handleSubmit(onSubmit)}
                disabled={saveMutation.isPending}
                className="flex h-9 cursor-pointer items-center rounded-full px-4 text-xs font-medium sm:text-sm"
              >
                {saveMutation.isPending ? (
                  <Loader2 size={14} className="me-1.5 animate-spin" />
                ) : (
                  <Save size={14} className="me-1.5" />
                )}
                <span>{t("save")}</span>
              </Button>
            )}

            {/* Editor+ Action Workflow Buttons */}
            {!isNew &&
              user &&
              (user.role === "EDITOR" || user.role === "ADMIN") && (
                <>
                  {currentArticle.status === "PENDING_REVIEW" && (
                    <>
                      <Button
                        type="button"
                        onClick={() => {
                          if (
                            confirm(t("publishConfirm"))
                          ) {
                            publishMutation.mutate();
                          }
                        }}
                        disabled={publishMutation.isPending}
                        className="flex h-9 cursor-pointer items-center rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 sm:text-sm"
                      >
                        {publishMutation.isPending && (
                          <Loader2 size={14} className="me-1.5 animate-spin" />
                        )}
                        <span>{t("publish")}</span>
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        onClick={() => setRejectDialogOpen(true)}
                        disabled={rejectMutation.isPending}
                        className="h-9 cursor-pointer rounded-full px-4 text-xs font-semibold sm:text-sm"
                      >
                        <span>{t("reject")}</span>
                      </Button>
                    </>
                  )}
                  {currentArticle.status === "PUBLISHED" && (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        if (confirm(t("archiveConfirm"))) {
                          archiveMutation.mutate();
                        }
                      }}
                      disabled={archiveMutation.isPending}
                      className="flex h-9 cursor-pointer items-center rounded-full px-4 text-xs font-semibold sm:text-sm"
                    >
                      {archiveMutation.isPending && (
                        <Loader2 size={14} className="me-1.5 animate-spin" />
                      )}
                      <span>{t("archive")}</span>
                    </Button>
                  )}
                </>
              )}

            {/* Mobile Sidebar Trigger Sheet */}
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-9 w-9 rounded-full lg:hidden"
                >
                  <Settings size={18} />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="right"
                className="w-[320px] space-y-6 overflow-y-auto p-6"
              >
                <SheetHeader className="mb-4 border-b border-border/40 pb-4 text-start">
                  <SheetTitle className="text-base font-bold">
                    {t("sheetTitle")}
                  </SheetTitle>
                </SheetHeader>
                {renderSidebarContent()}
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* Dirty state / Unsaved changes warning bar */}
      {form.formState.isDirty && (
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Alert className="flex items-center gap-3 rounded-2xl border-amber-500/20 bg-amber-500/5 text-amber-600 dark:text-amber-500">
            <AlertCircle size={18} />
            <div>
              <AlertTitle className="text-xs font-bold sm:text-sm">
                {t("unsavedChanges")}
              </AlertTitle>
              <AlertDescription className="text-xs">
                {t("unsavedChangesDescription")}
              </AlertDescription>
            </div>
          </Alert>
        </div>
      )}

      {/* Main Body Columns */}
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-12">
        {/* Main Editor Panel */}
        <div className="editor-canvas-animate space-y-6 lg:col-span-8">
          <div className="rounded-3xl border border-border/20 bg-card/20 p-6 shadow-2xs backdrop-blur-xs sm:p-8">
            <Tabs
              value={activeTab}
              onValueChange={(val) => setActiveTab(val as "AR" | "EN")}
              className="w-full"
            >
              <div className="mb-8 flex items-center justify-between border-b border-border/20 pb-4">
                <TabsList className="rounded-full border border-border/10 bg-muted/40 p-1">
                  <TabsTrigger
                    value="AR"
                    className="cursor-pointer rounded-full px-5 font-bold transition-all data-[state=active]:bg-background data-[state=active]:shadow-xs"
                  >
                    {t("arabicTab")}
                  </TabsTrigger>
                  <TabsTrigger
                    value="EN"
                    className="cursor-pointer rounded-full px-5 font-bold transition-all data-[state=active]:bg-background data-[state=active]:shadow-xs"
                  >
                    {t("englishTab")}
                  </TabsTrigger>
                </TabsList>

                {showMissingWarning && (
                  <div className="animate-pulse rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-500">
                    {t("missingTranslation")}
                  </div>
                )}
              </div>

              {/* Arabic Translation Workspace */}
              <TabsContent
                value="AR"
                className="mt-0 space-y-6 focus-visible:outline-hidden"
              >
                <div className="space-y-2">
                  <Label htmlFor="ar-title" className="sr-only">
                    {t("title")}
                  </Label>
                  <textarea
                    id="ar-title"
                    rows={1}
                    className="w-full resize-none border-b border-border/10 bg-transparent py-2 font-sans text-3xl leading-tight font-extrabold tracking-tight text-foreground transition-colors placeholder:text-muted-foreground/35 focus:border-border/40 focus:outline-hidden sm:text-4xl"
                    placeholder={t("titlePlaceholder")}
                    {...form.register(`translations.${arIndex}.title`)}
                  />
                  {form.formState.errors.translations?.[arIndex]?.title && (
                    <p className="text-xs font-medium text-rose-500">
                      {
                        form.formState.errors.translations[arIndex]?.title
                          ?.message
                      }
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="ar-excerpt"
                    className="text-xs font-semibold text-muted-foreground"
                  >
                    {t("excerpt")}
                  </Label>
                  <textarea
                    id="ar-excerpt"
                    rows={2}
                    className="w-full resize-none border-b border-border/10 bg-transparent py-2 font-sans text-sm leading-relaxed text-foreground transition-colors placeholder:text-muted-foreground/35 focus:border-border/40 focus:outline-hidden sm:text-base"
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

                <div className="space-y-3 pt-4">
                  <Label
                    htmlFor="ar-content"
                    className="text-xs font-semibold text-muted-foreground"
                  >
                    {t("content")}
                  </Label>
                  <RichTextEditor
                    id="ar-content"
                    dir="rtl"
                    minHeight={420}
                    placeholder={t("contentPlaceholder")}
                    value={
                      form.getValues(`translations.${arIndex}.content`) || ""
                    }
                    onChange={(html) =>
                      form.setValue(`translations.${arIndex}.content`, html, {
                        shouldDirty: true,
                      })
                    }
                  />
                  {form.formState.errors.translations?.[arIndex]?.content && (
                    <p className="text-xs font-medium text-rose-500">
                      {
                        form.formState.errors.translations[arIndex]?.content
                          ?.message
                      }
                    </p>
                  )}
                </div>

                <div className="max-w-xs space-y-2 pt-4">
                  <Label
                    htmlFor="ar-time"
                    className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"
                  >
                    <Clock size={14} className="text-primary/60" />
                    <span>{t("readingTime")}</span>
                  </Label>
                  <Input
                    id="ar-time"
                    type="number"
                    min={1}
                    className="h-10 rounded-xl border-border/60 focus-visible:ring-primary/20"
                    placeholder={t("readingTimeExample")}
                    {...form.register(
                      `translations.${arIndex}.readingTimeMinutes`,
                      {
                        setValueAs: (v) =>
                          v === "" || v === null || isNaN(Number(v))
                            ? undefined
                            : Number(v),
                      },
                    )}
                  />
                </div>
              </TabsContent>

              {/* English Translation Workspace */}
              <TabsContent
                value="EN"
                className="mt-0 space-y-6 focus-visible:outline-hidden"
                dir="ltr"
              >
                <div className="space-y-2 text-start">
                  <Label htmlFor="en-title" className="sr-only">
                    {t("title")}
                  </Label>
                  <textarea
                    id="en-title"
                    rows={1}
                    className="w-full resize-none border-b border-border/10 bg-transparent py-2 text-start font-sans text-3xl leading-tight font-extrabold tracking-tight text-foreground transition-colors placeholder:text-muted-foreground/35 focus:border-border/40 focus:outline-hidden sm:text-4xl"
                    placeholder={t("titlePlaceholder")}
                    {...form.register(`translations.${enIndex}.title`)}
                  />
                  {form.formState.errors.translations?.[enIndex]?.title && (
                    <p className="text-start text-xs font-medium text-rose-500">
                      {
                        form.formState.errors.translations[enIndex]?.title
                          ?.message
                      }
                    </p>
                  )}
                </div>

                <div className="space-y-2 text-start">
                  <Label
                    htmlFor="en-excerpt"
                    className="text-xs font-semibold text-muted-foreground"
                  >
                    {t("excerpt")}
                  </Label>
                  <textarea
                    id="en-excerpt"
                    rows={2}
                    className="w-full resize-none border-b border-border/10 bg-transparent py-2 text-start font-sans text-sm leading-relaxed text-foreground transition-colors placeholder:text-muted-foreground/35 focus:border-border/40 focus:outline-hidden sm:text-base"
                    placeholder={t("excerptPlaceholder")}
                    {...form.register(`translations.${enIndex}.excerpt`)}
                  />
                  {form.formState.errors.translations?.[enIndex]?.excerpt && (
                    <p className="text-start text-xs font-medium text-rose-500">
                      {
                        form.formState.errors.translations[enIndex]?.excerpt
                          ?.message
                      }
                    </p>
                  )}
                </div>

                <div className="space-y-3 pt-4 text-start">
                  <Label
                    htmlFor="en-content"
                    className="text-xs font-semibold text-muted-foreground"
                  >
                    {t("content")}
                  </Label>
                  <RichTextEditor
                    id="en-content"
                    dir="ltr"
                    minHeight={420}
                    placeholder={t("contentPlaceholder")}
                    value={
                      form.getValues(`translations.${enIndex}.content`) || ""
                    }
                    onChange={(html) =>
                      form.setValue(`translations.${enIndex}.content`, html, {
                        shouldDirty: true,
                      })
                    }
                  />
                  {form.formState.errors.translations?.[enIndex]?.content && (
                    <p className="text-start text-xs font-medium text-rose-500">
                      {
                        form.formState.errors.translations[enIndex]?.content
                          ?.message
                      }
                    </p>
                  )}
                </div>

                <div className="max-w-xs space-y-2 pt-4 text-start">
                  <Label
                    htmlFor="en-time"
                    className="flex items-center justify-start gap-1.5 text-xs font-semibold text-muted-foreground"
                  >
                    <Clock size={14} className="text-primary/60" />
                    <span>{t("readingTime")}</span>
                  </Label>
                  <Input
                    id="en-time"
                    type="number"
                    min={1}
                    className="h-10 rounded-xl border-border/60 text-start focus-visible:ring-primary/20"
                    placeholder={t("readingTimeExample")}
                    {...form.register(
                      `translations.${enIndex}.readingTimeMinutes`,
                      {
                        setValueAs: (v) =>
                          v === "" || v === null || isNaN(Number(v))
                            ? undefined
                            : Number(v),
                      },
                    )}
                  />
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>

        {/* Sidebar Settings Panel (Desktop only) */}
        <aside className="editor-sidebar-animate hidden space-y-6 lg:col-span-4 lg:block">
          <div className="rounded-3xl border border-border/20 bg-card/20 p-6 shadow-2xs backdrop-blur-xs">
            {renderSidebarContent()}
          </div>
        </aside>
      </div>

      {/* Rejection Reason Dialog */}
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
                  {rejectReason.length} / 500
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-border/20 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setRejectDialogOpen(false);
                  setRejectReason("");
                }}
                className="h-9 cursor-pointer rounded-full px-4 text-xs"
              >
                {t("rejectCancel")}
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => rejectMutation.mutate()}
                disabled={
                  rejectMutation.isPending ||
                  rejectReason.trim().length === 0 ||
                  rejectReason.length > 500
                }
                className="h-9 cursor-pointer rounded-full px-5 text-xs font-bold"
              >
                {rejectMutation.isPending && (
                  <Loader2 size={12} className="me-1.5 animate-spin" />
                )}
                {t("rejectConfirm")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </form>
  );
}
