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
import { Badge } from "@/components/ui/badge";
import { useUnreadCount } from "../hooks/use-unread-count";
import { NotificationPanel } from "./notification-panel";
import { useSession } from "@/providers/session-provider";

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
          className="relative"
          aria-label={
            count > 0
              ? commonT("nav.unreadCount", { count })
              : t("title")
          }
        >
          <Bell className="size-5" />
          {count > 0 && (
            <Badge
              variant="destructive"
              className="absolute -end-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px]"
            >
              {count > 99 ? "99+" : count}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <NotificationPanel onNavigate={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}
