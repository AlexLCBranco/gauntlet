import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useEditor, useValue } from "tldraw";

import { shortDay } from "../games/gameBoards";
import { STATUS } from "../injuries/injuries";
import { refreshInjuries, useInjuries } from "../injuries/injuriesData";
import { getKit, kitReady, subscribeKit } from "../slate/kit";
import { retrySlateData, useSlateData } from "../slate/SlateWidget";
import { slateDayOf } from "../slate/today";
import { useInExport } from "../whiteboard/exportStyles";
import { Pop } from "../widgets/Pop";
import { useRightClick, type MenuItem } from "../widgets/rightClick";
import { fitRosters, fitToContent } from "./arrive";
import { MARK_TIP, markItems, whyTip } from "./markItems";
import { setMark, useDayMarks } from "./marks";
import { useButtonPress } from "./press";
import { askRoster, useRoster } from "./rosterData";
import { setHidden, useHidden } from "./hidden";
import { missing, playerLinks } from "./links";
import { marksOf, sayMine } from "./mine";
import { PlayerMenu, WidgetMenu, WithoutMenu } from "./RosterMenus";
import { asOf, nextMark, nickname, rosterKey, seasonOf, STATUS_WORD, teamColor, teamLines, UNDER_MIN, underMin, type DayMarks, type Line } from "./rosters";
import { ROSTERS_TYPE, type RostersShape } from "./RostersShape";
import { CUT, DRAWN_W, NAME_W, nameThatFits, WITHOUT } from "./rosterSize";
import { undoMine } from "./undoMine";
import { usePassed } from "./usePassed";
import { WhyPop } from "./WhyPop";
import "./rosters.css";

// GT-81: the Rosters widget's content. Live until the game starts: the teams and the start are the schedule's, the
// players Hoop Rotations' (rosterData.ts), the statuses ESPN's as the Injuries widget has them, under the owner's own
// marks (marks.ts). From the start on it is drawn from the lines it kept and asks nothing.

export default function RostersWidget({ shape }: { shape: RostersShape }) {
  const editor = useEditor();
  const readonly = useValue("readonly", () => editor.getIsReadonly(), [editor]);
  const { tip, day, kept } = shape.props;
  const started = usePassed(tip) || (!tip && !!day && day < slateDayOf());
  if (readonly || (started && kept)) return <KeptRosters shape={shape} readonly={readonly} />;
  return <LiveRosters shape={shape} started={started} />;
}

function KeptRosters({ shape, readonly }: { shape: RostersShape; readonly: boolean }) {
  const { kept, day, tip } = shape.props;
  return <Rosters shape={shape} readonly={readonly} away={kept?.away} home={kept?.home} hidden={kept?.hidden} message={kept ? "" : "This roster was not loaded when the board was saved."} note={kept ? asOf(kept, { day, tip }, slateDayOf, shortDay) : ""} />;
}

function LiveRosters({ shape, started }: { shape: RostersShape; started: boolean }) {
  const editor = useEditor();
  const inExport = useInExport();
  const p = shape.props;
  const kit = useSyncExternalStore(subscribeKit, getKit);
  useEffect(() => void kitReady(), []);
  const schedule = useSlateData(kit);
  const game = useMemo(() => (schedule.status === "ready" ? (schedule.data.games.find((g) => g.gameId === p.game) ?? null) : undefined), [schedule, p.game]);

  // the game's day, start and teams, as the schedule has them now
  const away = game?.awayTeam.teamTricode || p.away;
  const home = game?.homeTeam.teamTricode || p.home;
  const day = game?.dateEt ?? p.day;
  const tip = game ? (game.startTimeUtc ? Date.parse(game.startTimeUtc) : 0) : p.tip;
  useEffect(() => {
    if (inExport || (away === p.away && home === p.home && day === p.day && tip === p.tip)) return;
    editor.run(() => editor.updateShape<RostersShape>({ id: shape.id, type: ROSTERS_TYPE, props: { away, home, day, tip } }), { history: "ignore" });
  }, [editor, shape.id, inExport, away, home, day, tip, p.away, p.home, p.day, p.tip]);

  const season = seasonOf(p.game);
  const [keyA, keyH] = [rosterKey(season, away), rosterKey(season, home)];
  const [a, h] = [useRoster(keyA), useRoster(keyH)];
  const hurt = useInjuries();
  const marks = useDayMarks(day);
  const [hiddenA, hiddenH] = [useHidden(away), useHidden(home)];
  const hidden = useMemo(() => [...hiddenA, ...hiddenH], [hiddenA, hiddenH]);
  const lines = useMemo(() => {
    if (!a.answer || !h.answer) return null;
    const list = hurt.answer?.players ?? [];
    return { away: teamLines(a.answer, list, marks), home: teamLines(h.answer, list, marks) };
  }, [a.answer, h.answer, hurt.answer, marks]);

  // What is drawn is kept with the widget (never an undo step), for when the game has started. A game first seen after
  // its start keeps the first whole answer; a start that is not read from the schedule yet keeps nothing.
  const fresh = a.status === "ready" && h.status === "ready" && hurt.status === "ready";
  const known = tip === p.tip && day === p.day && (tip > 0 || game !== undefined);
  useEffect(() => {
    if (!lines || !hurt.answer || inExport || !known || (started && !fresh)) return;
    const was = p.kept;
    const at = Date.now();
    const same = !!was && JSON.stringify([was.away, was.home, was.hidden]) === JSON.stringify([lines.away, lines.home, hidden]);
    // the same lines, seen again on a later day: only the day changes
    if (same && (!fresh || slateDayOf(was.at) === slateDayOf(at))) return;
    const kept = { at, late: started, ...lines, hidden };
    editor.run(() => editor.updateShape<RostersShape>({ id: shape.id, type: ROSTERS_TYPE, props: { kept } }), { history: "ignore" });
  }, [editor, shape.id, p.kept, lines, hidden, hurt.answer, fresh, known, started, inExport]);

  const down = a.status === "failed" || h.status === "failed";
  const waiting = !!a.waiting || !!h.waiting || !!hurt.waiting;
  const retry = () => {
    if (schedule.status === "failed" && kit) retrySlateData(kit);
    if (a.status === "failed") askRoster(keyA);
    if (h.status === "failed") askRoster(keyH);
    if (hurt.status === "failed") refreshInjuries();
  };

  let message = "";
  let failed = false;
  if (!lines) {
    if (!away || !home) {
      failed = schedule.status === "failed";
      message = failed ? "The list of games did not load." : game === null ? "This game is not in the NBA schedule now." : "Getting the rosters…";
    } else {
      failed = down;
      message = down ? "Hoop Rotations did not answer, so there is no roster yet." : "Getting the rosters…";
    }
  }
  let trouble = "";
  if (lines && down) trouble = "Hoop Rotations did not answer. This is its last roster.";
  else if (lines && hurt.status === "failed") trouble = hurt.answer ? "ESPN did not answer. Who is out is from its last list." : "ESPN did not answer, so nobody is marked Out yet.";
  return <Rosters shape={shape} teams={[away, home]} away={lines?.away} home={lines?.home} hidden={hidden} message={message} trouble={trouble} retry={failed || trouble ? retry : undefined} waiting={waiting} markDay={day} marks={marks} />;
}

function Rosters({
  shape,
  teams = [shape.props.away, shape.props.home],
  away,
  home,
  hidden = [],
  message,
  note = "",
  trouble = "",
  retry,
  waiting,
  markDay,
  marks = {},
  readonly,
}: {
  shape: RostersShape;
  teams?: readonly [string, string];
  away?: readonly Line[];
  home?: readonly Line[];
  /** GT-83: who is hidden, on either team. */
  hidden?: readonly number[];
  /** Said instead of the lines. */
  message: string;
  /** When a roster that has stopped is from. */
  note?: string;
  /** Said under the lines, when something did not answer. */
  trouble?: string;
  retry?: () => void;
  waiting?: boolean;
  /** The day a click on a status marks; none: neither the statuses nor who is hidden can be changed. */
  markDay?: string;
  /** The owner's marks of that day. */
  marks?: DayMarks;
  readonly?: boolean;
}) {
  const editor = useEditor();
  const inExport = useInExport();
  const content = useRef<HTMLDivElement>(null);
  const { scale, full } = shape.props;
  /** The menu that is open (GT-82), beside `button`. */
  const [menu, setMenu] = useState<{ kind: "player" | "why" | "without" | "widget"; side?: string; player?: number; button: HTMLElement } | null>(null);
  const close = () => setMenu(null);
  const drawn = !!away || (!!message && !message.endsWith("…"));

  // Keep the size right for what is drawn (arrive.ts).
  useLayoutEffect(() => {
    const el = content.current;
    if (!drawn || !el || inExport || readonly) return;
    const measure = () => fitRosters(editor, shape.id, el, !message);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [editor, shape.id, drawn, message, inExport, readonly]);
  // It is given the room of its box (below), so it does not say itself that its content became shorter.
  useLayoutEffect(() => {
    if (content.current && drawn && !inExport && !readonly) fitRosters(editor, shape.id, content.current, !message);
  });

  /** The teams whose hidden players are looked at now. */
  const [open, setOpen] = useState<readonly string[]>([]);
  const sideOf = (side: "away" | "home", team: string, all: readonly Line[]) => ({ side, team, all, lines: all.filter((l) => !hidden.includes(l.id)), off: all.filter((l) => hidden.includes(l.id)) });
  const sides = [sideOf("away", teams[0], away ?? []), sideOf("home", teams[1], home ?? [])];
  const resize = () => {
    editor.markHistoryStoppingPoint("roster size");
    editor.updateShape<RostersShape>({ id: shape.id, type: ROSTERS_TYPE, props: { full: !full } });
  };
  const underLeft = sides.reduce((n, s) => n + underMin(s.lines).length, 0);
  const hideUnder = () => sides.forEach((s) => setHidden(s.team, underMin(s.lines).map((l) => l.id), true));

  // GT-141: all that was set by hand here (Small / Full is only how it is shown)
  const mine = marksOf(marks, teams, [...(away ?? []), ...(home ?? [])]);
  const mineSaid = sayMine(mine, sides.reduce((n, s) => n + s.off.length, 0));
  const undoAll = () => markDay && undoMine(markDay, mine, sides.map((s) => ({ team: s.team, ids: s.off.map((l) => l.id) })));

  // GT-84: a player's own right-click menu, and the widget's
  useRightClick(shape.id, !inExport, {
    thing: (el) => {
      const row = el.closest<HTMLElement>("[data-player]");
      const s = sides.find((x) => x.side === row?.dataset.side);
      const l = s?.all.find((x) => String(x.id) === row!.dataset.player);
      if (!s || !l) return null;
      const items: MenuItem[] = playerLinks(l, s.team, s.lines).map((x) => ({ id: x.id, label: x.label, href: x.url }));
      if (markDay && s.off.includes(l)) items.push({ id: "show", label: "Show", tip: `Put ${l.name} back on the list`, apart: true, run: () => setHidden(s.team, [l.id], false) });
      else if (markDay) {
        items.push(...markItems(markDay, s.team, l, () => setMenu({ kind: "why", side: s.side, player: l.id, button: row!.querySelector<HTMLElement>(".gro-name")! })));
        items.push({ id: "hide", label: "Hide", tip: `Take ${l.name} off every ${nickname(s.team)} roster until you bring him back`, apart: true, run: () => setHidden(s.team, [l.id], true) });
      }
      return { title: l.full, items };
    },
    widget: () => {
      if (message) return [];
      const items: MenuItem[] = [{ id: "size", label: full ? "Small" : "Full", run: resize }];
      if (!readonly && !shape.meta.auto) items.push({ id: "fit", label: "Fit to content", tip: "As tall as its players again, at this width", run: () => fitToContent(editor, shape) });
      if (markDay && underLeft) items.push({ id: "hide-under", label: `Hide under ${UNDER_MIN} min`, run: hideUnder });
      const folded = sides.filter((s) => s.off.length && !open.includes(s.side));
      if (folded.length) items.push({ id: "show-hidden", label: "Show hidden", run: () => setOpen([...open, ...folded.map((s) => s.side)]) });
      return items;
    },
  });

  const handlers = useButtonPress(editor, (what, button) => {
    if (what === "size") return resize();
    if (what === "retry") return retry?.();
    if (what === "widget") return setMenu(menu?.button === button ? null : { kind: "widget", button });
    const at = button.closest<HTMLElement>("[data-player]");
    const s = sides.find((x) => x.side === (at ?? button).dataset.side);
    if (s && what === "without") return setMenu(menu?.button === button ? null : { kind: "without", side: s.side, button });
    if (s && what === "hidden") return setOpen(open.includes(s.side) ? open.filter((x) => x !== s.side) : [...open, s.side]);
    const line = s?.all.find((l) => String(l.id) === at?.dataset.player);
    if (!s || !line) return;
    if (what === "menu") return setMenu(menu?.button === button ? null : { kind: "player", side: s.side, player: line.id, button });
    if (!markDay) return;
    if (what === "show") setHidden(s.team, [line.id], false);
    if (what === "mark") setMark(markDay, s.team, line, nextMark(line.status));
    if (what === "unmark") setMark(markDay, s.team, line, null);
  });

  const menuSide = menu && sides.find((s) => s.side === menu.side);
  const menuLine = menuSide?.all.find((l) => l.id === menu?.player);

  const width = DRAWN_W[full ? "full" : "small"];
  // one from before GT-149 that is only looked at: never wider than its box
  const drawnScale = Math.min(scale || 1, scale ? shape.props.w / width : 1);

  return (
    <div
      ref={content}
      className="gro"
      data-testid="rosters-widget"
      data-game={shape.props.game}
      data-state={message ? "message" : note ? "kept" : "live"}
      data-size={full ? "full" : "small"}
      style={{ width, transform: `scale(${drawnScale})`, visibility: scale || !drawn ? "visible" : "hidden", ...(scale ? { minWidth: shape.props.w / drawnScale, minHeight: shape.props.h / drawnScale } : {}) }}
      {...handlers}
    >
      {message ? (
        <div className="gro-msg" data-testid="rosters-message">
          {message}
        </div>
      ) : (
        <div className="gro-teams">
          {sides.map((s) => {
            const cutAt = s.lines.findIndex((l, i) => l.status === "out" && i > 0 && s.lines[i - 1]!.status !== "out");
            const without = !inExport && missing(s.lines).length > 0;
            return (
            <div key={s.side} className="gro-team" data-testid={`rosters-${s.side}`}>
              <b style={{ borderColor: teamColor(s.team) }}>{nickname(s.team)}</b>
              {!s.all.length && <div className="gro-msg">No games played yet this season.</div>}
              {s.lines.map((l, i) => (
                <PlayerLine key={l.id} line={l} side={s.side} full={full} cut={i === cutAt} canMark={!!markDay} />
              ))}
              {s.off.length > 0 && (
                <button type="button" className="gro-hidden" data-do="hidden" data-side={s.side} data-testid={`rosters-hidden-${s.side}`} aria-expanded={open.includes(s.side)} title={open.includes(s.side) ? "Fold them away again" : "See who is hidden"}>
                  {s.off.length} hidden
                </button>
              )}
              {open.includes(s.side) && s.off.map((l) => <PlayerLine key={l.id} line={l} side={s.side} full={full} cut={false} canMark={!!markDay} hidden />)}
              {/* GT-149: the room of what is not there now, so a status never changes the height */}
              <div className="gro-room" style={{ height: (cutAt < 0 ? CUT : 0) + (without ? 0 : WITHOUT) }} />
              {without && (
                <button type="button" className="gro-without" data-do="without" data-side={s.side} data-testid={`rosters-without-${s.side}`} title={`How the ${nickname(s.team)} do without the players who are out`}>
                  Stats without…
                </button>
              )}
            </div>
            );
          })}
        </div>
      )}
      <div className="gro-foot">
        <span className={trouble ? "gro-trouble" : undefined} data-testid="rosters-foot" title={trouble || undefined}>
          {trouble || note}
        </span>
        {retry && !inExport && (
          <button type="button" data-do="retry" data-testid="rosters-retry" disabled={waiting}>
            {waiting ? "Trying again…" : "Try again"}
          </button>
        )}
        {!message && markDay && !inExport && (
          <button type="button" className="gro-size" data-do="widget" data-testid="rosters-more" title="More" aria-label="More">
            ⋯
          </button>
        )}
        {!message && !readonly && !inExport && (
          <button type="button" className="gro-size" data-do="size" data-testid="rosters-size" title={full ? "Last names only" : "Full names, games played, and why someone is out"}>
            {full ? "Small" : "Full"}
          </button>
        )}
      </div>
      {menu?.kind === "widget" && !inExport && (
        <Pop editor={editor} button={menu.button} close={close} label="More" testid="rosters-menu-widget">
          <WidgetMenu left={underLeft} hideUnder={hideUnder} mine={mineSaid} undoMine={undoAll} close={close} />
        </Pop>
      )}
      {menu?.kind === "why" && markDay && menuLine?.mine && !inExport && <WhyPop key={menuLine.id} editor={editor} button={menu.button} day={markDay} full={menuLine.full} note={menuLine.note} close={close} testid="rosters-menu-why" />}
      {menu && menu.kind !== "why" && menuSide && !inExport && (menu.kind === "without" || menuLine) && (
        <Pop key={`${menu.kind} ${menu.side} ${menu.player}`} editor={editor} button={menu.button} close={close} label={menuLine?.full ?? "Stats without"} testid={`rosters-menu-${menu.kind}`}>
          {menuLine ? <PlayerMenu line={menuLine} team={menuSide.team} lines={menuSide.lines} close={close} why={markDay && menuLine.mine ? () => setMenu({ ...menu, kind: "why" }) : undefined} hide={markDay && menuSide.lines.includes(menuLine) ? () => setHidden(menuSide.team, [menuLine.id], true) : undefined} /> : <WithoutMenu team={menuSide.team} lines={menuSide.lines} close={close} />}
        </Pop>
      )}
    </div>
  );
}

let pen: CanvasRenderingContext2D | null = null;
/** How wide a name is in a line (rosters.css's font, at 100%). */
function widthOf(text: string): number {
  pen ??= document.createElement("canvas").getContext("2d");
  if (!pen) return 0;
  pen.font = '13px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  return pen.measureText(text).width;
}

function PlayerLine({ line: l, side, full, cut, canMark, hidden }: { line: Line; side: string; full: boolean; cut: boolean; canMark: boolean; hidden?: boolean }) {
  const word = STATUS_WORD(l.status);
  const tip = whyTip(l.note) + (l.status ? STATUS[l.status].tip : "He plays.") + (l.status && l.why ? ` Hurt: ${l.why}.` : "");
  const pill = (
    <span className="gro-pill">
      {word}
      {full && l.status && l.why ? ` · ${l.why}` : ""}
    </span>
  );
  return (
    <>
      {cut && <div className="gro-cut" data-testid="rosters-cut" />}
      <div className="gro-row" data-testid="rosters-line" data-side={side} data-player={l.id} data-status={l.status || "playing"} data-mine={l.mine || undefined} data-why={(full && !!l.note) || undefined} data-hidden={hidden || undefined}>
        <button type="button" className="gro-name" data-do="menu" data-testid="rosters-name" title={`${l.full}: open his stats`}>
          {nameThatFits(l, full, NAME_W[full ? "full" : "small"], widthOf)}
        </button>
        <span className="gro-status">
          {hidden && canMark && (
            <button type="button" className="gro-show" data-do="show" data-testid="rosters-show" title={`Put ${l.name} back on the list`}>
              Show
            </button>
          )}
          {!hidden && l.mine &&
            (canMark ? (
              <button type="button" className="gro-dot" data-do="unmark" data-testid="rosters-dot" title={`${whyTip(l.note)}You set this. Click to go back to what ESPN says.`} aria-label={`Go back to what ESPN says about ${l.full}`} />
            ) : (
              <span className="gro-dot" data-testid="rosters-dot" title={`${whyTip(l.note)}You set this.`} />
            ))}
          {hidden ? null : canMark ? (
            <button type="button" className="gro-mark" data-do="mark" data-testid="rosters-status" title={`${tip} Click to mark ${MARK_TIP[nextMark(l.status)]}.`} aria-label={`${l.full}: ${word}`}>
              {pill}
            </button>
          ) : (
            (l.status || (full && l.note)) && (
              <span className="gro-mark" data-testid="rosters-status" title={tip}>
                {pill}
              </span>
            )
          )}
          {full && !hidden && l.note && (
            <span className="gro-note" data-testid="rosters-note">
              {l.note}
            </span>
          )}
        </span>
        {full && <span className="gro-num">{l.gp === 1 ? "1 game" : `${l.gp} games`}</span>}
        <span className="gro-num" title={l.gp ? `He plays ${l.min.toFixed(1)} minutes a game` : "He has not played this season"}>
          {l.gp ? (full ? `${l.min.toFixed(1)} min` : Math.round(l.min)) : "–"}
        </span>
      </div>
    </>
  );
}
