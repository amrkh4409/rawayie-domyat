"use client";

import { Suspense, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { Eye, EyeOff, Lock } from "lucide-react";

import { resetPassword } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/errors";
import { StaggerContainer } from "@/components/shared/gsap-animations";
import { BrandLogo } from "@/components/shared/brand-logo";
import {
  getResetPasswordFormSchema,
  type ResetPasswordInput,
} from "../schema";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Link } from "@/i18n/navigation";

function ResetPasswordFormInner() {
  const siteT = useTranslations("site");
  const t = useTranslations("auth.resetPassword");
  const authT = useTranslations("auth");
  const vt = useTranslations("auth.validation");
  const token = useSearchParams().get("token");
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [showPassword, setShowPassword] = useState(false);

  const schema = useMemo(() => getResetPasswordFormSchema(vt), [vt]);

  const form = useForm<ResetPasswordInput>({
    resolver: zodResolver(schema),
    defaultValues: { newPassword: "" },
  });

  const mutation = useMutation({
    mutationFn: (data: ResetPasswordInput) =>
      resetPassword({ token: token!, newPassword: data.newPassword }),
    onSuccess: () => setStatus("success"),
    onError: (err) => {
      if (
        err instanceof ApiError &&
        (err.statusCode === 400 || err.statusCode === 404)
      ) {
        setStatus("error");
      } else {
        form.setError("root", {
          type: "server",
          message: err.message,
        });
      }
    },
  });

  if (!token) {
    return (
      <div className="space-y-4">
        <Alert variant="destructive" className="rounded-2xl">
          <AlertDescription>{t("invalidToken")}</AlertDescription>
        </Alert>
        <div className="pt-2 text-center">
          <Link
            href="/login"
            className="text-sm font-semibold text-primary hover:underline"
          >
            {t("backToLogin")}
          </Link>
        </div>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="space-y-4 text-center">
        <Alert variant="default" className="rounded-2xl">
          <AlertDescription>{t("success")}</AlertDescription>
        </Alert>
        <div className="pt-2">
          <Link href="/login">
            <Button className="h-12 w-full rounded-full font-bold">
              {t("loginButton")}
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="space-y-4 text-center">
        <Alert variant="destructive" className="rounded-2xl">
          <AlertDescription>{t("invalidToken")}</AlertDescription>
        </Alert>
        <div className="pt-2">
          <Link
            href="/forgot-password"
            className="text-sm font-semibold text-primary hover:underline"
          >
            {t("requestNewLink")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <StaggerContainer selector=".stagger-item" className="space-y-6">
      <div className="mb-2 flex justify-center">
        <Link href="/" className="mb-2 flex items-center gap-2">
          <BrandLogo size="lg" alt="logo" />
          <span className="font-heading text-xl font-normal text-foreground/90 select-none">
            {siteT("name")}
          </span>
        </Link>
      </div>
      <div className="mb-6 h-px bg-linear-to-r from-transparent via-border to-transparent"></div>

      {/* Title Header */}
      <div className="stagger-item space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
          {t("title")}
        </h1>
        <p className="text-sm text-muted-foreground">{t("description")}</p>
      </div>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
          className="space-y-4"
        >
          {form.formState.errors.root && (
            <div className="stagger-item">
              <Alert variant="destructive" className="rounded-2xl">
                <AlertDescription>
                  {form.formState.errors.root.message}
                </AlertDescription>
              </Alert>
            </div>
          )}

          {/* New Password Field */}
          <div className="stagger-item">
            <FormField
              control={form.control}
              name="newPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-semibold flex items-center gap-1.5">
                    <Lock className="size-3.5 text-muted-foreground" />
                    {t("newPassword")}
                  </FormLabel>
                  <div className="relative flex items-center">
                    <FormControl>
                      <Input
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="••••••••"
                        className="h-12 rounded-full pe-12 ps-5 border-border/70 focus-visible:ring-primary/20"
                        {...field}
                      />
                    </FormControl>
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword
                          ? authT("hidePassword")
                          : authT("showPassword")
                      }
                      className="absolute end-4 text-muted-foreground hover:text-foreground transition-colors p-1 cursor-pointer"
                    >
                      {showPassword ? (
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
          </div>

          {/* Submit Button */}
          <div className="stagger-item pt-2">
            <Button
              type="submit"
              disabled={mutation.isPending}
              loading={mutation.isPending}
              className="h-12 w-full rounded-full font-bold transition-all duration-300 shadow-xs"
            >
              {t("submit")}
            </Button>
          </div>
        </form>
      </Form>
    </StaggerContainer>
  );
}

export function ResetPasswordForm() {
  return (
    <Suspense>
      <ResetPasswordFormInner />
    </Suspense>
  );
}
