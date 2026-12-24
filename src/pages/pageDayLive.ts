import { computed, type Computed, type Editor, type TLPage, type TLPageId, type TLShape } from "tldraw";

import { DAY_WIDGET_TYPES, isIsoDay, localDay, PICTURE_DAY_TYPES, pickDay, startDay, widgetDays, type DayedPage, type DayFrom } from "./pageDay";

// GT-43 on the whiteboard: each page's day (pageDay.ts says the order), new
// pages remember the day they were made, and "Change day" sets it by hand.
// GT-45: "Fix days" in Saved boards (another tab) sets days by hand too: it
// leaves them in DAY_WISHES, and the whiteboard takes them in here.

/** What this browser remembers of each page's copy (src/library/format.ts LIBRARY_NOTE). */
const LIBRARY_NOTE = "gauntlet:library";
/** Days set by hand in Saved boards, by page id, waiting for the whiteboard. */
export const DAY_WISHES = "gauntlet:library:days";

/** The day the page's copy was last saved, or today. */
export function savedDay(pageId: string, now: Date): string {
  try {
    const note = JSON.parse(localStorage.getItem(LIBRARY_NOTE) ?? "null") as { pages?: Record<string, { savedAt?: string }> } | null;
    const at = note?.pages?.[pageId]?.savedAt;
    if (at && !Number.isNaN(Date.parse(at))) return localDay(new Date(at));
  } catch {
    // Unreadable note: today.
  }
  return localDay(now);
}

/** A page's day and where it came from, from its records as they are now. `saved`: the day it is being saved. */
export function pageDayOf(editor: Editor, pageId: TLPageId, saved?: string): { day: string; from: DayFrom } | null {
  const page = editor.getPage(pageId);
  if (!page) return null;
  const now = new Date();
  const shapes = [...editor.getPageShapeIds(pageId)].map((id) => editor.getShape(id)).filter((s) => !!s);
  return pickDay({
    hand: page.meta?.day,
    widgets: widgetDays(shapes),
    made: page.meta?.made,
    name: page.name,
    saved: saved ?? savedDay(pageId, now),
    today: localDay(now),
  });
}

const everyDay = new WeakMap<Editor, Computed<DayedPage[]>>();
/**
 * GT-117: every page's day, in the list's order, as they are now. It is read while things are dragged, so it looks only
 * at the widgets and pictures that can have a day, never at every shape of every page.
 */
export function daysOfPages(editor: Editor): DayedPage[] {
  let days = everyDay.get(editor);
  if (!days) {
    const ids = [...DAY_WIDGET_TYPES, ...PICTURE_DAY_TYPES].map((type) => editor.store.query.ids("shape", () => ({ type: { eq: type as TLShape["type"] } }), `day widgets ${type}`));
    days = computed("days of pages", () => {
      const on = new Map<string, TLShape[]>();
      for (const id of ids.flatMap((q) => [...q.get()])) {
        const shape = editor.getShape(id);
        const page = shape && editor.getAncestorPageId(shape);
        if (page) on.set(page, [...(on.get(page) ?? []), shape]);
      }
      const now = new Date();
      return editor.getPages().map((p) => ({
        id: p.id,
        ...pickDay({
          hand: p.meta?.day,
          widgets: widgetDays(on.get(p.id) ?? []),
          made: p.meta?.made,
          name: p.name,
          // read from the browser's storage only for a page that needs it
          get saved() {
            return savedDay(p.id, now);
          },
          today: localDay(now),
        }),
      }));
    });
    everyDay.set(editor, days);
  }
  return days.get();
}

/** GT-117: "+ Empty page" in the pages list: a page with no day of its own, so today, whatever page it comes after.
    Part of the undo step that made it. */
export function madeToday(editor: Editor, pageId: TLPageId): void {
  const page = editor.getPage(pageId);
  const today = localDay(new Date());
  if (page && page.meta?.made !== today) editor.updatePage({ id: pageId, meta: { ...page.meta, made: today } });
}

/** Sets a page's day by hand (one undo step). */
export function setHandDay(editor: Editor, pageId: TLPageId, day: string): void {
  const page = editor.getPage(pageId);
  if (!page || !isIsoDay(day) || page.meta?.day === day) return;
  editor.markHistoryStoppingPoint("change day");
  editor.updatePage({ id: pageId, meta: { ...page.meta, day } });
}

/**
 * New pages remember the day they were made (meta `made`), from now on, or
 * the day of the page before them (GT-56, pageBeforeDay).
 * Only pages made here (not ones another tab sent, not ones loaded): a page
 * put back from Saved boards brings its own meta (putBack.ts).
 */
export function keepMadeDays(editor: Editor): () => void {
  return editor.sideEffects.registerBeforeCreateHandler("page", (page: TLPage, source) => {
    if (source !== "user" || (page.meta && "made" in page.meta)) return page;
    return { ...page, meta: { ...page.meta, made: startDay(pageBeforeDay(editor, page), localDay(new Date())) } };
  });
}

/** GT-56: the day of the page right before `page` (by order) and where it came from; null when there is none. */
export function pageBeforeDay(editor: Editor, page: Pick<TLPage, "index">): { day: string; from: DayFrom } | null {
  let before: TLPage | undefined;
  for (const p of editor.getPages()) if (p.index < page.index && (!before || p.index > before.index)) before = p;
  if (!before) return null;
  return pageDayOf(editor, before.id);
}

function readWishes(): Record<string, string> {
  try {
    const v = JSON.parse(localStorage.getItem(DAY_WISHES) ?? "{}") as unknown;
    return v && typeof v === "object" ? (v as Record<string, string>) : {};
  } catch {
    return {};
  }
}

/** Takes in the days set in Saved boards for pages still on the whiteboard (not an undo step); the rest are dropped. */
export function takeDayWishes(editor: Editor): void {
  const wishes = readWishes();
  const ids = Object.keys(wishes);
  if (!ids.length) return;
  editor.run(
    () => {
      for (const id of ids) {
        const page = editor.getPage(id as TLPageId);
        if (page && isIsoDay(wishes[id]) && page.meta?.day !== wishes[id]) editor.updatePage({ id: page.id, meta: { ...page.meta, day: wishes[id] } });
      }
    },
    { history: "ignore" },
  );
  // A page that is not here any more keeps its day in its copy, which "Fix days" wrote too.
  try {
    const now = readWishes();
    for (const id of ids) if (now[id] === wishes[id]) delete now[id];
    if (Object.keys(now).length) localStorage.setItem(DAY_WISHES, JSON.stringify(now));
    else localStorage.removeItem(DAY_WISHES);
  } catch {
    // Taken in all the same; tried again next time.
  }
}

/** Takes in the waiting days now and whenever Saved boards leaves new ones. */
export function keepDayWishes(editor: Editor): () => void {
  takeDayWishes(editor);
  const on = (e: StorageEvent) => {
    if (e.key === DAY_WISHES) takeDayWishes(editor);
  };
  window.addEventListener("storage", on);
  return () => window.removeEventListener("storage", on);
}
