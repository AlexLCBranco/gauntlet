import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Editor } from "tldraw";

import { Pop } from "../widgets/Pop";
import { noteTyping, setNote } from "./marks";
import { QUICK_WHY, withPick } from "./rosters";

/**
 * GT-119: "Why…": one line on why you marked a player, for the Rosters and the Injuries. Every letter is kept as it is
 * typed, so nothing is lost however it closes (a click away, Enter, Escape, the page moving).
 */
export function WhyPop({ editor, button, at, day, full, note = "", close, testid }: { editor: Editor; button?: HTMLElement; at?: { x: number; y: number }; day: string; full: string; note?: string; close: () => void; testid: string }) {
  const field = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(note);
  useEffect(() => {
    const el = field.current!;
    el.focus({ preventScroll: true });
    el.setSelectionRange(el.value.length, el.value.length);
  }, []);
  // GT-141: however it closes, what was typed is one undo step
  useLayoutEffect(() => noteTyping(day, full), [day, full]);
  const change = (v: string) => {
    setText(v);
    setNote(day, full, v);
  };
  const done = () => {
    // the keys go back to the whiteboard, unless something else has them already (a web embed that was clicked)
    if (document.activeElement === field.current) {
      editor.getContainer().focus({ preventScroll: true });
      editor.focus();
    }
    close();
  };
  return (
    <Pop editor={editor} button={button} at={at} close={done} label={`Why did you mark ${full}?`} testid={testid}>
      <p>Why did you mark {full}?</p>
      <input
        ref={field}
        type="text"
        className="gw-pop-text"
        data-testid="why-text"
        aria-label={`Why did you mark ${full}?`}
        placeholder="Type why, or pick one"
        value={text}
        onChange={(e) => change(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter" && !e.nativeEvent.isComposing) done();
        }}
      />
      <div className="gw-pop-row">
        {QUICK_WHY.map((q) => (
          // the field keeps the keys, to add a word
          <button key={q} type="button" data-testid={`why-${q.split(" ")[0]!.toLowerCase()}`} onMouseDown={(e) => e.preventDefault()} onClick={() => change(withPick(text, q))}>
            {q}
          </button>
        ))}
      </div>
    </Pop>
  );
}
