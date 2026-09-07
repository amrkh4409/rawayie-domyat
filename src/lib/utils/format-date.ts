/**
 * §16.4 — locale-aware date formatting. RTL-safe: Intl output for ar-EG
 * carries its own direction, handled by the browser/paragraph rendering.
 */
export function formatDate(
  date: string | Date,
  locale: "ar" | "en",
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(d);
}

/**
 * Locale-aware relative time formatting (e.g. "قبل 5 دقائق" / "5 minutes ago").
 * If the date is older than 7 days, formats as full date.
 */
export function formatRelativeTime(
  date: string | Date,
  locale: "ar" | "en",
  now: Date = new Date(),
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const elapsedMs = now.getTime() - d.getTime();
  const elapsedSeconds = Math.round(elapsedMs / 1000);
  const elapsedMinutes = Math.round(elapsedSeconds / 60);
  const elapsedHours = Math.round(elapsedMinutes / 60);
  const elapsedDays = Math.round(elapsedHours / 24);

  if (elapsedSeconds < 45) {
    return locale === "ar" ? "الآن" : "Just now";
  }

  const rtf = new Intl.RelativeTimeFormat(locale === "ar" ? "ar-EG" : "en-US", {
    numeric: "auto",
  });

  if (elapsedMinutes < 60) {
    return rtf.format(-elapsedMinutes, "minute");
  }
  if (elapsedHours < 24) {
    return rtf.format(-elapsedHours, "hour");
  }
  if (elapsedDays < 7) {
    return rtf.format(-elapsedDays, "day");
  }

  return formatDate(d, locale);
}