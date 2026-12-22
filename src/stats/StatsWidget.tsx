import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useEditor, useValue, type Editor } from "tldraw";

import { fitBoard } from "../boards/fit";
import { arrivalRoom, arriveDeltaNow } from "../pages/arrive";
import { pageBox } from "../pages/keepFilled";
import { SHEET } from "../pages/sheet";
import { useLinkPress } from "../slate/linkPress";
import { useInExport } from "../whiteboard/exportStyles";
import { useRightClick, type MenuItem } from "../widgets/rightClick";
import { averageRow, boxScoreUrl, questionWords, STAT_NAMES, statmuseUrl, teamOf, type StatGame } from "./espn";
import { getStats, MAX_SEASONS } from "./getGames";
import { STATS_TYPE, type StatsShape } from "./StatsShape";
import { playerUrl, seasonName, type PlayerLine } from "./teamStats";
import "./stats.css";

// GT-35: the Stats widget's table. ESPN is asked only when the widget is made (no numbers yet) and on ⟳; otherwise
// the numbers kept in the shape are drawn, with the day they are from. When ESPN does not answer, the last numbers
// stay and the widget says so.

/** What the widget shows (its `data-state`). */
export type StatsView = "loading" | "ready" | "empty" | "old" | "failed";

/** Games are dated as the NBA dates them (US Eastern), so a late game is not a day off. */
const gameDay = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" });
const asOfDay = (iso: string) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(iso));

/** The table's columns before the numbers. */
const LEAD = 4;

export function StatsWidget({ shape }: { shape: StatsShape }) {
  const editor = useEditor();
  const content = useRef<HTMLDivElement>(null);
  const inExport = useInExport();
  const readonly = useValue("readonly", () => editor.getIsReadonly(), [editor]);
  const { kind, team, out, lines, season, espn, player, opp, last, games, asOf, scale } = shape.props;
  // a team's minutes are the same every game: no column
  const stats = kind === "games" ? shape.props.stats.filter((l) => l !== "MIN") : shape.props.stats;
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  const links = useLinkPress("a.gst-link");

  const ask = useCallback(() => {
    if (kind === "player" ? !espn : !team) return;
    setAsking(true);
    getStats({ kind, team, out, espn, player, opp, last }).then(
      (got) => {
        setAsking(false);
        setFailed(false);
        if (!editor.getShape(shape.id)) return;
        editor.run(() => editor.updateShape<StatsShape>({ id: shape.id, type: STATS_TYPE, props: { ...got, asOf: new Date().toISOString() } }), { history: "ignore" });
      },
      (e) => {
        console.warn("[gauntlet] ESPN did not answer:", e);
        setAsking(false);
        setFailed(true);
      },
    );
  }, [editor, shape.id, kind, team, out, espn, player, opp, last]);

  // Made just now (no numbers yet): ESPN is asked once.
  const askedOnce = useRef(false);
  useEffect(() => {
    if (asOf || askedOnce.current || inExport || readonly) return;
    askedOnce.current = true;
    ask();
  }, [asOf, ask, inExport, readonly]);

  let view: StatsView;
  if (!asOf) view = failed ? "failed" : "loading";
  else if (failed) view = "old";
  else view = games.length ? "ready" : "empty";
  const drawn = view !== "loading";

  // Keep the box the size of what is drawn (as a Bets widget): the first time (scale 0) it is fitted to the window.
  useLayoutEffect(() => {
    const el = content.current;
    if (!drawn || !el || inExport) return;
    const measure = () => fit(editor, shape.id, el);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [editor, shape.id, drawn, inExport]);

  const own = (e: { stopPropagation: () => void; button?: number }) => {
    if (e.button === 2) return; // a right-click is not the button's (widgets/rightClick.tsx)
    e.stopPropagation();
    editor.markEventAsHandled(e as never);
  };
  const against = opp ? (teamOf(opp)?.short ?? opp) : "";
  const teamName = teamOf(team)?.short ?? team;
  const who = kind === "player" ? player : teamName;
  const without = out.map((o) => o.name).join(" and ");
  const oneSeason = kind !== "player" || out.length > 0 || last === 0;
  const count = `${games.length} ${games.length === 1 ? "game" : "games"}`;
  const question = questionWords({ kind, player, team, opp, last, out });
  const statmuse = shape.props.statmuse || statmuseUrl(question);
  const avg = averageRow(games, stats);
  // GT-85: the same two items on the table (the card's own menu) and on the title (over the whiteboard's)
  const menu = () => {
    const items: MenuItem[] = [];
    if (!asking && !readonly) items.push({ id: "refresh", label: "Refresh", tip: "Get the numbers from ESPN again", run: ask });
    items.push({ id: "statmuse", label: "Open on StatMuse", href: statmuse });
    return items;
  };
  useRightClick(shape.id, !inExport, { thing: (el) => (el.closest(".gst-table") ? { title: `${who}${kind === "players" ? " players" : ""}`, items: menu() } : null), widget: menu });
  const z = scale || 1;
  const cols = `repeat(${LEAD + stats.length}, auto)`;
  return (
    <div
      ref={content}
      className="gst"
      data-testid="stats-widget"
      data-state={view}
      data-asking={asking || undefined}
      style={{ transform: `scale(${z})`, visibility: scale || !drawn ? "visible" : "hidden" }}
      {...links}
    >
      <div className="gst-head">
        <a className="gst-title gst-link" href={statmuse} target="_blank" rel="noopener" draggable={false} title={`Open "${question}" on StatMuse`} data-testid="stats-title">
          {who}
          {kind === "players" && " players"}
          {against && <span className="gst-vs"> vs {against}</span>}
          {without && <span className="gst-vs"> without {without}</span>}
        </a>
        <span className="gst-chip" data-testid="stats-chip">
          {last > 0 ? `Last ${last} ${last === 1 ? "game" : "games"}` : season ? `${seasonName(season)} season` : "This season"}
        </span>
        <span className="gst-gap" />
        {!inExport && !readonly && (
          <button
            type="button"
            className="gst-refresh"
            data-testid="stats-refresh"
            disabled={asking}
            title="Get the numbers from ESPN again"
            aria-label="Get the numbers from ESPN again"
            onPointerDown={own}
            onPointerUp={own}
            onClick={ask}
          >
            ⟳
          </button>
        )}
        <a className="gst-statmuse gst-link" href={statmuse} target="_blank" rel="noopener" draggable={false} title={`Open "${question}" on StatMuse`} data-testid="stats-statmuse">
          StatMuse ↗
        </a>
      </div>
      {kind === "players" && lines.length > 0 && (
        <div className="gst-table" style={{ gridTemplateColumns: `repeat(${2 + stats.length}, auto)` }} data-testid="stats-table">
          <div className="gst-row gst-labels">
            <span>Player</span>
            <span className="gst-num">Games</span>
            {stats.map((l) => (
              <span key={l} className="gst-num" title={`${STAT_NAMES[l]}, average a game`}>
                {l}
              </span>
            ))}
          </div>
          {lines.map((p) => (
            <PlayerRow key={p.id} p={p} stats={stats} />
          ))}
        </div>
      )}
      {kind !== "players" && games.length > 0 && (
        <div className="gst-table" style={{ gridTemplateColumns: cols }} data-testid="stats-table">
          <div className="gst-row gst-labels">
            <span>Day</span>
            <span>Where</span>
            <span>Against</span>
            <span>Result</span>
            {stats.map((l) => (
              <span key={l} className="gst-num" title={STAT_NAMES[l]}>
                {l}
              </span>
            ))}
          </div>
          {games.map((g) => (
            <GameRow key={g.id} g={g} stats={stats} />
          ))}
          <div className="gst-row gst-avg" data-testid="stats-average">
            <span style={{ gridColumn: `span ${LEAD}` }}>Average of {count}</span>
            {stats.map((l) => (
              <span key={l} className="gst-num">
                {avg[l]}
              </span>
            ))}
          </div>
        </div>
      )}
      {view === "loading" && (
        <div className="gst-msg" data-testid="stats-message">
          Getting the numbers from ESPN…
        </div>
      )}
      {view === "empty" && (
        <div className="gst-msg" data-testid="stats-message">
          {kind === "player" ? player : `The ${teamName}`} {kind === "player" ? "has" : "have"} no games{against && ` against the ${against}`}
          {without && ` without ${without}`} {oneSeason ? "this season" : `in the last ${MAX_SEASONS} seasons`}.
        </div>
      )}
      {view === "failed" && (
        <div className="gst-msg" data-testid="stats-message">
          ESPN did not answer, so there are no numbers yet.
          {!readonly && (
            <button type="button" className="gst-retry" data-testid="stats-retry" disabled={asking} onPointerDown={own} onPointerUp={own} onClick={ask}>
              Try again
            </button>
          )}
        </div>
      )}
      {games.length > 0 && (
        <div className="gst-foot">
          {kind === "players" ? (
            <>
              <span data-testid="stats-count">
                Average a game, over {count}
                {without && ` that ${without} did not play`}.
              </span>
              <span>Click a player to see his page on ESPN.</span>
            </>
          ) : (
            <span>Click a game to see its full box score on ESPN.</span>
          )}
        </div>
      )}
      {asOf && (
        <div className={view === "old" ? "gst-asof gst-old" : "gst-asof"} data-testid="stats-asof">
          {view === "old" ? `ESPN did not answer. These are the numbers from ${asOfDay(asOf)}.` : `Numbers from ESPN on ${asOfDay(asOf)}.`}
        </div>
      )}
    </div>
  );
}

function PlayerRow({ p, stats }: { p: PlayerLine; stats: string[] }) {
  return (
    <a className="gst-row gst-game gst-link" href={playerUrl(p.id)} target="_blank" rel="noopener" draggable={false} title="Open this player's page on ESPN" data-testid="stats-line" data-player={p.id}>
      <span>{p.name}</span>
      <span className="gst-num">{p.games}</span>
      {stats.map((l) => (
        <span key={l} className="gst-num">
          {p.s[l] ?? ""}
        </span>
      ))}
    </a>
  );
}

function GameRow({ g, stats }: { g: StatGame; stats: string[] }) {
  const won = g.result === "W";
  return (
    <a className="gst-row gst-game gst-link" href={boxScoreUrl(g.id)} target="_blank" rel="noopener" draggable={false} title="Open this game's box score on ESPN" data-testid="stats-game" data-game={g.id}>
      <span>{gameDay.format(new Date(g.date))}</span>
      <span>{g.home ? "Home" : "Away"}</span>
      <span title={g.oppName}>{g.opp}</span>
      <span className={won ? "gst-won" : g.result === "L" ? "gst-lost" : undefined}>
        {won ? "Won" : g.result === "L" ? "Lost" : g.result} {g.score}
      </span>
      {stats.map((l) => (
        <span key={l} className="gst-num">
          {g.s[l] ?? ""}
        </span>
      ))}
    </a>
  );
}

function fit(editor: Editor, id: StatsShape["id"], el: HTMLElement) {
  const cur = editor.getShape<StatsShape>(id);
  if (!cur || el.offsetWidth === 0) return;
  const p = cur.props;
  const page = pageBox.get() ?? SHEET;
  const natural = { w: el.offsetWidth, h: el.offsetHeight };
  if (!(p.scale > 0)) {
    const next = fitBoard(natural, 0, page, arrivalRoom(editor));
    const at = { x: cur.x + (p.w - next.w) / 2, y: cur.y + (p.h - next.h) / 2 };
    const d = arriveDeltaNow(editor, { ...at, w: next.w, h: next.h });
    editor.run(() => editor.updateShape<StatsShape>({ id, type: STATS_TYPE, x: at.x + d.x, y: at.y + d.y, props: next }), { history: "ignore" });
    return;
  }
  const f = fitBoard(natural, p.scale, page);
  if (Math.abs(f.w - p.w) < 0.5 && Math.abs(f.h - p.h) < 0.5 && f.scale === p.scale) return;
  editor.run(() => editor.updateShape<StatsShape>({ id, type: STATS_TYPE, props: f }), { history: "ignore" });
}
