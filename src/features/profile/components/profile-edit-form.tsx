"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save, User, AlignLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { isApiError } from "@/lib/api/errors";
import { updateMe } from "@/lib/api/users";
import type { SafeUser } from "@/types/api/user";
import { useSession } from "@/providers/session-provider";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const profileFormSchema = z.object({
  name: z.string().min(1).max(100),
  bio: z.string().max(500),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

export function ProfileEditForm({ user }: { user: SafeUser }) {
  const t = useTranslations("account.profile.edit");
  const it = useTranslations("account.profile.info");
  const { refetch } = useSession();

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: user.name,
      bio: "",
    },
  });

  const isDirty = form.formState.isDirty;

  async function onSubmit(values: ProfileFormValues) {
    const name = values.name.trim();
    const bio = values.bio.trim();
    try {
      const updated = await updateMe({
        name,
        bio: bio.length > 0 ? bio : null,
      });
      toast.success(t("saved"));
      form.reset({
        name: updated.name,
        bio,
      });
      refetch();
    } catch (err) {
      toast.error(isApiError(err) ? err.message : t("saveFailed"));
    }
  }

  return (
    <Card className="rounded-3xl border-border/50 bg-card shadow-sm">
      <CardHeader className="p-6 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="size-9 rounded-full bg-primary/10 flex items-center justify-center text-primary">
            <User className="size-4.5" />
          </div>
          <div>
            <CardTitle className="text-xl font-bold">{t("heading")}</CardTitle>
            <CardDescription className="text-xs">{it("editHint")}</CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 pt-2">
        <Form {...form}>
          <form
            noValidate
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-5"
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-semibold flex items-center gap-1.5">
                    {t("nameLabel")}
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t("namePlaceholder")}
                      autoComplete="name"
                      className="rounded-full h-12 px-5 border-border/60 focus-visible:ring-primary/20"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="bio"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-semibold flex items-center gap-1.5">
                    <AlignLeft className="size-3.5 text-muted-foreground" />
                    {t("bioLabel")}
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      rows={4}
                      placeholder="..."
                      className="rounded-2xl p-4 border-border/60 focus-visible:ring-primary/20 resize-none"
                      {...field}
                    />
                  </FormControl>
                  <div className="flex items-center justify-between text-xs text-muted-foreground mt-1">
                    <span>{t("bioHelp")}</span>
                    <span className="font-mono">{`${field.value.length}/500`}</span>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="pt-2">
              <Button
                type="submit"
                disabled={!isDirty || form.formState.isSubmitting}
                className="rounded-full h-12 px-7 gap-2 font-bold shadow-xs"
              >
                {form.formState.isSubmitting ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Save className="size-4" aria-hidden />
                )}
                {t("save")}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}