import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { SaveStatus } from "../backup/SaveStatus";
import { DefaultPageMenu, PageRecordType, useEditor, useValue, type Editor, type TLPageId } from "tldraw";

import { showPageStart } from "./keepFilled";
import { DayButton } from "./DayButton";
import { SPORT_NAMES } from "./daySports";
import { useSportsOn } from "./daySportsLive";
import { extrasButton, goToExtras, goToPage, goToSport } from "./extrasPage";
import { isOwnName, listRows, type ListRow } from "./dayOrder";
import { realDayOf, shortDayNoYear } from "./pageDay";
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
 * it, so what is put on the page never changes it. Made last; its place in its day comes by itself (movePages.ts), in
 * the same undo step.
 */
export function addPageForDay(editor: Editor, day: string) {
  const id = PageRecordType.createId();
  editor.markHistoryStoppingPoint("new page for a day");
  editor.createPage({ id, name: freshName(editor), meta: { day } });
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

/** The page list's rows as they are now (GT-139). */
function rowsNow(editor: Editor): ListRow[] {
  return listRows(daysOfPages(editor).map((p) => ({ ...p, name: editor.getPage(p.id as TLPageId)?.name ?? "" })));
}

/**
 * GT-117, GT-139: the page list is tldraw's own, so what it says is written by CSS: the day over the first of its pages,
 * and "Page 2" (the place in the day) in place of the name in the data. The same names in "Move to page" of the
 * right-click menu. `open`: the row whose own menu is open; it has no "Move up" on a day's first page and no
 * "Move down" on its last.
 */
function listCss(rows: readonly ListRow[], open: number | null): string {
  const called = (at: string, label: string) => `${at} .tlui-button__label { font-size: 0; --gk-page: "${label}"; }`;
  const css = rows.flatMap(({ id, head, label, full, of }) => {
    const row = `.tlui-page-menu__item[data-pageid=${JSON.stringify(id)}]`;
    return [
      of > 1 && `${row} { --gk-in-day: 12px; }`,
      head && `${row} { --gk-day: "${head}"; --gk-day-room: 11px; }`,
      label && called(`${row} .tlui-page-menu__item__button`, label),
      full && called(`[data-testid=${JSON.stringify(`context-menu.${id}`)}]`, full),
    ].filter((line) => typeof line === "string");
  });
  const own = open === null ? undefined : rows[open];
  if (own?.n === 1) css.push('[data-testid="page-menu.move-up"] { display: none; }');
  if (own && own.n === own.of) css.push('[data-testid="page-menu.move-down"] { display: none; }');
  css.push(`.tlui-page-menu__wrapper { --gk-drag-hint: ${rows.some((r) => r.of > 1) ? '"Drag a page to change its place in its day"' : "none"}; }`);
  return css.join("\n");
}

/** GT-139: the box to rename a page starts with what the list calls it ("Page 2"), not with the name in the data. */
function useListNameInBox(editor: Editor) {
  useEffect(() => {
    if (OWN_BOARD) return;
    const on = (e: FocusEvent) => {
      const box = e.target;
      if (!(box instanceof HTMLInputElement) || !box.classList.contains("tlui-page-menu__item__input")) return;
      const id = box.closest<HTMLElement>("[data-pageid]")?.dataset.pageid;
      const name = editor.getPage(id as TLPageId)?.name;
      const row = rowsNow(editor).find((r) => r.id === id);
      if (!row || name === undefined || !isOwnName(name)) return;
      // tldraw draws the box once more when it gets the focus
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (box.value !== name) return; // typed in already
          box.value = `Page ${row.n}`;
          box.select();
        }),
      );
    };
    document.addEventListener("focusin", on);
    return () => document.removeEventListener("focusin", on);
  }, [editor]);
}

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
  useListNameInBox(editor);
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
  // GT-117: the day a new page would be for (null: this page has none), and what the page list writes on its rows
  const day = useValue("day for a new page", () => (OWN_BOARD ? null : realDayOf(daysOfPages(editor), editor.getCurrentPageId())), [editor]);
  // GT-153: "Extras" on a day's page, "Back to the day" on its Extras and (GT-162) its sport boards
  const extras = useValue("extras of the day", () => (OWN_BOARD ? null : extrasButton(editor)), [editor]);
  const [what, where] = extras ? [extras.slice(0, extras.indexOf(":")), extras.slice(extras.indexOf(":") + 1)] : [];
  // GT-162: a day's board has one button for each sport that plays that day
  const sports = useSportsOn(what === "extras" ? where! : null);
  const rows = useValue(
    "rows of the page list",
    () => {
      if (OWN_BOARD) return "";
      const open = editor.menus.getOpenMenus().map((m) => /^page item submenu (\d+)/.exec(m)?.[1]).find((n) => n !== undefined);
      return listCss(rowsNow(editor), open === undefined ? null : Number(open));
    },
    [editor],
  );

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
      {/* GT-166: ‹ 2 / 4 › stays together when the controls take a second line */}
      <span className="gauntlet-pages__step">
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
      </span>
      {/* GT-117: a second page for this page's day, in so many words. An empty page: "+ Empty page" in the page list. */}
      {day && (
        <button type="button" className="gauntlet-pages__add" data-testid="add-day-page" title={`Make one more page for ${shortDayNoYear(day)}. It stays on that day, whatever you put on it.`} onPointerDown={keepFocus} onClick={click(() => addPageForDay(editor, day))}>
          + Page for {shortDayNoYear(day)}
        </button>
      )}
      {sports.map((sport) => (
        <button key={sport} type="button" className="gauntlet-pages__add" data-testid={`day-sport-${sport}`} title={`The ${SPORT_NAMES[sport]} board of ${shortDayNoYear(where!)}: its games on top, and room to write. The first click makes it.`} onPointerDown={keepFocus} onClick={click(() => goToSport(editor, where!, sport))}>
          {SPORT_NAMES[sport]}
        </button>
      ))}
      {what === "extras" && (
        <button type="button" className="gauntlet-pages__add" data-testid="day-extras" title={`One more page for ${shortDayNoYear(where!)}: its standings before the games, and room to write. The first click makes it.`} onPointerDown={keepFocus} onClick={click(() => goToExtras(editor, where!))}>
          Extras
        </button>
      )}
      {what === "back" && (
        <button type="button" className="gauntlet-pages__add" data-testid="back-to-day" title="Go to the board of this day" onPointerDown={keepFocus} onClick={click(() => goToPage(editor, where!))}>
          Back to the day
        </button>
      )}
      {rows && <style>{rows}</style>}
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
