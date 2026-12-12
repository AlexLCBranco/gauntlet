import { useCallback, useEffect, useRef, useState } from "react";
import {
  Box,
  DefaultRichTextToolbarContent,
  TldrawUiButtonIcon,
  TldrawUiContextualToolbar,
  TldrawUiToolbarButton,
  preventDefault,
  track,
  useEditor,
  useValue,
  type TiptapEditor,
} from "tldraw";

import { checkUrl } from "../links/url";
import { ColorRow } from "../style/ColorRow";
import { cleanColor } from "./textColor";
import "../style/style-panel.css";
import "./textBar.css";

// GT-40: the small bar over a part of a text picked while typing. It is
// tldraw's own (its contextual toolbar and its buttons: bold, italic, code,
// link, list, highlight), with what tldraw has no button for: underline,
// strikethrough and a colour (./textColor.ts). Each changes only the
// picked words. With nothing picked there is no bar: the style panel
// changes the whole text, as before.
//
// tldraw's bar takes other buttons only by replacing what it shows, and its
// link field is not exported, so the bar itself is rebuilt here from
// tldraw's exported parts (as its DefaultRichTextToolbar does it), with a
// link field of the whiteboard's own (http and https only, ../links/url.ts).

type Mode = "buttons" | "link" | "colour";

export const TextBar = track(function TextBar() {
  const editor = useEditor();
  const textEditor = useValue("text editor", () => editor.getRichTextEditor(), [editor]);
  if (editor.getInstanceState().isCoarsePointer || !textEditor) return null;
  return <Bar textEditor={textEditor} />;
});

function Bar({ textEditor }: { textEditor: TiptapEditor }) {
  const editor = useEditor();
  const [mode, setMode] = useState<Mode>("buttons");
  const [selection, setSelection] = useState<unknown>(null);
  const [, redraw] = useState(0);
  const last = useRef<Box | undefined>(undefined);

  useEffect(() => {
    const onSelection = () => {
      setSelection(textEditor.state.selection);
      setMode("buttons");
    };
    const onUpdate = () => redraw((n) => n + 1);
    textEditor.on("selectionUpdate", onSelection);
    textEditor.on("update", onUpdate);
    setSelection(textEditor.state.selection);
    return () => {
      textEditor.off("selectionUpdate", onSelection);
      textEditor.off("update", onUpdate);
    };
  }, [textEditor]);

  const getSelectionBounds = useCallback(() => {
    // While a field of the bar has the keys, the page's selection is in that
    // field: the bar stays where it was.
    if (mode !== "buttons") return last.current;
    const sel = (editor.getContainer().ownerDocument.defaultView ?? window).getSelection();
    if (!selection || !sel || sel.rangeCount === 0 || sel.isCollapsed) return;
    const boxes: Box[] = [];
    for (let i = 0; i < sel.rangeCount; i++) {
      const r = sel.getRangeAt(i).getBoundingClientRect();
      boxes.push(new Box(r.x, r.y, r.width, r.height));
    }
    last.current = Box.Common(boxes);
    return last.current;
  }, [editor, selection, mode]);

  // One undo step per change: while typing, tldraw keeps the whole time in
  // the text as one step; a press on one of the bar's style buttons starts
  // a new one (the colour and the link mark theirs when they are applied).
  const newStep = (e: { target: EventTarget }) => {
    const b = e.target instanceof Element ? e.target.closest("[data-testid^=\"rich-text.\"]") : null;
    if (b && !OPENERS.has(b.getAttribute("data-testid") ?? "")) editor.markHistoryStoppingPoint("style picked words");
  };

  const back = () => {
    setMode("buttons");
    textEditor.commands.focus();
  };

  return (
    <TldrawUiContextualToolbar className="tlui-rich-text__toolbar gk-text-bar" getSelectionBounds={getSelectionBounds} changeOnlyWhenYChanges label="Change the picked words">
      <div className="gk-text-bar-row" onPointerDownCapture={newStep}>
      {mode === "link" ? (
        <LinkField textEditor={textEditor} onDone={back} />
      ) : mode === "colour" ? (
        <ColourPick textEditor={textEditor} onDone={back} />
      ) : (
        <>
          <DefaultRichTextToolbarContent textEditor={textEditor} onEditLinkStart={() => setMode("link")} />
          <Toggle textEditor={textEditor} name="underline" label="Underline" run={(c) => c.toggleUnderline()} />
          <Toggle textEditor={textEditor} name="strike" label="Strikethrough" run={(c) => c.toggleStrike()} />
          <ColourButton textEditor={textEditor} onOpen={() => setMode("colour")} />
        </>
      )}
      </div>
    </TldrawUiContextualToolbar>
  );
}

/** Buttons that open a field of the bar: the change comes later. */
const OPENERS = new Set(["rich-text.colour", "rich-text.link"]);

type Chain = ReturnType<TiptapEditor["chain"]>;

function Toggle({ textEditor, name, label, run }: { textEditor: TiptapEditor; name: string; label: string; run: (c: Chain) => Chain }) {
  const active = textEditor.view ? textEditor.isActive(name) : false;
  return (
    <TldrawUiToolbarButton
      type="icon"
      title={label}
      data-testid={`rich-text.${name}`}
      isActive={active}
      aria-pressed={active}
      role="option"
      onPointerDown={preventDefault}
      onClick={() => textEditor.view && run(textEditor.chain().focus()).run()}
    >
      <TldrawUiButtonIcon small icon={name} />
    </TldrawUiToolbarButton>
  );
}

function ColourButton({ textEditor, onOpen }: { textEditor: TiptapEditor; onOpen: () => void }) {
  const color = cleanColor(textEditor.getAttributes("textColor").color);
  return (
    <TldrawUiToolbarButton type="icon" title="Colour of the picked words" data-testid="rich-text.colour" isActive={!!color} role="option" onPointerDown={preventDefault} onClick={onOpen}>
      <span className="gk-text-bar-colour" data-text-color={color ?? undefined} aria-hidden>
        A
      </span>
    </TldrawUiToolbarButton>
  );
}

function ColourPick({ textEditor, onDone }: { textEditor: TiptapEditor; onDone: () => void }) {
  const editor = useEditor();
  const color = cleanColor(textEditor.getAttributes("textColor").color) ?? undefined;
  const pick = (c: string) => {
    const clean = cleanColor(c);
    if (clean) editor.markHistoryStoppingPoint("colour picked words");
    if (clean) textEditor.chain().focus().setMark("textColor", { color: clean }).run();
    onDone();
  };
  return (
    <div
      className="gk-text-bar-pick"
      data-testid="text-colour-pick"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onDone();
        }
      }}
    >
      <div className="gk-text-bar-pick-head">
        <span>Colour of the picked words</span>
        <button
          type="button"
          className="gk-text-bar-plain"
          data-testid="text-colour-none"
          onPointerDown={preventDefault}
          onClick={() => {
            editor.markHistoryStoppingPoint("colour picked words");
            textEditor.chain().focus().unsetMark("textColor").run();
            onDone();
          }}
        >
          No colour
        </button>
      </div>
      <ColorRow name="Colour" current={color} onPick={pick} />
    </div>
  );
}

function LinkField({ textEditor, onDone }: { textEditor: TiptapEditor; onDone: () => void }) {
  const editor = useEditor();
  const [value, setValue] = useState<string>(() => (textEditor.isActive("link") ? (textEditor.getAttributes("link").href ?? "") : ""));
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  const save = () => {
    editor.markHistoryStoppingPoint("link picked words");
    if (!value.trim()) {
      textEditor.chain().focus().extendMarkRange("link").unsetLink().run();
      return onDone();
    }
    const checked = checkUrl(value);
    if (!checked.ok) return setError(checked.reason);
    textEditor.chain().focus().extendMarkRange("link").setLink({ href: checked.url }).run();
    onDone();
  };
  return (
    <form
      className="gk-text-bar-link"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <input
        ref={input}
        data-testid="text-link-field"
        aria-label="Link for the picked words"
        placeholder="Paste a link"
        value={value}
        spellCheck={false}
        onChange={(e) => {
          setValue(e.target.value);
          setError(null);
        }}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Escape") onDone();
        }}
      />
      {error && (
        <span className="gk-text-bar-error" role="alert">
          {error}
        </span>
      )}
    </form>
  );
}
