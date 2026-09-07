"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, Loader2, LogOut, ShieldAlert, Lock, Eye, EyeOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";

import { changePassword, logout, logoutAll } from "@/lib/api/auth";
import { isApiError } from "@/lib/api/errors";
import { changePasswordSchema, getChangePasswordSchema } from "@/features/auth/schema";
import { useRouter } from "@/i18n/navigation";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { FadeInUp } from "@/components/shared/gsap-animations";

type PasswordFormValues = z.infer<typeof changePasswordSchema>;

export function SecurityPanel() {
  const t = useTranslations("account.security.password");
  const at = useTranslations("account.security.actions");
  const ct = useTranslations("common.actions");
  const authT = useTranslations("auth");
  const vt = useTranslations("auth.validation");
  const router = useRouter();
  const { refetch } = useSession();

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const schema = useMemo(() => getChangePasswordSchema(vt), [vt]);

  const form = useForm<PasswordFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: "", newPassword: "" },
  });

  const changeMutation = useMutation({
    mutationFn: ({ currentPassword, newPassword }: PasswordFormValues) =>
      changePassword({ currentPassword, newPassword }),
    onSuccess: () => {
      toast.success(t("changed"));
      router.push("/login");
    },
    onError: (err) => {
      if (isApiError(err) && err.statusCode === 401) {
        toast.error(t("currentIncorrect"));
      } else {
        toast.error(isApiError(err) ? err.message : t("changeFailed"));
      }
    },
  });

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      toast.success(at("loggedOut"));
      refetch();
      router.push("/login");
    },
    onError: (err) => {
      toast.error(isApiError(err) ? err.message : at("logoutFailed"));
    },
  });

  const logoutAllMutation = useMutation({
    mutationFn: logoutAll,
    onSuccess: () => {
      toast.success(at("loggedOutAll"));
      refetch();
      router.push("/login");
    },
    onError: (err) => {
      toast.error(isApiError(err) ? err.message : at("logoutFailed"));
    },
  });

  return (
    <div className="space-y-6">
      {/* Change Password Card */}
      <FadeInUp>
        <Card className="rounded-3xl border-border/50 bg-card shadow-sm">
          <CardHeader className="p-6 pb-4">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <KeyRound className="size-4.5" aria-hidden />
              </div>
              <div>
                <CardTitle className="text-xl font-bold">
                  {t("heading")}
                </CardTitle>
                <CardDescription className="text-xs">{t("description")}</CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-6 pt-2">
            <Form {...form}>
              <form
                noValidate
                onSubmit={form.handleSubmit((values) =>
                  changeMutation.mutate(values),
                )}
                className="space-y-5 max-w-lg"
              >
                <FormField
                  control={form.control}
                  name="currentPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-semibold flex items-center gap-1.5">
                        <Lock className="size-3.5 text-muted-foreground" />
                        {t("currentPassword")}
                      </FormLabel>
                      <div className="relative flex items-center">
                        <FormControl>
                          <Input
                            dir="ltr"
                            type={showCurrentPassword ? "text" : "password"}
                            autoComplete="current-password"
                            className="rounded-full h-12 pe-12 ps-5 border-border/60 focus-visible:ring-primary/20"
                            {...field}
                          />
                        </FormControl>
                        <button
                          type="button"
                          onClick={() => setShowCurrentPassword((prev) => !prev)}
                          aria-label={
                            showCurrentPassword
                              ? authT("hidePassword")
                              : authT("showPassword")
                          }
                          className="absolute end-4 text-muted-foreground hover:text-foreground transition-colors p-1"
                        >
                          {showCurrentPassword ? (
                            <EyeOff className="size-4.5" aria-hidden />
                          ) : (
                            <Eye className="size-4.5" aria-hidden />
                          )}
                        </button>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="newPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-semibold flex items-center gap-1.5">
                        <KeyRound className="size-3.5 text-muted-foreground" />
                        {t("newPassword")}
                      </FormLabel>
                      <div className="relative flex items-center">
                        <FormControl>
                          <Input
                            dir="ltr"
                            type={showNewPassword ? "text" : "password"}
                            autoComplete="new-password"
                            className="rounded-full h-12 pe-12 ps-5 border-border/60 focus-visible:ring-primary/20"
                            {...field}
                          />
                        </FormControl>
                        <button
                          type="button"
                          onClick={() => setShowNewPassword((prev) => !prev)}
                          aria-label={
                            showNewPassword
                              ? authT("hidePassword")
                              : authT("showPassword")
                          }
                          className="absolute end-4 text-muted-foreground hover:text-foreground transition-colors p-1"
                        >
                          {showNewPassword ? (
                            <EyeOff className="size-4.5" aria-hidden />
                          ) : (
                            <Eye className="size-4.5" aria-hidden />
                          )}
                        </button>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="pt-2">
                  <Button
                    type="submit"
                    disabled={changeMutation.isPending}
                    className="rounded-full h-12 px-7 gap-2 font-bold shadow-xs"
                  >
                    {changeMutation.isPending ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden />
                    ) : (
                      <KeyRound className="size-4" aria-hidden />
                    )}
                    {t("change")}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </FadeInUp>

      {/* Session Management Card */}
      <FadeInUp delay={0.06}>
        <Card className="rounded-3xl border-border/50 bg-card shadow-sm">
          <CardHeader className="p-6 pb-4">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-full bg-destructive/10 flex items-center justify-center text-destructive">
                <LogOut className="size-4.5" aria-hidden />
              </div>
              <div>
                <CardTitle className="text-xl font-bold">
                  {at("heading")}
                </CardTitle>
                <CardDescription className="text-xs">{at("logoutAllDesc")}</CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-6 pt-2 flex flex-wrap items-center gap-3">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="destructive"
                  disabled={logoutAllMutation.isPending}
                  className="rounded-full h-11 px-6 gap-2 font-semibold shadow-xs"
                >
                  {logoutAllMutation.isPending ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <ShieldAlert className="size-4" aria-hidden />
                  )}
                  {at("logoutAll")}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-3xl">
                <AlertDialogHeader>
                  <AlertDialogTitle>{at("logoutAllConfirm")}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {at("logoutAllDesc")}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="rounded-full">{ct("cancel")}</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => logoutAllMutation.mutate()}
                    className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90 gap-2"
                  >
                    {at("logoutAll")}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <Button
              variant="outline"
              disabled={logoutMutation.isPending}
              onClick={() => logoutMutation.mutate()}
              className="rounded-full h-11 px-6 gap-2 font-semibold border-border/60 hover:bg-accent"
            >
              {logoutMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <LogOut className="size-4" aria-hidden />
              )}
              {at("logout")}
            </Button>
          </CardContent>
        </Card>
      </FadeInUp>
    </div>
  );
}