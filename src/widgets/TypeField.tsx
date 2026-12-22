import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Editor } from "tldraw";

/**
 * GT-88, GT-90: typing in a widget's own text, in place: as wide as its place and as tall as its words, never a scroll
 * bar. `save` gets every change as it is typed, so nothing is lost however the typing ends (a click away, Enter, Escape,
 * the tab closed). `over` is called once it has ended, after the last `save`.
 */
export function TypeField({
  editor,
  value,
  save,
  close,
  over,
  enter,
  className,
  placeholder,
  testid,
}: {
  editor: Editor;
  /** What it says when it opens. */
  value: string;
  /** `first`: the first change of this typing (where an undo step starts). */
  save: (v: string, first: boolean) => void;
  /** Asked for when the typing should end: the parent stops drawing the field. */
  close: () => void;
  /** `before`: what it said when it opened. */
  over?: (before: string) => void;
  /** Enter without Shift: true = handled (the field keeps the key from making a new line). */
  enter: (v: string, at: HTMLTextAreaElement) => boolean;
  className: string;
  placeholder?: string;
  testid: string;
}) {
  const el = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(value);
  const before = useRef(value);
  const changed = useRef(false);
  const now = useRef({ close, over });
  now.current = { close, over };

  useEffect(() => {
    const t = el.current!;
    t.focus({ preventScroll: true });
    t.setSelectionRange(t.value.length, t.value.length);
    // a press anywhere else ends it (tldraw keeps some presses from moving the focus)
    const press = (e: PointerEvent) => {
      if (e.target !== t) now.current.close();
    };
    window.addEventListener("pointerdown", press, true);
    return () => {
      window.removeEventListener("pointerdown", press, true);
      now.current.over?.(before.current);
    };
  }, []);
  useLayoutEffect(() => {
    const t = el.current!;
    t.style.height = "0";
    t.style.height = `${t.scrollHeight}px`;
  }, [text]);

  const leave = () => {
    close();
    editor.getContainer().focus({ preventScroll: true });
    editor.focus();
  };
  return (
    <textarea
      ref={el}
      rows={1}
      className={`gw-type ${className}`}
      data-testid={testid}
      placeholder={placeholder}
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        save(e.target.value, !changed.current);
        changed.current = true;
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onBlur={close}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.nativeEvent.isComposing) return;
        if (e.key === "Escape") leave();
        else if (e.key === "Enter" && !e.shiftKey && enter(text, e.currentTarget)) e.preventDefault();
      }}
    />
  );
}

/** Ends the typing from `enter`: the keys go back to the whiteboard. */
export function doneTyping(editor: Editor, close: () => void): true {
  close();
  editor.getContainer().focus({ preventScroll: true });
  editor.focus();
  return true;
}
