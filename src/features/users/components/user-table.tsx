"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Filter,
  Search,
  Shield,
  UserCheck,
  Users,
  UserX,
  X,
} from "lucide-react";

import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/shared/empty-state";
import { TableSkeleton } from "@/components/shared/skeletons";
import { useDebouncedCallback } from "@/hooks/use-debounced-callback";
import { getUsers } from "@/lib/api/users";
import { formatDate } from "@/lib/utils/format-date";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/api/enums";

export function UserTable() {
  const t = useTranslations("admin.users");
  const tPagination = useTranslations("common.pagination");
  const locale = useLocale() as "ar" | "en";
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [inputValue, setInputValue] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<UserRole | "all">("all");

  // §25 — Pagination is URL-driven (?page=N&limit=N), so the page is read from the
  // URL rather than a parallel useState that could drift from it.
  const pageParam = Number(searchParams.get("page") ?? "1");
  const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;

  const limitParam = Number(searchParams.get("limit") ?? "20");
  const limit = [10, 20, 50].includes(limitParam) ? limitParam : 20;

  function resetToFirstPage() {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  function goToPage(targetPage: number) {
    const params = new URLSearchParams(searchParams.toString());
    if (targetPage <= 1) {
      params.delete("page");
    } else {
      params.set("page", String(targetPage));
    }
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  }

  function handleLimitChange(newLimit: number) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");
    if (newLimit === 20) {
      params.delete("limit");
    } else {
      params.set("limit", String(newLimit));
    }
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  }

  function getVisiblePages(current: number, total: number): (number | string)[] {
    if (total <= 5) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    if (current <= 3) {
      return [1, 2, 3, 4, "...", total];
    }
    if (current >= total - 2) {
      return [1, "...", total - 3, total - 2, total - 1, total];
    }
    return [1, "...", current - 1, current, current + 1, "...", total];
  }

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearch(value);
    resetToFirstPage();
  }, 400);

  const handleSearchChange = (value: string) => {
    setInputValue(value);
    debouncedSearch(value);
  };

  const handleClearSearch = () => {
    setInputValue("");
    setSearch("");
    resetToFirstPage();
  };

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "users", page, limit, search, role],
    queryFn: () =>
      getUsers({
        page,
        limit,
        search: search || undefined,
        role: role === "all" ? undefined : role,
      }),
  });

  const getRoleBadge = (userRole: UserRole) => {
    switch (userRole) {
      case "SUPER_ADMIN":
        return {
          label: "SUPER_ADMIN",
          className:
            "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
        };
      case "ADMIN":
        return {
          label: "ADMIN",
          className:
            "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
        };
      case "EDITOR":
        return {
          label: "EDITOR",
          className: "bg-primary/15 text-primary border-primary/30",
        };
      case "AUTHOR":
        return {
          label: "AUTHOR",
          className:
            "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
        };
      default:
        return {
          label: "USER",
          className: "bg-muted text-muted-foreground border-border/60",
        };
    }
  };

  return (
    <div className="rounded-3xl border border-border/60 bg-card p-5 sm:p-7 shadow-xs space-y-6">
      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border/60">
        <div className="flex items-center gap-2.5 flex-1 flex-wrap sm:flex-nowrap">
          {/* Search Bar */}
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
            <Input
              value={inputValue}
              placeholder={t("search")}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="ps-9 pe-8 rounded-xl bg-background text-xs sm:text-sm h-10 border-border/70 focus-visible:ring-primary/20"
            />
            {inputValue && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearSearch}
                className="absolute end-1.5 top-1/2 -translate-y-1/2 size-7 p-0 rounded-lg text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </Button>
            )}
          </div>

          {/* Role Filter Select */}
          <div className="w-full sm:w-auto">
            <Select
              value={role}
              onValueChange={(v) => {
                setRole(v as UserRole | "all");
                resetToFirstPage();
              }}
            >
              <SelectTrigger className="w-full sm:w-44 rounded-xl bg-background text-xs sm:text-sm h-10 border-border/70">
                <div className="flex items-center gap-2">
                  <Filter className="size-3.5 text-muted-foreground shrink-0" />
                  <SelectValue />
                </div>
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                <SelectItem value="all">{t("allRoles")}</SelectItem>
                {(
                  [
                    "USER",
                    "AUTHOR",
                    "EDITOR",
                    "ADMIN",
                    "SUPER_ADMIN",
                  ] as UserRole[]
                ).map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Count summary badge */}
        {data && (
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-muted/60 border border-border/60 px-3 py-1 text-xs font-bold text-muted-foreground">
              <Users className="size-3.5 text-primary" />
              <span>{t("userCount", { count: data.total ?? data.items.length })}</span>
            </span>
          </div>
        )}
      </div>

      {/* Loading Skeleton */}
      {isLoading && <TableSkeleton rows={5} columns={4} />}

      {/* Empty State */}
      {data && data.items.length === 0 && (
        <div className="py-8">
          <EmptyState title={t("title")} />
        </div>
      )}

      {/* Table */}
      {data && data.items.length > 0 && (
        <div className="rounded-2xl border border-border/60 overflow-hidden shadow-2xs">
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow className="hover:bg-transparent">
                <TableHead className="font-bold text-foreground py-3.5 ps-5">
                  {t("title")}
                </TableHead>
                <TableHead className="font-bold text-foreground py-3.5">
                  {t("detail.role")}
                </TableHead>
                <TableHead className="font-bold text-foreground py-3.5">
                  {t("status")}
                </TableHead>
                <TableHead className="font-bold text-foreground py-3.5">
                  {t("joined")}
                </TableHead>
                <TableHead className="text-end font-bold text-foreground py-3.5 pe-5">
                  {t("userDetails")}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((u) => {
                const roleBadge = getRoleBadge(u.role);
                return (
                  <TableRow
                    key={u.id}
                    className="hover:bg-accent/30 transition-colors group"
                  >
                    {/* User Identity */}
                    <TableCell className="py-3.5 ps-5">
                      <div className="flex items-center gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20 overflow-hidden">
                          {u.avatarUrl ? (
                            <img
                              src={u.avatarUrl}
                              alt={u.name}
                              className="size-full object-cover"
                            />
                          ) : (
                            <span>{u.name.charAt(0).toUpperCase()}</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/admin/users/${u.id}`}
                            className="font-bold text-sm text-foreground hover:text-primary transition-colors block truncate"
                          >
                            {u.name}
                          </Link>
                          <p className="text-xs text-muted-foreground truncate">
                            {u.email}
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    {/* Role Badge */}
                    <TableCell className="py-3.5">
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-xs px-2.5 py-0.5 font-semibold",
                          roleBadge.className,
                        )}
                      >
                        {u.role}
                      </Badge>
                    </TableCell>

                    {/* Status Badge */}
                    <TableCell className="py-3.5">
                      {u.isBanned ? (
                        <Badge
                          variant="destructive"
                          className="text-xs px-2.5 py-0.5 font-semibold gap-1"
                        >
                          <UserX className="size-3" />
                          <span>{t("banned")}</span>
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="text-xs px-2.5 py-0.5 font-semibold gap-1 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                        >
                          <UserCheck className="size-3" />
                          <span>{t("active")}</span>
                        </Badge>
                      )}
                    </TableCell>

                    {/* Joined Date */}
                    <TableCell className="py-3.5 text-xs text-muted-foreground">
                      <div className="inline-flex items-center gap-1.5">
                        <Calendar className="size-3.5 text-muted-foreground/60" />
                        <span>{formatDate(u.createdAt, locale)}</span>
                      </div>
                    </TableCell>

                    {/* Actions link */}
                    <TableCell className="py-3.5 pe-5 text-end">
                      <Link
                        href={`/admin/users/${u.id}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-primary group-hover:text-primary transition-colors"
                      >
                        <span>{t("userDetails")}</span>
                        <ArrowUpRight className="size-3.5 rtl:rotate-0 ltr:rotate-90" />
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Pagination Footer */}
      {data && data.items.length > 0 && (() => {
        const totalPages =
          data.totalPages ??
          Math.max(1, Math.ceil((data.total ?? data.items.length) / limit));

        return (
          <div className="pt-4 border-t border-border/60 flex flex-col sm:flex-row items-center justify-between gap-4">
            {/* Range Summary & Limit Selector */}
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span>
                {t("showingRange", {
                  from: (page - 1) * limit + 1,
                  to: Math.min(page * limit, data.total ?? data.items.length),
                  total: data.total ?? data.items.length,
                })}
              </span>
              <span className="text-border/80 select-none">·</span>
              <div className="flex items-center gap-1.5">
                <Select
                  value={String(limit)}
                  onValueChange={(val) => handleLimitChange(Number(val))}
                >
                  <SelectTrigger className="h-8 w-24 text-xs rounded-lg border-border/70 bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    <SelectItem value="10">{t("perPage", { count: 10 })}</SelectItem>
                    <SelectItem value="20">{t("perPage", { count: 20 })}</SelectItem>
                    <SelectItem value="50">{t("perPage", { count: 50 })}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Pagination Navigation Controls */}
            {totalPages > 1 && (
              <nav
                className="flex items-center gap-1.5"
                aria-label={tPagination("label")}
              >
                {/* First Page */}
                <Button
                  variant="outline"
                  size="icon"
                  className="size-8 rounded-lg text-muted-foreground hover:text-foreground"
                  disabled={page <= 1}
                  onClick={() => goToPage(1)}
                  title={t("firstPage")}
                  aria-label={t("firstPage")}
                >
                  <ChevronsRight className="size-4 rtl:rotate-0 ltr:rotate-180" />
                </Button>

                {/* Previous Page */}
                <Button
                  variant="outline"
                  size="icon"
                  className="size-8 rounded-lg text-muted-foreground hover:text-foreground"
                  disabled={page <= 1}
                  onClick={() => goToPage(page - 1)}
                  aria-label={tPagination("previous")}
                >
                  <ChevronRight className="size-4 rtl:rotate-0 ltr:rotate-180" />
                </Button>

                {/* Page Numbers */}
                <div className="flex items-center gap-1">
                  {getVisiblePages(page, totalPages).map((p, idx) =>
                    p === "..." ? (
                      <span
                        key={`ellipsis-${idx}`}
                        className="px-1 text-xs text-muted-foreground select-none"
                      >
                        …
                      </span>
                    ) : (
                      <Button
                        key={`page-${p}`}
                        variant={p === page ? "default" : "outline"}
                        size="sm"
                        className={cn(
                          "size-8 p-0 text-xs font-bold rounded-lg transition-all",
                          p === page
                            ? "bg-primary text-primary-foreground shadow-xs pointer-events-none"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                        onClick={() => goToPage(Number(p))}
                      >
                        {p}
                      </Button>
                    ),
                  )}
                </div>

                {/* Next Page */}
                <Button
                  variant="outline"
                  size="icon"
                  className="size-8 rounded-lg text-muted-foreground hover:text-foreground"
                  disabled={page >= totalPages}
                  onClick={() => goToPage(page + 1)}
                  aria-label={tPagination("next")}
                >
                  <ChevronLeft className="size-4 rtl:rotate-0 ltr:rotate-180" />
                </Button>

                {/* Last Page */}
                <Button
                  variant="outline"
                  size="icon"
                  className="size-8 rounded-lg text-muted-foreground hover:text-foreground"
                  disabled={page >= totalPages}
                  onClick={() => goToPage(totalPages)}
                  title={t("lastPage")}
                  aria-label={t("lastPage")}
                >
                  <ChevronsLeft className="size-4 rtl:rotate-0 ltr:rotate-180" />
                </Button>
              </nav>
            )}
          </div>
        );
      })()}
    </div>
  );
}