import type { Box } from "./sheet";

// Pure, no tldraw; tested in freeSpot.test.ts.

const GAP = 16;
const hit = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/**
 * Where something of `size` can stand on `page` without lying over anything of `taken`: at `start` when that is free,
 * else the highest free place (then the most left) beside or under one of them, never left of or above `start`. No room
 * on the page: under everything (the page grows).
 */
export function freeSpot(size: { w: number; h: number }, start: { x: number; y: number }, taken: readonly Box[], page: Box): { x: number; y: number } {
  const xs = [start.x, ...taken.map((t) => t.x + t.w + GAP)].filter((x) => x >= start.x && x + size.w <= page.x + page.w);
  const ys = [start.y, ...taken.map((t) => t.y + t.h + GAP)].filter((y) => y >= start.y && y + size.h <= page.y + page.h);
  const free = ys.flatMap((y) => xs.map((x) => ({ x, y }))).filter((p) => !taken.some((t) => hit({ ...p, ...size }, t)));
  free.sort((a, b) => a.y - b.y || a.x - b.x);
  return free[0] ?? { x: start.x, y: Math.max(start.y, ...taken.map((t) => t.y + t.h + GAP)) };
}
