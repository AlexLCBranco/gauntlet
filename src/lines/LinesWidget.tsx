import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createShapeId, useEditor, useValue } from "tldraw";

import { betsDayFor } from "../bets/AddBets";
import { fitWidget } from "../bets/fitWidget";
import { CURRENT_GAME, readGameBoards } from "../games/gameBoards";
import { useButtonPress } from "../rosters/press";
import { useInExport } from "../whiteboard/exportStyles";
import { doneTyping, TypeField } from "../widgets/TypeField";
import { typed, typedAt, typingOver, type Part, type TypedLine } from "./lines";
import { LINES_TYPE, typeFirstLine, type LinesShape } from "./LinesShape";
import "./lines.css";

// GT-88: the Lines widget's content. The words are kept in the shape on every key typed, all of one typing as one
// undo step, so nothing is lost by clicking away, changing page or closing the tab.

export default function LinesWidget({ shape }: { shape: LinesShape }) {
  const editor = useEditor();
  const inExport = useInExport();
  const content = useRef<HTMLDivElement>(null);
  const readonly = useValue("readonly", () => editor.getIsReadonly(), [editor]);
  const day = useValue("board day", () => (CURRENT_GAME && readGameBoards()[CURRENT_GAME]?.day) || betsDayFor(editor), [editor]);
  const { lines, scale } = shape.props;
  /** The part being typed in; `line` may be one not in the list yet ("+ line"). */
  const [open, setOpen] = useState<{ line: string; part: Part } | null>(null);
  const still = !readonly && !inExport;

  useLayoutEffect(() => {
    const el = content.current;
    if (!el || inExport || readonly) return;
    const measure = () => fitWidget(editor, shape.id, el);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [editor, shape.id, inExport, readonly]);

  const change = (to: (was: readonly TypedLine[]) => TypedLine[]) => {
    const was = editor.getShape<LinesShape>(shape.id)?.props.lines;
    if (!was) return;
    const next = to(was);
    if (JSON.stringify(next) !== JSON.stringify(was)) editor.updateShape<LinesShape>({ id: shape.id, type: LINES_TYPE, props: { lines: next } });
  };
  const newLine = () => setOpen({ line: createShapeId().slice("shape:".length), part: "text" });
  // GT-91: once it has its size (until then it is not visible, and nothing in it can be typed in)
  useEffect(() => {
    if (scale && still && typeFirstLine.delete(shape.id)) newLine();
  }, [scale, still, shape.id]);

  const presses = useButtonPress(editor, (what, button) => {
    if (!still) return;
    if (what === "add") return newLine();
    const line = button.closest<HTMLElement>("[data-line]")?.dataset.line;
    if (!line) return;
    if (what === "text" || what === "why") return setOpen({ line, part: what });
    editor.markHistoryStoppingPoint("delete line");
    change((was) => was.filter((l) => l.id !== line));
  });

  const field = (l: TypedLine, part: Part) => {
    const close = () => setOpen((o) => (o?.line === l.id && o.part === part ? null : o));
    return (
      <TypeField
        key={part}
        editor={editor}
        value={l[part]}
        className={`gli-${part}`}
        placeholder={part === "text" ? "Type a line, like Cavs ML 1.80" : "Why do you care?"}
        testid={`lines-type-${part}`}
        save={(v, first) => {
          if (first) editor.markHistoryStoppingPoint("type line");
          change((was) => typed(was, l.id, part, v, Date.now()));
        }}
        close={close}
        over={(before) => change((was) => typingOver(was, l.id, part, before))}
        enter={(v) => {
          const all = editor.getShape<LinesShape>(shape.id)?.props.lines ?? [];
          if (part === "text" && v.trim() && all.at(-1)?.id === l.id) newLine();
          else doneTyping(editor, close);
          return true;
        }}
      />
    );
  };

  const drawn: readonly TypedLine[] = open && !lines.some((l) => l.id === open.line) ? [...lines, { id: open.line, text: "", why: "", at: 0 }] : lines;
  const isOpen = (l: TypedLine, part: Part) => still && open?.line === l.id && open.part === part;
  return (
    <div ref={content} className="gli" data-testid="lines-widget" style={{ transform: `scale(${scale || 1})`, visibility: scale ? "visible" : "hidden" }} {...presses}>
      <b className="gli-head" data-testid="lines-title">
        {shape.props.title || "Lines"}
      </b>
      {drawn.map((l) => (
        <div key={l.id} className="gli-line" data-testid="lines-line" data-line={l.id}>
          <div className="gli-row">
            {isOpen(l, "text") ? (
              field(l, "text")
            ) : (
              <button type="button" className="gli-text" data-do="text" data-testid="lines-text" disabled={!still} title={still ? "Click to change this line" : undefined}>
                {l.text}
              </button>
            )}
            {l.at > 0 && (
              <span className="gli-at" data-testid="lines-at" title="When you first typed it">
                {typedAt(l.at, day)}
              </span>
            )}
            {still && l.at > 0 && (
              <button type="button" className="gli-delete" data-do="delete" data-testid="lines-delete" title="Delete this line" aria-label={`Delete this line: ${l.text}`}>
                ×
              </button>
            )}
          </div>
          {isOpen(l, "why")
            ? field(l, "why")
            : l.at > 0 && (
                <button type="button" className={l.why ? "gli-why" : "gli-why gli-none"} data-do="why" data-testid="lines-why" disabled={!still} title={still ? "Click to write why you care about it" : undefined}>
                  {l.why || "+ why"}
                </button>
              )}
        </div>
      ))}
      <button type="button" className="gli-add" data-do="add" data-testid="lines-add" disabled={!still}>
        + line
      </button>
    </div>
  );
}
