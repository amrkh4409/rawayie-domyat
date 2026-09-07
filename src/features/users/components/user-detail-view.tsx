"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Fingerprint,
  Info,
  Shield,
  UserCheck,
  UserX,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { RoleAssignDialog } from "@/features/users/components/role-assign-dialog";
import { BanToggleDialog } from "@/features/users/components/ban-toggle-dialog";
import { DeleteUserDialog } from "@/features/users/components/delete-user-dialog";
import { canDelete } from "@/lib/auth/role-permissions";
import { formatDate } from "@/lib/utils/format-date";
import { cn } from "@/lib/utils";
import type { AdminUserDetail } from "@/types/api/user";
import type { UserRole } from "@/types/api/enums";

interface UserDetailViewProps {
  user: AdminUserDetail;
  viewerRole: UserRole;
  locale: string;
}

export function UserDetailView({
  user,
  viewerRole,
  locale,
}: UserDetailViewProps) {
  const t = useTranslations("admin.users");
  const [currentUser, setCurrentUser] = useState<AdminUserDetail>(user);

  // Sync state whenever server prop updates (e.g. after router.refresh)
  useEffect(() => {
    setCurrentUser(user);
  }, [user]);

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case "SUPER_ADMIN":
        return {
          className:
            "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
        };
      case "ADMIN":
        return {
          className:
            "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
        };
      case "EDITOR":
        return {
          className: "bg-primary/15 text-primary border-primary/30",
        };
      case "AUTHOR":
        return {
          className:
            "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
        };
      default:
        return {
          className: "bg-muted text-muted-foreground border-border/60",
        };
    }
  };

  const roleBadge = getRoleBadge(currentUser.role);
  const isSuperAdminViewer = canDelete(viewerRole);

  const handleRoleAssigned = (newRole: UserRole) => {
    setCurrentUser((prev) => ({
      ...prev,
      role: newRole,
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleBanToggled = (newBanned: boolean) => {
    setCurrentUser((prev) => ({
      ...prev,
      isBanned: newBanned,
      updatedAt: new Date().toISOString(),
    }));
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Back navigation */}
      <div>
        <a
          href={locale === "en" ? "/en/admin/users" : "/admin/users"}
          className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors group"
        >
          <ArrowRight className="size-4 rtl:rotate-0 ltr:rotate-180 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
          <span>{t("backToUsers")}</span>
        </a>
      </div>

      {/* User Profile Hero Card */}
      <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-br from-indigo-500/10 via-card to-accent/15 p-6 sm:p-8 shadow-xs">
        <div className="absolute top-0 end-0 size-64 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center gap-6">
          {/* Avatar */}
          <div className="flex size-20 sm:size-24 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary text-2xl font-extrabold border-2 border-border/80 shadow-xs overflow-hidden">
            {currentUser.avatarUrl ? (
              <img
                src={currentUser.avatarUrl}
                alt={currentUser.name}
                className="size-full object-cover"
              />
            ) : (
              <span>{currentUser.name.charAt(0).toUpperCase()}</span>
            )}
          </div>

          {/* User Basic Info */}
          <div className="space-y-2 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-foreground truncate">
                {currentUser.name}
              </h1>
              <Badge
                variant="outline"
                className={cn(
                  "text-xs px-2.5 py-0.5 font-bold transition-all",
                  roleBadge.className,
                )}
              >
                {currentUser.role}
              </Badge>
              {currentUser.isBanned ? (
                <Badge
                  variant="destructive"
                  className="text-xs px-2.5 py-0.5 font-bold gap-1 transition-all"
                >
                  <UserX className="size-3" />
                  <span>{t("banned")}</span>
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="text-xs px-2.5 py-0.5 font-bold gap-1 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 transition-all"
                >
                  <UserCheck className="size-3" />
                  <span>{t("active")}</span>
                </Badge>
              )}
            </div>

            <p className="text-sm text-muted-foreground font-mono truncate">
              {currentUser.email}
            </p>

            {currentUser.bio ? (
              <p className="text-xs text-muted-foreground bg-background/60 border border-border/50 rounded-xl p-3 max-w-2xl mt-2 leading-relaxed">
                {currentUser.bio}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground/70 italic mt-1">
                {t("noBio")}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Governance & Metadata Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 items-start">
        {/* Main Controls Column (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Role Governance Card */}
          <div className="rounded-3xl border border-border/60 bg-card p-6 sm:p-7 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border/60">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                  <Shield className="size-4.5" />
                </span>
                <div>
                  <h2 className="text-base font-bold font-heading text-foreground">
                    {t("roleGovernance")}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {t("detail.role")}: {currentUser.role}
                  </p>
                </div>
              </div>

              <RoleAssignDialog
                userId={currentUser.id}
                currentRole={currentUser.role}
                viewerRole={viewerRole}
                onRoleAssigned={handleRoleAssigned}
              />
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed bg-muted/30 p-3 rounded-xl border border-border/40">
              {t("roleCeilingNotice")}
            </p>
          </div>

          {/* Moderation & Ban Card */}
          <div className="rounded-3xl border border-border/60 bg-card p-6 sm:p-7 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border/60">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                  <UserCheck className="size-4.5" />
                </span>
                <div>
                  <h2 className="text-base font-bold font-heading text-foreground">
                    {t("moderation")}
                  </h2>
                  <p className="text-xs text-muted-foreground">{t("status")}</p>
                </div>
              </div>

              <BanToggleDialog
                userId={currentUser.id}
                isBanned={currentUser.isBanned}
                targetRole={currentUser.role}
                viewerRole={viewerRole}
                onBanToggled={handleBanToggled}
              />
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              {t("moderationNotice")}
            </p>
          </div>

          {/* Danger Zone Card (SuperAdmin only) */}
          {isSuperAdminViewer && (
            <div className="rounded-3xl border border-destructive/30 bg-destructive/[0.02] p-6 sm:p-7 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-destructive/20">
                <div>
                  <h2 className="text-base font-bold font-heading text-destructive flex items-center gap-2">
                    <span>{t("dangerZone")}</span>
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {t("dangerNotice")}
                  </p>
                </div>

                <DeleteUserDialog
                  userId={currentUser.id}
                  userName={currentUser.name}
                  viewerRole={viewerRole}
                />
              </div>
            </div>
          )}
        </div>

        {/* Account Intelligence Metadata (1 col) */}
        <div className="lg:col-span-1">
          <div className="rounded-3xl border border-border/60 bg-card p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-border/60 text-sm font-bold text-foreground">
              <Info className="size-4 text-primary" />
              <span>{t("accountInfo")}</span>
            </div>

            <div className="space-y-3.5 text-xs">
              {/* User ID */}
              <div className="space-y-1">
                <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Fingerprint className="size-3.5 text-muted-foreground/80" />
                  <span>{t("userId")}</span>
                </span>
                <p className="font-mono text-xs bg-muted/40 p-2 rounded-xl border border-border/50 break-all select-all">
                  {currentUser.id}
                </p>
              </div>

              {/* Joined Date */}
              <div className="space-y-1">
                <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Calendar className="size-3.5 text-primary" />
                  <span>{t("joined")}</span>
                </span>
                <p className="font-bold text-foreground">
                  {formatDate(currentUser.createdAt, locale as "ar" | "en")}
                </p>
              </div>

              {/* Last Updated */}
              <div className="space-y-1">
                <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Clock className="size-3.5 text-amber-500" />
                  <span>{t("lastUpdated")}</span>
                </span>
                <p className="font-bold text-foreground">
                  {formatDate(currentUser.updatedAt, locale as "ar" | "en")}
                </p>
              </div>

              {/* Email Verification Status */}
              <div className="space-y-1 pt-1">
                <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="size-3.5 text-emerald-500" />
                  <span>{t("emailStatus")}</span>
                </span>
                <p className="font-semibold text-foreground">
                  {currentUser.emailVerifiedAt ? (
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {t("verified")} (
                      {formatDate(
                        currentUser.emailVerifiedAt,
                        locale as "ar" | "en",
                      )}
                      )
                    </span>
                  ) : (
                    <span className="text-muted-foreground">
                      {t("unverified")}
                    </span>
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
