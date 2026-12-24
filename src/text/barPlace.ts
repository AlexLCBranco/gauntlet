// GT-102: where the small text bar goes: outside the whole text box, never on its words. Pure; screen pixels, from
// the whiteboard's top-left corner.

export type Rect = { x: number; y: number; w: number; h: number };

/** Between the box and the bar: past the box's resize zone (8 px, src/pages/edges.ts), so the bar does not dim there. */
export const BAR_GAP = 12;
const MARGIN = 8;

const hit = (a: Rect, b: Rect) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

/**
 * The bar's top-left corner: above the box, else below it, else beside it. `covered`: what else floats there (the
 * tools on top). Null when the box is out of view. A box that fills the view leaves no free spot: the bar then goes
 * to the view's top or bottom edge, the one farther from the picked words (`pickedY`).
 */
export function placeBar(box: Rect, bar: { w: number; h: number }, view: { w: number; h: number }, covered: readonly Rect[], pickedY: number): { x: number; y: number } | null {
  if (!hit(box, { x: 0, y: 0, ...view })) return null;
  const left = Math.max(box.x, 0);
  const right = Math.min(box.x + box.w, view.w);
  const x = clamp((left + right - bar.w) / 2, MARGIN, view.w - bar.w - MARGIN);
  const y = clamp(box.y, MARGIN, view.h - bar.h - MARGIN);
  const spots = [
    { x, y: box.y - BAR_GAP - bar.h },
    { x, y: box.y + box.h + BAR_GAP },
    { x: box.x + box.w + BAR_GAP, y },
    { x: box.x - BAR_GAP - bar.w, y },
  ].filter((s) => s.x >= MARGIN && s.y >= MARGIN && s.x + bar.w <= view.w - MARGIN && s.y + bar.h <= view.h - MARGIN);
  const spot = spots.find((s) => !covered.some((c) => hit({ ...s, ...bar }, c))) ?? spots[0] ?? { x, y: pickedY > view.h / 2 ? MARGIN : view.h - bar.h - MARGIN };
  return { x: Math.round(spot.x), y: Math.round(spot.y) };
}
