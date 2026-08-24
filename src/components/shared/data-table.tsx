import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

/**
 * Column definition. Render functions are fine here because DataTable is a
 * server-compatible presentational component — callers define columns in the
 * same environment they render it in.
 */
export interface DataTableColumn<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  /** Extra classes for both th and td. */
  className?: string;
  /** Extra classes for th only. */
  headClassName?: string;
  /** Mobile card: this field spans the full width (titles, excerpts). */
  cardFullWidth?: boolean;
  /** Mobile card: omit this field entirely. */
  hideInCard?: boolean;
  /** Mobile card: render the value without the field label above it. */
  hideLabelInCard?: boolean;
}

interface DataTableProps<T> {
  columns: Array<DataTableColumn<T>>;
  rows: T[];
  getRowId: (row: T) => string;
  isLoading?: boolean;
  /** Skeleton row count while loading (defaults to 5). */
  skeletonRows?: number;
  /** Shown instead of the table when rows is empty and not loading. */
  empty?: ReactNode;
  /** Screen-reader-only table description. */
  caption?: string;
  /**
   * Trailing interactive node per row (desktop: last column, mobile: card
   * footer) — e.g. <RowActions />.
   */
  rowActions?: (row: T) => ReactNode;
  /** Footer slot, e.g. the shared <Pagination /> (URL-state based). */
  pagination?: ReactNode;
}

const CELL_BASE = "px-4 py-3";
const HEAD_BASE = "h-11 px-4";

/**
 * Modern admin table: clear headers, roomy hoverable rows, skeleton loading,
 * caller-supplied empty state, pagination slot, and — below `md` — each row
 * becomes a labeled card instead of a horizontal-scrolling table.
 *
 * Both layouts stay in the DOM and are toggled purely with CSS, so there is
 * no JS breakpoint detection and no hydration risk. `display:none` removes
 * the inactive copy from the accessibility tree and tab order.
 */
export function DataTable<T>({
  columns,
  rows,
  getRowId,
  isLoading = false,
  skeletonRows = 5,
  empty,
  caption,
  rowActions,
  pagination,
}: DataTableProps<T>) {
  if (!isLoading && rows.length === 0) {
    return <div>{empty}</div>;
  }

  const bodyRowCount = isLoading ? skeletonRows : rows.length;

  return (
    <div className="space-y-2" aria-busy={isLoading || undefined}>
      {/* ── Desktop: real table ──────────────────────────────────────────── */}
      <div className="hidden md:block">
        <Table>
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {columns.map((column) => (
                <TableHead
                  key={column.key}
                  className={cn(HEAD_BASE, "text-muted-foreground", column.headClassName)}
                >
                  {column.header}
                </TableHead>
              ))}
              {rowActions ? (
                <TableHead className={cn(HEAD_BASE, "w-12 text-end")}>
                  <span className="sr-only">…</span>
                </TableHead>
              ) : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: bodyRowCount }, (_, rowIndex) => {
              const row = isLoading ? undefined : rows[rowIndex];
              const key = row ? getRowId(row) : `skeleton-${rowIndex}`;

              return (
                <TableRow key={key}>
                  {columns.map((column) => (
                    <TableCell key={column.key} className={cn(CELL_BASE, column.className)}>
                      {row ? column.cell(row) : <Skeleton className="h-4 max-w-32 w-full" />}
                    </TableCell>
                  ))}
                  {rowActions ? (
                    <TableCell className={cn(CELL_BASE, "text-end")}>
                      {row ? rowActions(row) : <Skeleton className="ms-auto h-8 w-8 rounded-md" />}
                    </TableCell>
                  ) : null}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* ── Mobile: rows become labeled cards (no horizontal scroll) ────── */}
      <ul className="gap-3 md:hidden flex flex-col">
        {Array.from({ length: bodyRowCount }, (_, rowIndex) => {
          const row = isLoading ? undefined : rows[rowIndex];
          const key = row ? getRowId(row) : `skeleton-${rowIndex}`;

          if (!row) {
            return (
              <li
                key={key}
                className="rounded-xl border bg-card p-4 space-y-3"
                aria-hidden
              >
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-1/3" />
              </li>
            );
          }

          const visibleColumns = columns.filter((column) => !column.hideInCard);

          return (
            <li key={key} className="rounded-xl border bg-card p-4 space-y-3">
              <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                {visibleColumns.map((column) => (
                  <div
                    key={column.key}
                    className={cn(column.cardFullWidth && "col-span-2")}
                  >
                    {!column.hideLabelInCard ? (
                      <div className="text-xs mb-0.5 text-muted-foreground">
                        {column.header}
                      </div>
                    ) : null}
                    <div className="text-sm">{column.cell(row)}</div>
                  </div>
                ))}
              </div>
              {rowActions ? (
                <div className="border-t pt-3 flex justify-end">
                  {rowActions(row)}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      {pagination ? <div>{pagination}</div> : null}
    </div>
  );
}
