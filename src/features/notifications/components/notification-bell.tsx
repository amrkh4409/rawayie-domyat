"use client";

import { useState } from "react";
import { Bell } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { useUnreadCount } from "../hooks/use-unread-count";
import { NotificationPanel } from "./notification-panel";
import { useSession } from "@/providers/session-provider";
import { cn } from "@/lib/utils";

export function NotificationBell() {
  const t = useTranslations("account.notifications");
  const commonT = useTranslations("common");
  const { user } = useSession();
  const { data } = useUnreadCount();
  const [open, setOpen] = useState(false);

  if (!user) return null;

  const count = data ?? 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            "relative size-9 rounded-xl transition-all duration-200",
            "text-muted-foreground hover:text-primary hover:bg-primary/10",
            open && "bg-primary/10 text-primary ring-2 ring-primary/25 shadow-xs",
            count > 0 && "text-foreground font-semibold"
          )}
          aria-label={
            count > 0
              ? commonT("nav.unreadCount", { count })
              : t("title")
          }
        >
          <Bell className={cn("size-4.5 transition-transform duration-200", open && "scale-105")} />
          {count > 0 && (
            <span
              className={cn(
                "absolute -top-1 -end-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground shadow-xs ring-2 ring-background",
                "animate-in zoom-in-75 duration-200"
              )}
            >
              {count > 99 ? "99+" : count}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[360px] sm:w-[410px] p-0 rounded-2xl shadow-2xl border-border/70 bg-popover/95 backdrop-blur-xl overflow-hidden focus:outline-none"
        align="end"
        sideOffset={8}
      >
        <NotificationPanel onNavigate={() => setOpen(false)} unreadCount={count} />
      </PopoverContent>
    </Popover>
  );
}
