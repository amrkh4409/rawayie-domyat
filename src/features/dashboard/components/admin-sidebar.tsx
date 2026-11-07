"use client";

import {
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  MessagesSquare,
  Newspaper,
  ScrollText,
  Tags,
  Users,
  Menu as MenuIcon,
  Settings as SettingsIcon,
  ExternalLink,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { Link, usePathname } from "@/i18n/navigation";
import { visibleNavItems } from "@/config/site.config";
import type { UserRole } from "@/types/api/enums";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/shared/brand-logo";

const NAV_ICONS: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  articles: Newspaper,
  comments: MessagesSquare,
  categories: FolderTree,
  tags: Tags,
  media: ImageIcon,
  menus: MenuIcon,
  users: Users,
  settings: SettingsIcon,
  auditLog: ScrollText,
};

const ROLE_STYLES: Record<UserRole, string> = {
  USER: "bg-muted text-muted-foreground border-border",
  AUTHOR: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  EDITOR: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
  ADMIN: "bg-primary/10 text-primary border-primary/20",
  SUPER_ADMIN: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
};

export function AdminSidebar({
  role,
  onNavigate,
  className,
}: {
  role: UserRole;
  onNavigate?: () => void;
  className?: string;
}) {
  const t = useTranslations("admin.nav");
  const siteT = useTranslations("site");
  const roleT = useTranslations("common.role");
  const pathname = usePathname();
  const items = visibleNavItems(role);
  const currentRoleStyle = ROLE_STYLES[role] ?? ROLE_STYLES.EDITOR;

  return (
    <aside
      className={cn(
        "flex h-full flex-col border-e border-border/70 bg-card/80 backdrop-blur-xl text-card-foreground select-none",
        className,
      )}
    >
      {/* Brand Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-border/60 px-5">
        <Link
          href="/admin/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-2.5 transition-opacity hover:opacity-80"
        >
          <BrandLogo size="xs" alt="" className="size-7" />
          <div className="flex flex-col">
            <span translate="no" className="font-heading text-sm font-extrabold tracking-tight text-foreground">
              {siteT("name")}
            </span>
            <span className="text-[10px] font-semibold text-muted-foreground tracking-wider uppercase">
              {t("panel")}
            </span>
          </div>
        </Link>

        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold",
            currentRoleStyle,
          )}
        >
          <ShieldCheck className="size-3" />
          {roleT(role)}
        </span>
      </div>

      {/* Navigation Links */}
      <nav aria-label={t("label")} className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5 scrollbar-thin">
        <div className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground/70">
          {t("mainMenu")}
        </div>
        <ul className="space-y-1">
          {items.map((item) => {
            const Icon = NAV_ICONS[item.key] ?? LayoutDashboard;
            const active = pathname === item.href || (item.href !== "/admin/dashboard" && pathname.startsWith(item.href));

            return (
              <li key={item.key}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 border",
                    active
                      ? "bg-primary text-primary-foreground font-semibold border-primary/40"
                      : "border-transparent text-muted-foreground hover:bg-accent/60 hover:text-foreground hover:border-border/50",
                  )}
                >
                  <Icon
                    className={cn(
                      "size-4 shrink-0 transition-transform duration-200 group-hover:scale-110",
                      active ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground",
                    )}
                    aria-hidden="true"
                  />
                  <span className="truncate">{t(item.key)}</span>
                  {active && (
                    <span className="ms-auto size-1.5 rounded-full bg-primary-foreground/90 animate-pulse" />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Sidebar Footer */}
      <div className="shrink-0 border-t border-border/60 p-3">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center justify-between rounded-xl border border-border/50 bg-background/50 p-2.5 text-xs font-semibold text-muted-foreground transition-all hover:border-primary/40 hover:bg-accent/50 hover:text-foreground"
        >
          <span className="flex items-center gap-2">
            <ExternalLink className="size-3.5 text-primary" />
            <span>{siteT("backToSite")}</span>
          </span>
          <span className="text-[10px] text-muted-foreground/70">{siteT("publicSite")}</span>
        </Link>
      </div>
    </aside>
  );
}