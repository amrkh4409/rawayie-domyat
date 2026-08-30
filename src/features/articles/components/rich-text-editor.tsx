"use client";

import { useEffect, useRef, useState } from "react";
import {
  $createParagraphNode,
  $getRoot,
  $getSelection,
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
} from "lexical";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Redo2,
  Underline,
  Undo2,
} from "lucide-react";
import { LexicalComposer, type InitialConfigType } from "@lexical/react/LexicalComposer";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { $generateHtmlFromNodes, $generateNodesFromDOM } from "@lexical/html";
import {
  $createHeadingNode,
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
import { LinkNode, TOGGLE_LINK_COMMAND } from "@lexical/link";
import { $setBlocksType } from "@lexical/selection";
import { mergeRegister } from "@lexical/utils";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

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
};

type AlignValue = "left" | "center" | "right";

type ToolbarState = {
  canUndo: boolean;
  canRedo: boolean;
  isBold: boolean;
  isItalic: boolean;
  isUnderline: boolean;
  blockTag: "h2" | "h3" | null;
  listType: "bullet" | "number" | null;
  align: AlignValue | null;
};

const initialToolbarState: ToolbarState = {
  canUndo: false,
  canRedo: false,
  isBold: false,
  isItalic: false,
  isUnderline: false,
  blockTag: null,
  listType: null,
  align: null,
};

function getBlockInfo(editor: LexicalEditor): Pick<
  ToolbarState,
  "blockTag" | "listType" | "align"
> {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) {
    return { blockTag: null, listType: null, align: null };
  }
  try {
    const node = selection.anchor.getNode();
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

    let blockTag: "h2" | "h3" | null = null;
    let listType: "bullet" | "number" | null = null;
    if (el instanceof HeadingNode) {
      const tag = el.getTag();
      if (tag === "h2" || tag === "h3") blockTag = tag;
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
    return { blockTag, listType, align };
  } catch {
    return { blockTag: null, listType: null, align: null };
  }
}

function ToolbarPlugin({ dir }: { dir: "rtl" | "ltr" }) {
  const t = useTranslations("studio.editorToolbar");
  const [editor] = useLexicalComposerContext();
  const [state, setState] = useState<ToolbarState>(initialToolbarState);

  useEffect(() => {
    const update = () => {
      editor.getEditorState().read(() => {
        const blockInfo = getBlockInfo(editor);
        const selection = $getSelection();
        const isRange = $isRangeSelection(selection);
        setState((prev) => ({
          ...prev,
          isBold: !!isRange && selection.hasFormat("bold"),
          isItalic: !!isRange && selection.hasFormat("italic"),
          isUnderline: !!isRange && selection.hasFormat("underline"),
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

  const toggleList = (type: "bullet" | "number") => {
    if (state.listType === type) {
      editor.dispatchCommand(REMOVE_LIST_COMMAND, undefined);
    } else if (type === "bullet") {
      editor.dispatchCommand(INSERT_UNORDERED_LIST_COMMAND, undefined);
    } else {
      editor.dispatchCommand(INSERT_ORDERED_LIST_COMMAND, undefined);
    }
  };

  const addLink = () => {
    editor.update(() => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection) || selection.isCollapsed()) return;
      const url = window.prompt(t("linkPrompt"));
      if (url === null) return;
      editor.dispatchCommand(TOGGLE_LINK_COMMAND, url.trim());
    });
  };

  const toolBtn = (active = false) =>
    cn(
      "cursor-pointer rounded-md p-1.5 text-muted-foreground transition-all hover:bg-muted hover:text-foreground",
      active && "bg-muted text-foreground",
    );

  const toolBtnProps = (active = false) => ({
    type: "button" as const,
    className: toolBtn(active),
    onMouseDown: (e: React.MouseEvent) => e.preventDefault(),
  });

  return (
    <div
      className="flex flex-wrap items-center gap-1 rounded-t-2xl border-b border-border/10 bg-muted/5 p-1 pb-3"
      onMouseDown={(e) => e.preventDefault()}
    >
      <button
        {...toolBtnProps()}
        onClick={() => editor.dispatchCommand(UNDO_COMMAND, undefined)}
        disabled={!state.canUndo}
        aria-label={t("undo")}
        title={t("undo")}
      >
        <Undo2 size={15} />
      </button>
      <button
        {...toolBtnProps()}
        onClick={() => editor.dispatchCommand(REDO_COMMAND, undefined)}
        disabled={!state.canRedo}
        aria-label={t("redo")}
        title={t("redo")}
      >
        <Redo2 size={15} />
      </button>
      <div className="mx-1 h-4 w-[1px] self-center bg-border/40" />
      <button
        {...toolBtnProps(state.blockTag === "h2")}
        onClick={() => toggleHeading("h2")}
        aria-label={t("heading2")}
        title={t("heading2")}
      >
        <Heading2 size={15} />
      </button>
      <button
        {...toolBtnProps(state.blockTag === "h3")}
        onClick={() => toggleHeading("h3")}
        aria-label={t("heading3")}
        title={t("heading3")}
      >
        <Heading3 size={15} />
      </button>
      <div className="mx-1 h-4 w-[1px] self-center bg-border/40" />
      <button
        {...toolBtnProps(state.isBold)}
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, "bold")}
        aria-label={t("bold")}
        title={t("bold")}
      >
        <Bold size={15} />
      </button>
      <button
        {...toolBtnProps(state.isItalic)}
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, "italic")}
        aria-label={t("italic")}
        title={t("italic")}
      >
        <Italic size={15} />
      </button>
      <button
        {...toolBtnProps(state.isUnderline)}
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, "underline")}
        aria-label={t("underline")}
        title={t("underline")}
      >
        <Underline size={15} />
      </button>
      <div className="mx-1 h-4 w-[1px] self-center bg-border/40" />
      <button
        {...toolBtnProps(state.align === "right")}
        onClick={() =>
          editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, dir === "rtl" ? "right" : "left")
        }
        aria-label={t("alignStart")}
        title={t("alignStart")}
      >
        {dir === "rtl" ? <AlignRight size={15} /> : <AlignLeft size={15} />}
      </button>
      <button
        {...toolBtnProps(state.align === "center")}
        onClick={() => editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, "center")}
        aria-label={t("alignCenter")}
        title={t("alignCenter")}
      >
        <AlignCenter size={15} />
      </button>
      <button
        {...toolBtnProps(state.align === "left")}
        onClick={() =>
          editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, dir === "rtl" ? "left" : "right")
        }
        aria-label={t("alignEnd")}
        title={t("alignEnd")}
      >
        {dir === "rtl" ? <AlignLeft size={15} /> : <AlignRight size={15} />}
      </button>
      <div className="mx-1 h-4 w-[1px] self-center bg-border/40" />
      <button
        {...toolBtnProps(state.listType === "bullet")}
        onClick={() => toggleList("bullet")}
        aria-label={t("bulletList")}
        title={t("bulletList")}
      >
        <List size={15} />
      </button>
      <button
        {...toolBtnProps(state.listType === "number")}
        onClick={() => toggleList("number")}
        aria-label={t("numberedList")}
        title={t("numberedList")}
      >
        <ListOrdered size={15} />
      </button>
      <div className="mx-1 h-4 w-[1px] self-center bg-border/40" />
      <button
        {...toolBtnProps()}
        onClick={addLink}
        aria-label={t("addLink")}
        title={t("addLink")}
      >
        <Link2 size={15} />
      </button>
    </div>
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
}: RichTextEditorProps) {
  const t = useTranslations("studio.editorToolbar");
  const skipFirstRef = useRef(true);
  const isRtl = dir === "rtl";
  const [initialConfig] = useState<InitialConfigType>(() => ({
    namespace: id ?? "rich-text-editor",
    onError: (error) => {
      console.error(error.message);
    },
    nodes: [ListNode, ListItemNode, HeadingNode, QuoteNode, LinkNode],
    editorState: (editor) => {
      const dom = new DOMParser().parseFromString(value ?? "", "text/html");
      const nodes = $generateNodesFromDOM(editor, dom);
      const root = $getRoot();
      if (nodes.length === 0) {
        root.append($createParagraphNode());
      } else {
        root.append(...nodes);
      }
    },
  }));

  return (
    <div
      className={cn(
        "flex min-h-[500px] flex-col gap-4 rounded-3xl border border-border/20 bg-card/25 p-6 transition-colors focus-within:border-border/60",
        className,
      )}
    >
      <LexicalComposer initialConfig={initialConfig}>
        <ToolbarPlugin dir={dir} />
        <div
          className="relative w-full"
          style={{ minHeight: `${minHeight}px` }}
        >
          <RichTextPlugin
            contentEditable={
              <ContentEditable
                id={id}
                aria-label={placeholder}
                className={cn(
                  "prose prose-sm min-h-[420px] w-full max-w-none font-sans leading-relaxed text-foreground outline-none dark:prose-invert",
                  isRtl ? "text-start" : "text-start",
                )}
                style={{ direction: dir }}
              />
            }
            placeholder={
              <span className="pointer-events-none absolute top-0 start-0 z-10 text-sm text-muted-foreground/40">
                {placeholder ?? t("contentPlaceholder")}
              </span>
            }
            ErrorBoundary={LexicalErrorBoundary}
          />
        </div>
        <HistoryPlugin />
        <ListPlugin />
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
    </div>
  );
}