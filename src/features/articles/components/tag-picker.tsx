"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

/** max 10 — backend ArrayMaxSize(10) on /articles tagIds, §6.7/§14. */
const MAX_TAGS = 10;

/**
 * Tag multi-select for the article editor. Search hits /tags (create-or-return
 * backend); when nothing matches, the inline "+ create" row (a first-class
 * editor flow, §20) creates the tag before attaching it. Exporting the whole
 * TagView up means the caller never re-fetches just to put a badge in a list.
 */
export function TagPicker({
  selectedTags,
  onChange,
}: {
  selectedTags: TagView[];
  onChange: (tags: TagView[]) => void;
}) {
  const t = useTranslations("studio.editor");
  const locale = useLocale() as "ar" | "en";
  const apiLocale = locale.toUpperCase() as Locale;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ["tags", "search", query],
    queryFn: () =>
      getTags({ search: query || undefined, locale: apiLocale, limit: 10 }),
    enabled: open,
  });

  const createMutation = useMutation({
    // Body-based contract: { translations[] } — POST /tags always answers 201
    // with the existing tag when the name already exists (create-or-return).
    mutationFn: (name: string) =>
      createTag({ translations: [{ locale: apiLocale, name }] }),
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
      queryClient.invalidateQueries({ queryKey: ["tags"] });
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

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {selectedTags.map((tag) => (
          <Badge key={tag.id} variant="secondary" className="gap-1">
            {tag.name}
            <button
              type="button"
              onClick={() => toggleTag(tag)}
              aria-label={`Remove ${tag.name}`}
            >
              <X className="size-3" />
            </button>
          </Badge>
        ))}
      </div>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" size="sm" disabled={atMax}>
            <Plus className="size-4" /> {t("tags")}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-64 p-0">
          <Command>
            <CommandInput
              placeholder={t("tagsPlaceholder")}
              value={query}
              onValueChange={setQuery}
            />
            <CommandList>
              <CommandEmpty>
                {query ? (
                  <button
                    type="button"
                    className="w-full px-3 py-2 text-start text-sm hover:bg-accent"
                    onClick={() => createMutation.mutate(query)}
                  >
                    + &quot;{query}&quot;
                  </button>
                ) : null}
              </CommandEmpty>
              {data?.items.map((tag) => (
                <CommandItem key={tag.id} onSelect={() => toggleTag(tag)}>
                  {tag.name}
                </CommandItem>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}