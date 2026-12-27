import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { SaveStatus } from "../backup/SaveStatus";
import { DefaultPageMenu, getIndexBetween, PageRecordType, useEditor, useValue, type Editor, type TLPageId } from "tldraw";

import { showPageStart } from "./keepFilled";
import { DayButton } from "./DayButton";
import { dayHeads, realDayOf, shortDay, shortDayNoYear } from "./pageDay";
import { daysOfPages } from "./pageDayLive";
import { CURRENT_GAME } from "../games/gameBoards";
import { OWN_BOARD, OWN_LADDER } from "../games/ownBoard";
import { AddPageList, RenameToMenu } from "../games/AddPageList";
import { nextPage, previousPage } from "./sheet";
import "./pages.css";

/** A page name not used yet: "Page 3", or "Page 4" if that's taken. */
function freshName(editor: Editor) {
  const taken = new Set(editor.getPages().map((p) => p.name));
  let n = editor.getPages().length + 1;
  while (taken.has(`Page ${n}`)) n++;
  return `Page ${n}`;
}

function go(editor: Editor, id: TLPageId) {
  editor.setCurrentPage(id);
  showPageStart(editor);
}

/** "Next": the following page, or a new empty one on the last page when
    `create` (the › button and PageDown; never the → key). */
export function goNext(editor: Editor, create = true) {
  const ids = editor.getPages().map((p) => p.id);
  const next = nextPage(ids, editor.getCurrentPageId());
  if (next !== "create") return go(editor, next.go);
  if (create) addPage(editor);
}

/** A new empty page after the last one, and on to it. */
export function addPage(editor: Editor) {
  // GT-137: a finished ladder's board, only looked at
  if (editor.getIsReadonly()) return;
  const id = PageRecordType.createId();
  editor.markHistoryStoppingPoint("new page");
  editor.createPage({ id, name: freshName(editor) });
  go(editor, id);
}

/**
 * GT-117: one more page for `day`, right after that day's last page, and on to it. Its day is set as "Change day" sets
 * it, so what is put on the page never changes it. Made last and then moved, all one undo step: the whiteboard's own
 * names ("Page 3") stay in their places and the pages keep the order they came in (movePages.ts).
 */
export function addPageForDay(editor: Editor, day: string) {
  const id = PageRecordType.createId();
  const pages = editor.getPages();
  const last = daysOfPages(editor).findLastIndex((p) => p.day === day);
  editor.markHistoryStoppingPoint("new page for a day");
  editor.createPage({ id, name: freshName(editor), meta: { day } });
  const [before, after] = [pages[last], pages[last + 1]];
  if (before && after) editor.updatePage({ id, index: getIndexBetween(before.index, after.index) });
  go(editor, id);
}

export function goPrevious(editor: Editor) {
  const prev = previousPage(
    editor.getPages().map((p) => p.id),
    editor.getCurrentPageId(),
  );
  if (prev) go(editor, prev);
}

const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/** Keys inside a menu, popover or dialog (e.g. the page list) are theirs. */
const inMenu = (target: EventTarget | null) =>
  target instanceof Element && !!target.closest('.tlui-popover__content, [role="menu"], [role="dialog"], [role="listbox"]');

/** A button press must not take the keys away from the whiteboard. */
const keepFocus = (e: ReactPointerEvent) => e.preventDefault();

const GAP = 8;

/** Keeps `ref` on the same row as tldraw's watermark, directly to its left
    and bottom-aligned with it, so it never covers it (the hobby license
    requires it visible). With no watermark, the CSS corner place. Also
    tells the page list where to open: just above (pages.css,
    --gauntlet-pages-right/-bottom on the container). */
function useBesideWatermark(ref: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    let last = "";
    const place = () => {
      const el = ref.current;
      const host = el?.offsetParent as HTMLElement | null | undefined;
      if (!el || !host) return;
      const r = document.querySelector(".tl-watermark_SEE-LICENSE")?.getBoundingClientRect();
      const h = host.getBoundingClientRect();
      const beside = !!r && r.width > 0 && r.height > 0;
      el.style.right = beside ? `${h.right - r.left + GAP}px` : "";
      el.style.bottom = beside ? `${h.bottom - r.bottom}px` : "";
      el.toggleAttribute("data-beside-watermark", beside);
      const g = el.getBoundingClientRect();
      const above = `${h.right - g.right}px ${h.bottom - g.top + 6}px`;
      if (above === last) return;
      last = above;
      host.style.setProperty("--gauntlet-pages-right", `${h.right - g.right}px`);
      host.style.setProperty("--gauntlet-pages-bottom", `${h.bottom - g.top + 6}px`);
    };
    place();
    // The watermark shows up a moment after the editor, and moves with the
    // window: a cheap check twice a second covers both.
    const timer = setInterval(place, 500);
    window.addEventListener("resize", place);
    return () => {
      clearInterval(timer);
      window.removeEventListener("resize", place);
    };
  }, [ref]);
}

/** GT-117: the page list is tldraw's own, so its days are written by CSS: over the first of each day's pages. */
const headsCss = (pages: Parameters<typeof dayHeads>[0]) =>
  dayHeads(pages)
    .map((p) => `.tlui-page-menu__item[data-pageid=${JSON.stringify(p.id)}] { --gk-day: "${shortDay(p.day)}"; --gk-day-room: 11px; }`)
    .join("\n");

/** GT-138: a rung's page has a long name, cut at the page list's width: the whole of it shows on hover. The list is tldraw's own. */
function useFullNames(editor: Editor) {
  useEffect(() => {
    if (!OWN_LADDER) return;
    const over = (e: MouseEvent) => {
      const row = (e.target as Element).closest?.<HTMLElement>(".tlui-page-menu__item[data-pageid]");
      const name = row && editor.getPage(row.dataset.pageid as TLPageId)?.name;
      if (name) row.querySelector<HTMLElement>(".tlui-page-menu__item__button")?.setAttribute("title", name);
    };
    document.addEventListener("mouseover", over);
    return () => document.removeEventListener("mouseover", over);
  }, [editor]);
}

/** Bottom-right: ‹ previous page, "2 / 4" (opens the page list: jump to,
    rename, reorder, delete, add a page; tldraw's own page menu, moved here
    from the top left), › next page (a new one on the last page).
    Keys: ←/→ previous/next while nothing is selected and nothing is being
    edited (→ never makes a page); PageUp/PageDown as the arrows. */
export function PageArrows() {
  const editor = useEditor();
  useFullNames(editor);
  const ref = useRef<HTMLDivElement>(null);
  useBesideWatermark(ref);
  const { index, count } = useValue(
    "page position",
    () => {
      const pages = editor.getPages();
      return { index: pages.findIndex((p) => p.id === editor.getCurrentPageId()), count: pages.length };
    },
    [editor],
  );

  const looking = useValue("only looking", () => editor.getIsReadonly(), [editor]);
  // GT-117: the day a new page would be for (null: this page has none), and the days the page list writes over its rows
  const day = useValue("day for a new page", () => (OWN_BOARD ? null : realDayOf(daysOfPages(editor), editor.getCurrentPageId())), [editor]);
  const heads = useValue("days in the page list", () => (OWN_BOARD ? "" : headsCss(daysOfPages(editor))), [editor]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target) || inMenu(e.target) || editor.getEditingShapeId()) return;
      const nothingSelected = !e.shiftKey && editor.getSelectedShapeIds().length === 0 && editor.isIn("select.idle");
      let handled = true;
      if (e.key === "PageDown") goNext(editor);
      else if (e.key === "PageUp") goPrevious(editor);
      else if (e.key === "ArrowRight" && nothingSelected) goNext(editor, false);
      else if (e.key === "ArrowLeft" && nothingSelected) goPrevious(editor);
      else handled = false;
      if (handled) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [editor]);

  const click = (fn: () => void) => () => {
    fn();
    editor.focus();
  };

  return (
    <div ref={ref} className="gauntlet-pages" aria-label="Pages" role="group">
      {/* The one save status (src/backup/SaveStatus.tsx): here, so it covers
          nothing more of the page's edge. */}
      <SaveStatus />
      {/* GT-43: the page's day; a click changes it. A game board's day is its game's, in the strip on top (GT-60); a ladder board has none (GT-137). */}
      {!OWN_BOARD && <DayButton />}
      <button
        type="button"
        aria-label="Previous page"
        title="Previous page (← or PageUp)"
        disabled={index <= 0}
        onPointerDown={keepFocus}
        onClick={click(() => goPrevious(editor))}
      >
        ‹
      </button>
      <span className="gauntlet-pages__where" data-testid="page-position">
        {index + 1} / {count}
        {/* tldraw's page menu; its button is laid invisibly over the
            position, so a click on "2 / 4" opens the page list. */}
        <DefaultPageMenu />
      </span>
      <button
        type="button"
        aria-label="Next page"
        disabled={looking && index + 1 >= count}
        title={index + 1 < count ? "Next page (→ or PageDown)" : "Next page: makes a new one (PageDown)"}
        onPointerDown={keepFocus}
        onClick={click(() => goNext(editor))}
      >
        ›
      </button>
      {/* GT-117: a second page for this page's day, in so many words. An empty page: "+ Empty page" in the page list. */}
      {day && (
        <button type="button" className="gauntlet-pages__add" data-testid="add-day-page" title={`Make one more page for ${shortDayNoYear(day)}. It stays on that day, whatever you put on it.`} onPointerDown={keepFocus} onClick={click(() => addPageForDay(editor, day))}>
          + Page for {shortDayNoYear(day)}
        </button>
      )}
      {heads && <style>{heads}</style>}
      {/* GT-73: on a game's board, a button that says it (the whiteboard's own days have their pages). GT-130: it offers names. */}
      {CURRENT_GAME && (
        <>
          <AddPageList go={(id) => go(editor, id)} addBlank={() => addPage(editor)} keepFocus={keepFocus} />
          <RenameToMenu go={(id) => go(editor, id)} />
        </>
      )}
      {OWN_LADDER && !looking && (
        <button type="button" className="gauntlet-pages__add" data-testid="add-page" title="Make a new page on this ladder's board" onPointerDown={keepFocus} onClick={click(() => addPage(editor))}>
          + Add a page
        </button>
      )}
    </div>
  );
}
