"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Check, FolderPlus, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createCategory, updateCategory } from "@/lib/api/categories";
import type { CategoryView } from "@/types/api/category";
import { ApiError } from "@/lib/api/errors";
import type { CategoryTreeNode } from "@/lib/utils/category-tree";
import { cn } from "@/lib/utils";

interface TranslationItem {
  locale: "AR" | "EN";
  name: string;
  description?: string;
}

interface FormValues {
  parentId?: string;
  order: number;
  translations: [TranslationItem, TranslationItem];
}

export interface CategoryFormProps {
  categories: CategoryView[];
  category?: CategoryView | CategoryTreeNode | CategoryFormEditCategory | null;
  onCreated?: () => void;
  onUpdated?: () => void;
  onCancel?: () => void;
}

/** Edit source that carries BOTH locales' translations (admin view). */
export interface CategoryFormEditCategory {
  id: string;
  parentId?: string | null;
  order?: number;
  name?: string;
  description?: string | null;
  translations?: { locale: "AR" | "EN"; name: string; description?: string | null }[];
}

export function CategoryForm({
  categories,
  category,
  onCreated,
  onUpdated,
  onCancel,
}: CategoryFormProps) {
  const t = useTranslations("admin.categories");
  const queryClient = useQueryClient();
  const isEditing = Boolean(category?.id);
  const [activeTab, setActiveTab] = useState<"ar" | "en">("ar");

  // Resolve initial values. When the category comes from the admin view it
  // carries full `translations[]` (both AR + EN); otherwise fall back to the
  // flat locale-resolved `name`/`description`. This pre-fills BOTH language
  // tabs on edit instead of leaving the English tab empty (§category edit).
  const translations =
    category && "translations" in category ? (category.translations ?? []) : [];
  const trByName = (locale: "AR" | "EN") =>
    translations.find((tr) => tr.locale === locale);
  const arTr =
    trByName("AR") ??
    (category?.name
      ? { locale: "AR" as const, name: category.name, description: category.description }
      : undefined);
  const enTr = trByName("EN");
  const arInitialName = arTr?.name ?? "";
  const arInitialDesc = arTr?.description ?? category?.description ?? "";
  const enInitialName = enTr?.name ?? "";
  const enInitialDesc = enTr?.description ?? "";

  const form = useForm<FormValues>({
    defaultValues: {
      parentId: category?.parentId ?? undefined,
      order: category?.order ?? 0,
      translations: [
        { locale: "AR", name: arInitialName, description: arInitialDesc },
        { locale: "EN", name: enInitialName, description: enInitialDesc },
      ],
    },
  });

  const mutation = useMutation({
    mutationFn: (values: FormValues) => {
      // Filter out any translation whose name is empty or only whitespace
      const payloadTranslations = values.translations
        .filter((tr) => tr.name && tr.name.trim().length > 0)
        .map((tr) => ({
          locale: tr.locale,
          name: tr.name.trim(),
          ...(tr.description && tr.description.trim().length > 0
            ? { description: tr.description.trim() }
            : {}),
        }));

      // Guard: do not send request if no translation has a name
      if (payloadTranslations.length === 0) {
        throw new Error("يرجى إدخال اسم القسم باللغة العربية أو الإنجليزية على الأقل");
      }

      if (isEditing && category?.id) {
        return updateCategory(category.id, {
          parentId: values.parentId || null,
          order: values.order,
          translations: payloadTranslations,
        });
      }

      return createCategory({
        parentId: values.parentId || null,
        order: values.order,
        translations: payloadTranslations,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
      toast.success(isEditing ? t("toastUpdated") : t("toastCreated"));
      form.reset();
      if (onUpdated) onUpdated();
      if (onCreated) onCreated();
      if (onCancel) onCancel();
    },
    onError: (err) => {
      if (err instanceof ApiError) toast.error(err.message);
      else if (err instanceof Error) toast.error(err.message);
    },
  });

  // Filter out the category itself from parent choices when editing
  const availableParents = categories.filter((c) => !category || c.id !== category.id);

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
        className="space-y-5"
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
            className={cn("space-y-4 pt-3", activeTab !== "ar" && "hidden")}
          >
            <FormField
              control={form.control}
              name="translations.0.name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-bold text-foreground">
                    {t("nameArLabel")}
                  </FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder={t("nameArPlaceholder")}
                      className="rounded-xl bg-background text-xs sm:text-sm"
                      aria-label={t("nameArAria")}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="translations.0.description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-bold text-foreground">
                    {t("descriptionArLabel")}
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      value={field.value ?? ""}
                      placeholder={t("descriptionArPlaceholder")}
                      rows={3}
                      className="rounded-xl bg-background resize-none text-xs sm:text-sm"
                      aria-label={t("descriptionArAria")}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </TabsContent>

          {/* English Tab */}
          <TabsContent
            value="en"
            forceMount
            className={cn("space-y-4 pt-3", activeTab !== "en" && "hidden")}
          >
            <FormField
              control={form.control}
              name="translations.1.name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-bold text-foreground">
                    {t("nameEnLabel")}
                  </FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder={t("nameEnPlaceholder")}
                      className="rounded-xl bg-background text-xs sm:text-sm"
                      aria-label={t("nameEnAria")}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="translations.1.description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-bold text-foreground">
                    {t("descriptionEnLabel")}
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      value={field.value ?? ""}
                      placeholder={t("descriptionEnPlaceholder")}
                      rows={3}
                      className="rounded-xl bg-background resize-none text-xs sm:text-sm"
                      aria-label={t("descriptionEnAria")}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </TabsContent>
        </Tabs>

        {/* Parent Category & Order Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-border/50">
          <FormField
            control={form.control}
            name="parentId"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-bold text-foreground">
                  {t("parent")}
                </FormLabel>
                <Select
                  value={field.value ?? "NONE"}
                  onValueChange={(val) => field.onChange(val === "NONE" ? undefined : val)}
                >
                  <FormControl>
                    <SelectTrigger className="rounded-xl bg-background text-xs">
                      <SelectValue placeholder={t("noParent")} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="rounded-xl">
                    <SelectItem value="NONE">{t("noParent")}</SelectItem>
                    {availableParents.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription className="text-[11px]">
                  {t("parentHint")}
                </FormDescription>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="order"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-bold text-foreground">
                  {t("order")}
                </FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    {...field}
                    onChange={(e) => field.onChange(Number(e.target.value))}
                    className="rounded-xl bg-background text-xs sm:text-sm"
                  />
                </FormControl>
                <FormDescription className="text-[11px]">
                  {t("orderHint")}
                </FormDescription>
              </FormItem>
            )}
          />
        </div>

        {/* Footer: Save & Cancel Buttons */}
        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-border/60">
          {onCancel && (
            <Button
              type="button"
              variant="outline"
              disabled={mutation.isPending}
              onClick={onCancel}
              className="rounded-xl px-4 text-xs font-semibold border-border/80 hover:bg-accent"
            >
              <span>{t("cancel")}</span>
            </Button>
          )}

          <Button
            type="submit"
            disabled={mutation.isPending}
            className="rounded-xl font-bold gap-1.5 border border-primary/50 bg-primary text-primary-foreground hover:bg-primary/90 px-5 text-xs transition-colors"
          >
            {mutation.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : isEditing ? (
              <Check className="size-4" />
            ) : (
              <FolderPlus className="size-4" />
            )}
            <span>
              {mutation.isPending
                ? t("saving")
                : isEditing
                  ? t("saveChanges")
                  : t("newCategory")}
            </span>
          </Button>
        </div>
      </form>
    </Form>
  );
}
