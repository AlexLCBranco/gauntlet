import type { Editor, TLShapePartial } from "tldraw";

import { fitBoard } from "../boards/fit";
import { columnPlace, followColumn } from "../games/column";
import { arrivalRoom, arriveDeltaNow } from "../pages/arrive";
import { pageBox } from "../pages/keepFilled";
import { SHEET } from "../pages/sheet";
import type { BetsShape } from "./BetsShape";
import type { InjuriesShape } from "../injuries/InjuriesShape";
import type { LinesShape } from "../lines/LinesShape";
import type { PlaysShape } from "../plays/PlaysShape";
import type { RostersShape } from "../rosters/RostersShape";
import type { LadderShape } from "./LadderShape";
import type { PlannedShape } from "./PlannedShape";

type Fitted = BetsShape | LadderShape | PlannedShape | InjuriesShape | RostersShape | LinesShape | PlaysShape;

/** Keeps a Bets, Ladder, Planned, Injuries, Rosters, Lines or Play check widget's box the size of what is drawn (`el`), never an undo step. */
export function fitWidget(editor: Editor, id: Fitted["id"], el: HTMLElement) {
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
    const next = fitBoard(natural, 0, page, arrivalRoom(editor));
    // GT-91: in a halftime page's column its top left corner stays where it was put
    if (columnPlace(cur) !== null) return resized({ props: next }, next.h);
    const at = { x: cur.x + (p.w - next.w) / 2, y: cur.y + (p.h - next.h) / 2 };
    const d = arriveDeltaNow(editor, { ...at, w: next.w, h: next.h });
    update({ x: at.x + d.x, y: at.y + d.y, props: next });
    return;
  }
  const f = fitBoard(natural, p.scale, page);
  if (Math.abs(f.w - p.w) < 0.5 && Math.abs(f.h - p.h) < 0.5 && f.scale === p.scale) return;
  resized({ props: f }, f.h);
}
