import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useEditor, useValue } from "tldraw";

import { fitWidget } from "../bets/fitWidget";
import { useButtonPress } from "../rosters/press";
import { nickname } from "../rosters/rosters";
import { getKit, kitReady, subscribeKit } from "../slate/kit";
import { retrySlateData, useSlateData } from "../slate/SlateWidget";
import { SLATE_TIME_ZONE } from "../slate/today";
import { teamAbbr } from "../stats/espn";
import { useInExport } from "../whiteboard/exportStyles";
import { Pop } from "../widgets/Pop";
import { useRightClick } from "../widgets/rightClick";
import { counts, listKey, nextList, playsKey, quarter, STATS, type GamePlays, type Mark, type PlayLine, type Stat } from "./plays";
import { askPlays, usePlays } from "./playsData";
import { PLAYS_TYPE, type PlaysShape } from "./PlaysShape";
import "./plays.css";

// GT-92: the Play check widget's content. The lines and marks are the shape's own (PlaysShape.tsx); ESPN's plays
// (playsData.ts) are laid over them. A list read after the game was over is drawn from the shape and asks nothing.

const clock = new Intl.DateTimeFormat("en-GB", { timeZone: SLATE_TIME_ZONE, hour: "2-digit", minute: "2-digit" });
const NO_LINES: readonly PlayLine[] = [];

export default function PlaysWidget({ shape }: { shape: PlaysShape }) {
  const editor = useEditor();
  const inExport = useInExport();
  const readonly = useValue("readonly", () => editor.getIsReadonly(), [editor]);
  const still = !readonly && !inExport;
  const content = useRef<HTMLDivElement>(null);
  const p = shape.props;
  const list = p.player && p.stat ? p.lists[listKey(p.player, p.stat)] : undefined;
  /** The players' menu is open, beside this button. */
  const [menu, setMenu] = useState<HTMLElement | null>(null);

  // the game's day, start and teams, as the schedule has them now (a list that is final needs none of it)
  const needed = still && (!list?.final || !!menu);
  const kit = useSyncExternalStore(subscribeKit, getKit);
  useEffect(() => void (needed && kitReady()), [needed]);
  const schedule = useSlateData(needed ? kit : null);
  const game = useMemo(() => (schedule.status === "ready" ? (schedule.data.games.find((g) => g.gameId === p.game) ?? null) : undefined), [schedule, p.game]);
  const away = game?.awayTeam.teamTricode || p.away;
  const home = game?.homeTeam.teamTricode || p.home;
  const day = game?.dateEt ?? p.day;
  const tip = game ? (game.startTimeUtc ? Date.parse(game.startTimeUtc) : 0) : p.tip;
  useEffect(() => {
    if (!still || (away === p.away && home === p.home && day === p.day && tip === p.tip)) return;
    editor.run(() => editor.updateShape<PlaysShape>({ id: shape.id, type: PLAYS_TYPE, props: { away, home, day, tip } }), { history: "ignore" });
  }, [editor, shape.id, still, away, home, day, tip, p.away, p.home, p.day, p.tip]);

  const key = game ? playsKey(day, teamAbbr(away) ?? "", teamAbbr(home) ?? "") : "";
  const plays = usePlays(needed ? key : "");
  const answer = plays.answer;

  // ESPN's list of now over the kept one (never an undo step)
  useEffect(() => {
    if (!answer || !still || !p.player || !p.stat) return;
    const next = nextList(list, answer, p.player, p.stat);
    if (!next) return;
    const lists = { ...editor.getShape<PlaysShape>(shape.id)?.props.lists, [listKey(p.player, p.stat)]: next };
    editor.run(() => editor.updateShape<PlaysShape>({ id: shape.id, type: PLAYS_TYPE, props: { lists } }), { history: "ignore" });
  }, [editor, shape.id, answer, still, p.player, p.stat, list]);

  // Keep the box the size of what is drawn: the first time (scale 0) it is fitted to the window.
  useLayoutEffect(() => {
    const el = content.current;
    if (!el || inExport || readonly) return;
    const measure = () => fitWidget(editor, shape.id, el);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [editor, shape.id, inExport, readonly]);

  const failed = plays.status === "failed" || (!game && schedule.status === "failed");
  const retry = () => {
    if (schedule.status === "failed" && kit) retrySlateData(kit);
    if (key) askPlays(key);
  };
  const canRefresh = needed && !!key && plays.status !== "gone" && answer?.state !== "final" && answer?.state !== "off";

  const pick = (part: Partial<PlaysShape["props"]>) => {
    editor.markHistoryStoppingPoint("play check pick");
    editor.updateShape<PlaysShape>({ id: shape.id, type: PLAYS_TYPE, props: part });
  };
  const mark = (id: string, to: Mark) => {
    const now = editor.getShape<PlaysShape>(shape.id)?.props;
    const k = listKey(p.player, p.stat);
    const was = now?.lists[k];
    if (!now || !was) return;
    editor.markHistoryStoppingPoint("mark play");
    const lines = was.lines.map((l) => (l.id === id && !l.gone ? { ...l, mark: l.mark === to ? ("" as const) : to } : l));
    editor.updateShape<PlaysShape>({ id: shape.id, type: PLAYS_TYPE, props: { lists: { ...now.lists, [k]: { ...was, lines } } } });
  };
  const handlers = useButtonPress(editor, (what, button) => {
    if (!still) return;
    if (what === "player") return setMenu(menu ? null : button);
    if (what === "stat") return pick({ stat: button.dataset.stat as Stat });
    if (what === "refresh") return retry();
    const line = button.closest<HTMLElement>("[data-line]")?.dataset.line;
    if (line && (what === "good" || what === "shaky")) mark(line, what);
  });
  useRightClick(shape.id, still, {
    widget: () => (canRefresh && !plays.waiting ? [{ id: "refresh", label: "Look for new plays now", run: retry }] : []),
  });

  const lines = list?.lines ?? NO_LINES;
  const n = counts(lines);
  const stat = STATS.find((s) => s.id === p.stat);

  // ---- What it says when there is no list, and under one ----
  let message = "";
  if (!list) {
    if (readonly) message = "Nothing was picked here when the board was saved.";
    else if (game === null) message = "This game is not in the NBA schedule now.";
    else if (plays.status === "gone") message = "ESPN does not have this game.";
    else if (answer?.state === "off") message = "This game was put off. There is nothing to check.";
    else if (!answer) message = !game && schedule.status === "failed" ? "The list of games did not load." : failed ? "ESPN did not answer, so there are no plays yet." : "Getting the plays…";
    else if (answer.state === "before") message = "The game has not started. You can pick a player once it does.";
    else message = !p.player ? "Pick a player to see his plays." : "Now pick what to check.";
  } else if (!lines.length) message = `No ${stat!.label.toLowerCase()} ${list.final ? "in this game" : "yet"}.`;
  let note = "";
  if (list && still) {
    if (list.final) note = "The game is over. This list stays as it is.";
    else if (failed) note = "ESPN did not answer. These are the last plays it gave.";
    else if (answer?.state === "live") note = "Looks for new plays every minute.";
  }
  // the box score and the plays are two lists of ESPN's: said when they do not agree
  const other = list && list.box !== n.sheet ? `The box score says ${list.box}, this list has ${n.sheet}.` : "";

  return (
    <div
      ref={content}
      className="gpc"
      data-testid="plays-widget"
      data-game={p.game}
      data-state={list?.final ? "final" : (answer?.state ?? plays.status)}
      style={{ transform: `scale(${p.scale || 1})`, visibility: p.scale ? "visible" : "hidden" }}
      {...handlers}
    >
      <div className="gpc-head">
        <b data-testid="plays-title">Play check{away && home ? ` · ${nickname(away)} @ ${nickname(home)}` : ""}</b>
        {canRefresh && (
          <button type="button" className="gpc-refresh" data-do="refresh" data-testid="plays-refresh" data-waiting={plays.waiting || undefined} title={plays.waiting ? "Asking again in a few seconds" : "Look for new plays now"} aria-label="Look for new plays now">
            ⟳
          </button>
        )}
      </div>
      <div className="gpc-pick">
        <button type="button" className="gpc-player" data-do="player" data-testid="plays-player" disabled={!still} title={still ? "Pick a player of either team" : undefined}>
          {p.name || "Pick a player"}
          {still && " ▾"}
        </button>
        <span className="gpc-stats">
          {STATS.map((s) => (
            <button key={s.id} type="button" data-do="stat" data-stat={s.id} data-testid={`plays-stat-${s.id}`} aria-pressed={p.stat === s.id} disabled={!still}>
              {s.label}
            </button>
          ))}
        </span>
      </div>
      {list && lines.length > 0 && (
        <div className="gpc-count" data-testid="plays-count" title="You trust every play but the ones you marked Shaky">
          <b>{n.sheet}</b> on the sheet · <b>{n.trust}</b> you trust
        </div>
      )}
      {lines.map((l, i) => (
        <div key={`${l.id} ${i}`} className="gpc-line" data-testid="plays-line" data-line={l.id} data-mark={l.mark || undefined} data-gone={l.gone || undefined}>
          <span className="gpc-clock">
            {quarter(l.q)} {l.clock}
          </span>
          <span className="gpc-what" title={l.what}>
            {l.what}
          </span>
          <span className="gpc-at" title="The real time it happened, on your clock">
            {l.at ? clock.format(l.at) : ""}
          </span>
          {l.gone ? (
            <span className="gpc-gone" title={`The scorers do not count this ${stat!.one} any more`}>
              Taken away
            </span>
          ) : (
            <span className="gpc-marks">
              <button type="button" data-do="good" data-testid="plays-good" aria-pressed={l.mark === "good"} disabled={!still} title={still ? "I saw it and it counts" : undefined}>
                Good
              </button>
              <button type="button" data-do="shaky" data-testid="plays-shaky" aria-pressed={l.mark === "shaky"} disabled={!still} title={still ? "It may be taken away" : undefined}>
                Shaky
              </button>
            </span>
          )}
        </div>
      ))}
      {message && (
        <div className="gpc-msg" data-testid="plays-message">
          {message}
        </div>
      )}
      {(note || other) && (
        <div className={failed && !list?.final ? "gpc-foot gpc-trouble" : "gpc-foot"} data-testid="plays-foot">
          {[other, note].filter(Boolean).join(" ")}
        </div>
      )}
      {menu && still && (
        <Pop editor={editor} button={menu} close={() => setMenu(null)} label="Which player?" testid="plays-menu">
          <Players
            answer={answer}
            stat={p.stat}
            message={message}
            pick={(player, name) => {
              setMenu(null);
              if (player !== p.player) pick({ player, name });
            }}
          />
        </Pop>
      )}
    </div>
  );
}

/** Both teams' players side by side, with his number of the stat that is picked. */
function Players({ answer, stat, message, pick }: { answer: GamePlays | null; stat: "" | Stat; message: string; pick: (player: string, name: string) => void }) {
  const teams = answer ? [answer.away, answer.home] : [];
  if (!teams.some((t) => t.players.length)) return <p data-testid="plays-menu-empty">{answer?.state === "before" ? "The players show up here when the game starts." : message || "Getting the players…"}</p>;
  return (
    <div className="gpc-menu">
      {teams.map((t) => (
        <div key={t.team}>
          <p>{nickname(t.team)}</p>
          {t.players.map((x) => (
            <button key={x.id} type="button" role="menuitem" title={x.full} data-testid="plays-menu-player" data-player={x.id} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(x.id, x.full)}>
              {x.name}
              {stat && <small>{x.n[stat]}</small>}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
