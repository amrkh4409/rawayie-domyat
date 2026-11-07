import { describe, it, expect } from "vitest";
import {
  toHashtag,
  getSmartHashtags,
  buildWhatsAppText,
  buildWhatsAppShareUrl,
  buildTwitterShareUrl,
  buildFacebookShareUrl,
  buildFacebookPostText,
  buildInstagramCaption,
  buildTelegramShareUrl,
  buildLinkedInShareUrl,
  type ShareArticleData,
} from "./share-generator";

describe("share-generator", () => {
  const sampleArticle: ShareArticleData = {
    title: "تاريخ صناعة الأثاث في دمياط",
    excerpt: "تعرف على أسرار وحرفية النجارين الدمياطية عبر العصور وكيف تحولت إلى عاصمة الأثاث.",
    slug: "damietta-furniture-history",
    url: "https://rawayie-domyat.com/articles/damietta-furniture-history",
    authorName: "أحمد النجار",
    categoryName: "صناعة وتراث",
    locale: "ar",
  };

  it("converts category string into a hashtag", () => {
    expect(toHashtag("صناعة وتراث")).toBe("#صناعة_وتراث");
    expect(toHashtag("Damietta Craft")).toBe("#Damietta_Craft");
    expect(toHashtag("")).toBe("");
  });

  it("builds smart hashtags including category", () => {
    const arTags = getSmartHashtags("صناعة وتراث", true);
    expect(arTags).toContain("روائع_دمياط");
    expect(arTags).toContain("دمياط");
    expect(arTags).toContain("صناعة_وتراث");

    const enTags = getSmartHashtags("Handicrafts", false);
    expect(enTags).toContain("RawayaDomyat");
    expect(enTags).toContain("Damietta");
    expect(enTags).toContain("Handicrafts");
  });

  it("builds WhatsApp message with bold markdown and full link", () => {
    const text = buildWhatsAppText(sampleArticle);
    expect(text).toContain("*تاريخ صناعة الأثاث في دمياط*");
    expect(text).toContain("تعرف على أسرار وحرفية");
    expect(text).toContain("أحمد النجار");
    expect(text).toContain("صناعة وتراث");
    expect(text).toContain("https://rawayie-domyat.com/articles/damietta-furniture-history");

    const url = buildWhatsAppShareUrl(sampleArticle);
    expect(url.startsWith("https://api.whatsapp.com/send?text=")).toBe(true);
    expect(url).toContain(encodeURIComponent("*تاريخ صناعة الأثاث في دمياط*"));
  });

  it("builds Twitter/X share URL with encoded parameters", () => {
    const url = buildTwitterShareUrl(sampleArticle);
    expect(url).toContain("https://twitter.com/intent/tweet?text=");
    expect(url).toContain(encodeURIComponent("تاريخ صناعة الأثاث في دمياط"));
    expect(url).toContain("hashtags=");
  });

  it("builds Facebook share URL with public domain and formatted post text", () => {
    const shareUrl = buildFacebookShareUrl(sampleArticle);
    expect(shareUrl).toContain("https://www.facebook.com/sharer/sharer.php?u=");
    expect(shareUrl).not.toContain("localhost");

    // Test localhost URL mapping to public domain for social scrapers
    const localArticle: ShareArticleData = {
      ...sampleArticle,
      url: "http://localhost:3000/articles/damietta-furniture-history",
    };
    const localShareUrl = buildFacebookShareUrl(localArticle);
    expect(localShareUrl).not.toContain("localhost");
    expect(localShareUrl).toContain("rawayadomyat.com");

    const postText = buildFacebookPostText(sampleArticle);
    expect(postText).toContain("مقال جديد على روائع دمياط");
    expect(postText).toContain("تاريخ صناعة الأثاث في دمياط");
    expect(postText).toContain("#روائع_دمياط");
    expect(postText).toContain("#دمياط");
  });

  it("builds Instagram caption with emojis, bio link, and hashtags", () => {
    const caption = buildInstagramCaption(sampleArticle);
    expect(caption).toContain("✨ تاريخ صناعة الأثاث في دمياط ✨");
    expect(caption).toContain("رابط المقال متاح في البايو");
    expect(caption).toContain("#روائع_دمياط");
    expect(caption).toContain("#دمياط");
  });

  it("builds Telegram and LinkedIn URLs", () => {
    const tgUrl = buildTelegramShareUrl(sampleArticle);
    expect(tgUrl).toContain("https://t.me/share/url?url=");

    const liUrl = buildLinkedInShareUrl(sampleArticle);
    expect(liUrl).toContain("https://www.linkedin.com/sharing/share-offsite/?url=");
  });
});
