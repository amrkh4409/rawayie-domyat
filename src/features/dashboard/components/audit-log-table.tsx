"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import {
  Calendar,
  Check,
  Clock,
  Code,
  Copy,
  Database,
  Filter,
  Fingerprint,
  Info,
  Loader2,
  Search,
  Shield,
  ShieldAlert,
  User as UserIcon,
  X,
} from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getAuditLog } from "@/lib/api/dashboard";
import { formatDate } from "@/lib/utils/format-date";
import { EmptyState } from "@/components/shared/empty-state";
import { TableSkeleton } from "@/components/shared/skeletons";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { AuditLogEntry } from "@/types/api/dashboard";

// §39.10 returns a bare array — no total/totalPages. A fetch returning fewer
// than this many entries is taken to be the last page. Matches the server's
// default limit of 20; bump if the server's page size changes.
const PAGE_SIZE_HINT = 20;

export function AuditLogTable() {
  const t = useTranslations("admin.auditLog");
  const locale = useLocale() as "ar" | "en";

  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // Client-side search and filters
  const [search, setSearch] = useState("");
  const [entityFilter, setEntityFilter] = useState<string>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeMetadataEntry, setActiveMetadataEntry] =
    useState<AuditLogEntry | null>(null);

  const { isLoading, isFetching } = useQuery({
    queryKey: ["admin", "audit-log", page],
    queryFn: async () => {
      // Accumulate here (not in an effect — the lint rule bans setState in an
      // effect, and React Query v5 has no onSuccess). The query cache holds one
      // page per key, so this runs per page; forward paging only ever runs for
      // a fresh key, so a cached page that rewinds/re-mounts appends to the
      // existing accumulation instead of resetting it.
      const result = await getAuditLog({ page });
      setEntries((prev) =>
        page === 1 ? result.items : [...prev, ...result.items],
      );
      setHasMore(result.items.length >= PAGE_SIZE_HINT);
      return result;
    },
  });

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success(t("copiedToClipboard"));
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getActionBadge = (action: string) => {
    const upper = action.toUpperCase();
    if (
      upper.includes("DELETE") ||
      upper.includes("BAN") ||
      upper.includes("REJECT")
    ) {
      return {
        className:
          "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
      };
    }
    if (
      upper.includes("ROLE") ||
      upper.includes("UPDATE") ||
      upper.includes("EDIT")
    ) {
      return {
        className:
          "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
      };
    }
    if (
      upper.includes("PUBLISH") ||
      upper.includes("APPROVE") ||
      upper.includes("UNBAN") ||
      upper.includes("CREATE")
    ) {
      return {
        className:
          "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
      };
    }
    return {
      className:
        "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
    };
  };

  // Distinct entity types from entries
  const availableEntityTypes = useMemo(() => {
    const set = new Set<string>();
    for (const e of entries) {
      if (e.entityType) set.add(e.entityType);
    }
    return Array.from(set);
  }, [entries]);

  // Filtered view
  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      if (entityFilter !== "all" && entry.entityType !== entityFilter) {
        return false;
      }
      if (search.trim()) {
        const query = search.toLowerCase();
        const actionMatch = entry.action.toLowerCase().includes(query);
        const entityMatch = entry.entityType.toLowerCase().includes(query);
        const actorMatch = entry.actor?.name?.toLowerCase().includes(query);
        const emailMatch = entry.actor?.email?.toLowerCase().includes(query);
        const idMatch = entry.entityId?.toLowerCase().includes(query);
        const ipMatch = entry.ip?.toLowerCase().includes(query);
        return (
          actionMatch ||
          entityMatch ||
          actorMatch ||
          emailMatch ||
          idMatch ||
          ipMatch
        );
      }
      return true;
    });
  }, [entries, entityFilter, search]);

  if (isLoading && entries.length === 0) {
    return <TableSkeleton rows={5} columns={4} />;
  }

  if (entries.length === 0) {
    return <EmptyState title={t("empty.title")} />;
  }

  return (
    <div className="rounded-3xl border border-border/60 bg-card p-5 sm:p-7 shadow-xs space-y-6">
      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border/60">
        <div className="flex items-center gap-2.5 flex-1 flex-wrap sm:flex-nowrap">
          {/* Search Input */}
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
            <Input
              value={search}
              placeholder={t("search")}
              onChange={(e) => setSearch(e.target.value)}
              className="ps-9 pe-8 rounded-xl bg-background text-xs sm:text-sm h-10 border-border/70 focus-visible:ring-primary/20"
            />
            {search && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSearch("")}
                className="absolute end-1.5 top-1/2 -translate-y-1/2 size-7 p-0 rounded-lg text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </Button>
            )}
          </div>

          {/* Entity Type Filter */}
          {availableEntityTypes.length > 0 && (
            <div className="w-full sm:w-auto">
              <Select
                value={entityFilter}
                onValueChange={(val) => setEntityFilter(val)}
              >
                <SelectTrigger className="w-full sm:w-44 rounded-xl bg-background text-xs sm:text-sm h-10 border-border/70">
                  <div className="flex items-center gap-2">
                    <Filter className="size-3.5 text-muted-foreground shrink-0" />
                    <SelectValue placeholder={t("filterEntityType")} />
                  </div>
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="all">{t("allEntities")}</SelectItem>
                  {availableEntityTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {(search || entityFilter !== "all") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setEntityFilter("all");
              }}
              className="rounded-xl text-xs h-10 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5 me-1" />
              <span>{t("clearFilter")}</span>
            </Button>
          )}
        </div>

        {/* Counter Summary */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted/60 border border-border/60 px-3 py-1 text-xs font-bold text-muted-foreground">
            <Database className="size-3.5 text-rose-500" />
            <span>{t("recordsCount", { count: filteredEntries.length })}</span>
          </span>
        </div>
      </div>

      {/* Main Table */}
      <div className="rounded-2xl border border-border/60 overflow-hidden shadow-2xs">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow className="hover:bg-transparent">
              <TableHead className="font-bold text-foreground py-3.5 ps-5">
                {t("action")}
              </TableHead>
              <TableHead className="font-bold text-foreground py-3.5">
                {t("entity")}
              </TableHead>
              <TableHead className="font-bold text-foreground py-3.5">
                {t("actor")}
              </TableHead>
              <TableHead className="font-bold text-foreground py-3.5">
                {t("date")}
              </TableHead>
              <TableHead className="text-end font-bold text-foreground py-3.5 pe-5">
                {t("metadata")}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredEntries.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="py-10 text-center text-xs text-muted-foreground"
                >
                  {t("emptyFiltered")}
                </TableCell>
              </TableRow>
            ) : (
              filteredEntries.map((entry) => {
                const actionBadge = getActionBadge(entry.action);
                return (
                  <TableRow
                    key={entry.id}
                    className="hover:bg-accent/30 transition-colors group"
                  >
                    {/* Action */}
                    <TableCell className="py-3.5 ps-5">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="outline"
                          className={cn(
                            "font-mono text-xs px-2.5 py-1 font-bold shrink-0 uppercase tracking-tight",
                            actionBadge.className,
                          )}
                        >
                          {entry.action}
                        </Badge>
                      </div>
                    </TableCell>

                    {/* Entity */}
                    <TableCell className="py-3.5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-xs text-foreground capitalize">
                            {entry.entityType}
                          </span>
                        </div>
                        {entry.entityId && (
                          <div className="flex items-center gap-1">
                            <span className="font-mono text-[11px] text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded border border-border/40 select-all truncate max-w-[140px]">
                              {entry.entityId}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(entry.entityId!, `entity-${entry.id}`)
                              }
                              className="size-5 inline-flex items-center justify-center text-muted-foreground hover:text-foreground rounded transition-colors"
                              title={t("copyIdTitle")}
                            >
                              {copiedId === `entity-${entry.id}` ? (
                                <Check className="size-3 text-emerald-500" />
                              ) : (
                                <Copy className="size-3" />
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </TableCell>

                    {/* Actor */}
                    <TableCell className="py-3.5">
                      {entry.actor ? (
                        <div className="flex items-center gap-2.5">
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20">
                            {entry.actor.name?.charAt(0).toUpperCase() || (
                              <UserIcon className="size-3.5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-xs text-foreground truncate">
                                {entry.actor.name}
                              </span>
                              {entry.actor.role && (
                                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-muted text-muted-foreground border border-border/50">
                                  {entry.actor.role}
                                </span>
                              )}
                            </div>
                            {entry.actor.email && (
                              <p className="text-[11px] text-muted-foreground font-mono truncate">
                                {entry.actor.email}
                              </p>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <span>—</span>
                        </div>
                      )}
                    </TableCell>

                    {/* Date & IP */}
                    <TableCell className="py-3.5">
                      <div className="space-y-1 text-xs">
                        <div className="inline-flex items-center gap-1.5 font-medium text-foreground">
                          <Clock className="size-3.5 text-muted-foreground/70 shrink-0" />
                          <span>{formatDate(entry.createdAt, locale)}</span>
                        </div>
                        {entry.ip && (
                          <div className="flex items-center gap-1 text-[11px] text-muted-foreground font-mono">
                            <Fingerprint className="size-3 text-muted-foreground/60 shrink-0" />
                            <span>{entry.ip}</span>
                          </div>
                        )}
                      </div>
                    </TableCell>

                    {/* Metadata / Details */}
                    <TableCell className="py-3.5 pe-5 text-end">
                      {entry.metadata ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setActiveMetadataEntry(entry)}
                          className="h-8 rounded-lg text-xs font-semibold gap-1 text-primary hover:text-primary hover:bg-primary/10"
                        >
                          <Code className="size-3.5" />
                          <span>{t("viewDetails")}</span>
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground/60 italic">
                          {t("noMetadata")}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Load More Button */}
      {hasMore && (
        <div className="pt-2 text-center">
          <Button
            variant="outline"
            onClick={() => setPage((p) => p + 1)}
            disabled={isFetching}
            className="rounded-xl font-bold px-6 text-xs h-10 border-border/70 hover:bg-accent gap-2 shadow-2xs"
          >
            {isFetching ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>{t("loadMore")}</span>
              </>
            ) : (
              <span>{t("loadMore")}</span>
            )}
          </Button>
        </div>
      )}

      {/* Metadata Inspector Modal */}
      {activeMetadataEntry && (
        <Dialog
          open={Boolean(activeMetadataEntry)}
          onOpenChange={(open) => !open && setActiveMetadataEntry(null)}
        >
          <DialogContent className="rounded-3xl p-6 sm:p-7 sm:max-w-lg border border-border/70 bg-card shadow-xl">
            <DialogHeader className="text-start space-y-2 pb-3 border-b border-border/60">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                  <Code className="size-4.5" />
                </span>
                <div>
                  <DialogTitle className="font-heading text-base font-bold text-foreground">
                    {t("metadataTitle")}
                  </DialogTitle>
                  <p className="text-xs text-muted-foreground font-mono">
                    {activeMetadataEntry.action} · {activeMetadataEntry.entityType}
                  </p>
                </div>
              </div>
              <DialogDescription className="text-xs text-muted-foreground">
                {t("metadataDescription")}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 pt-2">
              <div className="relative rounded-2xl bg-muted/40 border border-border/60 p-4 font-mono text-xs overflow-x-auto max-h-64 select-all">
                <pre className="text-foreground leading-relaxed whitespace-pre-wrap">
                  {JSON.stringify(activeMetadataEntry.metadata, null, 2)}
                </pre>
              </div>

              <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
                <span>
                  {t("idLabel")}{" "}
                  <code className="font-mono text-[11px] text-foreground">
                    {activeMetadataEntry.id}
                  </code>
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    handleCopy(
                      JSON.stringify(activeMetadataEntry.metadata, null, 2),
                      "modal-meta",
                    )
                  }
                  className="rounded-lg text-xs h-7 px-2.5 gap-1"
                >
                  {copiedId === "modal-meta" ? (
                    <Check className="size-3 text-emerald-500" />
                  ) : (
                    <Copy className="size-3" />
                  )}
                  <span>{t("copyData")}</span>
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}