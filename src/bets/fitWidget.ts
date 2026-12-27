import type { Editor, TLShapePartial } from "tldraw";

import { fitBoard } from "../boards/fit";
import { columnPlace, followColumn } from "../games/column";
import { arrivalRoom, arriveDeltaNow } from "../pages/arrive";
import { pageBox } from "../pages/keepFilled";
import { SHEET } from "../pages/sheet";
import type { AngleShape } from "../angle/AngleShape";
import type { BetsShape } from "./BetsShape";
import type { InjuriesShape } from "../injuries/InjuriesShape";
import type { LinesShape } from "../lines/LinesShape";
import type { PlaysShape } from "../plays/PlaysShape";
import type { RostersShape } from "../rosters/RostersShape";
import type { RotationsShape } from "../rotations/RotationsShape";
import type { LadderShape } from "./LadderShape";
import type { PlannedShape } from "./PlannedShape";

type Fitted = BetsShape | LadderShape | PlannedShape | InjuriesShape | RostersShape | LinesShape | PlaysShape | AngleShape | RotationsShape;

/** GT-115: how a new Bets widget starts: a little smaller than bettracker draws it, and marked `small` for good (its
    narrow columns and cards: bets.css). One from before has no mark: it keeps its width. */
export const NEW_BETS = { scale: 0.85, meta: { small: true } } as const;

/** Keeps a Bets, Ladder, Planned, Injuries, Rosters, Lines, Play check, Angle or Rotations widget's box the size of what is drawn (`el`), never an undo step.
    `start`: the most a new one is scaled, and what it is marked with. */
export function fitWidget(editor: Editor, id: Fitted["id"], el: HTMLElement, start?: { readonly scale: number; readonly meta: object }) {
  const cur = editor.getShape<Fitted>(id);
  if (!cur || el.offsetWidth === 0) return;
  const p = cur.props;
  const page = pageBox.get() ?? SHEET;
  const natural = { w: el.offsetWidth, h: el.offsetHeight };
  const update = (part: object) => editor.run(() => editor.updateShape({ id, type: cur.type, ...part } as TLShapePartial), { history: "ignore" });
  const resized = (part: object, h: number) =>
    editor.run(
      () => {
        update(part);
        followColumn(editor, id, p.h, h);
      },
      { history: "ignore" },
    );
  if (!(p.scale > 0)) {
    // First sizing: bettracker's own size, or smaller when it would not fit in the window; it grows from where it was
    // put, kept inside the window.
    const room = arrivalRoom(editor);
    const most = start?.scale ?? 1;
    const next = fitBoard(natural, 0, page, { w: Math.min(room.w, natural.w * most), h: Math.min(room.h, natural.h * most) });
    const marked = start && { meta: { ...cur.meta, ...start.meta } };
    // GT-91: in a halftime page's column its top left corner stays where it was put
    // (GT-132: and the rosters a game board starts with)
    if (columnPlace(cur) !== null || cur.meta.corner === true) return resized({ props: next, ...marked }, next.h);
    const at = { x: cur.x + (p.w - next.w) / 2, y: cur.y + (p.h - next.h) / 2 };
    const d = arriveDeltaNow(editor, { ...at, w: next.w, h: next.h });
    update({ x: at.x + d.x, y: at.y + d.y, props: next, ...marked });
    return;
  }
  const f = fitBoard(natural, p.scale, page);
  if (Math.abs(f.w - p.w) < 0.5 && Math.abs(f.h - p.h) < 0.5 && f.scale === p.scale) return;
  resized({ props: f }, f.h);
}
