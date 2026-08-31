"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  $createParagraphNode,
  $getRoot,
  $getSelection,
  $isDecoratorNode,
  $isElementNode,
  $isRangeSelection,
  CAN_REDO_COMMAND,
  CAN_UNDO_COMMAND,
  COMMAND_PRIORITY_LOW,
  FORMAT_ELEMENT_COMMAND,
  FORMAT_TEXT_COMMAND,
  REDO_COMMAND,
  SELECTION_CHANGE_COMMAND,
  UNDO_COMMAND,
  type ElementNode,
  type LexicalEditor,
  type LexicalNode,
} from "lexical";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Heading2,
  Heading3,
  Italic,
  List,
  ListOrdered,
  Palette,
  Quote,
  Redo2,
  Table as TableIcon,
  Underline,
  Undo2,
  Check,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Save,
  Loader2,
  MoreHorizontal,
} from "lucide-react";
import { LexicalComposer, type InitialConfigType } from "@lexical/react/LexicalComposer";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { TablePlugin } from "@lexical/react/LexicalTablePlugin";
import { $generateHtmlFromNodes, $generateNodesFromDOM } from "@lexical/html";
import {
  $createHeadingNode,
  $createQuoteNode,
  HeadingNode,
  QuoteNode,
} from "@lexical/rich-text";
import {
  $isListNode,
  INSERT_ORDERED_LIST_COMMAND,
  INSERT_UNORDERED_LIST_COMMAND,
  ListNode,
  ListItemNode,
  REMOVE_LIST_COMMAND,
} from "@lexical/list";
import {
  TableNode,
  TableRowNode,
  TableCellNode,
  $isTableCellNode,
  $isTableNode,
  $insertTableRowAtSelection,
  $insertTableColumnAtSelection,
  $deleteTableRowAtSelection,
  $deleteTableColumnAtSelection,
  INSERT_TABLE_COMMAND,
} from "@lexical/table";
import {
  $getSelectionStyleValueForProperty,
  $patchStyleText,
  $setBlocksType,
} from "@lexical/selection";
import { mergeRegister } from "@lexical/utils";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export type RichTextEditorProps = {
  /** htmlid applied to the contenteditable element */
  id?: string;
  /** Initial HTML state. Imported once on mount; later changes are ignored. */
  value?: string;
  /** Emitted every time the document changes. Never called with the initial state. */
  onChange?: (html: string) => void;
  dir?: "rtl" | "ltr";
  placeholder?: string;
  minHeight?: number;
  className?: string;
  onSave?: () => void;
  isSaving?: boolean;
};

const emptySubscribe = () => () => {};

type AlignValue = "left" | "center" | "right";

type ToolbarState = {
  canUndo: boolean;
  canRedo: boolean;
  isBold: boolean;
  isItalic: boolean;
  isUnderline: boolean;
  currentColor: string;
  blockTag: "h2" | "h3" | "quote" | null;
  listType: "bullet" | "number" | null;
  align: AlignValue | null;
  isInsideTable: boolean;
};

const initialToolbarState: ToolbarState = {
  canUndo: false,
  canRedo: false,
  isBold: false,
  isItalic: false,
  isUnderline: false,
  currentColor: "",
  blockTag: null,
  listType: null,
  align: null,
  isInsideTable: false,
};

const THEME_COLORS = [
  {
    id: "default",
    labelKey: "colorDefault",
    value: "",
    previewClass: "bg-foreground",
  },
  {
    id: "primary",
    labelKey: "colorPrimary",
    value: "var(--primary)",
    previewClass: "bg-primary",
  },
  {
    id: "secondary",
    labelKey: "colorSecondary",
    value: "var(--secondary)",
    previewClass: "bg-secondary",
  },
  {
    id: "muted",
    labelKey: "colorMuted",
    value: "var(--muted-foreground)",
    previewClass: "bg-muted-foreground",
  },
  {
    id: "destructive",
    labelKey: "colorDestructive",
    value: "var(--destructive)",
    previewClass: "bg-destructive",
  },
] as const;

const GRID_MAX_ROWS = 6;
const GRID_MAX_COLS = 6;

function getBlockInfo(editor: LexicalEditor): Pick<
  ToolbarState,
  "blockTag" | "listType" | "align" | "isInsideTable"
> {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) {
    return {
      blockTag: null,
      listType: null,
      align: null,
      isInsideTable: false,
    };
  }
  try {
    const node = selection.anchor.getNode();
    let isInsideTable = false;

    let checkNode: LexicalNode | null = node;
    while (checkNode) {
      if ($isTableCellNode(checkNode) || $isTableNode(checkNode)) {
        isInsideTable = true;
        break;
      }
      checkNode = checkNode.getParent();
    }

    let el: ElementNode = $isElementNode(node) ? node : node.getParentOrThrow();
    let guard = 0;
    while (
      guard++ < 8 &&
      el.getParent() &&
      el.getParent() !== $getRoot() &&
      el.getType() !== "list"
    ) {
      const parent = el.getParent();
      if ($isElementNode(parent)) el = parent;
      else break;
    }

    let blockTag: "h2" | "h3" | "quote" | null = null;
    let listType: "bullet" | "number" | null = null;
    if (el instanceof HeadingNode) {
      const tag = el.getTag();
      if (tag === "h2" || tag === "h3") blockTag = tag;
    } else if (el instanceof QuoteNode) {
      blockTag = "quote";
    } else if ($isListNode(el)) {
      const lt = el.getListType();
      if (lt === "bullet" || lt === "number") listType = lt;
    }

    const domEl = editor.getElementByKey(el.getKey());
    const textAlign = domEl?.style.textAlign;
    const align: AlignValue | null =
      textAlign === "left" || textAlign === "center" || textAlign === "right"
        ? textAlign
        : null;
    return { blockTag, listType, align, isInsideTable };
  } catch {
    return {
      blockTag: null,
      listType: null,
      align: null,
      isInsideTable: false,
    };
  }
}

function ToolbarPlugin({
  dir,
  onSave,
  isSaving,
}: {
  dir: "rtl" | "ltr";
  onSave?: () => void;
  isSaving?: boolean;
}) {
  const t = useTranslations("studio.editorToolbar");
  const [editor] = useLexicalComposerContext();
  const [state, setState] = useState<ToolbarState>(initialToolbarState);
  const [colorPopoverOpen, setColorPopoverOpen] = useState(false);
  const [tablePopoverOpen, setTablePopoverOpen] = useState(false);
  const [moreToolsOpen, setMoreToolsOpen] = useState(false);
  const [hoveredGrid, setHoveredGrid] = useState<{ rows: number; cols: number }>({
    rows: 3,
    cols: 3,
  });

  useEffect(() => {
    const update = () => {
      editor.getEditorState().read(() => {
        const blockInfo = getBlockInfo(editor);
        const selection = $getSelection();
        const isRange = $isRangeSelection(selection);
        let currentColor = "";
        if (isRange) {
          currentColor = $getSelectionStyleValueForProperty(
            selection,
            "color",
            "",
          );
        }
        setState((prev) => ({
          ...prev,
          isBold: !!isRange && selection.hasFormat("bold"),
          isItalic: !!isRange && selection.hasFormat("italic"),
          isUnderline: !!isRange && selection.hasFormat("underline"),
          currentColor,
          ...blockInfo,
        }));
      });
    };
    update();
    return mergeRegister(
      editor.registerUpdateListener(update),
      editor.registerCommand(
        CAN_UNDO_COMMAND,
        (payload) => {
          setState((prev) => ({ ...prev, canUndo: payload }));
          return false;
        },
        COMMAND_PRIORITY_LOW,
      ),
      editor.registerCommand(
        CAN_REDO_COMMAND,
        (payload) => {
          setState((prev) => ({ ...prev, canRedo: payload }));
          return false;
        },
        COMMAND_PRIORITY_LOW,
      ),
      editor.registerCommand(
        SELECTION_CHANGE_COMMAND,
        () => {
          update();
          return false;
        },
        COMMAND_PRIORITY_LOW,
      ),
    );
  }, [editor]);

  const toggleHeading = (tag: "h2" | "h3") => {
    const isActive = state.blockTag === tag;
    editor.update(() => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return;
      $setBlocksType(selection, () =>
        isActive ? $createParagraphNode() : $createHeadingNode(tag),
      );
    });
  };

  const toggleQuote = () => {
    const isActive = state.blockTag === "quote";
    editor.update(() => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return;
      $setBlocksType(selection, () =>
        isActive ? $createParagraphNode() : $createQuoteNode(),
      );
    });
  };

  const toggleList = (type: "bullet" | "number") => {
    if (state.listType === type) {
      editor.dispatchCommand(REMOVE_LIST_COMMAND, undefined);
    } else if (type === "bullet") {
      editor.dispatchCommand(INSERT_UNORDERED_LIST_COMMAND, undefined);
    } else {
      editor.dispatchCommand(INSERT_ORDERED_LIST_COMMAND, undefined);
    }
  };

  const insertTableWithDimensions = (rows: number, cols: number) => {
    editor.dispatchCommand(INSERT_TABLE_COMMAND, {
      columns: String(cols),
      rows: String(rows),
      includeHeaders: true,
    });
    setTablePopoverOpen(false);
  };

  const handleInsertRow = (after: boolean) => {
    editor.update(() => {
      $insertTableRowAtSelection(after);
    });
    setTablePopoverOpen(false);
  };

  const handleInsertColumn = (after: boolean) => {
    editor.update(() => {
      $insertTableColumnAtSelection(after);
    });
    setTablePopoverOpen(false);
  };

  const handleDeleteRow = () => {
    editor.update(() => {
      $deleteTableRowAtSelection();
    });
    setTablePopoverOpen(false);
  };

  const handleDeleteColumn = () => {
    editor.update(() => {
      $deleteTableColumnAtSelection();
    });
    setTablePopoverOpen(false);
  };

  const handleDeleteTable = () => {
    editor.update(() => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return;
      try {
        const anchorNode = selection.anchor.getNode();
        let current: LexicalNode | null = anchorNode;
        while (current) {
          if ($isTableNode(current)) {
            current.remove();
            break;
          }
          current = current.getParent();
        }
      } catch (e) {
        console.error(e);
      }
    });
    setTablePopoverOpen(false);
  };

  const applyColor = (colorValue: string) => {
    editor.update(() => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) {
        $patchStyleText(selection, {
          color: colorValue || null,
        });
      }
    });
    setColorPopoverOpen(false);
  };

  const toolbarRef = useRef<HTMLDivElement>(null);
  const [overflowLevel, setOverflowLevel] = useState<number>(0);

  useEffect(() => {
    if (!toolbarRef.current) return;
    const el = toolbarRef.current;

    const checkOverflow = () => {
      const parent = el.parentElement;
      const availableWidth = parent ? parent.clientWidth : el.clientWidth;

      // Base level derived from available frame width
      let level = 0;
      if (availableWidth < 460) {
        level = 3; // Hide Lists, Alignment, Extended Structure
      } else if (availableWidth < 580) {
        level = 2; // Hide Lists, Alignment
      } else if (availableWidth < 700) {
        level = 1; // Hide Lists
      } else {
        level = 0; // Show all
      }

      // Active Out-of-Frame Boundary Check:
      // If content elements physically exceed toolbar frame bounds, step up collapse level
      if (el.scrollWidth > el.clientWidth + 2 && level < 3) {
        level = Math.min(3, level + 1);
      }

      setOverflowLevel(level);
    };

    checkOverflow();

    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      checkOverflow();
    });

    observer.observe(el);
    if (el.parentElement) {
      observer.observe(el.parentElement);
    }

    window.addEventListener("resize", checkOverflow);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", checkOverflow);
    };
  }, []);

  // Progressive disclosure derived from active frame detection:
  // Level 0: All tools fit on bar
  // Level 1: Lists in More Tools
  // Level 2: Lists & Alignment in More Tools
  // Level 3: Lists, Alignment & Extended Structure in More Tools
  const showLists = overflowLevel < 1;
  const showAlignment = overflowLevel < 2;
  const showExtendedStructure = overflowLevel < 3;
  const showMoreTools = overflowLevel > 0;

  const toolBtnClass = (active = false) =>
    cn(
      "inline-flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-all duration-150 hover:bg-accent hover:text-foreground focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-35",
      active &&
        "bg-primary/15 text-primary font-semibold shadow-2xs ring-1 ring-primary/25",
    );

  return (
    <TooltipProvider delayDuration={200}>
      <div
        ref={toolbarRef}
        className="sticky bottom-10 z-20 mt-4 flex items-center flex-nowrap gap-1 rounded-2xl border border-border/80 bg-card/95 p-1.5 shadow-lg backdrop-blur-md transition-all sm:gap-1.5 max-w-full overflow-visible"
        onMouseDown={(e) => {
          if ((e.target as HTMLElement).tagName !== "INPUT") {
            e.preventDefault();
          }
        }}
      >
        {/* Undo / Redo */}
        <div className="flex items-center gap-0.5 shrink-0">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                className={toolBtnClass()}
                onClick={() => editor.dispatchCommand(UNDO_COMMAND, undefined)}
                disabled={!state.canUndo}
                aria-label={t("undo")}
              >
                <Undo2 size={16} />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top">{t("undo")}</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                className={toolBtnClass()}
                onClick={() => editor.dispatchCommand(REDO_COMMAND, undefined)}
                disabled={!state.canRedo}
                aria-label={t("redo")}
              >
                <Redo2 size={16} />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top">{t("redo")}</TooltipContent>
          </Tooltip>
        </div>

        <div className="h-4.5 w-[1px] bg-border/80 mx-0.5 shrink-0" />

        {/* Structure / Headings / Quote */}
        <div className="flex items-center gap-0.5 shrink-0">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                className={toolBtnClass(state.blockTag === "h2")}
                onClick={() => toggleHeading("h2")}
                aria-label={t("heading2")}
              >
                <Heading2 size={16} />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top">{t("heading2")}</TooltipContent>
          </Tooltip>

          {showExtendedStructure && (
            <>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className={toolBtnClass(state.blockTag === "h3")}
                    onClick={() => toggleHeading("h3")}
                    aria-label={t("heading3")}
                  >
                    <Heading3 size={16} />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top">{t("heading3")}</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className={toolBtnClass(state.blockTag === "quote")}
                    onClick={toggleQuote}
                    aria-label={t("quote")}
                  >
                    <Quote size={16} />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top">{t("quote")}</TooltipContent>
              </Tooltip>
            </>
          )}
        </div>

        <div className="h-4.5 w-[1px] bg-border/80 mx-0.5 shrink-0" />

        {/* Inline Formatting */}
        <div className="flex items-center gap-0.5 shrink-0">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                className={toolBtnClass(state.isBold)}
                onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, "bold")}
                aria-label={t("bold")}
              >
                <Bold size={16} />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top">{t("bold")}</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                className={toolBtnClass(state.isItalic)}
                onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, "italic")}
                aria-label={t("italic")}
              >
                <Italic size={16} />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top">{t("italic")}</TooltipContent>
          </Tooltip>

          {showExtendedStructure && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  className={toolBtnClass(state.isUnderline)}
                  onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, "underline")}
                  aria-label={t("underline")}
                >
                  <Underline size={16} />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top">{t("underline")}</TooltipContent>
            </Tooltip>
          )}

          {/* Text Color Picker */}
          <Popover open={colorPopoverOpen} onOpenChange={setColorPopoverOpen}>
            <Tooltip>
              <TooltipTrigger asChild>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className={toolBtnClass(!!state.currentColor)}
                    aria-label={t("textColor")}
                  >
                    <Palette size={16} />
                  </button>
                </PopoverTrigger>
              </TooltipTrigger>
              <TooltipContent side="top">{t("textColor")}</TooltipContent>
            </Tooltip>
            <PopoverContent
              side="top"
              align="start"
              className="w-48 p-2 rounded-xl shadow-lg border-border/80 bg-card"
            >
              <div className="text-xs font-semibold text-muted-foreground px-2 py-1 mb-1">
                {t("textColor")}
              </div>
              <div className="flex flex-col gap-1">
                {THEME_COLORS.map((col) => {
                  const isSelected =
                    (!state.currentColor && col.value === "") ||
                    state.currentColor === col.value;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => applyColor(col.value)}
                      className={cn(
                        "flex items-center justify-between w-full px-2 py-1.5 rounded-lg text-sm transition-colors hover:bg-accent text-foreground",
                        isSelected && "bg-accent font-medium",
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            "h-4 w-4 rounded-full border border-border/60 shadow-2xs",
                            col.previewClass,
                          )}
                        />
                        <span>{t(col.labelKey)}</span>
                      </div>
                      {isSelected && <Check size={14} className="text-primary" />}
                    </button>
                  );
                })}
              </div>
            </PopoverContent>
          </Popover>
        </div>

        {/* Alignment */}
        {showAlignment && (
          <>
            <div className="h-4.5 w-[1px] bg-border/80 mx-0.5 shrink-0" />
            <div className="flex items-center gap-0.5 shrink-0">
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className={toolBtnClass(state.align === "right" || (state.align === null && dir === "rtl"))}
                    onClick={() =>
                      editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, dir === "rtl" ? "right" : "left")
                    }
                    aria-label={t("alignStart")}
                  >
                    {dir === "rtl" ? <AlignRight size={16} /> : <AlignLeft size={16} />}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top">{t("alignStart")}</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className={toolBtnClass(state.align === "center")}
                    onClick={() => editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, "center")}
                    aria-label={t("alignCenter")}
                  >
                    <AlignCenter size={16} />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top">{t("alignCenter")}</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className={toolBtnClass(state.align === "left" || (state.align === null && dir === "ltr" && false))}
                    onClick={() =>
                      editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, dir === "rtl" ? "left" : "right")
                    }
                    aria-label={t("alignEnd")}
                  >
                    {dir === "rtl" ? <AlignLeft size={16} /> : <AlignRight size={16} />}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top">{t("alignEnd")}</TooltipContent>
              </Tooltip>
            </div>
          </>
        )}

        {/* Lists Section */}
        {showLists && (
          <>
            <div className="h-4.5 w-[1px] bg-border/80 mx-0.5 shrink-0" />
            <div className="flex items-center gap-0.5 shrink-0">
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className={toolBtnClass(state.listType === "bullet")}
                    onClick={() => toggleList("bullet")}
                    aria-label={t("bulletList")}
                  >
                    <List size={16} />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top">{t("bulletList")}</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className={toolBtnClass(state.listType === "number")}
                    onClick={() => toggleList("number")}
                    aria-label={t("numberedList")}
                  >
                    <ListOrdered size={16} />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top">{t("numberedList")}</TooltipContent>
              </Tooltip>
            </div>
          </>
        )}

        {/* Table: Always on main toolbar */}
        <div className="h-4.5 w-[1px] bg-border/80 mx-0.5 shrink-0" />
        <div className="flex items-center gap-0.5 shrink-0">
          <Popover open={tablePopoverOpen} onOpenChange={setTablePopoverOpen}>
            <Tooltip>
              <TooltipTrigger asChild>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className={toolBtnClass(state.isInsideTable)}
                    aria-label={t("table")}
                  >
                    <TableIcon size={16} />
                  </button>
                </PopoverTrigger>
              </TooltipTrigger>
              <TooltipContent side="top">{t("table")}</TooltipContent>
            </Tooltip>
            <PopoverContent
              side="top"
              align="start"
              className="w-64 p-3 rounded-xl shadow-lg border-border/80 bg-card"
            >
              {state.isInsideTable ? (
                <div className="flex flex-col gap-2">
                  <div className="text-xs font-bold text-foreground px-1 pb-1 border-b border-border/60">
                    {t("table")}
                  </div>

                  {/* Row actions */}
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => handleInsertRow(false)}
                      className="flex items-center gap-2 w-full px-2 py-1.5 rounded-lg text-xs hover:bg-accent text-foreground transition-colors"
                    >
                      <ArrowUp size={14} className="text-primary" />
                      <span>{t("insertRowAbove")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInsertRow(true)}
                      className="flex items-center gap-2 w-full px-2 py-1.5 rounded-lg text-xs hover:bg-accent text-foreground transition-colors"
                    >
                      <ArrowDown size={14} className="text-primary" />
                      <span>{t("insertRowBelow")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteRow}
                      className="flex items-center gap-2 w-full px-2 py-1.5 rounded-lg text-xs hover:bg-destructive/10 text-destructive transition-colors"
                    >
                      <Trash2 size={14} />
                      <span>{t("deleteRow")}</span>
                    </button>
                  </div>

                  <div className="h-[1px] bg-border/60 my-0.5" />

                  {/* Column actions */}
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => handleInsertColumn(false)}
                      className="flex items-center gap-2 w-full px-2 py-1.5 rounded-lg text-xs hover:bg-accent text-foreground transition-colors"
                    >
                      {dir === "rtl" ? <ArrowRight size={14} className="text-primary" /> : <ArrowLeft size={14} className="text-primary" />}
                      <span>{t("insertColBefore")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInsertColumn(true)}
                      className="flex items-center gap-2 w-full px-2 py-1.5 rounded-lg text-xs hover:bg-accent text-foreground transition-colors"
                    >
                      {dir === "rtl" ? <ArrowLeft size={14} className="text-primary" /> : <ArrowRight size={14} className="text-primary" />}
                      <span>{t("insertColAfter")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteColumn}
                      className="flex items-center gap-2 w-full px-2 py-1.5 rounded-lg text-xs hover:bg-destructive/10 text-destructive transition-colors"
                    >
                      <Trash2 size={14} />
                      <span>{t("deleteCol")}</span>
                    </button>
                  </div>

                  <div className="h-[1px] bg-border/60 my-0.5" />

                  {/* Delete table */}
                  <button
                    type="button"
                    onClick={handleDeleteTable}
                    className="flex items-center gap-2 w-full px-2 py-1.5 rounded-lg text-xs font-semibold hover:bg-destructive/15 text-destructive transition-colors"
                  >
                    <Trash2 size={14} />
                    <span>{t("deleteTable")}</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2.5">
                  <div className="w-full text-xs font-semibold text-muted-foreground text-start">
                    {t("tableGrid")}
                  </div>

                  {/* Dimension selector grid */}
                  <div
                    className="grid gap-1 p-1 rounded-lg border border-border/70 bg-muted/20"
                    style={{
                      gridTemplateColumns: `repeat(${GRID_MAX_COLS}, minmax(0, 1fr))`,
                    }}
                  >
                    {Array.from({ length: GRID_MAX_ROWS }).map((_, rIdx) =>
                      Array.from({ length: GRID_MAX_COLS }).map((_, cIdx) => {
                        const row = rIdx + 1;
                        const col = cIdx + 1;
                        const isHovered =
                          row <= hoveredGrid.rows && col <= hoveredGrid.cols;
                        return (
                          <button
                            key={`${row}-${col}`}
                            type="button"
                            onMouseEnter={() => setHoveredGrid({ rows: row, cols: col })}
                            onClick={() => insertTableWithDimensions(row, col)}
                            className={cn(
                              "h-5 w-5 rounded-xs border transition-all",
                              isHovered
                                ? "border-primary bg-primary/30 shadow-2xs"
                                : "border-border/60 bg-card hover:border-primary/50",
                            )}
                            aria-label={`${row}x${col}`}
                          />
                        );
                      }),
                    )}
                  </div>

                  {/* Dimension indicator badge */}
                  <div className="flex items-center justify-between w-full pt-1 border-t border-border/50 text-xs text-muted-foreground">
                    <span className="font-mono font-medium text-foreground">
                      {t("tableDimensions", {
                        rows: hoveredGrid.rows,
                        cols: hoveredGrid.cols,
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        insertTableWithDimensions(
                          hoveredGrid.rows,
                          hoveredGrid.cols,
                        )
                      }
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary text-primary-foreground font-medium text-xs hover:bg-primary/90 transition-colors"
                    >
                      <Plus size={12} />
                      <span>{t("insertTable")}</span>
                    </button>
                  </div>
                </div>
              )}
            </PopoverContent>
          </Popover>
        </div>

        {/* More Tools Overflow Popover: Rendered ONLY if space is not enough to fit all tools */}
        {showMoreTools && (
          <div className="flex items-center shrink-0">
            <Popover open={moreToolsOpen} onOpenChange={setMoreToolsOpen}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className={cn(
                        toolBtnClass(moreToolsOpen),
                        "border border-border/50 bg-muted/30 text-foreground",
                      )}
                      aria-label={t("moreTools")}
                    >
                      <MoreHorizontal size={16} />
                    </button>
                  </PopoverTrigger>
                </TooltipTrigger>
                <TooltipContent side="top">{t("moreTools")}</TooltipContent>
              </Tooltip>
              <PopoverContent
                side="top"
                align="end"
                className="w-72 p-3 rounded-2xl shadow-2xl border border-border/80 bg-card/95 backdrop-blur-xl space-y-2.5"
              >
                {/* Header */}
                <div className="flex items-center justify-between pb-2 px-0.5 border-b border-border/50">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <span className="flex h-5 w-5 items-center justify-center rounded-md bg-primary/10 text-primary">
                      <MoreHorizontal size={13} />
                    </span>
                    <span>{t("moreTools")}</span>
                  </div>
                  <span className="text-[10px] font-medium text-muted-foreground/80 bg-muted/40 px-2 py-0.5 rounded-full border border-border/30">
                    {dir === "rtl" ? "أدوات إضافية" : "Additional"}
                  </span>
                </div>

                {/* Headings & Formatting: Shown in popover ONLY if hidden from bar */}
                {!showExtendedStructure && (
                  <div className="space-y-1.5 pt-0.5">
                    <div className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground px-0.5">
                      {t("heading3")} / {t("quote")} / {t("underline")}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          toggleHeading("h3");
                          setMoreToolsOpen(false);
                        }}
                        className={cn(
                          "flex flex-col items-center justify-center gap-1.5 py-2 px-1 rounded-lg border text-xs font-medium transition-all duration-150 active:scale-95 cursor-pointer",
                          state.blockTag === "h3"
                            ? "bg-primary/15 border-primary/40 text-primary font-bold shadow-2xs ring-1 ring-primary/20"
                            : "border-border/60 bg-muted/20 hover:bg-accent/80 hover:border-border text-foreground",
                        )}
                      >
                        <Heading3 size={15} />
                        <span className="text-[11px] font-semibold">H3</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          toggleQuote();
                          setMoreToolsOpen(false);
                        }}
                        className={cn(
                          "flex flex-col items-center justify-center gap-1.5 py-2 px-1 rounded-lg border text-xs font-medium transition-all duration-150 active:scale-95 cursor-pointer",
                          state.blockTag === "quote"
                            ? "bg-primary/15 border-primary/40 text-primary font-bold shadow-2xs ring-1 ring-primary/20"
                            : "border-border/60 bg-muted/20 hover:bg-accent/80 hover:border-border text-foreground",
                        )}
                      >
                        <Quote size={15} />
                        <span className="text-[11px] truncate max-w-full font-semibold">{t("quote")}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          editor.dispatchCommand(FORMAT_TEXT_COMMAND, "underline");
                          setMoreToolsOpen(false);
                        }}
                        className={cn(
                          "flex flex-col items-center justify-center gap-1.5 py-2 px-1 rounded-lg border text-xs font-medium transition-all duration-150 active:scale-95 cursor-pointer",
                          state.isUnderline
                            ? "bg-primary/15 border-primary/40 text-primary font-bold shadow-2xs ring-1 ring-primary/20"
                            : "border-border/60 bg-muted/20 hover:bg-accent/80 hover:border-border text-foreground",
                        )}
                      >
                        <Underline size={15} />
                        <span className="text-[11px] truncate max-w-full font-semibold">{t("underline")}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Divider between Structure and Alignment */}
                {!showExtendedStructure && !showAlignment && (
                  <div className="h-[1px] bg-border/50" />
                )}

                {/* Alignment: Shown in popover ONLY if hidden from bar */}
                {!showAlignment && (
                  <div className="space-y-1.5 pt-0.5">
                    <div className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground px-0.5">
                      {t("alignStart")}
                    </div>
                    <div className="grid grid-cols-3 gap-1 rounded-lg border border-border/60 bg-muted/20 p-1">
                      <button
                        type="button"
                        onClick={() => {
                          editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, dir === "rtl" ? "right" : "left");
                        }}
                        className={cn(
                          "flex items-center justify-center gap-1 py-1.5 rounded-md text-xs font-medium transition-all duration-150 cursor-pointer",
                          (state.align === "right" || (state.align === null && dir === "rtl"))
                            ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                            : "text-muted-foreground hover:text-foreground hover:bg-accent/60",
                        )}
                        aria-label={t("alignStart")}
                      >
                        {dir === "rtl" ? <AlignRight size={13} /> : <AlignLeft size={13} />}
                        <span className="text-[11px] font-medium">{t("alignStart")}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, "center");
                        }}
                        className={cn(
                          "flex items-center justify-center gap-1 py-1.5 rounded-md text-xs font-medium transition-all duration-150 cursor-pointer",
                          state.align === "center"
                            ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                            : "text-muted-foreground hover:text-foreground hover:bg-accent/60",
                        )}
                        aria-label={t("alignCenter")}
                      >
                        <AlignCenter size={13} />
                        <span className="text-[11px] font-medium">{t("alignCenter")}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, dir === "rtl" ? "left" : "right");
                        }}
                        className={cn(
                          "flex items-center justify-center gap-1 py-1.5 rounded-md text-xs font-medium transition-all duration-150 cursor-pointer",
                          (state.align === "left" || (state.align === null && dir === "ltr"))
                            ? "bg-primary text-primary-foreground font-bold shadow-2xs"
                            : "text-muted-foreground hover:text-foreground hover:bg-accent/60",
                        )}
                        aria-label={t("alignEnd")}
                      >
                        {dir === "rtl" ? <AlignLeft size={13} /> : <AlignRight size={13} />}
                        <span className="text-[11px] font-medium">{t("alignEnd")}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Divider between Alignment/Structure and Lists */}
                {(!showExtendedStructure || !showAlignment) && !showLists && (
                  <div className="h-[1px] bg-border/50" />
                )}

                {/* Lists: Shown in popover ONLY if hidden from bar */}
                {!showLists && (
                  <div className="space-y-1.5 pt-0.5">
                    <div className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground px-0.5">
                      {t("bulletList")} / {t("numberedList")}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          toggleList("bullet");
                          setMoreToolsOpen(false);
                        }}
                        className={cn(
                          "flex flex-col items-center justify-center gap-1.5 py-2 px-1 rounded-lg border text-xs font-medium transition-all duration-150 active:scale-95 cursor-pointer",
                          state.listType === "bullet"
                            ? "bg-primary/15 border-primary/40 text-primary font-bold shadow-2xs ring-1 ring-primary/20"
                            : "border-border/60 bg-muted/20 hover:bg-accent/80 hover:border-border text-foreground",
                        )}
                      >
                        <List size={15} />
                        <span className="text-[11px] truncate max-w-full font-semibold">{t("bulletList")}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          toggleList("number");
                          setMoreToolsOpen(false);
                        }}
                        className={cn(
                          "flex flex-col items-center justify-center gap-1.5 py-2 px-1 rounded-lg border text-xs font-medium transition-all duration-150 active:scale-95 cursor-pointer",
                          state.listType === "number"
                            ? "bg-primary/15 border-primary/40 text-primary font-bold shadow-2xs ring-1 ring-primary/20"
                            : "border-border/60 bg-muted/20 hover:bg-accent/80 hover:border-border text-foreground",
                        )}
                      >
                        <ListOrdered size={15} />
                        <span className="text-[11px] truncate max-w-full font-semibold">{t("numberedList")}</span>
                      </button>
                    </div>
                  </div>
                )}
              </PopoverContent>
            </Popover>
          </div>
        )}

        {/* Save Action Button in Rich Text Toolbar (Simple icon button like back button - hidden on mobile view) */}
        {onSave && (
          <div className="ms-auto hidden sm:flex items-center gap-1.5 ps-1 shrink-0">
            <div className="h-4.5 w-[1px] bg-border/80 me-1" />
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={onSave}
                  disabled={isSaving}
                  aria-label={t("save")}
                  className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-xl border border-border/40 bg-muted/20 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-35 cursor-pointer"
                >
                  {isSaving ? (
                    <Loader2 size={15} className="animate-spin text-primary" />
                  ) : (
                    <Save size={15} />
                  )}
                </button>
              </TooltipTrigger>
              <TooltipContent side="top">
                <span>{t("saveShortcut")}</span>
              </TooltipContent>
            </Tooltip>
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}

export function RichTextEditor({
  id,
  value,
  onChange,
  dir = "ltr",
  placeholder,
  minHeight = 420,
  className,
  onSave,
  isSaving,
}: RichTextEditorProps) {
  const t = useTranslations("studio.editorToolbar");
  const skipFirstRef = useRef(true);
  const isRtl = dir === "rtl";
  // The editorState initializer parses `value` via DOMParser (browser-only),
  // so the Lexical tree cannot be built during SSR. Mount the composer only
  // on the client; the server renders the identical shell so hydration
  // matches and there is no layout shift.
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const [initialConfig] = useState<InitialConfigType>(() => ({
    namespace: id ?? "rich-text-editor",
    theme: {
      text: {
        bold: "font-bold",
        italic: "italic",
        underline: "underline underline-offset-2",
      },
    },
    onError: (error) => {
      console.error(error.message);
    },
    nodes: [
      ListNode,
      ListItemNode,
      HeadingNode,
      QuoteNode,
      TableNode,
      TableRowNode,
      TableCellNode,
    ],
    editorState: (editor) => {
      const dom = new DOMParser().parseFromString(value ?? "", "text/html");
      const nodes = $generateNodesFromDOM(editor, dom);
      const root = $getRoot();
      if (nodes.length === 0) {
        root.append($createParagraphNode());
      } else {
        const insertable = nodes.map((node) =>
          $isElementNode(node) || $isDecoratorNode(node)
            ? node
            : $createParagraphNode().append(node),
        );
        root.append(...insertable);
      }
    },
  }));

  return (
    <div
      className={cn(
        "relative flex min-h-[460px] flex-col rounded-2xl border border-border/70 bg-card/40 p-4 sm:p-6 shadow-xs focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/10 transition-all duration-200",
        className,
      )}
    >
      {!mounted ? (
        <div
          className="relative w-full flex-1 px-1 sm:px-2 pt-2"
          style={{ minHeight: `${minHeight}px` }}
        />
      ) : (
      <LexicalComposer initialConfig={initialConfig}>
        <div
          className="relative w-full flex-1 px-1 sm:px-2 pt-2"
          style={{ minHeight: `${minHeight}px` }}
        >
          <RichTextPlugin
            contentEditable={
              <ContentEditable
                id={id}
                aria-label={placeholder}
                className={cn(
                  "prose prose-neutral min-h-[400px] w-full max-w-none font-sans text-base leading-relaxed text-foreground outline-none focus:outline-hidden dark:prose-invert sm:text-lg sm:leading-loose",
                  isRtl ? "text-start font-sans" : "text-start font-sans",
                )}
                style={{ direction: dir }}
              />
            }
            placeholder={
              <span className="pointer-events-none absolute top-2 start-2 z-10 text-base sm:text-lg text-muted-foreground/40 select-none">
                {placeholder ?? t("contentPlaceholder")}
              </span>
            }
            ErrorBoundary={LexicalErrorBoundary}
          />
        </div>
        <ToolbarPlugin dir={dir} onSave={onSave} isSaving={isSaving} />
        <HistoryPlugin />
        <ListPlugin />
        <TablePlugin />
        <OnChangePlugin
          ignoreSelectionChange
          ignoreHistoryMergeTagChange
          onChange={(_editorState, editor) => {
            if (skipFirstRef.current) {
              skipFirstRef.current = false;
              return;
            }
            const isEmpty = editor
              .getEditorState()
              .read(() => $getRoot().getTextContent().trim().length === 0);
            if (isEmpty) {
              onChange?.("");
              return;
            }
            _editorState.read(
              () => {
                onChange?.($generateHtmlFromNodes(editor, null));
              },
              { editor },
            );
          }}
        />
      </LexicalComposer>
      )}
    </div>
  );
}