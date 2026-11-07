"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertTriangle,
  Anchor,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  CornerDownRight,
  ExternalLink,
  Eye,
  FileText,
  Folder,
  FolderOpen,
  FolderTree,
  Home,
  Layers,
  Layout,
  Loader2,
  MapPin,
  PanelBottom,
  Pencil,
  Plus,
  Shield,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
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
import { Switch } from "@/components/ui/switch";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";

import {
  useAdminMenu,
  useAdminMenus,
  useCreateMenu,
  useCreateMenuItem,
  useDeleteMenu,
  useDeleteMenuItem,
  useReorderMenuItems,
  useUpdateMenu,
  useUpdateMenuItem,
} from "../hooks/use-menus";
import { MenuItemDialog } from "./menu-item-dialog";
import { MenuLivePreview } from "./menu-live-preview";
import type {
  CreateMenuBody,
  CreateMenuItemBody,
  MenuItemView,
  MenuLocation,
  MenuView,
} from "@/types/api/menu";

export function MenuBuilder() {
  const t = useTranslations("admin.menus");
  const locale = useLocale();
  const isAr = locale === "ar";

  const { data: menus = [], isLoading: isLoadingMenus } = useAdminMenus();
  const [selectedMenuId, setSelectedMenuId] = useState<string | null>(null);

  // Active selected menu ID (or first available)
  const activeMenuId =
    selectedMenuId || (menus.length > 0 ? menus[0].id : null);
  const { data: activeMenu, isLoading: isLoadingActiveMenu } =
    useAdminMenu(activeMenuId || "");

  // Workspace Mode: Editor vs Live Preview
  const [activeTab, setActiveTab] = useState<"editor" | "preview">("editor");

  // Collapsed state for sub-menu trees: Record<itemId, boolean>
  const [collapsedItems, setCollapsedItems] = useState<Record<string, boolean>>({});

  const toggleCollapse = (itemId: string) => {
    setCollapsedItems((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  // Mutations
  const createMenuMutation = useCreateMenu();
  const updateMenuMutation = useUpdateMenu();
  const deleteMenuMutation = useDeleteMenu();
  const createItemMutation = useCreateMenuItem();
  const updateItemMutation = useUpdateMenuItem();
  const deleteItemMutation = useDeleteMenuItem();
  const reorderMutation = useReorderMenuItems();

  // Create Menu Dialog State
  const [isNewMenuModalOpen, setIsNewMenuModalOpen] = useState(false);
  const [newMenuName, setNewMenuName] = useState("");
  const [newMenuLocation, setNewMenuLocation] = useState<MenuLocation | "">("");

  // Item Dialog State
  const [isItemDialogOpen, setIsItemDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItemView | null>(null);
  const [defaultParentIdForDialog, setDefaultParentIdForDialog] = useState<
    string | null
  >(null);

  // Alert Dialog Deletion States (replacing window.confirm)
  const [menuToDelete, setMenuToDelete] = useState<MenuView | null>(null);
  const [itemToDelete, setItemToDelete] = useState<MenuItemView | null>(null);

  // Handlers for Menu CRUD
  const handleCreateMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMenuName.trim()) return;

    try {
      const created = await createMenuMutation.mutateAsync({
        name: newMenuName.trim(),
        location: (newMenuLocation as MenuLocation) || null,
        isPublished: true,
      });
      toast.success(t("menuCreatedSuccess"));
      setSelectedMenuId(created.id);
      setIsNewMenuModalOpen(false);
      setNewMenuName("");
      setNewMenuLocation("");
    } catch (err: any) {
      toast.error(err?.message || "فشل إنشاء القائمة");
    }
  };

  const handleUpdateMenuMeta = async (fields: Partial<CreateMenuBody>) => {
    if (!activeMenu) return;
    try {
      await updateMenuMutation.mutateAsync({
        id: activeMenu.id,
        body: fields,
      });
      toast.success(t("menuUpdatedSuccess"));
    } catch (err: any) {
      toast.error(err?.message || "فشل التحديث");
    }
  };

  const handleConfirmDeleteMenu = async () => {
    if (!menuToDelete) return;
    try {
      await deleteMenuMutation.mutateAsync(menuToDelete.id);
      toast.success(t("menuDeletedSuccess"));
      setMenuToDelete(null);
      if (selectedMenuId === menuToDelete.id) {
        setSelectedMenuId(null);
      }
    } catch (err: any) {
      toast.error(err?.message || "فشل حذف القائمة");
    }
  };

  // Handlers for Items
  const handleOpenAddItem = (parentId: string | null = null) => {
    setEditingItem(null);
    setDefaultParentIdForDialog(parentId);
    setIsItemDialogOpen(true);
  };

  const handleOpenEditItem = (item: MenuItemView) => {
    setEditingItem(item);
    setDefaultParentIdForDialog(item.parentId || null);
    setIsItemDialogOpen(true);
  };

  const handleSaveItem = async (body: CreateMenuItemBody) => {
    if (!activeMenu) return;

    try {
      if (editingItem) {
        await updateItemMutation.mutateAsync({
          menuId: activeMenu.id,
          itemId: editingItem.id,
          body,
        });
        toast.success(t("itemSavedSuccess"));
      } else {
        await createItemMutation.mutateAsync({
          menuId: activeMenu.id,
          body,
        });
        toast.success(t("itemSavedSuccess"));
      }
    } catch (err: any) {
      toast.error(err?.message || "حدث خطأ أثناء حفظ العنصر");
    }
  };

  const handleConfirmDeleteItem = async () => {
    if (!activeMenu || !itemToDelete) return;
    try {
      await deleteItemMutation.mutateAsync({
        menuId: activeMenu.id,
        itemId: itemToDelete.id,
      });
      toast.success(t("itemDeletedSuccess"));
      setItemToDelete(null);
    } catch (err: any) {
      toast.error(err?.message || "فشل حذف العنصر");
    }
  };

  const handleMove = async (
    itemsList: MenuItemView[],
    index: number,
    direction: "up" | "down",
  ) => {
    if (!activeMenu) return;
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= itemsList.length) return;

    const reordered = [...itemsList];
    const temp = reordered[index];
    reordered[index] = reordered[targetIndex];
    reordered[targetIndex] = temp;

    const payload = reordered.map((item, idx) => ({
      id: item.id,
      order: idx,
      parentId: item.parentId || null,
    }));

    try {
      await reorderMutation.mutateAsync({
        menuId: activeMenu.id,
        body: { items: payload },
      });
    } catch (err: any) {
      toast.error("فشل إعادة الترتيب");
    }
  };

  const rootItems: MenuItemView[] = activeMenu?.tree || [];
  const parentCandidates: MenuItemView[] = rootItems;

  const getLocationBadge = (location?: MenuLocation | null) => {
    switch (location) {
      case "NAVBAR":
        return (
          <Badge
            variant="outline"
            className="border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400 gap-1 text-[10px] font-bold rounded-md"
          >
            <Layout className="size-2.5" />
            <span>{t("locations.NAVBAR")}</span>
          </Badge>
        );
      case "FOOTER_PRIMARY":
        return (
          <Badge
            variant="outline"
            className="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 gap-1 text-[10px] font-bold rounded-md"
          >
            <Anchor className="size-2.5" />
            <span>{t("locations.FOOTER_PRIMARY")}</span>
          </Badge>
        );
      case "FOOTER_SECONDARY":
        return (
          <Badge
            variant="outline"
            className="border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 gap-1 text-[10px] font-bold rounded-md"
          >
            <Shield className="size-2.5" />
            <span>{t("locations.FOOTER_SECONDARY")}</span>
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-muted-foreground text-[10px] rounded-md">
            {t("noLocation")}
          </Badge>
        );
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Top Header Card */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-3xl border border-border/80 bg-card/60 p-5 backdrop-blur-xl shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="flex size-12 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 text-primary shadow-xs">
            <FolderTree className="size-6" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold font-heading text-foreground">
              {t("title")}
            </h1>
            <p className="text-xs text-muted-foreground">{t("subtitle")}</p>
          </div>
        </div>

        <Button
          onClick={() => setIsNewMenuModalOpen(true)}
          size="sm"
          className="rounded-xl font-bold gap-1.5 px-4 shadow-xs"
        >
          <Plus className="size-4" />
          <span>{t("createMenu")}</span>
        </Button>
      </div>

      {/* Horizontal Segmented Menu Pills Navigation */}
      {menus.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              {t("selectMenu")}
            </span>
            <span className="text-[10px] font-mono text-muted-foreground">
              {menus.length} {t("menus")}
            </span>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-thin">
            {menus.map((m) => {
              const isSelected = m.id === activeMenuId;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMenuId(m.id)}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-2xl border px-4 py-2.5 text-start transition-all cursor-pointer shrink-0 select-none",
                    isSelected
                      ? "border-primary bg-primary/[0.08] dark:bg-primary/[0.12] shadow-sm ring-1 ring-primary/40"
                      : "border-border/70 bg-card/60 hover:border-border hover:bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  {/* Status Indicator Dot */}
                  <span
                    className={cn(
                      "size-2 rounded-full shrink-0",
                      m.isPublished ? "bg-emerald-500 shadow-xs" : "bg-amber-500",
                    )}
                    title={m.isPublished ? t("published") : t("draft")}
                  />

                  <div className="flex flex-col min-w-0">
                    <span
                      className={cn(
                        "text-xs font-bold truncate",
                        isSelected ? "text-primary" : "text-foreground",
                      )}
                    >
                      {m.name}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {m.items?.length || 0} {t("items")}
                    </span>
                  </div>

                  <div className="shrink-0">{getLocationBadge(m.location)}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Workspace Body */}
      {isLoadingMenus ? (
        <div className="flex flex-col items-center justify-center p-16 text-center text-xs text-muted-foreground animate-pulse">
          <Loader2 className="size-6 animate-spin text-primary mb-2" />
          <span>{t("loading")}</span>
        </div>
      ) : menus.length === 0 ? (
        <EmptyState
          icon={Layers}
          title={t("noMenus")}
          description={t("subtitle")}
          action={
            <Button
              onClick={() => setIsNewMenuModalOpen(true)}
              className="rounded-xl font-bold gap-1.5 shadow-sm"
            >
              <Plus className="size-4" />
              <span>{t("createMenu")}</span>
            </Button>
          }
        />
      ) : activeMenu ? (
        <div className="flex flex-col gap-5">
          {/* Menu Settings & Mode Bar */}
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 rounded-3xl border border-border/80 bg-card/60 p-4 sm:p-5 backdrop-blur-xl shadow-xs">
            {/* Inline Menu Settings */}
            <div className="flex flex-wrap items-center gap-3 sm:gap-4 flex-1">
              {/* Menu Name Field */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-muted-foreground shrink-0">
                  {t("menuName")}:
                </span>
                <Input
                  value={activeMenu.name}
                  onChange={(e) => handleUpdateMenuMeta({ name: e.target.value })}
                  className="h-8 text-xs font-semibold rounded-xl max-w-[200px]"
                />
              </div>

              {/* Location Select */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-muted-foreground shrink-0">
                  {t("menuLocation")}:
                </span>
                <Select
                  value={activeMenu.location || "none"}
                  onValueChange={(val) =>
                    handleUpdateMenuMeta({
                      location: val === "none" ? null : (val as MenuLocation),
                    })
                  }
                >
                  <SelectTrigger className="h-8 text-xs rounded-xl min-w-[170px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    <SelectItem value="none" className="text-xs text-muted-foreground">
                      {t("noLocation")}
                    </SelectItem>
                    <SelectItem value="NAVBAR" className="text-xs font-semibold">
                      {t("locations.NAVBAR")}
                    </SelectItem>
                    <SelectItem value="FOOTER_PRIMARY" className="text-xs font-semibold">
                      {t("locations.FOOTER_PRIMARY")}
                    </SelectItem>
                    <SelectItem value="FOOTER_SECONDARY" className="text-xs font-semibold">
                      {t("locations.FOOTER_SECONDARY")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Publish Toggle */}
              <div className="flex items-center gap-2 ps-2 border-s border-border/60">
                <Switch
                  checked={activeMenu.isPublished}
                  onCheckedChange={(checked) =>
                    handleUpdateMenuMeta({ isPublished: checked })
                  }
                />
                <span className="text-xs font-semibold text-foreground">
                  {activeMenu.isPublished ? t("published") : t("draft")}
                </span>
              </div>
            </div>

            {/* Actions: Editor/Preview Mode Switcher + Delete Menu Button */}
            <div className="flex items-center justify-between lg:justify-end gap-2 border-t lg:border-t-0 pt-3 lg:pt-0 border-border/60">
              {/* Mode Tabs */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-muted/60 border border-border/50">
                <Button
                  size="sm"
                  variant={activeTab === "editor" ? "default" : "ghost"}
                  onClick={() => setActiveTab("editor")}
                  className={cn(
                    "h-7 text-xs font-bold rounded-lg gap-1.5 px-3 transition-all",
                    activeTab === "editor"
                      ? "bg-background text-foreground shadow-xs border border-border/80"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <FolderTree className="size-3.5" />
                  <span>{t("editorTab")}</span>
                </Button>

                <Button
                  size="sm"
                  variant={activeTab === "preview" ? "default" : "ghost"}
                  onClick={() => setActiveTab("preview")}
                  className={cn(
                    "h-7 text-xs font-bold rounded-lg gap-1.5 px-3 transition-all",
                    activeTab === "preview"
                      ? "bg-background text-foreground shadow-xs border border-border/80"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Eye className="size-3.5" />
                  <span>{t("previewTab")}</span>
                </Button>
              </div>

              {/* Delete Menu Trigger */}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setMenuToDelete(activeMenu)}
                className="size-8 p-0 text-destructive hover:bg-destructive/10 rounded-xl"
                title={t("deleteMenu")}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          </div>

          {/* Tab Content Area */}
          {activeTab === "preview" ? (
            /* LIVE PREVIEW MODE */
            <MenuLivePreview menu={activeMenu} locale={locale} />
          ) : (
            /* HIERARCHICAL EDITOR MODE */
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs font-bold rounded-lg px-2.5 py-0.5">
                    {t("itemsCount", { count: activeMenu.items?.length || 0 })}
                  </Badge>
                </div>

                <Button
                  onClick={() => handleOpenAddItem(null)}
                  size="sm"
                  className="rounded-xl font-bold gap-1.5 px-4 shadow-xs"
                >
                  <Plus className="size-4" />
                  <span>{t("addRootItem")}</span>
                </Button>
              </div>

              {rootItems.length === 0 ? (
                <EmptyState
                  icon={Folder}
                  title={t("noItems")}
                  description={t("subtitle")}
                  action={
                    <Button
                      onClick={() => handleOpenAddItem(null)}
                      size="sm"
                      className="rounded-xl font-bold gap-1.5 shadow-sm"
                    >
                      <Plus className="size-4" />
                      <span>{t("addRootItem")}</span>
                    </Button>
                  }
                />
              ) : (
                <div className="flex flex-col gap-3">
                  {rootItems.map((root, rootIdx) => {
                    const arLabel =
                      root.translations.find((tr) => tr.locale === "AR")?.label ||
                      root.url;
                    const enLabel =
                      root.translations.find((tr) => tr.locale === "EN")?.label || "";
                    const subItems = root.children || [];
                    const hasChildren = subItems.length > 0;
                    const isCollapsed = Boolean(collapsedItems[root.id]);

                    return (
                      <div
                        key={root.id}
                        className="group flex flex-col rounded-2xl border border-border/80 bg-card/70 p-3.5 sm:p-4 shadow-xs transition-all hover:border-primary/40 backdrop-blur-sm"
                      >
                        {/* Root Item Row */}
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            {/* Reordering Controls */}
                            <div className="flex flex-col gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleMove(rootItems, rootIdx, "up")}
                                disabled={rootIdx === 0}
                                className="size-5 flex items-center justify-center rounded text-muted-foreground hover:bg-accent disabled:opacity-20 cursor-pointer"
                                title="Move Up"
                              >
                                <ArrowUp className="size-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMove(rootItems, rootIdx, "down")}
                                disabled={rootIdx === rootItems.length - 1}
                                className="size-5 flex items-center justify-center rounded text-muted-foreground hover:bg-accent disabled:opacity-20 cursor-pointer"
                                title="Move Down"
                              >
                                <ArrowDown className="size-3" />
                              </button>
                            </div>

                            {/* Collapse/Expand Toggle for items with sub-menus */}
                            {hasChildren ? (
                              <button
                                type="button"
                                onClick={() => toggleCollapse(root.id)}
                                className="size-8 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 hover:bg-primary/20 transition-colors cursor-pointer"
                                title={isCollapsed ? "Expand sub-menu" : "Collapse sub-menu"}
                              >
                                {isCollapsed ? (
                                  <ChevronRight className="size-4 rtl:rotate-180" />
                                ) : (
                                  <FolderOpen className="size-4" />
                                )}
                              </button>
                            ) : (
                              <div className="size-8 rounded-xl bg-muted/60 border border-border/50 flex items-center justify-center text-muted-foreground shrink-0">
                                <Folder className="size-4" />
                              </div>
                            )}

                            {/* Item Information */}
                            <div className="flex flex-col min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs sm:text-sm font-bold text-foreground truncate">
                                  {arLabel}
                                </span>
                                {enLabel && (
                                  <span
                                    className="text-[11px] text-muted-foreground truncate"
                                    dir="ltr"
                                  >
                                    ({enLabel})
                                  </span>
                                )}
                                {hasChildren && (
                                  <Badge
                                    variant="outline"
                                    className="text-[10px] font-bold border-primary/30 bg-primary/5 text-primary rounded-md"
                                  >
                                    {subItems.length} {t("subItemsCount", { count: subItems.length })}
                                  </Badge>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5 pt-0.5">
                                <span
                                  className="text-[10px] font-mono text-muted-foreground/80 bg-background/80 px-2 py-0.5 rounded border border-border/40 truncate max-w-xs"
                                  dir="ltr"
                                >
                                  {root.url}
                                </span>
                                {root.target === "_blank" && (
                                  <Badge variant="outline" className="text-[9px] px-1.5 py-0 rounded">
                                    <ExternalLink className="size-2.5 me-0.5" />
                                    {t("targetBlank")}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex items-center gap-1 shrink-0">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleOpenAddItem(root.id)}
                              className="h-8 px-2.5 text-xs font-bold gap-1 rounded-xl text-primary hover:bg-primary/10 transition-colors"
                            >
                              <Plus className="size-3.5" />
                              <span className="hidden sm:inline">{t("addSubItem")}</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleOpenEditItem(root)}
                              className="size-8 p-0 text-muted-foreground hover:text-foreground rounded-xl"
                              title={t("editItem")}
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setItemToDelete(root)}
                              className="size-8 p-0 text-destructive hover:bg-destructive/10 rounded-xl"
                              title={t("deleteItem")}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        </div>

                        {/* Indented Sub-Items Drawer with Visual Tree Connector */}
                        {hasChildren && !isCollapsed && (
                          <div className="ms-5 sm:ms-7 ps-4 border-s-2 border-primary/25 flex flex-col gap-2 mt-3 pt-2">
                            {subItems.map((sub, subIdx) => {
                              const subAr =
                                sub.translations.find((tr) => tr.locale === "AR")?.label ||
                                sub.url;
                              const subEn =
                                sub.translations.find((tr) => tr.locale === "EN")?.label || "";

                              return (
                                <div
                                  key={sub.id}
                                  className="flex items-center justify-between gap-2.5 rounded-xl border border-border/60 bg-background/70 p-2.5 shadow-2xs hover:border-primary/30 transition-all text-xs"
                                >
                                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                    {/* Sub-item Order Buttons */}
                                    <div className="flex flex-col gap-0.5 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => handleMove(subItems, subIdx, "up")}
                                        disabled={subIdx === 0}
                                        className="size-4 flex items-center justify-center rounded text-muted-foreground hover:bg-accent disabled:opacity-20 cursor-pointer"
                                      >
                                        <ArrowUp className="size-2.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleMove(subItems, subIdx, "down")}
                                        disabled={subIdx === subItems.length - 1}
                                        className="size-4 flex items-center justify-center rounded text-muted-foreground hover:bg-accent disabled:opacity-20 cursor-pointer"
                                      >
                                        <ArrowDown className="size-2.5" />
                                      </button>
                                    </div>

                                    <CornerDownRight className="size-3.5 text-muted-foreground/50 shrink-0 rtl:scale-x-[-1]" />

                                    <div className="flex flex-col min-w-0">
                                      <div className="flex items-center gap-2">
                                        <span className="font-bold text-foreground truncate">
                                          {subAr}
                                        </span>
                                        {subEn && (
                                          <span
                                            className="text-[10px] text-muted-foreground truncate"
                                            dir="ltr"
                                          >
                                            ({subEn})
                                          </span>
                                        )}
                                      </div>
                                      <span
                                        className="text-[10px] font-mono text-muted-foreground/80 truncate max-w-xs"
                                        dir="ltr"
                                      >
                                        {sub.url}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1 shrink-0">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleOpenEditItem(sub)}
                                      className="size-7 p-0 text-muted-foreground hover:text-foreground rounded-lg"
                                      title={t("editItem")}
                                    >
                                      <Pencil className="size-3" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => setItemToDelete(sub)}
                                      className="size-7 p-0 text-destructive hover:bg-destructive/10 rounded-lg"
                                      title={t("deleteItem")}
                                    >
                                      <Trash2 className="size-3" />
                                    </Button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      ) : null}

      {/* Item Create/Edit Themed Dialog */}
      <MenuItemDialog
        isOpen={isItemDialogOpen}
        onClose={() => setIsItemDialogOpen(false)}
        onSave={handleSaveItem}
        item={editingItem}
        parentCandidateItems={parentCandidates}
        defaultParentId={defaultParentIdForDialog}
      />

      {/* New Menu Themed Dialog (Radix UI) */}
      <Dialog
        open={isNewMenuModalOpen}
        onOpenChange={(open) => !open && !createMenuMutation.isPending && setIsNewMenuModalOpen(false)}
      >
        <DialogContent className="max-w-md rounded-3xl p-6 sm:p-7 border border-border/80 shadow-2xl">
          <DialogHeader className="text-start pb-2 border-b border-border/60">
            <DialogTitle className="text-lg font-bold font-heading text-foreground">
              {t("createMenu")}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {t("subtitle")}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateMenu} className="flex flex-col gap-4 pt-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="menuNameInput" className="text-xs font-semibold text-foreground">
                {t("menuName")} *
              </Label>
              <Input
                id="menuNameInput"
                value={newMenuName}
                onChange={(e) => setNewMenuName(e.target.value)}
                placeholder="مثال: القائمة الرئيسية"
                required
                className="h-9 text-xs rounded-xl"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold text-foreground">
                {t("menuLocation")}
              </Label>
              <Select
                value={newMenuLocation || "none"}
                onValueChange={(val) => setNewMenuLocation(val === "none" ? "" : (val as MenuLocation))}
              >
                <SelectTrigger className="h-9 text-xs rounded-xl w-full">
                  <SelectValue placeholder={t("noLocation")} />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="none" className="text-xs text-muted-foreground">
                    {t("noLocation")}
                  </SelectItem>
                  <SelectItem value="NAVBAR" className="text-xs font-semibold">
                    {t("locations.NAVBAR")}
                  </SelectItem>
                  <SelectItem value="FOOTER_PRIMARY" className="text-xs font-semibold">
                    {t("locations.FOOTER_PRIMARY")}
                  </SelectItem>
                  <SelectItem value="FOOTER_SECONDARY" className="text-xs font-semibold">
                    {t("locations.FOOTER_SECONDARY")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="flex-row items-center justify-end gap-2 pt-2 border-t border-border/60">
              <Button
                type="button"
                variant="outline"
                disabled={createMenuMutation.isPending}
                onClick={() => setIsNewMenuModalOpen(false)}
                className="rounded-xl px-4 text-xs font-semibold"
              >
                {t("cancel")}
              </Button>
              <Button
                type="submit"
                disabled={createMenuMutation.isPending}
                className="rounded-xl px-5 text-xs font-bold gap-1.5"
              >
                {createMenuMutation.isPending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : null}
                <span>{t("createMenu")}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Menu Themed AlertDialog */}
      <AlertDialog
        open={Boolean(menuToDelete)}
        onOpenChange={(open) => !open && !deleteMenuMutation.isPending && setMenuToDelete(null)}
      >
        <AlertDialogContent className="overflow-hidden sm:max-w-md p-6 rounded-3xl border border-destructive/30">
          <AlertTriangle
            className="absolute -end-4 -top-4 size-32 text-destructive/[0.07] -rotate-12 pointer-events-none select-none"
            aria-hidden="true"
          />
          <AlertDialogHeader className="text-start space-y-1.5 relative z-10">
            <AlertDialogTitle className="font-heading text-lg font-bold text-destructive flex items-center gap-2">
              <span className="size-2 rounded-full bg-destructive shrink-0" />
              <span>{t("deleteMenu")}</span>
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground leading-relaxed">
              {t("deleteMenuWarning")}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {menuToDelete && (
            <div className="relative z-10 rounded-2xl border border-destructive/20 bg-destructive/5 p-4 space-y-1.5 text-xs text-start my-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-foreground">{menuToDelete.name}</span>
                {getLocationBadge(menuToDelete.location)}
              </div>
              <p className="text-[11px] text-muted-foreground">
                {menuToDelete.items?.length || 0} {t("items")}
              </p>
            </div>
          )}

          <AlertDialogFooter className="flex-row items-center justify-end gap-2 pt-2 border-t border-border/60 relative z-10">
            <Button
              type="button"
              variant="outline"
              disabled={deleteMenuMutation.isPending}
              onClick={() => setMenuToDelete(null)}
              className="rounded-xl px-4 text-xs font-semibold"
            >
              {t("cancel")}
            </Button>
            <Button
              variant="destructive"
              disabled={deleteMenuMutation.isPending}
              onClick={handleConfirmDeleteMenu}
              className="rounded-xl px-5 text-xs font-bold gap-1.5"
            >
              {deleteMenuMutation.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Trash2 className="size-3.5" />
              )}
              <span>{deleteMenuMutation.isPending ? t("deleting") : t("confirmDelete")}</span>
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Item Themed AlertDialog */}
      <AlertDialog
        open={Boolean(itemToDelete)}
        onOpenChange={(open) => !open && !deleteItemMutation.isPending && setItemToDelete(null)}
      >
        <AlertDialogContent className="overflow-hidden sm:max-w-md p-6 rounded-3xl border border-destructive/30">
          <AlertTriangle
            className="absolute -end-4 -top-4 size-32 text-destructive/[0.07] -rotate-12 pointer-events-none select-none"
            aria-hidden="true"
          />
          <AlertDialogHeader className="text-start space-y-1.5 relative z-10">
            <AlertDialogTitle className="font-heading text-lg font-bold text-destructive flex items-center gap-2">
              <span className="size-2 rounded-full bg-destructive shrink-0" />
              <span>{t("deleteItem")}</span>
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground leading-relaxed">
              {t("deleteItemWarning")}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {itemToDelete && (
            <div className="relative z-10 rounded-2xl border border-destructive/20 bg-destructive/5 p-4 space-y-2 text-xs text-start my-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-foreground">
                  {itemToDelete.translations.find((tr) => tr.locale === "AR")?.label ||
                    itemToDelete.url}
                </span>
                <span className="font-mono text-[10px] text-muted-foreground bg-background px-2 py-0.5 rounded border border-border/50">
                  {itemToDelete.url}
                </span>
              </div>
              {itemToDelete.children && itemToDelete.children.length > 0 && (
                <p className="text-xs text-destructive font-semibold border-t border-destructive/15 pt-2 flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-destructive shrink-0" />
                  <span>
                    {t("deleteHasChildren", { count: itemToDelete.children.length })}
                  </span>
                </p>
              )}
            </div>
          )}

          <AlertDialogFooter className="flex-row items-center justify-end gap-2 pt-2 border-t border-border/60 relative z-10">
            <Button
              type="button"
              variant="outline"
              disabled={deleteItemMutation.isPending}
              onClick={() => setItemToDelete(null)}
              className="rounded-xl px-4 text-xs font-semibold"
            >
              {t("cancel")}
            </Button>
            <Button
              variant="destructive"
              disabled={deleteItemMutation.isPending}
              onClick={handleConfirmDeleteItem}
              className="rounded-xl px-5 text-xs font-bold gap-1.5"
            >
              {deleteItemMutation.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Trash2 className="size-3.5" />
              )}
              <span>{deleteItemMutation.isPending ? t("deleting") : t("confirmDelete")}</span>
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
