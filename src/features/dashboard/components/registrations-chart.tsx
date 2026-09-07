"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  PenTool,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";

import { getUserStats } from "@/lib/api/dashboard";
import { formatDate } from "@/lib/utils/format-date";

export function RegistrationsChart() {
  const t = useTranslations("admin.dashboard");
  const locale = useLocale() as "ar" | "en";

  const { data } = useQuery({
    queryKey: ["admin", "user-stats"],
    queryFn: () => getUserStats(),
  });

  if (!data) return null;

  const chartData = data.registrations.map((r) => ({
    ...r,
    label: formatDate(r.day, locale),
  }));

  const totalNewRegistrations = data.registrations.reduce(
    (acc, cur) => acc + cur.count,
    0,
  );

  const peakDay = data.registrations.reduce(
    (max, r) => (r.count > max.count ? r : max),
    data.registrations[0] ?? { day: "", count: 0 },
  );

  return (
    <section className="rounded-2xl border border-border/70 bg-gradient-to-br from-card via-card to-primary/[0.02] p-5 sm:p-7 shadow-xs space-y-6">
      {/* Top Header: Title, Description & Highlights */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-border/50 pb-5">
        <div className="space-y-1 max-w-xl">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20">
              <TrendingUp className="size-4" />
            </span>
            <h2 className="text-lg sm:text-xl font-bold font-heading text-foreground">
              {t("userStats")}
            </h2>
            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
              {t("liveBadge")}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {t("userStatsSubtitle")}
          </p>
        </div>

        {/* Quick Executive Metric Pills */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Active Authors Stat */}
          <div className="flex items-center gap-3 px-4 py-2 rounded-xl bg-background/80 border border-border/70 shadow-xs">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <PenTool className="size-4" />
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground font-semibold">
                {t("activeAuthors")}
              </p>
              <p className="text-lg font-bold font-heading text-foreground">
                {data.activeAuthors}
              </p>
            </div>
          </div>

          {/* Period Registrations */}
          <div className="flex items-center gap-3 px-4 py-2 rounded-xl bg-background/80 border border-border/70 shadow-xs">
            <div className="flex size-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Users className="size-4" />
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground font-semibold">
                {t("totalRegistrations")}
              </p>
              <p className="text-lg font-bold font-heading text-foreground">
                {totalNewRegistrations}
              </p>
            </div>
          </div>

          {/* Momentum Badge */}
          <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-xl bg-muted/40 border border-border/50 text-xs text-muted-foreground">
            <UserCheck className="size-3.5 text-emerald-500" />
            <span>{t("authorMomentum")}</span>
          </div>
        </div>
      </div>

      {/* Chart Visual Surface */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
          <div className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-primary animate-pulse" />
            <span className="font-semibold text-foreground">{t("registrations")}</span>
            <span className="text-muted-foreground/70">{t("registrationPace")}</span>
          </div>

          {peakDay && peakDay.count > 0 && (
            <span className="text-[11px] bg-primary/5 text-primary border border-primary/20 px-2.5 py-0.5 rounded-md">
              {t("peakDay", { count: peakDay.count })}
            </span>
          )}
        </div>

        <div className="h-64 sm:h-72 lg:h-80 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 15, right: 15, left: -20, bottom: 5 }}
            >
              {/* Horizontal-only subtle grid lines */}
              <CartesianGrid
                strokeDasharray="4 4"
                stroke="var(--border)"
                opacity={0.5}
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                stroke="var(--border)"
                tickLine={false}
                axisLine={{ stroke: "var(--border)", opacity: 0.7 }}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                stroke="var(--border)"
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  background: "var(--popover)",
                  border: "1px solid var(--border)",
                  borderRadius: "0.75rem",
                  boxShadow:
                    "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)",
                  fontSize: "12px",
                  padding: "8px 12px",
                }}
                labelStyle={{
                  fontWeight: "bold",
                  color: "var(--foreground)",
                  marginBottom: "4px",
                }}
                itemStyle={{
                  color: "var(--primary)",
                  fontWeight: "bold",
                }}
              />
              {/* Uses the real --chart-1 token from globals.css */}
              <Line
                type="monotone"
                dataKey="count"
                stroke="var(--chart-1)"
                strokeWidth={3}
                dot={{
                  r: 4,
                  fill: "var(--card)",
                  stroke: "var(--chart-1)",
                  strokeWidth: 2,
                }}
                activeDot={{
                  r: 6,
                  fill: "var(--chart-1)",
                  stroke: "var(--card)",
                  strokeWidth: 2,
                }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}