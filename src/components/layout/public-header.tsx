"use client";

import { MenuIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Link } from "@/i18n/navigation";
import type { SafeUser } from "@/types/api/user";

export function PublicHeader({ user }: { user: SafeUser | null }) {
  const t = useTranslations("common.nav");
  const siteT = useTranslations("site");
  const [open, setOpen] = useState(false);

  const links = [
    { href: "/", label: t("home") },
    { href: "/articles", label: t("articles") },
    { href: "/categories", label: t("categories") },
    { href: "/search", label: t("search") },
  ] as const;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="font-heading text-lg font-bold">{siteT("name")}</span>
        </Link>

        <nav
          aria-label={t("home")}
          className="hidden items-center gap-6 text-sm font-medium md:flex"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-muted-foreground hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LocaleSwitcher />
          <ThemeToggle />
          {user ? (
            <Link href="/profile">
              <Button variant="secondary" size="sm">
                {t("profile")}
              </Button>
            </Link>
          ) : (
            <Link href="/login">
              <Button variant="default" size="sm">
                {t("login")}
              </Button>
            </Link>
          )}

          {/* Mobile nav drawer */}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="md:hidden"
                aria-label={t("home")}
              >
                <MenuIcon />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72">
              <nav className="flex flex-col gap-4 pt-8">
                {links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className="text-base font-medium text-muted-foreground hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                ))}
                <div className="pt-2">
                  {user ? (
                    <Link href="/profile" onClick={() => setOpen(false)}>
                      <Button variant="secondary" className="w-full">
                        {t("profile")}
                      </Button>
                    </Link>
                  ) : (
                    <Link href="/login" onClick={() => setOpen(false)}>
                      <Button variant="default" className="w-full">
                        {t("login")}
                      </Button>
                    </Link>
                  )}
                </div>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}