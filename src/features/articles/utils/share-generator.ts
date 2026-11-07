export interface ShareArticleData {
  title: string;
  excerpt?: string | null;
  slug: string;
  url: string;
  authorName?: string;
  categoryName?: string;
  locale?: string;
}

/**
 * Sanitizes category name into a valid hashtag without spaces or special symbols.
 */
export function toHashtag(text?: string): string {
  if (!text) return "";
  const cleaned = text
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "_")
    .replace(/^_+|_+$/g, "");
  return cleaned ? `#${cleaned}` : "";
}

/**
 * Builds dynamic hashtags based on category and site branding.
 */
export function getSmartHashtags(categoryName?: string, isArabic = true): string[] {
  if (isArabic) {
    const tags = ["روائع_دمياط", "دمياط"];
    if (categoryName) {
      const catTag = categoryName
        .trim()
        .replace(/[^\p{L}\p{N}]+/gu, "_")
        .replace(/^_+|_+$/g, "");
      if (catTag && !tags.includes(catTag)) {
        tags.push(catTag);
      }
    }
    return tags;
  }

  const tags = ["RawayaDomyat", "Damietta"];
  if (categoryName) {
    const catTag = categoryName.trim().replace(/[^a-zA-Z0-9]+/g, "");
    if (catTag && !tags.includes(catTag)) {
      tags.push(catTag);
    }
  }
  return tags;
}

/**
 * WhatsApp customized text with bold title (*title*), excerpt, author, category, and read link.
 */
export function buildWhatsAppText(data: ShareArticleData): string {
  const isArabic = data.locale !== "en";
  const lines: string[] = [];

  lines.push(`📰 *${data.title}*`);
  lines.push("");

  if (data.excerpt) {
    lines.push(data.excerpt.trim());
    lines.push("");
  }

  const metaParts: string[] = [];
  if (data.authorName) {
    metaParts.push(isArabic ? `✍️ بقلم: ${data.authorName}` : `✍️ By: ${data.authorName}`);
  }
  if (data.categoryName) {
    metaParts.push(isArabic ? `📁 ${data.categoryName}` : `📁 ${data.categoryName}`);
  }
  if (metaParts.length > 0) {
    lines.push(metaParts.join(" | "));
    lines.push("");
  }

  lines.push(isArabic ? `🔗 لقراءة المقال كاملاً:` : `🔗 Read full article:`);
  lines.push(data.url);
  lines.push("");
  lines.push(isArabic ? `✨ روائع دمياط - بوابتك لاكتشاف دمياط` : `✨ Rawaya Domyat - Discover Damietta`);

  return lines.join("\n");
}

export function buildWhatsAppShareUrl(data: ShareArticleData): string {
  const text = buildWhatsAppText(data);
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
}

/**
 * X (Twitter) customized intent URL with concise teaser and hashtags.
 */
export function buildTwitterShareUrl(data: ShareArticleData): string {
  const isArabic = data.locale !== "en";
  const tags = getSmartHashtags(data.categoryName, isArabic);
  const hashtagsParam = tags.join(",");

  // Keep title short so tweet doesn't exceed 280 chars
  const title = data.title.length > 180 ? `${data.title.slice(0, 177)}...` : data.title;

  return `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(data.url)}&hashtags=${encodeURIComponent(hashtagsParam)}`;
}

/**
 * Resolves a publicly accessible URL for social crawlers (Facebook, LinkedIn, Twitter).
 * If the current URL is localhost or private IP, substitutes with the production domain
 * to prevent Facebook from redirecting to share_channel/#.
 */
export function getPublicShareUrl(data: ShareArticleData): string {
  const defaultDomain =
    (typeof process !== "undefined" && process.env?.NEXT_PUBLIC_SITE_URL) ||
    "https://rawayadomyat.com";

  try {
    const parsed = new URL(data.url);
    if (
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1" ||
      parsed.hostname.startsWith("192.168.")
    ) {
      const publicBase = new URL(defaultDomain);
      parsed.protocol = publicBase.protocol;
      parsed.host = publicBase.host;
      return parsed.toString();
    }
    return data.url;
  } catch {
    if (data.slug) {
      return `${defaultDomain}${data.locale === "en" ? "/en" : ""}/articles/${data.slug}`;
    }
    return defaultDomain;
  }
}

/**
 * Facebook web sharer URL.
 * Only accepts a public URL in the `u` parameter.
 * (Localhost URLs cause Facebook to redirect to share_channel/#).
 */
export function buildFacebookShareUrl(data: ShareArticleData): string {
  const publicUrl = getPublicShareUrl(data);
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(publicUrl)}`;
}

/**
 * Facebook formatted post text for clipboard copying.
 */
export function buildFacebookPostText(data: ShareArticleData): string {
  const isArabic = data.locale !== "en";
  const tags = getSmartHashtags(data.categoryName, isArabic).map((t) => `#${t}`);
  const lines: string[] = [];

  lines.push(isArabic ? `📢 مقال جديد على روائع دمياط:` : `📢 New article on Rawaya Domyat:`);
  lines.push(`✨ ${data.title}`);
  lines.push("");

  if (data.excerpt) {
    lines.push(data.excerpt.trim());
    lines.push("");
  }

  if (data.authorName) {
    lines.push(isArabic ? `✍️ بقلم: ${data.authorName}` : `✍️ By: ${data.authorName}`);
  }
  if (data.categoryName) {
    lines.push(isArabic ? `📁 القسم: ${data.categoryName}` : `📁 Category: ${data.categoryName}`);
  }

  lines.push("");
  lines.push(isArabic ? `🔗 رابط المقال:` : `🔗 Article Link:`);
  lines.push(data.url);
  lines.push("");
  lines.push(tags.join(" "));

  return lines.join("\n");
}

/**
 * Instagram caption customized for feeds, stories, and reels.
 */
export function buildInstagramCaption(data: ShareArticleData): string {
  const isArabic = data.locale !== "en";
  const tags = getSmartHashtags(data.categoryName, isArabic).map((t) => `#${t}`);
  if (isArabic) {
    if (!tags.includes("#مصر")) tags.push("#مصر");
    if (!tags.includes("#اخبار_دمياط")) tags.push("#اخبار_دمياط");
  }

  const lines: string[] = [];
  lines.push(`✨ ${data.title} ✨`);
  lines.push("────────────────");

  if (data.excerpt) {
    lines.push(`📖 ${data.excerpt.trim()}`);
    lines.push("");
  }

  if (data.authorName) {
    lines.push(isArabic ? `✍️ الكاتب: ${data.authorName}` : `✍️ Author: ${data.authorName}`);
  }
  if (data.categoryName) {
    lines.push(isArabic ? `📌 القسم: ${data.categoryName}` : `📌 Category: ${data.categoryName}`);
  }

  lines.push("");
  lines.push(
    isArabic
      ? `🔗 رابط المقال متاح في البايو أو تفضل بزيارة:\n${data.url}`
      : `🔗 Link in bio or visit:\n${data.url}`
  );
  lines.push("────────────────");
  lines.push(tags.join(" "));

  return lines.join("\n");
}

/**
 * Telegram share URL.
 */
export function buildTelegramShareUrl(data: ShareArticleData): string {
  const text = `${data.title}\n\n${data.excerpt || ""}`.trim();
  return `https://t.me/share/url?url=${encodeURIComponent(data.url)}&text=${encodeURIComponent(text)}`;
}

/**
 * LinkedIn share URL.
 */
export function buildLinkedInShareUrl(data: ShareArticleData): string {
  return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(data.url)}`;
}

