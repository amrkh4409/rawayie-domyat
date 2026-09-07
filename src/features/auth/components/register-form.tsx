"use client";

import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";

import { register } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/errors";
import { useSession } from "@/providers/session-provider";
import { registerSchema, type RegisterInput } from "../schema";
import { StaggerContainer } from "@/components/shared/gsap-animations";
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

function RegisterFormInner() {
  const t = useTranslations("auth.register");
  const siteT = useTranslations("site");
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refetch } = useSession();
  const [showVerifyBanner, setShowVerifyBanner] = useState(false);

  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  const mutation = useMutation({
    mutationFn: register,
    onSuccess: () => {
      refetch();
      setShowVerifyBanner(true);
      // see login-form — strip a locale prefix from ?next so next-intl's
      // router.push doesn't double it.
      const rawNext = searchParams.get("next") ?? "/";
      const next =
        rawNext.replace(new RegExp(`^/${locale}(?=/|$)`), "") || "/";
      router.push(next);
    },
    onError: (err) => {
      if (err instanceof ApiError && err.statusCode === 409) {
        form.setError("email", {
          type: "server",
          message: err.message,
        });
      } else {
        form.setError("root", {
          type: "server",
          message: err.message,
        });
      }
    },
  });

  return (
    <StaggerContainer selector=".stagger-item" className="space-y-6">
      {/* Brand Logo & Title Header */}
      <div className="stagger-item space-y-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground/85">
            {t("title")}
          </h1>
          <p className="text-sm text-muted-foreground">{siteT("tagline")}</p>
        </div>
      </div>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
          className="space-y-4"
        >
          {showVerifyBanner && (
            <div className="stagger-item">
              <Alert variant="default" className="rounded-xl">
                <AlertDescription>{t("verifyBanner")}</AlertDescription>
              </Alert>
            </div>
          )}
          {form.formState.errors.root && (
            <div className="stagger-item">
              <Alert variant="destructive" className="rounded-xl">
                <AlertDescription>
                  {form.formState.errors.root.message}
                </AlertDescription>
              </Alert>
            </div>
          )}

          {/* Name Field */}
          <div className="stagger-item">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-semibold">
                    {t("name")}
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="text"
                      autoComplete="name"
                      placeholder={t("namePlaceholder")}
                      className="h-12 rounded-full border-border/70 px-4 text-base"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Email Field */}
          <div className="stagger-item">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-semibold">
                    {t("email")}
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      autoComplete="email"
                      placeholder="name@example.com"
                      className="h-12 rounded-full border-border/70 px-4 text-base"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Password Field */}
          <div className="stagger-item">
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-semibold">
                    {t("password")}
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      autoComplete="new-password"
                      placeholder="••••••••"
                      className="h-12 rounded-full border-border/70 px-4 text-base"
                      {...field}
                    />
                  </FormControl>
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
              className="h-12 w-full rounded-full text-base font-bold transition-all duration-300"
            >
              {t("submit")}
            </Button>
          </div>
        </form>
      </Form>

      {/* Footer Link */}
      <div className="stagger-item pt-2 text-center text-sm text-muted-foreground">
        <span>{t("hasAccount")} </span>
        <Link
          href="/login"
          className="font-semibold text-primary hover:underline"
        >
          {t("loginLink")}
        </Link>
      </div>
    </StaggerContainer>
  );
}

export function RegisterForm() {
  return (
    <Suspense>
      <RegisterFormInner />
    </Suspense>
  );
}
