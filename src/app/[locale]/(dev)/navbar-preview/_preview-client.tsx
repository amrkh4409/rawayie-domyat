"use client";

import {
  Compass,
  Eye,
  Sparkles,
  Check,
  Palette,
  ScrollText,
} from "lucide-react";
import { useLocale } from "next-intl";
import { useState } from "react";

import { cn } from "@/lib/utils";
import { SiteNavbar } from "@/components/layout/navbar/site-navbar";
import type {
  NavbarVariant,
  NavMode,
} from "@/components/layout/navbar/nav-config";
import { useNavbarScroll } from "@/components/layout/navbar/use-navbar-scroll";

interface VariantOption {
  id: NavbarVariant;
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  taglineEn: string;
  descriptionAr: string;
  descriptionEn: string;
  featuresAr: string[];
  featuresEn: string[];
}

const VARIANTS: VariantOption[] = [
  {
    id: "capsule",
    nameAr: "كبسولة الزجاج العائمة (Look A)",
    nameEn: "Floating Glass Capsule (Look A)",
    taglineAr: "تصميم فخم عائم + قائمة مجلة فاخرة لشاشات الهاتف",
    taglineEn: "Luxury floating capsule + full-screen editorial mobile menu",
    descriptionAr:
      "كبسولة زجاجية تطفو أسفل الحافة العلوية بخلفية بلورية فخمة. مؤشر انسيابي مصلح ينساب بدقة فوق الروابط، وقائمة هاتف كاملة الأناقة بروابط عريضة مرقمة وأقسام فرعية بعمود واحد.",
    descriptionEn:
      "Frosted glass pill floating detached from top edge. Precision-fixed gliding liquid indicator, and full-screen editorial mobile menu with numbered links and single-column sub-categories.",
    featuresAr: [
      "زجاج بلوري متكيف بدقة مع الوضعين الفاتح والداكن",
      "مؤشر نشط سائل دقيق الحركة في العربية والإنجليزية",
      "قائمة جوال شاشة كاملة راقية (Editorial Luxe) بروابط مرقمة",
      "قائمة أقسام فرعية فائقة الوضوح بأرقام بارزة وأسهم واضحة",
    ],
    featuresEn: [
      "Adaptive frosted glass matching both Light and Dark themes",
      "Precision liquid indicator gliding accurately in both RTL and LTR",
      "Full-screen luxury editorial mobile menu with numbered links",
      "High-legibility numbered editorial rows with prominent badges and arrows",
    ],
  },
  {
    id: "editorial",
    nameAr: "المجلة الفاخرة (Look B)",
    nameEn: "Editorial Luxe (Look B)",
    taglineAr: "طابع صحفي أنيق وشعار متمركز في المنتصف",
    taglineEn: "Magazine elegance with centered brand & center-draw lines",
    descriptionAr:
      "طابع صحفي راقٍ بكامل العرض. يتوسطه شعار روائع دمياط مع توزيع الروابط على اليمين واليسار، وخط سفلي يرسم من المنتصف عند التمرير، وشريط معلومات علوي ينطوي بسلاسة.",
    descriptionEn:
      "Magazine-style full-width layout with centered brand emblem, balanced split links, animated center-drawing underlines, and a collapsing top utility row on scroll.",
    featuresAr: [
      "شعار متمركز مع توزيع متوازن للأقسام يميناً ويساراً",
      "خط متحرك يرسم من المنتصف عند مرور الماوس",
      "شريط علوي للمعلومات ينطوي بنعومة عند التمرير",
      "قائمة جوال شاشة كاملة بأرقام وروابط عريضة متدرجة",
    ],
    featuresEn: [
      "Centered brand with balanced left/right split navigation",
      "Animated underline that expands from center on hover",
      "Top editorial metadata row collapses gracefully on scroll",
      "Full-screen mobile overlay with bold numbered links",
    ],
  },
  {
    id: "minimal",
    nameAr: "البسيط الذكي (Look C)",
    nameEn: "Smart Minimal (Look C)",
    taglineAr: "إخفاء تلقائي عند النزول مع شريط تقدم للقراءة",
    taglineEn: "Smart auto-hide on scroll with realtime reading progress",
    descriptionAr:
      "شريط عصري فائق البساطة يخفي نفسه بذكاء عند التمرير لأسفل ويظهر فور الصعود للأعلى. خط سفلي متدرج وشريط تتبع لقراءة الصفحة، وتأثير ضوء كشاف يتبع مؤشر الفأرة.",
    descriptionEn:
      "Ultra-clean modern bar that hides on scroll down and instantly reveals on scroll up. Bottom brand gradient hairline with reading progress indicator and interactive spotlight hover effect.",
    featuresAr: [
      "إخفاء وإظهار ذكي وسلس عند النزول والصعود",
      "شريط تتبع قراءة فوري متصل بحركة الصفحة بالكامل",
      "تأثير كشاف ضوئي دائري تفاعلي يتبع مؤشر الفأرة",
      "قائمة جوال جانبية انزلاقية متوافقة مع الاتجاه العربي",
    ],
    featuresEn: [
      "Smart auto-hide on scroll-down, instant reveal on scroll-up",
      "Realtime continuous reading scroll progress indicator",
      "Interactive radial spotlight hover that follows cursor",
      "RTL-aware smooth slide drawer mobile navigation",
    ],
  },
];

export function NavbarPreviewClient() {
  const locale = useLocale();
  const isAr = locale === "ar";
  const [selectedVariant, setSelectedVariant] = useState<NavbarVariant>("capsule");
  const [mode, setMode] = useState<NavMode>("site");
  const { scrolled, direction } = useNavbarScroll({ scrolledAt: 10 });

  const activeOption = VARIANTS.find((v) => v.id === selectedVariant) ?? VARIANTS[0];

  return (
    <div className="relative min-h-screen bg-background text-foreground antialiased selection:bg-primary/20">
      {/* ── THE LIVE RENDERED NAVBAR UNDER TEST ── */}
      <SiteNavbar variant={selectedVariant} mode={mode} />

      {/* ── TEST PAGE HERO & EXPLANATION ── */}
      <main className="mx-auto max-w-6xl px-4 pt-8 pb-36 sm:px-6">
        {/* Header Badge & Title */}
        <div className="flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-1.5 text-xs font-bold text-primary">
            <Sparkles className="size-3.5" />
            <span>
              {isAr
                ? "مختبر مظهر شريط التنقل الجديد (Navbars Redesign Lab)"
                : "Navbar Redesign Interactive Test Lab"}
            </span>
          </div>

          <h1 className="mt-4 font-heading text-3xl font-extrabold tracking-tight sm:text-5xl md:text-6xl">
            {isAr ? (
              <>
                اختر التصميم الأنسب لمنصة{" "}
                <span className="text-primary">روائع دمياط</span>
              </>
            ) : (
              <>
                Choose the best look for{" "}
                <span className="text-primary">Rawayie Domyat</span>
              </>
            )}
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {isAr
              ? "تمت برمجة النماذج الثلاثة بنفس الهوية البصرية ونفس الأداء العالي ومكتبة GSAP للحركة. جرب التمرير لأسفل واختبر القوائم على الجوال وشاشات الحاسوب واختر مظهرك المفضل."
              : "All three designs share identical brand tokens, RTL support, GSAP smooth motion, and extreme performance. Scroll down, test mobile and desktop states, and select your preferred look."}
          </p>
        </div>

        {/* Realtime Status Bar (Scroll & Viewport) */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <div className="flex items-center gap-2 rounded-full border border-border/80 bg-card px-4 py-1.5 text-xs font-semibold shadow-xs">
            <span className="text-muted-foreground">{isAr ? "الحالة:" : "State:"}</span>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 font-bold",
                scrolled ? "text-primary" : "text-emerald-500",
              )}
            >
              <span
                className={cn(
                  "size-2 rounded-full",
                  scrolled ? "bg-primary animate-pulse" : "bg-emerald-500",
                )}
              />
              {scrolled
                ? isAr
                  ? "تم التمرير لأسفل (Scrolled)"
                  : "Scrolled"
                : isAr
                  ? "في قمة الصفحة (Top)"
                  : "At Top"}
            </span>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-border/80 bg-card px-4 py-1.5 text-xs font-semibold shadow-xs">
            <span className="text-muted-foreground">{isAr ? "اتجاه التمرير:" : "Direction:"}</span>
            <span className="font-mono font-bold text-foreground">
              {direction === "down" ? "↓ Down" : "↑ Up"}
            </span>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-border/80 bg-card px-4 py-1.5 text-xs font-semibold shadow-xs">
            <span className="text-muted-foreground">{isAr ? "الوضع:" : "Mode:"}</span>
            <span className="font-bold text-primary">
              {mode === "site"
                ? isAr
                  ? "الموقع العام (Public)"
                  : "Public Site"
                : isAr
                  ? "استوديو الكاتب (Studio)"
                  : "Author Studio"}
            </span>
          </div>
        </div>

        {/* Current Variant Card Spotlight */}
        <div className="mt-12 overflow-hidden rounded-3xl border border-primary/20 bg-linear-to-b from-card to-card/60 p-6 shadow-xl backdrop-blur-md sm:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-xl bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                <Palette className="size-3.5" />
                <span>{isAr ? activeOption.nameAr : activeOption.nameEn}</span>
              </div>
              <h2 className="font-heading text-2xl font-bold sm:text-3xl">
                {isAr ? activeOption.taglineAr : activeOption.taglineEn}
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                {isAr ? activeOption.descriptionAr : activeOption.descriptionEn}
              </p>
            </div>

            <div className="flex flex-col gap-2 shrink-0">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                {isAr ? "ميزات هذا المظهر:" : "Key Highlights:"}
              </span>
              <ul className="space-y-1.5">
                {(isAr ? activeOption.featuresAr : activeOption.featuresEn).map(
                  (f, i) => (
                    <li
                      key={i}
                      className="flex items-center gap-2 text-xs font-semibold text-foreground/90"
                    >
                      <Check className="size-3.5 text-primary shrink-0" />
                      <span>{f}</span>
                    </li>
                  ),
                )}
              </ul>
            </div>
          </div>
        </div>

        {/* ── RICH SCROLLABLE DEMO CONTENT TO TEST THE SCROLL BEHAVIOR ── */}
        <div className="mt-16 space-y-12">
          {/* Section 1: Simulated Articles Grid */}
          <div>
            <div className="flex items-center justify-between pb-4">
              <div className="space-y-1 text-start">
                <h3 className="font-heading text-xl font-bold sm:text-2xl">
                  {isAr ? "محتوى تجريبي لاختبار التمرير" : "Scroll Test Showcase"}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {isAr
                    ? "قم بالتمرير للأسفل لمشاهدة تأثيرات التقلص والظلال والإخفاء التلقائي وشريط القراءة"
                    : "Scroll down to experience shrink, soft luxury shadows, smart auto-hide, and reading progress"}
                </p>
              </div>
              <ScrollText className="size-5 text-muted-foreground" />
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  titleAr: "حكايات صناعة الموبيليا والذهب الخشبي في دمياط",
                  titleEn: "Stories of Damietta's Handcrafted Furniture Legacy",
                  cat: isAr ? "تراث وصناعة" : "Heritage & Craft",
                  color: "from-blue-600/20 to-indigo-600/10",
                },
                {
                  titleAr: "ملتقى النهر والبحر: رحلة في لسان رأس البر الخالد",
                  titleEn: "Where River Meets Sea: A Journey into Ras El Bar Estuary",
                  cat: isAr ? "جغرافيا وطبيعة" : "Geography & Nature",
                  color: "from-emerald-600/20 to-teal-600/10",
                },
                {
                  titleAr: "طوابير الفجر وصناع الحلويات الدمياطية التقليدية",
                  titleEn: "Dawn Traditions: The Legendary Damietta Sweetmakers",
                  cat: isAr ? "ثقافة ومجتمع" : "Culture & Community",
                  color: "from-amber-600/20 to-orange-600/10",
                },
                {
                  titleAr: "ميناء دمياط التاريخي: شريان التجارة المتوسطية",
                  titleEn: "The Historic Port: Mediterranean Lifeline Across Centuries",
                  cat: isAr ? "تاريخ واقتصاد" : "History & Economy",
                  color: "from-cyan-600/20 to-blue-600/10",
                },
                {
                  titleAr: "أسرار صيادي بحيرة المنزلة وحكاية الجزر القديمة",
                  titleEn: "Secrets of Lake Manzala Fishermen and Ancient Islands",
                  cat: isAr ? "أماكن وشخصيات" : "Places & People",
                  color: "from-primary/20 to-secondary/15",
                },
                {
                  titleAr: "عمارة الفيلات القديمة في شوارع رأس البر البحرية",
                  titleEn: "Vintage Coastal Villa Architecture in Ras El Bar",
                  cat: isAr ? "معمار وفنون" : "Architecture & Art",
                  color: "from-purple-600/20 to-pink-600/10",
                },
              ].map((card, i) => (
                <div
                  key={i}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-border/70 bg-card p-6 shadow-xs transition-all duration-300 hover:shadow-lg hover:-translate-y-1"
                >
                  <div
                    className={cn(
                      "mb-4 h-36 w-full rounded-2xl bg-gradient-to-tr",
                      card.color,
                      "flex items-center justify-center p-4 text-center",
                    )}
                  >
                    <Compass className="size-8 text-primary/60 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-45" />
                  </div>
                  <span className="text-[11px] font-bold text-primary uppercase tracking-wider">
                    {card.cat}
                  </span>
                  <h4 className="mt-2 text-base font-bold text-foreground">
                    {isAr ? card.titleAr : card.titleEn}
                  </h4>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    {isAr
                      ? "نص افتراضي يوضح شكل تدفق الصفحة ومحتواها أسفل شريط التنقل الجديد مع الحفاظ على الأداء وسرعة الاستجابة."
                      : "Placeholder text illustrating the flow of articles and cards beneath the redesigned navbar components."}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Deep Scroll Text Block */}
          <div className="rounded-3xl border border-border/60 bg-muted/30 p-8 space-y-6">
            <h3 className="font-heading text-xl font-bold sm:text-2xl">
              {isAr ? "اختبار التمرير العميق (Deep Scroll Test)" : "Deep Scroll Verification"}
            </h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {isAr
                ? "في المواقع الفاخرة، يمثل شريط التنقل الانطباع الأول للمستخدم. الهدف من هذه التجربة هو التأكد من أن الهيدر لا يقتطع أي بيكسل من المحتوى، وأن حركة التمرير سلسة بمعدل 60 إطاراً في الثانية دون أي استهلاك زائد لذاكرة المتصفح."
                : "In luxury platforms, the navigation bar represents the very first impression. The purpose of this test lab is to ensure the header never clips content, moves at a smooth 60fps, and remains responsive across all device sizes."}
            </p>
            <div className="h-48 rounded-2xl border-2 border-dashed border-border/80 flex items-center justify-center text-xs font-mono text-muted-foreground">
              {isAr ? "منطقة اختبار سكرول إضافية" : "Additional scroll buffer area"}
            </div>
          </div>
        </div>
      </main>

      {/* ── FLOATING CONTROL DOCK (BOTTOM-CENTER) ── */}
      <aside
        aria-label="Navbar Switcher Dock"
        className="fixed inset-x-0 bottom-4 z-50 mx-auto flex w-fit max-w-[96vw] items-center justify-center"
      >
        <div className="flex flex-wrap items-center gap-2 rounded-full border border-border/80 bg-background/95 p-2 shadow-2xl backdrop-blur-2xl ring-1 ring-black/5 dark:ring-white/10">
          {/* Look A / B / C Switcher Pills */}
          <div className="flex items-center gap-1 rounded-full bg-accent/60 p-1">
            {VARIANTS.map((v) => {
              const isSelected = selectedVariant === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedVariant(v.id)}
                  aria-pressed={isSelected}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all cursor-pointer",
                    isSelected
                      ? "bg-primary text-primary-foreground shadow-xs scale-[1.02]"
                      : "text-muted-foreground hover:bg-background/80 hover:text-foreground",
                  )}
                >
                  <Eye className="size-3" />
                  <span>
                    {v.id === "capsule"
                      ? isAr ? "A كبسولة" : "A Capsule"
                      : v.id === "editorial"
                        ? isAr ? "B مجلة" : "B Editorial"
                        : isAr ? "C بسيط ذكي" : "C Minimal"}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="h-5 w-px bg-border/70 hidden sm:block" />

          {/* Mode Toggle: Public Site vs Author Studio */}
          <div className="flex items-center gap-1 rounded-full bg-accent/60 p-1">
            <button
              type="button"
              onClick={() => setMode("site")}
              aria-pressed={mode === "site"}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-bold transition-all cursor-pointer",
                mode === "site"
                  ? "bg-foreground text-background shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {isAr ? "الموقع" : "Site"}
            </button>
            <button
              type="button"
              onClick={() => setMode("studio")}
              aria-pressed={mode === "studio"}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-bold transition-all cursor-pointer",
                mode === "studio"
                  ? "bg-foreground text-background shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {isAr ? "الاستوديو" : "Studio"}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}

