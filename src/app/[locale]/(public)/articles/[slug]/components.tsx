"use client";

import React, { useState } from "react";
import { MapPin, Feather, Share2, Link as LinkIcon, Clock, ChevronLeft, Eye, Heart, Bookmark, MessageSquarePlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useBookmarkToggle } from "@/features/bookmarks/hooks/use-bookmark-toggle";

// ─── 1. AUTHOR CARD ───────────────────────────────────────────────────────────
interface AuthorCardProps {
  name: string;
  role?: string;
  bio?: string;
  location?: string;
  articlesCount?: number;
  className?: string;
}

export function AuthorCard({ name, role, bio, location, articlesCount, className }: AuthorCardProps) {
  const t = useTranslations("articles.detail.sidebar");
  return (
    <div className={cn("bg-card border border-border/50 rounded-2xl p-6 shadow-xs", className)}>
      <div className="flex items-center gap-4 mb-4">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xl border-2 border-primary/5 shrink-0">
          {name.split(' ').map(n => n[0]).join('')}
        </div>
        <div className="flex flex-col">
          <h3 className="font-bold text-lg leading-tight text-foreground">{name}</h3>
          <span className="text-xs text-primary font-medium mt-1">{role || t("authorRole")}</span>
        </div>
      </div>
      
      {bio && (
        <p className="text-sm text-muted-foreground leading-relaxed mb-6 italic">
          &ldquo;{bio}&rdquo;
        </p>
      )}

      <div className="flex flex-col gap-2 border-t border-border/40 pt-4">
        {location && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <MapPin size={14} className="text-primary/60" />
            <span>{location}</span>
          </div>
        )}
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Feather size={14} className="text-primary/60" />
          <span>{t("articlesCount", { count: articlesCount ?? 12 })}</span>
        </div>
      </div>
    </div>
  );
}

// ─── 2. AD CARD ───────────────────────────────────────────────────────────────
export function AdCard({ className, label }: { className?: string; label?: string }) {
  const t = useTranslations("articles.detail.sidebar");
  return (
    <div className={cn(
      "bg-accent/30 border border-dashed border-border/85 rounded-2xl p-6 h-48 flex items-center justify-center relative overflow-hidden group shadow-xs",
      className
    )}>
      <div className="absolute top-0 end-0 w-16 h-16 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />
      <div className="absolute bottom-0 start-0 w-16 h-16 bg-primary/5 rounded-full translate-y-1/2 -translate-x-1/2 blur-2xl" />
      
      <div className="flex flex-col items-center gap-2 z-10">
        <span className="text-[10px] font-bold text-muted-foreground/40 uppercase tracking-[0.2em]">{t("adHint")}</span>
        <div className="text-sm font-medium text-muted-foreground/60 border border-muted-foreground/20 px-4 py-2 rounded-lg group-hover:bg-primary/5 group-hover:text-primary transition-all cursor-default">
          {label || t("adLabel")}
        </div>
      </div>
    </div>
  );
}

// ─── 3. SOCIAL SHARE CARD ─────────────────────────────────────────────────────
export function SocialShareCard({ className }: { className?: string }) {
  const [copied, setCopied] = useState(false);
  const t = useTranslations("articles.detail.sidebar");
  const commonT = useTranslations("common");

  const shareLinks = [
    {
      icon: (
        <svg className="w-[18px] h-[18px] fill-current" viewBox="0 0 24 24">
          <path d="M9 8H7v3h2v9h3v-9h3.6L16 8h-4V6.5c0-.8.7-1 1.3-1H16V2h-4.2C7.5 2 7 3.8 7 5.7V8z"/>
        </svg>
      ),
      label: t("facebook"),
      color: "hover:bg-blue-600 hover:text-white"
    },
    {
      icon: (
        <svg className="w-[18px] h-[18px] fill-current" viewBox="0 0 24 24">
          <path d="M18.2 2.4h3.3L14.3 11l8.5 11.3h-6.7l-5.2-6.9-6 6.9H1.6l7.7-8.8L1.3 2.4H8l4.7 6.3 5.5-6.3zm-1.2 17.6h1.8L7.1 4.5H5.1l11.9 15.5z"/>
        </svg>
      ),
      label: t("x"),
      color: "hover:bg-sky-500 hover:text-white"
    },
    {
      icon: (
        <svg className="w-[18px] h-[18px] stroke-current fill-none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
        </svg>
      ),
      label: t("instagram"),
      color: "hover:bg-pink-600 hover:text-white"
    },
  ];

  const handleCopy = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className={cn("bg-card border border-border/50 rounded-2xl p-6 shadow-xs", className)}>
      <h3 className="font-bold text-lg mb-4 flex items-center gap-2 text-foreground">
        <Share2 size={18} className="text-primary" />
        {t("shareTitle")}
      </h3>
      
      <div className="grid grid-cols-1 gap-2">
        {shareLinks.map((link, idx) => (
          <button 
            key={idx}
            type="button"
            className={cn(
              "w-full flex items-center justify-start gap-3 rounded-xl h-11 border border-border/60 bg-transparent px-4 text-xs font-bold text-foreground transition-all cursor-pointer",
              link.color
            )}
          >
            {link.icon}
            <span>{link.label}</span>
          </button>
        ))}
        
        <button 
          type="button"
          className="w-full flex items-center justify-start gap-3 rounded-xl h-11 border border-border/60 bg-transparent px-4 text-xs font-bold text-foreground hover:bg-accent transition-all mt-1 cursor-pointer"
          onClick={handleCopy}
        >
          <LinkIcon size={18} />
          <span>{copied ? commonT("actions.copied") : commonT("actions.copyLink")}</span>
        </button>
      </div>
    </div>
  );
}

// ─── 4. LATEST ARTICLES CARD ─────────────────────────────────────────────────
export interface SmallArticle {
  title: string;
  date: string;
  href: string;
  views?: number;
}

interface LatestArticlesCardProps {
  title: string;
  articles: SmallArticle[];
  viewAllHref?: string;
  className?: string;
}

export function LatestArticlesCard({ title, articles, viewAllHref, className }: LatestArticlesCardProps) {
  const commonT = useTranslations("common");
  return (
    <div className={cn("bg-card border border-border/50 rounded-2xl p-6 shadow-xs", className)}>
      <h3 className="font-bold text-lg mb-4 flex items-center gap-2 text-foreground">
        <span className="w-1.5 h-6 bg-primary rounded-full" />
        {title}
      </h3>
      
      <div className="flex flex-col gap-1">
        {articles.map((article, idx) => (
          <Link 
            key={idx} 
            href={article.href}
            className="group flex items-center gap-4 select-none rounded-xl p-3 leading-none no-underline outline-none transition-all duration-300 hover:bg-primary/5 hover:scale-[1.01] active:scale-[0.99]"
          >
            <div className="shrink-0 w-8 h-8 rounded-lg bg-primary/5 group-hover:bg-primary/10 flex items-center justify-center transition-all duration-300 group-hover:rotate-12">
              <span className="w-1.5 h-1.5 rounded-full bg-primary/40 group-hover:bg-primary group-hover:scale-125 transition-all" />
            </div>

            <div className="flex flex-col gap-1 flex-1 overflow-hidden">
              <h4 className="text-sm font-bold group-hover:text-primary transition-colors leading-snug line-clamp-2 text-foreground text-start">
                {article.title}
              </h4>
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground/60 group-hover:text-primary/60 transition-colors">
                  <Clock size={10} />
                  <span>{article.date}</span>
                </div>
                {article.views !== undefined && (
                  <div className="flex items-center gap-2 text-[9px] text-muted-foreground/40 group-hover:text-primary/40 transition-colors">
                    <span className="flex items-center gap-0.5">
                      <Eye size={8} />
                      {article.views}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>
      
      <Link 
        href={viewAllHref || "#"} 
        className="mt-4 flex items-center justify-center gap-2 text-xs font-bold text-primary hover:opacity-80 transition-opacity pt-4 border-t border-border/40"
      >
        <span>{commonT("viewAll")}</span>
        <ChevronLeft size={14} className="rtl:rotate-180" />
      </Link>
    </div>
  );
}

// ─── 5. INTERACTION CARD ─────────────────────────────────────────────────────
interface ArticleInteractionCardProps {
  views: number;
  articleId: string;
  className?: string;
}

export function ArticleInteractionCard({ 
  views,
  articleId,
  className
}: ArticleInteractionCardProps) {
  const [likes, setLikes] = useState(12); // local placeholder state for likes
  const [isLiked, setIsLiked] = useState(false);
  const t = useTranslations("articles.detail.sidebar.interaction");
  const bookmark = useBookmarkToggle(articleId);

  const handleLike = () => {
    if (isLiked) {
      setLikes(prev => prev - 1);
      setIsLiked(false);
    } else {
      setLikes(prev => prev + 1);
      setIsLiked(true);
    }
  };

  const handleCommentScroll = () => {
    const commentsEl = document.getElementById("comments-section");
    if (commentsEl) {
      commentsEl.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className={cn("bg-card border border-border/50 rounded-2xl p-5 shadow-xs", className)}>
      <div className="grid grid-cols-2 gap-3 mb-5">
        <div className="flex flex-col items-center justify-center p-3 rounded-xl bg-accent/30 gap-1 border border-border/20">
          <Eye size={18} className="text-muted-foreground" />
          <span className="font-bold text-base text-foreground">{views}</span>
          <span className="text-[9px] text-muted-foreground uppercase tracking-widest">{t("views")}</span>
        </div>
        <div className="flex flex-col items-center justify-center p-3 rounded-xl bg-primary/5 gap-1 border border-primary/10">
          <Heart size={18} className={cn(isLiked ? "fill-primary text-primary" : "text-primary/60")} />
          <span className="font-bold text-base text-primary">{likes}</span>
          <span className="text-[9px] text-primary/60 uppercase tracking-widest">{t("likes")}</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {/* Like Button */}
        <button 
          type="button"
          className={cn(
            "h-12 w-12 shrink-0 rounded-xl transition-all duration-300 flex items-center justify-center border cursor-pointer",
            isLiked ? "bg-primary text-primary-foreground border-primary" : "border-border/60 hover:border-primary hover:bg-primary/5 hover:text-primary text-muted-foreground"
          )}
          onClick={handleLike}
          title={isLiked ? t("unlike") : t("like")}
        >
          <Heart size={20} className={cn(isLiked && "fill-current")} />
        </button>
        
        {/* Comment Button */}
        <button 
          type="button"
          className="flex-1 flex items-center justify-center gap-2 rounded-xl h-12 border border-border/60 hover:border-primary hover:bg-primary/5 hover:text-primary text-muted-foreground transition-all duration-300 group bg-transparent cursor-pointer"
          onClick={handleCommentScroll}
        >
          <MessageSquarePlus size={18} className="group-hover:scale-110 transition-transform text-muted-foreground group-hover:text-primary" />
          <span className="font-bold text-sm text-foreground group-hover:text-primary">{t("comments")}</span>
        </button>

        {/* Save Button */}
        <button 
          type="button"
          className={cn(
            "h-12 w-12 shrink-0 rounded-xl transition-all duration-300 flex items-center justify-center border cursor-pointer",
            bookmark.isBookmarked ? "border-primary bg-primary/5 text-primary" : "border-border/60 hover:border-primary hover:bg-primary/5 hover:text-primary text-muted-foreground"
          )}
          onClick={bookmark.toggle}
          disabled={bookmark.isPending}
          title={bookmark.isBookmarked ? t("saved") : t("save")}
          aria-pressed={bookmark.isBookmarked}
        >
          <Bookmark size={20} className={cn(bookmark.isBookmarked && "fill-current")} />
        </button>
      </div>
    </div>
  );
}