"use client";

import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { HeaderSearch } from "@/components/layout/header-search";
import { UserMenu } from "@/components/layout/user-menu";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import { cn } from "@/lib/utils";

import type { NavMode } from "../nav-config";

interface NavActionsProps {
  mode: NavMode;
  searchOpen: boolean;
  onSearchOpenChange: (open: boolean) => void;
  /** Hide or compact certain controls when space is premium */
  compact?: boolean;
  /** Takeover search style for minimal or editorial headers */
  searchTakeover?: boolean;
  className?: string;
}

export function NavActions({
  mode,
  searchOpen,
  onSearchOpenChange,
  compact = false,
  searchTakeover = false,
  className,
}: NavActionsProps) {
  return (
    <div
      className={cn(
        "flex min-w-0 shrink-0 items-center gap-1.5 sm:gap-2",
        className,
      )}
    >
      {mode === "studio" ? (
        <>
          {/* Theme & Locale Switchers */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            <ThemeToggle />
            <LocaleSwitcher variant="compact" />
          </div>

          <UserMenu />
        </>
      ) : (
        <>
          {/* Search trigger and inline / takeover input */}
          <HeaderSearch
            open={searchOpen}
            onOpenChange={onSearchOpenChange}
            takeover={searchTakeover}
            portal={searchTakeover}
          />

          {!compact && (
            <>
              <ThemeToggle />
              <LocaleSwitcher variant="compact" />
            </>
          )}

          {/* Realtime live notification popover & unread pill */}
          <NotificationBell />

          {/* Redesigned user pill & dropdown */}
          <UserMenu />
        </>
      )}
    </div>
  );
}

