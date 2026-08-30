"use client";

import { Mail, UserCheck } from "lucide-react";

import { useSession } from "@/providers/session-provider";
import { RoleBadge } from "@/components/shared/status-badge";
import { FadeInUp } from "@/components/shared/gsap-animations";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

import { ProfileEditForm } from "./profile-edit-form";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "؟";
  if (parts.length === 1) return parts[0].slice(0, 2);
  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("");
}

export function ProfileScreen() {
  const { user, isLoading } = useSession();

  if (isLoading || !user) {
    return (
      <div className="space-y-6" aria-hidden>
        <div className="space-y-2">
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-48 rounded-3xl" />
        <Skeleton className="h-96 rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Profile Banner Card */}
      <FadeInUp>
        <div className="relative rounded-3xl overflow-hidden border border-border/50 bg-card shadow-sm">
          {/* Decorative Cover */}
          <div className="relative h-36 sm:h-44 bg-linear-to-r from-primary/25 via-primary/10 to-accent/30">
            <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-size-[32px_32px] opacity-15" />
            <div className="absolute inset-0 bg-linear-to-t from-background/90 via-background/40 to-transparent" />
          </div>

          {/* Avatar and Profile Meta */}
          <div className="relative px-6 pb-6 -mt-12 sm:-mt-16 flex flex-col sm:flex-row gap-5 items-start sm:items-end">
            <div className="relative shrink-0">
              <Avatar className="size-24 sm:size-28 rounded-3xl border-4 border-background shadow-xl bg-muted">
                {user.avatarUrl ? (
                  <AvatarImage
                    src={user.avatarUrl}
                    alt={user.name}
                    className="object-cover rounded-3xl"
                  />
                ) : null}
                <AvatarFallback className="text-3xl font-extrabold text-primary bg-primary/10 rounded-3xl">
                  {getInitials(user.name)}
                </AvatarFallback>
              </Avatar>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground truncate">
                  {user.name}
                </h1>
                <RoleBadge role={user.role} />
              </div>

              <div className="flex flex-wrap items-center gap-4 mt-2 text-xs sm:text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5" dir="ltr">
                  <Mail className="size-3.5 text-muted-foreground" />
                  {user.email}
                </span>
                <span className="flex items-center gap-1.5">
                  <UserCheck className="size-3.5 text-primary" />
                  {user.role}
                </span>
              </div>
            </div>
          </div>
        </div>
      </FadeInUp>

      {/* Profile Edit Form Card */}
      <FadeInUp delay={0.08}>
        <ProfileEditForm user={user} />
      </FadeInUp>
    </div>
  );
}