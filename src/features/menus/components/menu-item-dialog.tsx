"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  Anchor,
  BookOpen,
  Compass,
  ExternalLink,
  FileText,
  Heart,
  HelpCircle,
  Home,
  Info,
  Layers,
  Loader2,
  MapPin,
  Phone,
  Shield,
  Sparkles,
  Star,
  Tag,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { CreateMenuItemBody, MenuItemView } from "@/types/api/menu";

interface MenuItemDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: CreateMenuItemBody) => Promise<void>;
  item?: MenuItemView | null;
  parentCandidateItems: MenuItemView[];
  defaultParentId?: string | null;
}

const ROUTE_PRESETS = [
  { labelAr: "الرئيسية", labelEn: "Home", url: "/", icon: "Home" },
  { labelAr: "المقالات", labelEn: "Articles", url: "/articles", icon: "BookOpen" },
  { labelAr: "الأقسام", labelEn: "Categories", url: "/categories", icon: "Layers" },
  { labelAr: "الأماكن", labelEn: "Places", url: "/places", icon: "MapPin" },
  { labelAr: "الخريطة", labelEn: "Map", url: "/map", icon: "Compass" },
  { labelAr: "ما الجديد", labelEn: "What's New", url: "/whats-new", icon: "Sparkles" },
  { labelAr: "شروط الاستخدام", labelEn: "Terms", url: "/terms", icon: "FileText" },
  { labelAr: "سياسة الخصوصية", labelEn: "Privacy", url: "/privacy", icon: "Shield" },
];

const AVAILABLE_ICONS = [
  { name: "Home", icon: Home },
  { name: "BookOpen", icon: BookOpen },
  { name: "Layers", icon: Layers },
  { name: "MapPin", icon: MapPin },
  { name: "Compass", icon: Compass },
  { name: "Sparkles", icon: Sparkles },
  { name: "FileText", icon: FileText },
  { name: "Shield", icon: Shield },
  { name: "Anchor", icon: Anchor },
  { name: "Star", icon: Star },
  { name: "Heart", icon: Heart },
  { name: "Tag", icon: Tag },
  { name: "Info", icon: Info },
  { name: "Phone", icon: Phone },
  { name: "HelpCircle", icon: HelpCircle },
];

export function MenuItemDialog({
  isOpen,
  onClose,
  onSave,
  item,
  parentCandidateItems,
  defaultParentId,
}: MenuItemDialogProps) {
  const t = useTranslations("admin.menus");

  const [labelAr, setLabelAr] = useState("");
  const [labelEn, setLabelEn] = useState("");
  const [url, setUrl] = useState("/");
  const [target, setTarget] = useState("_self");
  const [parentId, setParentId] = useState<string | null>(null);
  const [icon, setIcon] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (item) {
      const arTrans = item.translations.find((tr) => tr.locale === "AR");
      const enTrans = item.translations.find((tr) => tr.locale === "EN");
      setLabelAr(arTrans?.label || "");
      setLabelEn(enTrans?.label || "");
      setUrl(item.url || "/");
      setTarget(item.target || "_self");
      setParentId(item.parentId || null);
      setIcon(item.icon || "");
    } else {
      setLabelAr("");
      setLabelEn("");
      setUrl("/");
      setTarget("_self");
      setParentId(defaultParentId || null);
      setIcon("");
    }
  }, [item, defaultParentId, isOpen]);

  const handleApplyPreset = (preset: (typeof ROUTE_PRESETS)[0]) => {
    setUrl(preset.url);
    if (!labelAr.trim()) setLabelAr(preset.labelAr);
    if (!labelEn.trim()) setLabelEn(preset.labelEn);
    if (!icon) setIcon(preset.icon);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!labelAr.trim() && !labelEn.trim()) return;

    setIsSubmitting(true);
    try {
      await onSave({
        parentId: parentId || null,
        url: url.trim(),
        target,
        icon: icon.trim() || null,
        translations: [
          { locale: "AR", label: labelAr.trim() || labelEn.trim() },
          { locale: "EN", label: labelEn.trim() || labelAr.trim() },
        ],
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const SelectedIconComp = AVAILABLE_ICONS.find((i) => i.name === icon)?.icon;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isSubmitting && onClose()}>
      <DialogContent className="max-w-lg rounded-3xl p-6 sm:p-7 border border-border/80 shadow-2xl">
        <DialogHeader className="text-start pb-2 border-b border-border/60">
          <DialogTitle className="text-lg font-bold font-heading text-foreground">
            {item ? t("editItem") : t("addRootItem")}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t("subtitle")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-2">
          {/* Live Item Preview Pill */}
          <div className="flex flex-col gap-1.5 p-3 rounded-2xl border border-primary/20 bg-primary/[0.04]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
              {t("itemPreview")}
            </span>
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-background/90 px-3.5 py-1.5 text-xs font-bold text-foreground shadow-xs">
                {SelectedIconComp && (
                  <SelectedIconComp className="size-3.5 text-primary shrink-0" />
                )}
                <span>{labelAr.trim() || labelEn.trim() || "عنوان العنصر"}</span>
                {labelEn.trim() && labelAr.trim() && (
                  <span className="text-[10px] text-muted-foreground font-normal" dir="ltr">
                    ({labelEn})
                  </span>
                )}
                {target === "_blank" && (
                  <ExternalLink className="size-3 text-muted-foreground shrink-0" />
                )}
              </div>
              <Badge variant="outline" className="text-[10px] font-mono rounded-lg">
                {url || "/"}
              </Badge>
            </div>
          </div>

          {/* Bilingual Labels */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="labelAr" className="text-xs font-semibold text-foreground">
                {t("itemLabelAr")} *
              </Label>
              <Input
                id="labelAr"
                value={labelAr}
                onChange={(e) => setLabelAr(e.target.value)}
                placeholder="مثال: مقالات التراث"
                required
                className="h-9 text-xs rounded-xl"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="labelEn" className="text-xs font-semibold text-foreground">
                {t("itemLabelEn")} *
              </Label>
              <Input
                id="labelEn"
                value={labelEn}
                onChange={(e) => setLabelEn(e.target.value)}
                placeholder="e.g. Heritage Articles"
                dir="ltr"
                required
                className="h-9 text-xs rounded-xl"
              />
            </div>
          </div>

          {/* Quick Route Preset Chips */}
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs font-semibold text-foreground">
              {t("quickRoutes")}
            </Label>
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1 rounded-xl bg-muted/40 border border-border/50">
              {ROUTE_PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => handleApplyPreset(preset)}
                  className={cn(
                    "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer select-none",
                    url === preset.url
                      ? "bg-primary text-primary-foreground font-bold shadow-xs"
                      : "bg-background text-foreground/80 hover:bg-accent hover:text-foreground border border-border/50",
                  )}
                >
                  <span>{preset.labelAr}</span>
                  <span className="text-[9px] opacity-70 font-mono">({preset.url})</span>
                </button>
              ))}
            </div>
          </div>

          {/* URL & Target */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 flex flex-col gap-1.5">
              <Label htmlFor="url" className="text-xs font-semibold text-foreground">
                {t("itemUrl")} *
              </Label>
              <Input
                id="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="/articles or https://..."
                dir="ltr"
                required
                className="h-9 text-xs rounded-xl font-mono"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold text-foreground">
                {t("target")}
              </Label>
              <Select value={target} onValueChange={setTarget}>
                <SelectTrigger className="h-9 text-xs rounded-xl w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="_self" className="text-xs">
                    {t("targetSelf")}
                  </SelectItem>
                  <SelectItem value="_blank" className="text-xs">
                    {t("targetBlank")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Parent Item Selector (1-Level Rule) */}
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs font-semibold text-foreground">
              {t("parentItem")}
            </Label>
            <Select
              value={parentId || "root"}
              onValueChange={(val) => setParentId(val === "root" ? null : val)}
            >
              <SelectTrigger className="h-9 text-xs rounded-xl w-full">
                <SelectValue placeholder={t("noParent")} />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                <SelectItem value="root" className="text-xs font-bold text-primary">
                  {t("noParent")}
                </SelectItem>
                {parentCandidateItems
                  .filter((candidate) => candidate.id !== item?.id)
                  .map((candidate) => {
                    const candLabel =
                      candidate.translations.find((tr) => tr.locale === "AR")?.label ||
                      candidate.url;
                    return (
                      <SelectItem key={candidate.id} value={candidate.id} className="text-xs">
                        {candLabel} ({candidate.url})
                      </SelectItem>
                    );
                  })}
              </SelectContent>
            </Select>
          </div>

          {/* Icon Selector Grid */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold text-foreground">
                {t("selectIcon")}
              </Label>
              {icon && (
                <button
                  type="button"
                  onClick={() => setIcon("")}
                  className="text-[10px] text-muted-foreground hover:text-destructive flex items-center gap-0.5 cursor-pointer"
                >
                  <X className="size-2.5" />
                  <span>{t("noIcon")}</span>
                </button>
              )}
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-8 gap-1.5 p-1.5 rounded-xl bg-muted/40 border border-border/50 max-h-24 overflow-y-auto">
              {AVAILABLE_ICONS.map((ic) => {
                const IconComp = ic.icon;
                const isSelected = icon === ic.name;
                return (
                  <button
                    key={ic.name}
                    type="button"
                    onClick={() => setIcon(isSelected ? "" : ic.name)}
                    className={cn(
                      "size-8 rounded-lg flex items-center justify-center transition-all cursor-pointer",
                      isSelected
                        ? "bg-primary text-primary-foreground shadow-xs ring-2 ring-primary/30"
                        : "bg-background text-muted-foreground hover:text-foreground hover:bg-accent border border-border/40",
                    )}
                    title={ic.name}
                  >
                    <IconComp className="size-4" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer Buttons */}
          <DialogFooter className="flex-row items-center justify-end gap-2 pt-2 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-xl px-4 text-xs font-semibold"
            >
              {t("cancel")}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl px-5 text-xs font-bold gap-1.5"
            >
              {isSubmitting ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : null}
              <span>{t("saveItem")}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
