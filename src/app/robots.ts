import type { MetadataRoute } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://rawayadomyat.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/account",
        "/en/account",
        "/studio",
        "/en/studio",
        "/admin",
        "/en/admin",
        "/profile",
        "/en/profile",
        "/bookmarks",
        "/en/bookmarks",
        "/notifications",
        "/en/notifications",
        "/components",
        "/en/components",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}