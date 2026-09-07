"use client";

import { Suspense, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useLocale } from "next-intl";
import { useRouter, Link } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { Eye, EyeOff } from "lucide-react";

import { login } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/errors";
import { useSession } from "@/providers/session-provider";
import { getLoginSchema, type LoginInput } from "../schema";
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

function LoginFormInner() {
  const t = useTranslations("auth.login");
  const authT = useTranslations("auth");
  const vt = useTranslations("auth.validation");
  const siteT = useTranslations("site");
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refetch } = useSession();
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const schema = useMemo(() => getLoginSchema(vt), [vt]);

  const form = useForm<LoginInput>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  const mutation = useMutation({
    mutationFn: login,
    onSuccess: () => {
      refetch();
      // next can carry a locale prefix (`/en/admin/...`) because the auth
      // gates store the full locale-prefixed path in ?next. next-intl's
      // router.push rebases onto the active locale, so strip an existing
      // prefix to avoid doubling it (`/en/en/...`).
      const rawNext = searchParams.get("next") ?? "/";
      const next =
        rawNext.replace(new RegExp(`^/${locale}(?=/|$)`), "") || "/";
      router.push(next);
    },
    onError: (err) => {
      if (err instanceof ApiError && err.statusCode === 401) {
        setFormError(t("invalidCredentials"));
      } else if (err instanceof ApiError && err.statusCode === 403) {
        setFormError(err.message);
      } else {
        setFormError(null);
      }
    },
  });

  return (
    <StaggerContainer selector=".stagger-item" className="space-y-6">
      <div className="stagger-item mb-6">
        <div className=" space-y-1">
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
          {formError && (
            <div className="stagger-item">
              <Alert variant="destructive" className="rounded-xl">
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            </div>
          )}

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
                      className="h-12 rounded-full border-border px-4 text-base"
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
                  <div className="flex items-center justify-between">
                    <FormLabel className="text-sm font-semibold">
                      {t("password")}
                    </FormLabel>
                    <Link
                      href="/forgot-password"
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      {t("forgotPassword")}
                    </Link>
                  </div>
                  <div className="relative flex items-center">
                    <FormControl>
                      <Input
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        placeholder="••••••••"
                        className="h-12 rounded-full border-border/70 pe-12 ps-4 text-base"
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
              className="h-12 w-full rounded-full text-base font-bold transition-all duration-300"
            >
              {t("submit")}
            </Button>
          </div>
        </form>
      </Form>

      {/* Footer Link */}
      <div className="stagger-item pt-2 text-center text-sm text-muted-foreground">
        <span>{t("noAccount")} </span>
        <Link
          href="/register"
          className="font-semibold text-primary hover:underline"
        >
          {t("registerLink")}
        </Link>
      </div>
    </StaggerContainer>
  );
}

export function LoginForm() {
  return (
    <Suspense>
      <LoginFormInner />
    </Suspense>
  );
}
