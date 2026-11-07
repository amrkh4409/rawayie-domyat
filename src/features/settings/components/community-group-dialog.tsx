"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CommunityGroup, CreateCommunityGroupInput } from "@/types/api/settings";
import { PlatformIcon } from "./platform-icons";

interface CommunityGroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  group?: CommunityGroup | null;
  onSave: (values: CreateCommunityGroupInput) => Promise<void>;
  isLoading?: boolean;
}

export function CommunityGroupDialog({
  open,
  onOpenChange,
  group,
  onSave,
  isLoading = false,
}: CommunityGroupDialogProps) {
  const t = useTranslations("admin.settings.community");
  const commonT = useTranslations("common");

  const form = useForm<CreateCommunityGroupInput>({
    defaultValues: {
      name: "",
      description: "",
      platform: "FACEBOOK",
      url: "",
      isPrimary: false,
      isActive: true,
      order: 0,
    },
  });

  useEffect(() => {
    if (group) {
      form.reset({
        name: group.name,
        description: group.description ?? "",
        platform: group.platform,
        url: group.url,
        isPrimary: group.isPrimary,
        isActive: group.isActive,
        order: group.order,
      });
    } else {
      form.reset({
        name: "",
        description: "",
        platform: "FACEBOOK",
        url: "",
        isPrimary: false,
        isActive: true,
        order: 0,
      });
    }
  }, [group, form]);

  const handleSubmit = async (values: CreateCommunityGroupInput) => {
    await onSave(values);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {group ? t("editGroupTitle") : t("addGroupTitle")}
          </DialogTitle>
          <DialogDescription>
            {t("dialogDescription")}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4 py-2">
            {/* Platform Select */}
            <FormField
              control={form.control}
              name="platform"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("platform")}</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t("selectPlatform")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="FACEBOOK">
                        <div className="flex items-center gap-2">
                          <PlatformIcon platform="FACEBOOK" className="size-4 text-blue-600" />
                          <span>{t("platforms.facebook")}</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="WHATSAPP">
                        <div className="flex items-center gap-2">
                          <PlatformIcon platform="WHATSAPP" className="size-4 text-emerald-600" />
                          <span>{t("platforms.whatsapp")}</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="TELEGRAM">
                        <div className="flex items-center gap-2">
                          <PlatformIcon platform="TELEGRAM" className="size-4 text-sky-500" />
                          <span>{t("platforms.telegram")}</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="DISCORD">
                        <div className="flex items-center gap-2">
                          <PlatformIcon platform="DISCORD" className="size-4 text-indigo-500" />
                          <span>{t("platforms.discord")}</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="OTHER">
                        <div className="flex items-center gap-2">
                          <PlatformIcon platform="OTHER" className="size-4 text-muted-foreground" />
                          <span>{t("platforms.other")}</span>
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Name */}
            <FormField
              control={form.control}
              name="name"
              rules={{ required: true }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("name")}</FormLabel>
                  <FormControl>
                    <Input placeholder={t("namePlaceholder")} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* URL */}
            <FormField
              control={form.control}
              name="url"
              rules={{ required: true }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("url")}</FormLabel>
                  <FormControl>
                    <Input placeholder="https://facebook.com/groups/..." dir="ltr" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Description */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("description")}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t("descriptionPlaceholder")}
                      className="resize-none"
                      rows={2}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Primary Toggle */}
            <FormField
              control={form.control}
              name="isPrimary"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between rounded-xl border border-border/70 p-3 bg-muted/20">
                  <div className="space-y-0.5">
                    <FormLabel className="text-sm font-semibold">{t("isPrimary")}</FormLabel>
                    <FormDescription className="text-xs">
                      {t("isPrimaryDesc")}
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            {/* Active Toggle */}
            <FormField
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between rounded-xl border border-border/70 p-3 bg-muted/20">
                  <div className="space-y-0.5">
                    <FormLabel className="text-sm font-semibold">{t("isActive")}</FormLabel>
                    <FormDescription className="text-xs">
                      {t("isActiveDesc")}
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isLoading}
              >
                {commonT("cancel")}
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? commonT("saving") : commonT("save")}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

