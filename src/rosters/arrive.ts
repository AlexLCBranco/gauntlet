import { createShapeId, type Editor, type TLPageId, type TLShapeId } from "tldraw";

import { fitWidget } from "../bets/fitWidget";
import { windowSize } from "../pages/arrive";
import { freeSpot } from "../pages/freeSpot";
import { pageBox, sizePage } from "../pages/keepFilled";
import { SHEET } from "../pages/sheet";
import { autoSize, guessSize, keepWidth, NEW_W, scaleIn } from "./rosterSize";
import { ROSTERS_TYPE, type RostersShape } from "./RostersShape";

// GT-143: a new Rosters widget stands under the "☰" button at the page's left, 555 wide, and is as tall as its lines.
// Its meta says who sets its size:
// - `auto`, the most it may measure when it arrives: as wide as that, as tall as its lines. After that its width stays
//   and only the number of lines changes its height (GT-149; a status never does: rosters.css keeps its room);
// - `auto: false`: the owner sized it, so its box stays and its content is scaled to fit in it;
// - no `auto`: one from before, as tall as its lines at the scale it has (../bets/fitWidget.ts). `fixed`: it has GT-149's
//   fixed widths; the first time one from before gets them it is scaled to the width it had.
// `arriving` is on until its first lines are drawn: only then is its height known, and that it covers nothing.

/** Room between the "☰" button and the widget, and between the widget and the window's bottom. */
const GAP = 6;
/** The usual list: what a new one takes, until its players are here. */
const USUAL = 18;

/** Where the "☰" button's row ends: its left edge, and right under it (chrome.css; the numbers: before it is drawn). */
function corner(editor: Editor): { x: number; y: number } {
  const page = pageBox.get() ?? SHEET;
  const screen = editor.getViewportScreenBounds();
  const menu = document.querySelector(".tlui-menu-zone")?.getBoundingClientRect();
  return menu?.height ? { x: page.x + menu.left - screen.x, y: page.y + menu.bottom - screen.y + GAP } : { x: page.x + 8, y: page.y + 50 + GAP };
}
/** From under the "☰" button to the window's bottom. */
const roomBelow = (editor: Editor) => Math.max(100, windowSize(editor).h - corner(editor).y - GAP);

/** The first free place for something of this size on a page: under the "☰" button, else to the right, else further down. */
function spot(editor: Editor, page: TLPageId, size: { w: number; h: number }, self?: TLShapeId) {
  const taken = [...editor.getPageShapeIds(page)].flatMap((id) => (id !== self && editor.getShape(id)!.parentId === page ? (editor.getShapePageBounds(id) ?? []) : []));
  const v = windowSize(editor);
  const all = { x: 0, y: 0, w: Math.max(v.w, ...taken.map((b) => b.maxX)), h: Math.max(v.h, ...taken.map((b) => b.maxY)) };
  return { at: freeSpot(size, corner(editor), taken, all), taken };
}

/** Makes a new one on `page`. The caller makes it an undo step, or not. */
export function newRosters(editor: Editor, page: TLPageId, props: Pick<RostersShape["props"], "game" | "day"> & Partial<RostersShape["props"]>): TLShapeId {
  const id = createShapeId();
  const auto = { w: NEW_W, h: roomBelow(editor) };
  const { w, h } = autoSize(guessSize(USUAL, USUAL), auto);
  editor.createShape<RostersShape>({ id, type: ROSTERS_TYPE, parentId: page, ...spot(editor, page, { w, h }).at, props: { ...props, w, h }, meta: { auto, arriving: true } });
  return id;
}

/** Brings one that was just put on the page on screen, when it is not there. */
export function showRosters(editor: Editor, id: TLShapeId) {
  // under everything else: the page grows first
  sizePage(editor);
  const b = editor.getShapePageBounds(id);
  if (!b) return;
  const [v, c, page] = [editor.getViewportPageBounds(), corner(editor), pageBox.get() ?? SHEET];
  if (v.contains(b)) return;
  editor.setCamera({ x: -Math.max(page.x, b.x - c.x), y: -Math.max(page.y, b.y - c.y), z: editor.getZoomLevel() });
}

/** The size of what is drawn in `el`, without the room it is given when its box is bigger. */
function naturalSize(el: HTMLElement) {
  const { minWidth, minHeight } = el.style;
  el.style.minWidth = el.style.minHeight = "";
  const size = { w: el.offsetWidth, h: el.offsetHeight };
  Object.assign(el.style, { minWidth, minHeight });
  return size;
}

/** Keeps the size right for what is drawn in `el`; never an undo step. `players`: it is the rosters, not a message. */
export function fitRosters(editor: Editor, id: TLShapeId, el: HTMLElement, players: boolean) {
  const cur = editor.getShape<RostersShape>(id);
  if (!cur || !el.offsetWidth) return;
  const { auto, arriving, fixed } = cur.meta as { auto?: { w: number; h: number } | false; arriving?: boolean; fixed?: boolean };
  const p = cur.props;
  // GT-149: its players can't be had for a moment: the size stays
  if (!players && !arriving && p.scale > 0) return;
  const natural = naturalSize(el);
  const update = (part: Partial<Pick<RostersShape, "x" | "y" | "meta">> & { props?: Partial<RostersShape["props"]> }) =>
    editor.run(() => editor.updateShape<RostersShape>({ id: cur.id, type: ROSTERS_TYPE, ...part }), { history: "ignore" });
  if (auto === undefined) {
    if (p.scale > 0 && !fixed) update({ props: { scale: p.w / natural.w }, meta: { fixed: true } });
    return fitWidget(editor, cur.id, { offsetWidth: natural.w, offsetHeight: natural.h }, { scale: 1, meta: { fixed: true }, long: true });
  }
  if (!auto) {
    const scale = scaleIn(natural, p);
    if (Math.abs(scale - p.scale) > 0.0005) update({ props: { scale } });
    return;
  }
  const next = arriving ? autoSize(natural, auto) : keepWidth(natural, p.w);
  if (Math.abs(next.w - p.w) >= 0.5 || Math.abs(next.h - p.h) >= 0.5 || Math.abs(next.scale - p.scale) > 0.0005) {
    update({ props: next });
    // longer than the room under it: the page grows, so it is not pushed up over something else (keepInside.ts)
    const [b, page] = [editor.getShapePageBounds(id), pageBox.get() ?? SHEET];
    if (b && b.maxY > page.y + page.h) sizePage(editor);
  }
  const page = editor.getAncestorPageId(cur);
  if (!arriving || !players || !page) return;
  // its real height is known now: does it cover something?
  const [b, { at, taken }] = [editor.getShapePageBounds(id)!, spot(editor, page, next, id)];
  const covers = cur.parentId === page && taken.some((t) => t.collides(b));
  update({ meta: { arriving: false }, ...(covers ? at : {}) });
  showRosters(editor, id);
}

/** "Fit to content": as tall as its lines again, at the width it has. One undo step. */
export function fitToContent(editor: Editor, shape: RostersShape) {
  editor.markHistoryStoppingPoint("fit rosters to content");
  editor.updateShape<RostersShape>({ id: shape.id, type: ROSTERS_TYPE, meta: { auto: { w: shape.props.w, h: roomBelow(editor) } } });
}
