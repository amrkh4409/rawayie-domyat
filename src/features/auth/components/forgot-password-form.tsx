"use client";

import { Suspense, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useMutation } from "@tanstack/react-query";
import { Link } from "@/i18n/navigation";

import { forgotPassword } from "@/lib/api/auth";
import { getForgotPasswordSchema, type ForgotPasswordInput } from "../schema";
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

function ForgotPasswordFormInner() {
  const t = useTranslations("auth.forgotPassword");
  const vt = useTranslations("auth.validation");
  const [sent, setSent] = useState(false);

  const schema = useMemo(() => getForgotPasswordSchema(vt), [vt]);

  const form = useForm<ForgotPasswordInput>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  const mutation = useMutation({
    mutationFn: forgotPassword,
    onSuccess: () => {
      setSent(true);
    },
    onError: () => {
      setSent(true); // Always show "sent" — never reveal whether the email exists
    },
  });

  return (
    <StaggerContainer selector=".stagger-item" className="space-y-6">
      {/* Title Header */}
      <div className="stagger-item space-y-2 ">
        <h1 className="text-2xl font-extrabold text-foreground/85 tracking-tight">
          {t("title")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t("description")}
        </p>
      </div>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
          className="space-y-4"
        >
          {sent ? (
            <div className="stagger-item">
              <Alert variant="default" className="rounded-xl">
                <AlertDescription>{t("sent")}</AlertDescription>
              </Alert>
            </div>
          ) : (
            <>
              <div className="stagger-item">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-semibold">{t("email")}</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          autoComplete="email"
                          placeholder="name@example.com"
                          className="rounded-full border-border/70 h-12"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="stagger-item pt-2">
                <Button
                  type="submit"
                  disabled={mutation.isPending}
                  loading={mutation.isPending}
                  className="w-full rounded-full h-12 font-bold  transition-all duration-300"
                >
                  {t("submit")}
                </Button>
              </div>
            </>
          )}
        </form>
      </Form>

      {/* Footer Link */}
      <div className="stagger-item text-center text-sm text-muted-foreground pt-2">
        <Link href="/login" className="font-semibold text-primary hover:underline">
          {t("backToLogin")}
        </Link>
      </div>
    </StaggerContainer>
  );
}

export function ForgotPasswordForm() {
  return (
    <Suspense>
      <ForgotPasswordFormInner />
    </Suspense>
  );
}
