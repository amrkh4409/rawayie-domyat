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