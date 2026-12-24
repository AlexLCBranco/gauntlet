import { useEffect, useRef, useState } from "react";
import { atom, useEditor, useValue, type Editor } from "tldraw";

import { Pop } from "../widgets/Pop";
import { pointerInWindow } from "../widgets/WidgetPicker";
import { isTaken, NAME_MAX, toCategory, typedCategory, UNSORTED } from "./shelf";
import { addImageFile, addSelection, changeShelf, shelf } from "./store";
import "./stamps.css";

// GT-120: a stamp that was just added asks for its category in a small box.
// The stamp is kept first, in "Unsorted", so a click elsewhere or Escape
// never loses it: it only leaves it there.

const asking = atom<{ ids: readonly string[]; at: { x: number; y: number } } | null>("which category?", null);

function ask(ids: readonly string[]) {
  if (ids.length) asking.update((now) => ({ ids: [...(now?.ids ?? []), ...ids], at: now?.at ?? pointerInWindow() }));
}

/** What is selected as a new stamp, then "Which category?". */
export async function addSelectionAndAsk(editor: Editor): Promise<void> {
  const id = await addSelection(editor);
  if (id) ask([id]);
}

/** Pictures as new stamps, then "Which category?" once for all of them. */
export async function addPicturesAndAsk(editor: Editor, files: readonly File[]): Promise<void> {
  const ids: string[] = [];
  for (const f of files) {
    const id = await addImageFile(editor, f);
    if (id) ids.push(id);
  }
  ask(ids);
}

/** The categories as chips (`picked` is lit: Enter takes it) and a box to type a new one. "" is Unsorted. */
export function CategoryChoice({ picked, choose }: { picked: string; choose: (category: string) => void }) {
  const all = useValue(shelf).categories;
  const field = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  useEffect(() => field.current?.focus({ preventScroll: true }), []);
  const typed = text.trim() !== "";
  const taken = typed && isTaken(text);
  const accept = () => {
    if (!taken) choose(typed ? typedCategory(shelf.get(), text) : picked);
  };
  return (
    <>
      <div className="gs-chips gs-chips-ask">
        {[...all, ""].map((c) => (
          <button key={c} type="button" className="gs-chip" data-testid="category-choice" aria-pressed={!typed && c === picked} title={c || UNSORTED} onClick={() => choose(c)}>
            {c || UNSORTED}
          </button>
        ))}
      </div>
      <div className="gs-ask-new">
        <input
          ref={field}
          type="text"
          className="gw-pop-text"
          data-testid="category-new"
          aria-label="New category"
          placeholder="Or type a new one"
          maxLength={NAME_MAX}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter" && !e.nativeEvent.isComposing) accept();
          }}
        />
        <button type="button" className="gs-ask-ok" data-testid="category-ok" disabled={taken} onClick={accept}>
          OK
        </button>
      </div>
      {taken && <div className="gw-pop-note">The app uses that word already. Type another one.</div>}
    </>
  );
}

export function AskCategory() {
  const editor = useEditor();
  const open = useValue(asking);
  if (!open) return null;
  const many = open.ids.length > 1;
  const close = () => {
    asking.set(null);
    if (document.activeElement?.closest(".gw-pop")) editor.getContainer().focus({ preventScroll: true });
  };
  return (
    <Pop key={open.ids[0]} editor={editor} at={open.at} close={close} label="Which category?" testid="stamp-category">
      <p>{many ? `${open.ids.length} stamps added.` : "Stamp added."} Which category?</p>
      <CategoryChoice
        picked={shelf.get().last}
        choose={(c) => {
          void changeShelf((s) => toCategory(s, open.ids, c));
          close();
        }}
      />
    </Pop>
  );
}
