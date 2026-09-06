import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const messagesDir = join(process.cwd(), "src", "messages");

function loadMessages(locale: "ar" | "en"): Record<string, unknown> {
  return JSON.parse(
    readFileSync(join(messagesDir, `${locale}.json`), "utf8"),
  ) as Record<string, unknown>;
}

function collectPaths(node: unknown, prefix = ""): string[] {
  if (node && typeof node === "object" && !Array.isArray(node)) {
    return Object.entries(node as Record<string, unknown>).flatMap(
      ([key, value]) => collectPaths(value, prefix ? `${prefix}.${key}` : key),
    );
  }
  return [prefix];
}

describe("message parity (ar ↔ en)", () => {
  const enPaths = collectPaths(loadMessages("en"));
  const arPaths = collectPaths(loadMessages("ar"));

  it("has identical namespace and key structure in both locales", () => {
    const missingInAr = enPaths.filter((path) => !arPaths.includes(path));
    const onlyInAr = arPaths.filter((path) => !enPaths.includes(path));

    expect(
      missingInAr,
      `Missing in ar.json (next-intl would crash the Arabic UI): ${missingInAr.join(", ")}`,
    ).toEqual([]);
    expect(
      onlyInAr,
      `Present only in ar.json — remove or mirror in en.json: ${onlyInAr.join(", ")}`,
    ).toEqual([]);
  });
});