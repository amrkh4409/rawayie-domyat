"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, X, Hash, Check, Tag as TagIcon, Globe } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { createTag, getTags } from "@/lib/api/tags";
import type { Locale } from "@/types/api/enums";
import type { TagView } from "@/types/api/tag";
import { cn } from "@/lib/utils";

/** max 10 — backend ArrayMaxSize(10) on /articles tagIds, §6.7/§14. */
const MAX_TAGS = 10;

/**
 * Tag multi-select for the article editor.
 * When a tag doesn't exist, opens a bilingual creation dialog (Arabic & English)
 * to ensure all created tags maintain bilingual completeness across the platform.
 */
export function TagPicker({
  selectedTags,
  onChange,
  className,
}: {
  selectedTags: TagView[];
  onChange: (tags: TagView[]) => void;
  className?: string;
}) {
  const t = useTranslations("studio.editor");
  const locale = useLocale() as "ar" | "en";
  const apiLocale = locale.toUpperCase() as Locale;

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [nameAr, setNameAr] = useState("");
  const [nameEn, setNameEn] = useState("");

  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ["tags", "search", query],
    queryFn: () =>
      getTags({ search: query || undefined, locale: apiLocale, limit: 10 }),
    enabled: open,
  });

  const createMutation = useMutation({
    mutationFn: ({ ar, en }: { ar: string; en: string }) => {
      const translations: { locale: Locale; name: string }[] = [];
      const trimmedAr = ar.trim();
      const trimmedEn = en.trim();

      if (trimmedAr) {
        translations.push({ locale: "AR", name: trimmedAr });
      }
      if (trimmedEn) {
        translations.push({ locale: "EN", name: trimmedEn });
      }

      if (translations.length === 0) {
        throw new Error("Tag name is required");
      }

      return createTag({ translations });
    },
    onSuccess: (created) => {
      const tag: TagView = {
        id: created.id,
        slug: created.slug,
        name:
          created.translations.find((tr) => tr.locale === apiLocale)?.name ??
          created.translations[0].name,
        isFallbackLocale: !created.translations.some(
          (tr) => tr.locale === apiLocale,
        ),
      };
      onChange([...selectedTags, tag]);
      setQuery("");
      setNameAr("");
      setNameEn("");
      setDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ["tags"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : t("saveError"));
    },
  });

  const atMax = selectedTags.length >= MAX_TAGS;

  function toggleTag(tag: TagView) {
    if (selectedTags.some((sel) => sel.id === tag.id)) {
      onChange(selectedTags.filter((sel) => sel.id !== tag.id));
    } else if (!atMax) {
      onChange([...selectedTags, tag]);
    } else {
      toast.error(t("maxTagsReached"));
    }
  }

  function handleOpenCreateDialog(initialQuery: string) {
    const isArabic = /[\u0600-\u06FF]/.test(initialQuery);
    if (isArabic || locale === "ar") {
      setNameAr(initialQuery);
      setNameEn("");
    } else {
      setNameEn(initialQuery);
      setNameAr("");
    }
    setOpen(false);
    setDialogOpen(true);
  }

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameAr.trim() && !nameEn.trim()) return;
    createMutation.mutate({ ar: nameAr, en: nameEn });
  };

  return (
    <div className={cn("w-full space-y-2.5", className)}>
      {/* ── Selected Tag Chips ── */}
      {selectedTags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedTags.map((tag) => (
            <span
              key={tag.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 ps-2.5 pe-1 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/15 shadow-2xs"
            >
              <Hash size={11} className="text-primary/70 select-none" />
              <span>{tag.name}</span>
              <button
                type="button"
                onClick={() => toggleTag(tag)}
                aria-label={`Remove ${tag.name}`}
                className="flex size-4 items-center justify-center rounded-full text-primary/70 transition-all hover:bg-primary hover:text-primary-foreground cursor-pointer focus:outline-hidden"
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* ── Trigger & Popover ── */}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            disabled={atMax}
            className="h-10 w-full justify-between rounded-xl border-border/50 bg-card/40 px-3 py-2 text-xs font-medium text-foreground transition-all hover:bg-card/70 hover:text-foreground focus:ring-2 focus:ring-primary/20 cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Plus className="size-3.5 text-primary" />
              <span>{t("tags")}</span>
            </div>
            <span className="rounded-full bg-muted/60 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
              {selectedTags.length}/{MAX_TAGS}
            </span>
          </Button>
        </PopoverTrigger>

        <PopoverContent
          align="start"
          className="w-72 p-2.5 rounded-2xl border-border/70 shadow-xl bg-popover"
        >
          <Command>
            <CommandInput
              placeholder={t("tagsPlaceholder")}
              value={query}
              onValueChange={setQuery}
              className="text-xs h-9"
            />
            <CommandList className="max-h-56 p-1.5 space-y-1.5 mt-1">
              <CommandEmpty className="p-2 text-center text-xs text-muted-foreground">
                {query ? (
                  <button
                    type="button"
                    className="flex w-full items-center justify-start gap-2 rounded-xl px-3 py-2.5 text-start text-xs font-semibold text-primary transition-colors hover:bg-primary/10 cursor-pointer"
                    onClick={() => handleOpenCreateDialog(query)}
                  >
                    <Plus size={13} className="text-primary" />
                    <span>+ &quot;{query}&quot;</span>
                  </button>
                ) : null}
              </CommandEmpty>

              {data?.items.map((item) => {
                const isSelected = selectedTags.some((sel) => sel.id === item.id);
                return (
                  <CommandItem
                    key={item.id}
                    onSelect={() => toggleTag(item)}
                    className={cn(
                      "flex items-center justify-between rounded-xl px-3 py-2.5 text-xs cursor-pointer transition-colors my-1",
                      isSelected
                        ? "bg-primary/10 font-bold text-primary"
                        : "hover:bg-accent text-foreground",
                    )}
                  >
                    <div className="flex items-center gap-1.5">
                      <Hash size={12} className="text-muted-foreground" />
                      <span>{item.name}</span>
                    </div>
                    {isSelected && (
                      <Check size={13} className="text-primary font-bold" />
                    )}
                  </CommandItem>
                );
              })}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {/* ── Bilingual Tag Creation Dialog ── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl p-6">
          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <DialogHeader>
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <TagIcon size={16} />
                </div>
                <DialogTitle className="text-base font-bold">
                  {t("createTagDialogTitle")}
                </DialogTitle>
              </div>
              <DialogDescription className="text-xs text-muted-foreground">
                {t("createTagDialogDesc")}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 pt-2">
              {/* Arabic Name Input */}
              <div className="space-y-1.5">
                <Label htmlFor="tag-name-ar" className="text-xs font-bold flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="rounded-sm bg-primary/10 px-1 py-0.2 text-[10px] font-bold text-primary">AR</span>
                    <span>{t("nameAr")}</span>
                  </span>
                  <span className="text-[11px] text-muted-foreground font-normal">{t("arabicTab")}</span>
                </Label>
                <Input
                  id="tag-name-ar"
                  value={nameAr}
                  onChange={(e) => setNameAr(e.target.value)}
                  placeholder={t("tagNameArPlaceholder")}
                  dir="rtl"
                  className="h-9 text-xs rounded-xl"
                  autoFocus
                />
              </div>

              {/* English Name Input */}
              <div className="space-y-1.5">
                <Label htmlFor="tag-name-en" className="text-xs font-bold flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="rounded-sm bg-accent px-1 py-0.2 text-[10px] font-bold text-muted-foreground">EN</span>
                    <span>{t("nameEn")}</span>
                  </span>
                  <span className="text-[11px] text-muted-foreground font-normal">{t("englishTab")}</span>
                </Label>
                <Input
                  id="tag-name-en"
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder={t("tagNameEnPlaceholder")}
                  dir="ltr"
                  className="h-9 text-xs rounded-xl font-sans"
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDialogOpen(false)}
                className="h-8 rounded-xl text-xs"
              >
                {t("cancel")}
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={(!nameAr.trim() && !nameEn.trim()) || createMutation.isPending}
                className="h-8 rounded-xl text-xs font-bold"
              >
                {createMutation.isPending ? t("saving") : t("createTagAction")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}