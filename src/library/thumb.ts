// GT-44 (owner, 2026-12-11): a small picture of every saved board, so a day
// is spotted at a glance. Drawn here from the copy's own records, on a
// canvas, by this code alone: no tldraw export (that one draws only the page
// shown, and its widgets would load their sites and fonts), so making a
// picture never asks anything of the network, for any page, on the
// whiteboard or in Saved boards. It is a plain sketch: shapes, lines,
// texts, pictures, and a coloured tile for each widget (Slate, board, map…).
// `layout` is pure (tested in thumb.test.ts); `drawThumb` paints it.

import { b64Vecs } from "@tldraw/tlschema";

/** The picture's size in pixels. */
export const THUMB_W = 320;
export const THUMB_H = 200;

/** The picture's file beside its copy ("abc_1.json" → "abc_1.webp"), in the library folder. */
export const thumbName = (file: string): string => file.replace(/\.json$/i, "") + ".webp";
/** The copy a picture belongs to. */
export const thumbOf = (name: string): string | null => (/\.webp$/i.test(name) ? name.replace(/\.webp$/i, ".json") : null);

interface Rec {
  readonly id: string;
  readonly type: string;
  readonly parentId: string;
  readonly x: number;
  readonly y: number;
  readonly rotation?: number;
  readonly opacity?: number;
  readonly index?: string;
  readonly props?: Record<string, unknown>;
}

interface Pt {
  readonly x: number;
  readonly y: number;
}

/** One thing to paint, in page coordinates. */
export type Item =
  | { readonly kind: "box"; readonly at: Pt; readonly w: number; readonly h: number; readonly rot: number; readonly round: boolean; readonly color: string; readonly fill: boolean; readonly text: string }
  | { readonly kind: "text"; readonly at: Pt; readonly w: number; readonly size: number; readonly rot: number; readonly color: string; readonly text: string }
  | { readonly kind: "line"; readonly pts: readonly Pt[]; readonly color: string; readonly width: number }
  | { readonly kind: "picture"; readonly at: Pt; readonly w: number; readonly h: number; readonly rot: number; readonly assetId: string | null }
  | { readonly kind: "widget"; readonly at: Pt; readonly w: number; readonly h: number; readonly rot: number; readonly label: string; readonly tint: string };

// tldraw's colours, as its dark theme draws them.
const COLORS: Record<string, string> = {
  black: "#f2f2f2",
  grey: "#9398b0",
  "light-violet": "#e599f7",
  violet: "#ae3ec9",
  blue: "#4f72fc",
  "light-blue": "#4ba1f1",
  yellow: "#f1ac4b",
  orange: "#e16919",
  green: "#099268",
  "light-green": "#4cb05e",
  red: "#e03131",
  "light-red": "#f87777",
  white: "#ffffff",
};
const colorOf = (c: unknown): string => COLORS[String(c)] ?? (typeof c === "string" && /^#[0-9a-f]{3,8}$/i.test(c) ? c : COLORS.black);

const SIZES: Record<string, number> = { s: 18, m: 24, l: 36, xl: 44 };
const STROKES: Record<string, number> = { s: 2, m: 3.5, l: 5, xl: 10 };

const WIDGETS: Record<string, { label: string; tint: string }> = {
  "calendarkit-slate": { label: "Slate", tint: "#1f4d8f" },
  "sport-slate": { label: "Slate", tint: "#1d6b48" },
  "tennis-slate": { label: "Tennis", tint: "#4d6b1d" },
  "bets-day": { label: "Bets", tint: "#7a4a12" },
  "bets-ladder": { label: "Ladder", tint: "#7a4a12" },
  "ladder-part": { label: "Ladder", tint: "#7a4a12" },
  "bets-planned": { label: "Planned", tint: "#7a4a12" },
  injuries: { label: "Injuries", tint: "#7a2430" },
  rosters: { label: "Rosters", tint: "#24507a" },
  lines: { label: "Lines", tint: "#3f5a24" },
  "play-check": { label: "Play check", tint: "#1f5c5a" },
  angle: { label: "Angle", tint: "#5c3a1f" },
  "boardkit-board": { label: "Board", tint: "#3d3d70" },
  "boardkit-card": { label: "", tint: "#4a4a58" },
  "boardkit-free-card": { label: "Card", tint: "#4a4a58" },
  "linkkit-map": { label: "Map", tint: "#5a2f6e" },
  "player-stats": { label: "Stats", tint: "#2c5a63" },
  rotations: { label: "Rotations", tint: "#8a4a1a" },
  standings: { label: "Standings", tint: "#1f4d8f" },
  "web-embed": { label: "Web page", tint: "#3a3a44" },
};

const num = (v: unknown, or = 0): number => (typeof v === "number" && Number.isFinite(v) ? v : or);

/** The plain words of a tldraw rich text. */
export function plainText(rich: unknown): string {
  const out: string[] = [];
  const walk = (n: unknown) => {
    if (!n || typeof n !== "object") return;
    const node = n as { type?: string; text?: unknown; content?: unknown };
    if (typeof node.text === "string") out.push(node.text);
    if (Array.isArray(node.content)) {
      node.content.forEach(walk);
      if (node.type === "paragraph") out.push("\n");
    }
  };
  walk(rich);
  return out.join("").replace(/\n+$/, "");
}

const turn = (p: Pt, r: number): Pt => (r ? { x: p.x * Math.cos(r) - p.y * Math.sin(r), y: p.x * Math.sin(r) + p.y * Math.cos(r) } : p);

/** Every shape's place on the page: its corner and turn, through its parents (frames, groups, cards). */
function placer(recs: readonly Rec[]) {
  const byId = new Map(recs.map((r) => [r.id, r]));
  const done = new Map<string, { at: Pt; rot: number }>();
  const place = (r: Rec, depth = 0): { at: Pt; rot: number } => {
    const had = done.get(r.id);
    if (had) return had;
    const parent = byId.get(r.parentId);
    let p = { at: { x: num(r.x), y: num(r.y) }, rot: num(r.rotation) };
    if (parent && depth < 20) {
      const pp = place(parent, depth + 1);
      const o = turn(p.at, pp.rot);
      p = { at: { x: pp.at.x + o.x, y: pp.at.y + o.y }, rot: pp.rot + p.rot };
    }
    done.set(r.id, p);
    return p;
  };
  return place;
}

function drawPoints(props: Record<string, unknown>): Pt[][] {
  const segs = Array.isArray(props.segments) ? (props.segments as { path?: unknown; points?: unknown; dim?: unknown }[]) : [];
  const sx = num(props.scaleX, 1) * num(props.scale, 1);
  const sy = num(props.scaleY, 1) * num(props.scale, 1);
  const out: Pt[][] = [];
  for (const s of segs) {
    let pts: { x: number; y: number }[] = [];
    try {
      if (typeof s.path === "string") pts = b64Vecs.decodePoints(s.path, s.dim as never);
      else if (Array.isArray(s.points)) pts = s.points as Pt[];
    } catch {
      continue;
    }
    if (pts.length) out.push(pts.map((p) => ({ x: p.x * sx, y: p.y * sy })));
  }
  return out;
}

/** What to paint for a page's shapes, back to front. */
export function layout(shapes: readonly unknown[]): Item[] {
  const recs = (shapes as Rec[]).filter((s) => s && typeof s === "object" && typeof s.id === "string");
  const place = placer(recs);
  // Back to front: tldraw's order among siblings, parents before their children.
  const byId = new Map(recs.map((x) => [x.id, x]));
  const depthOf = (r: Rec): string[] => {
    const chain: string[] = [];
    let cur: Rec | undefined = r;
    for (let i = 0; cur && i < 20; i++) {
      chain.unshift(cur.index ?? "");
      cur = byId.get(cur.parentId);
    }
    return chain;
  };
  const order = recs.map((r) => ({ r, key: depthOf(r) }));
  order.sort((a, b) => {
    for (let i = 0; i < Math.min(a.key.length, b.key.length); i++) if (a.key[i] !== b.key[i]) return a.key[i] < b.key[i] ? -1 : 1;
    return a.key.length - b.key.length;
  });
  const items: Item[] = [];
  for (const { r } of order) {
    if (num(r.opacity, 1) <= 0) continue;
    const p = (r.props ?? {}) as Record<string, unknown>;
    const { at, rot } = place(r);
    const scale = num(p.scale, 1) || 1;
    const w = num(p.w) * scale;
    const h = num(p.h) * scale;
    const local = (q: Pt): Pt => {
      const o = turn(q, rot);
      return { x: at.x + o.x, y: at.y + o.y };
    };
    switch (r.type) {
      case "group":
        break;
      case "geo":
        items.push({ kind: "box", at, w, h: h + num(p.growY) * scale, rot, round: p.geo === "ellipse" || p.geo === "oval", color: colorOf(p.color), fill: p.fill !== "none" && p.fill !== undefined, text: plainText(p.richText) });
        break;
      case "frame":
        items.push({ kind: "box", at, w, h, rot, round: false, color: COLORS.grey, fill: false, text: typeof p.name === "string" ? p.name : "" });
        break;
      case "note":
        items.push({ kind: "box", at, w: 200 * scale, h: (200 + num(p.growY)) * scale, rot, round: false, color: colorOf(p.color), fill: true, text: plainText(p.richText) });
        break;
      case "text": {
        const text = plainText(p.richText);
        const size = (SIZES[String(p.size)] ?? 24) * scale;
        // A text that sizes itself keeps a tiny `w`: its width is guessed from its longest line.
        const guess = Math.max(...text.split("\n").map((l) => l.length)) * size * 0.55;
        if (text.trim()) items.push({ kind: "text", at, w: p.autoSize === false ? num(p.w, guess / scale) * scale : guess, size, rot, color: colorOf(p.color), text });
        break;
      }
      case "draw":
      case "highlight":
        for (const pts of drawPoints(p)) items.push({ kind: "line", pts: pts.map(local), color: colorOf(p.color), width: (STROKES[String(p.size)] ?? 3.5) * scale * (r.type === "highlight" ? 4 : 1) });
        break;
      case "arrow": {
        const s = p.start as Pt | undefined;
        const e = p.end as Pt | undefined;
        if (s && e) items.push({ kind: "line", pts: [local(s), local(e)], color: colorOf(p.color), width: (STROKES[String(p.size)] ?? 3.5) * scale });
        break;
      }
      case "line": {
        const pts = Object.values((p.points ?? {}) as Record<string, Pt & { index?: string }>).sort((a, b) => ((a.index ?? "") < (b.index ?? "") ? -1 : 1));
        if (pts.length > 1) items.push({ kind: "line", pts: pts.map((q) => local({ x: q.x * scale, y: q.y * scale })), color: colorOf(p.color), width: (STROKES[String(p.size)] ?? 3.5) * scale });
        break;
      }
      case "image":
      case "video":
        items.push({ kind: "picture", at, w, h, rot, assetId: typeof p.assetId === "string" ? p.assetId : null });
        break;
      default: {
        if (w <= 0 || h <= 0) break;
        const kind = WIDGETS[r.type] ?? { label: "", tint: "#3a3a44" };
        const label = r.type === "boardkit-free-card" || r.type === "boardkit-card" ? (typeof p.title === "string" ? p.title : kind.label) : kind.label;
        items.push({ kind: "widget", at, w, h, rot, label, tint: kind.tint });
      }
    }
  }
  return items;
}

/** The page area the items cover, or null for an empty page. */
export function bounds(items: readonly Item[]): { minX: number; minY: number; maxX: number; maxY: number } | null {
  let b: { minX: number; minY: number; maxX: number; maxY: number } | null = null;
  const add = (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    b = b ? { minX: Math.min(b.minX, x), minY: Math.min(b.minY, y), maxX: Math.max(b.maxX, x), maxY: Math.max(b.maxY, y) } : { minX: x, minY: y, maxX: x, maxY: y };
  };
  for (const it of items) {
    if (it.kind === "line") for (const q of it.pts) add(q.x, q.y);
    else {
      const w = it.w;
      const h = it.kind === "text" ? it.size * 1.3 * Math.max(1, it.text.split("\n").length) : it.h;
      for (const c of [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: 0, y: h }, { x: w, y: h }]) {
        const o = turn(c, it.rot);
        add(it.at.x + o.x, it.at.y + o.y);
      }
    }
  }
  return b;
}

/** The page's background in the picture (tldraw's dark page). */
const BACKGROUND = "#101011";

/**
 * Paints a page's picture (THUMB_W × THUMB_H, WebP). `pictures`: the
 * stored pictures, by asset id (missing ones are a grey box).
 */
export async function drawThumb(shapes: readonly unknown[], pictures: ReadonlyMap<string, Blob>): Promise<Blob> {
  const canvas = new OffscreenCanvas(THUMB_W, THUMB_H);
  const g = canvas.getContext("2d")!;
  g.fillStyle = BACKGROUND;
  g.fillRect(0, 0, THUMB_W, THUMB_H);
  const items = layout(shapes);
  const b = bounds(items);
  if (b) {
    const pad = 8;
    const k = Math.min((THUMB_W - 2 * pad) / Math.max(1, b.maxX - b.minX), (THUMB_H - 2 * pad) / Math.max(1, b.maxY - b.minY), 1);
    const ox = (THUMB_W - (b.maxX - b.minX) * k) / 2 - b.minX * k;
    const oy = (THUMB_H - (b.maxY - b.minY) * k) / 2 - b.minY * k;
    const images = new Map<string, ImageBitmap>();
    for (const it of items) {
      if (it.kind !== "picture" || !it.assetId || images.has(it.assetId)) continue;
      const blob = pictures.get(it.assetId);
      if (!blob) continue;
      try {
        images.set(it.assetId, await createImageBitmap(blob, { resizeWidth: Math.max(1, Math.min(THUMB_W, Math.round(it.w * k))), resizeQuality: "low" }));
      } catch {
        // Not a picture the browser can read: a grey box.
      }
    }
    g.setTransform(k, 0, 0, k, ox, oy);
    g.lineCap = "round";
    g.lineJoin = "round";
    for (const it of items) {
      g.save();
      if (it.kind === "line") {
        g.strokeStyle = it.color;
        g.lineWidth = Math.max(it.width, 1 / k);
        g.beginPath();
        it.pts.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)));
        g.stroke();
        g.restore();
        continue;
      }
      g.translate(it.at.x, it.at.y);
      g.rotate(it.rot);
      if (it.kind === "box") {
        g.strokeStyle = it.color;
        g.lineWidth = Math.max(3, 1.5 / k);
        g.beginPath();
        if (it.round) g.ellipse(it.w / 2, it.h / 2, Math.max(0, it.w / 2), Math.max(0, it.h / 2), 0, 0, Math.PI * 2);
        else g.rect(0, 0, it.w, it.h);
        if (it.fill) {
          g.globalAlpha = 0.35;
          g.fillStyle = it.color;
          g.fill();
          g.globalAlpha = 1;
        }
        g.stroke();
        if (it.text) writeText(g, it.text, it.w, Math.max(Math.min(24, it.h / 3), 7 / k), it.color, it.w / 2, it.h / 2, "center");
      } else if (it.kind === "text") {
        writeText(g, it.text, 0, Math.max(it.size, 7 / k), it.color, 0, it.size, "left");
      } else if (it.kind === "picture") {
        const img = it.assetId ? images.get(it.assetId) : undefined;
        if (img) g.drawImage(img, 0, 0, it.w, it.h);
        else {
          g.fillStyle = "#3a3a44";
          g.fillRect(0, 0, it.w, it.h);
        }
      } else {
        g.fillStyle = it.tint;
        g.fillRect(0, 0, it.w, it.h);
        g.strokeStyle = "#ffffff33";
        g.lineWidth = Math.max(2, 1 / k);
        g.strokeRect(0, 0, it.w, it.h);
        if (it.label) writeText(g, it.label, it.w, Math.min(it.h / 3, Math.max(14 / k, 20)), "#ffffffcc", it.w / 2, it.h / 2, "center");
      }
      g.restore();
    }
    for (const img of images.values()) img.close();
  }
  return canvas.convertToBlob({ type: "image/webp", quality: 0.8 });
}

function writeText(g: OffscreenCanvasRenderingContext2D, text: string, w: number, size: number, color: string, x: number, y: number, align: CanvasTextAlign) {
  g.fillStyle = color;
  g.font = `${Math.max(1, size)}px system-ui, sans-serif`;
  g.textAlign = align;
  g.textBaseline = align === "center" ? "middle" : "alphabetic";
  const lines = text.split("\n").slice(0, 12);
  const start = align === "center" ? y - ((lines.length - 1) * size * 1.25) / 2 : y;
  lines.forEach((line, i) => g.fillText(line, x, start + i * size * 1.25, w > 0 ? w : undefined));
}
