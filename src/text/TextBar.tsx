import { useEffect, useLayoutEffect, useRef, useState, type PointerEventHandler, type ReactNode } from "react";
import {
  DefaultRichTextToolbarContent,
  TldrawUiButtonIcon,
  TldrawUiToolbar,
  TldrawUiToolbarButton,
  preventDefault,
  track,
  useEditor,
  usePassThroughWheelEvents,
  useValue,
  type TiptapEditor,
} from "tldraw";

import { checkUrl } from "../links/url";
import { ColorRow } from "../style/ColorRow";
import { placeBar } from "./barPlace";
import { switchCase } from "./switchCase";
import { cleanColor } from "./textColor";
import "../style/style-panel.css";
import "./textBar.css";

// GT-40: the small bar over a part of a text picked while typing. It is
// tldraw's own (its contextual toolbar and its buttons: bold, italic, code,
// link, list, highlight), with what tldraw has no button for: underline,
// strikethrough, a colour (./textColor.ts) and capitals (GT-116). Each changes only the
// picked words. With nothing picked there is no bar: the style panel
// changes the whole text, as before.
//
// tldraw's bar takes other buttons only by replacing what it shows, and its
// link field is not exported, so the bar itself is rebuilt here from
// tldraw's exported parts (as its DefaultRichTextToolbar does it), with a
// link field of the whiteboard's own (http and https only, ../links/url.ts).
//
// GT-102: tldraw places its bar right over the picked words, so on a text of
// more than one line it lay on the lines above them. This one is placed by
// ./barPlace.ts, outside the whole text box, and is not in the page at all
// while the mouse button is down on the whiteboard.

type Mode = "buttons" | "link" | "colour";

export const TextBar = track(function TextBar() {
  const editor = useEditor();
  const textEditor = useValue("text editor", () => editor.getRichTextEditor(), [editor]);
  const pressed = usePressedOnCanvas();
  if (editor.getInstanceState().isCoarsePointer || !textEditor) return null;
  return <Bar textEditor={textEditor} pressed={pressed} />;
});

/** The mouse button is down, and went down on the whiteboard (not on a bar or panel over it). */
function usePressedOnCanvas() {
  const [pressed, setPressed] = useState(false);
  useEffect(() => {
    const down = (e: PointerEvent) => {
      if (e.button === 0 && e.target instanceof Element && e.target.closest(".tl-canvas")) setPressed(true);
    };
    const up = () => setPressed(false);
    // A button let go outside the window, or at the end of dragging picked words, sends no pointerup.
    const move = (e: PointerEvent) => {
      if (!(e.buttons & 1)) up();
    };
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointermove", move, true);
    window.addEventListener("dragend", up, true);
    return () => {
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("dragend", up, true);
    };
  }, []);
  return pressed;
}

function Bar({ textEditor, pressed }: { textEditor: TiptapEditor; pressed: boolean }) {
  const editor = useEditor();
  const [mode, setMode] = useState<Mode>("buttons");
  const [, redraw] = useState(0);

  useEffect(() => {
    const onUpdate = () => redraw((n) => n + 1);
    const onSelection = () => {
      setMode("buttons");
      onUpdate();
    };
    textEditor.on("selectionUpdate", onSelection);
    textEditor.on("update", onUpdate);
    return () => {
      textEditor.off("selectionUpdate", onSelection);
      textEditor.off("update", onUpdate);
    };
  }, [textEditor]);

  // A press in the text closes the bar's link or colour field.
  useEffect(() => {
    if (pressed) setMode("buttons");
  }, [pressed]);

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

  if (pressed || textEditor.isDestroyed || textEditor.state.selection.empty) return null;
  return (
    <Placed onPointerDownCapture={newStep}>
      {mode === "link" ? (
        <LinkField textEditor={textEditor} onDone={back} />
      ) : mode === "colour" ? (
        <ColourPick textEditor={textEditor} onDone={back} />
      ) : (
        <>
          <DefaultRichTextToolbarContent textEditor={textEditor} onEditLinkStart={() => setMode("link")} />
          <CaseButton textEditor={textEditor} />
          <Toggle textEditor={textEditor} name="underline" label="Underline" run={(c) => c.toggleUnderline()} />
          <Toggle textEditor={textEditor} name="strike" label="Strikethrough" run={(c) => c.toggleStrike()} />
          <ColourButton textEditor={textEditor} onOpen={() => setMode("colour")} />
        </>
      )}
    </Placed>
  );
}

/** The bar itself, in tldraw's look, outside the box of the text being typed in. */
function Placed({ children, onPointerDownCapture }: { children: ReactNode; onPointerDownCapture: PointerEventHandler }) {
  const editor = useEditor();
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  usePassThroughWheelEvents(ref);
  useLayoutEffect(() => {
    const el = ref.current!;
    const measure = () => setSize((was) => (was?.w === el.offsetWidth && was.h === el.offsetHeight ? was : { w: el.offsetWidth, h: el.offsetHeight }));
    measure();
    const seen = new ResizeObserver(measure);
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  const at = useValue(
    "text bar place",
    () => {
      const id = editor.getEditingShapeId();
      const b = id && editor.getShapePageBounds(id);
      if (!b || !size) return null;
      const zoom = editor.getZoomLevel();
      const from = editor.pageToViewport({ x: b.x, y: b.y });
      const v = editor.getViewportScreenBounds();
      const tools = editor.getContainer().querySelector(".gk-toolbar")?.getBoundingClientRect();
      const words = window.getSelection();
      const picked = words?.rangeCount ? words.getRangeAt(0).getBoundingClientRect() : null;
      return placeBar(
        { x: from.x, y: from.y, w: b.w * zoom, h: b.h * zoom },
        size,
        v,
        tools ? [{ x: tools.x - v.x, y: tools.y - v.y, w: tools.width, h: tools.height }] : [],
        picked ? picked.y + picked.height / 2 - v.y : 0,
      );
    },
    [editor, size],
  );

  return (
    <div
      ref={ref}
      className="tlui-contextual-toolbar tlui-rich-text__toolbar gk-text-bar"
      data-testid="contextual-toolbar"
      data-visible={!!at}
      data-interactive={!!at}
      style={{ transform: at ? `translate(${at.x}px, ${at.y}px)` : undefined }}
      onPointerDown={editor.markEventAsHandled}
    >
      <TldrawUiToolbar orientation="horizontal" className="tlui-menu" label="Change the picked words" tooltipSide="top">
        <div className="gk-text-bar-row" onPointerDownCapture={onPointerDownCapture}>
          {children}
        </div>
      </TldrawUiToolbar>
    </div>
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

/** GT-116: the picked words in capitals, and back (./switchCase.ts). They stay picked, so a second click undoes the first. */
function CaseButton({ textEditor }: { textEditor: TiptapEditor }) {
  const run = () => {
    if (!textEditor.view) return;
    textEditor
      .chain()
      .focus()
      .command(({ tr, commands }) => {
        const picked = switchCase(tr);
        if (!picked) return false;
        // words like "example.com" are not made a link by this
        tr.setMeta("preventAutolink", true);
        return commands.setTextSelection(picked);
      })
      .run();
  };
  return (
    <TldrawUiToolbarButton type="icon" title="Make the picked words BIG letters, or small letters again" data-testid="rich-text.case" role="option" onPointerDown={preventDefault} onClick={run}>
      <span className="gk-text-bar-case" aria-hidden>
        Aa
      </span>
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
