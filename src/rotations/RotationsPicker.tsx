import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

import { CURRENT_GAME, readGameBoards } from "../games/gameBoards";
import { slateDateLabel } from "../slate/today";
import { getRotaKit, loadRotaKit, subscribeRotaKit, type PlayerHit, type TeamGame } from "./rotaKit";
import { findTeams, RANGE_WORDS, RANGES, VIEW_WORDS, VIEWS, type Choice, type Range, type RotationsView, type Team } from "./rotations";
import "../widgets/widgets.css";
import "../bets/addLadder.css";
import "./rotations.css";

// GT-124: what a Rotations widget shows. Three clicks at most, the toolbar's button counted: which view, then a click on
// the player, the team or the game. A game needs its team first: pointing at a team is enough, its games stand beside it
// (a click on the team keeps them there). ↑ ↓ and Enter do the same; → and ← go between the teams and the games.

const BUTTON = '[data-testid="tools.rotations"], [data-testid="tools.more.rotations"]';
/** The pointer rests this long on a team before its games show: on its way to the games it crosses other teams (ms). */
const REST = 140;
/** A search is asked this long after the last letter (ms). */
const TYPED = 200;
const FOUND = 8;

interface Row {
  readonly key: string;
  readonly title: string;
  readonly sub: string;
  readonly run: () => void;
}

export default function RotationsPicker({ now, close, pick }: { now: Choice | null; close: () => void; pick: (c: Choice) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<RotationsView | null>(now?.view ?? null);
  const [range, setRange] = useState<Range>(now?.range ?? "10");
  const [words, setWords] = useState("");
  const [lit, setLit] = useState(0);
  /** The keys (and the last pointer move) are in the games' column. */
  const [inGames, setInGames] = useState(false);
  const [team, setTeam] = useState<Team | null>(null);
  /** The team was clicked: pointing at another one does not change it. */
  const [kept, setKept] = useState(false);
  const [players, setPlayers] = useState<{ of: string; hits: readonly PlayerHit[] | "failed" } | null>(null);
  const [games, setGames] = useState<{ of: string; list: readonly TeamGame[] | "failed" } | null>(null);
  const [again, setAgain] = useState(0);
  const ks = useSyncExternalStore(subscribeRotaKit, getRotaKit);
  const kit = ks.status === "ready" ? ks.kit : null;
  useEffect(() => void loadRotaKit(), [again]);

  const search = words.trim();
  useEffect(() => {
    if (!kit || !search || !view || view === "game") return;
    let old = false;
    const wait = setTimeout(() => {
      kit.searchPlayers(search, FOUND).then(
        (hits) => old || setPlayers({ of: search, hits }),
        () => old || setPlayers({ of: search, hits: "failed" }),
      );
    }, TYPED);
    return () => {
      old = true;
      clearTimeout(wait);
    };
  }, [kit, search, view, again]);
  const tri = team?.tricode;
  useEffect(() => {
    if (!kit || !tri) return;
    let old = false;
    kit.teamGames(tri).then(
      (list) => old || setGames({ of: tri, list }),
      () => old || setGames({ of: tri, list: "failed" }),
    );
    return () => void (old = true);
  }, [kit, tri, again]);

  const teams = kit && view && view !== "player" ? findTeams(kit.TEAMS, search) : [];
  // one team left by the letters typed: its games at once
  const only = view === "game" && search && teams.length === 1 ? teams[0]! : null;
  useEffect(() => {
    if (only) setTeam(only);
  }, [only]);

  const base = { player: 0, team: "", game: "", name: "", range };
  const nameOf = (t: string) => kit?.TEAMS.find((x) => x.tricode === t)?.name ?? t;
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(rest.current), []);
  const keep = (t: Team) => {
    clearTimeout(rest.current);
    setTeam(t);
    setKept(true);
    setInGames(true);
    setLit(0);
  };

  const teamRows: Row[] = teams.map((t) => ({
    key: t.tricode,
    title: t.name,
    sub: t.city,
    run: () => (view === "game" ? keep(t) : pick({ ...base, view: "first", team: t.tricode, name: t.name })),
  }));
  const hits = search && players?.of === search ? players.hits : null;
  const playerRows: Row[] = (Array.isArray(hits) ? (hits as readonly PlayerHit[]) : []).map((p) => ({
    key: String(p.id),
    title: p.name,
    sub: nameOf(p.teams.at(-1) ?? ""),
    run: () => pick({ ...base, view: view!, player: p.id, name: p.name }),
  }));
  // a game board's own game stands first
  const board = view === "game" && CURRENT_GAME && !search ? readGameBoards()[CURRENT_GAME] : undefined;
  const boardRows: Row[] = board ? [{ key: CURRENT_GAME!, title: `${board.away} @ ${board.home}`, sub: "This board's game", run: () => pick({ ...base, view: "game", game: CURRENT_GAME!, name: `${board.away} @ ${board.home}` }) }] : [];
  const list = games && games.of === tri ? games.list : null;
  const gameRows: Row[] = (view === "game" && Array.isArray(list) ? (list as readonly TeamGame[]) : []).map((g) => {
    const name = `${nameOf(g.away)} @ ${nameOf(g.home)}`;
    const day = slateDateLabel(g.date);
    return { key: g.id, title: name, sub: g.score ? `${day} · ${g.score.away}-${g.score.home}` : `${day} · the chart comes later`, run: () => pick({ ...base, view: "game", game: g.id, team: tri!, name }) };
  });
  const rows: Row[] = !view
    ? VIEWS.map((v) => ({ key: v, title: VIEW_WORDS[v].name, sub: VIEW_WORDS[v].what, run: () => go(v) }))
    : inGames && view === "game"
      ? gameRows
      : [...boardRows, ...teamRows, ...playerRows];

  function go(v: RotationsView | null) {
    setView(v);
    setWords("");
    setLit(0);
    setTeam(null);
    setKept(false);
    setInGames(false);
  }

  const width = view === "game" ? 520 : 340;
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const shown = [...document.querySelectorAll(BUTTON), document.querySelector(".gk-toolbar")].map((el) => el?.getBoundingClientRect()).find((r) => r && r.width > 0);
    const left = (shown ? shown.left + shown.width / 2 : window.innerWidth / 2) - width / 2;
    setPos({ left: Math.max(8, Math.min(left, window.innerWidth - width - 8)), top: shown ? shown.bottom + 6 : 60 });
  }, [width]);

  const latest = useRef({ rows, lit, inGames, view, teams, boardRows, close, keep });
  latest.current = { rows, lit, inGames, view, teams, boardRows, close, keep };
  useEffect(() => {
    const press = (e: PointerEvent) => {
      const t = e.target as Element;
      if (!box.current?.contains(t) && !t.closest?.(BUTTON)) latest.current.close();
    };
    // The keys are the list's while it is open (before the whiteboard's own); letters go to the search box.
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const { rows, lit, inGames, view, teams, boardRows, close, keep } = latest.current;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft" && inGames) {
        setInGames(false);
        setKept(false);
        setLit(0);
      } else if (e.key === "ArrowRight" && view === "game" && !inGames && teams[lit - boardRows.length]) keep(teams[lit - boardRows.length]!);
      else if (!rows.length) return;
      else if (e.key === "Enter") {
        // a button reached with Tab does its own thing
        if (e.target instanceof HTMLButtonElement && box.current?.contains(e.target)) return;
        rows[Math.min(lit, rows.length - 1)]!.run();
      } else if (e.key === "ArrowDown") setLit(lit + 1 < rows.length ? lit + 1 : 0);
      else if (e.key === "ArrowUp") setLit((lit > 0 ? Math.min(lit, rows.length) : rows.length) - 1);
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("pointerdown", press, true);
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("pointerdown", press, true);
      window.removeEventListener("keydown", key, true);
    };
  }, []);
  useEffect(() => {
    // never returned (see AddLadder.tsx)
    void box.current?.querySelector("[data-lit]")?.scrollIntoView({ block: "nearest" });
  }, [lit, inGames]);

  if (!pos) return null;
  /** `from`: how many rows of the same column stand above; `games`: which column. */
  const item = (r: Row, i: number, what: string, column: boolean, point?: () => void) => (
    <button
      key={r.key}
      type="button"
      role="menuitem"
      className="gl-item"
      data-testid={`rotations-${what}`}
      data-key={r.key}
      data-lit={(column === inGames && i === lit) || undefined}
      data-open={(what === "team" && r.key === tri) || undefined}
      onPointerEnter={() => {
        clearTimeout(rest.current);
        setInGames(column);
        setLit(i);
        point?.();
      }}
      onClick={r.run}
    >
      <b>{r.title}</b>
      <span>{r.sub}</span>
    </button>
  );
  const teamItems = teamRows.map((r, i) =>
    item(r, boardRows.length + i, "team", false, () => {
      if (view === "game" && !kept) rest.current = setTimeout(() => setTeam(teams[i]!), REST);
    }),
  );
  const noAnswer = (
    <div className="gl-note">
      Hoop Rotations did not answer.
      <button type="button" data-testid="rotations-picker-retry" onClick={() => setAgain(again + 1)}>
        Try again
      </button>
    </div>
  );
  const ask = view === "player" ? "Which player?" : view === "game" ? "Which game?" : view === "first" ? "Which team or player?" : "What do you want to see?";
  return (
    <div className="gw-picker gl-picker grt-picker" role="menu" aria-label={ask} data-testid="rotations-picker" data-view={view ?? undefined} ref={box} style={{ ...pos, width }}>
      <div className="grt-top">
        {view && (
          <button type="button" className="grt-back" data-testid="rotations-back" title="Pick another kind" onClick={() => go(null)}>
            ← Back
          </button>
        )}
        <div className="gs-kinds-title">{ask}</div>
      </div>
      {!view && <div className="gw-list">{rows.map((r, i) => item(r, i, "view", false))}</div>}
      {view && view !== "game" && (
        <div className="grt-ranges" role="group" aria-label="Which games?" onMouseDown={(e) => e.preventDefault() /* the search box keeps the letters */}>
          {RANGES.map((r) => (
            <button key={r} type="button" aria-pressed={r === range} data-testid={`rotations-range-${r}`} onClick={() => setRange(r)}>
              {RANGE_WORDS[r]}
            </button>
          ))}
        </div>
      )}
      {view && (
        <input
          key={view}
          className="gw-search"
          data-testid="rotations-search"
          aria-label={view === "game" ? "Find a team" : ask}
          placeholder={view === "player" ? "Type a name, like Brunson" : view === "game" ? "Type a team, like Knicks" : "Type a team or a player"}
          autoFocus
          value={words}
          onChange={(e) => {
            setWords(e.target.value);
            setLit(0);
            setInGames(false);
            setKept(false);
          }}
          onKeyDown={(e) => e.stopPropagation()}
        />
      )}
      {view && !kit && (ks.status === "failed" ? noAnswer : <div className="gw-empty">Getting the names…</div>)}
      {view && kit && view !== "game" && (
        <div className="gw-list">
          {teamItems}
          {playerRows.map((r, i) => item(r, teamRows.length + i, "player", false))}
          {search && !hits && <div className="gw-empty">Looking…</div>}
          {search && hits === "failed" && noAnswer}
          {search && Array.isArray(hits) && !hits.length && !teams.length && <div className="gw-empty">Nobody found for “{search}”.</div>}
          {!search && view === "player" && <div className="gw-empty">Type a few letters of his name, then click him.</div>}
        </div>
      )}
      {kit && view === "game" && (
        <div className="grt-columns">
          <div className="gw-list" data-testid="rotations-teams">
            {boardRows.map((r, i) => item(r, i, "board-game", false))}
            {teamItems}
            {!teams.length && <div className="gw-empty">No team found for “{search}”.</div>}
          </div>
          <div className="gw-list" data-testid="rotations-games" data-team={tri}>
            {!team && <div className="gw-empty">Point at a team to see its games.</div>}
            {team && !list && <div className="gw-empty">Getting the games…</div>}
            {team && list === "failed" && noAnswer}
            {team && Array.isArray(list) && !list.length && <div className="gw-empty">The {team.name} have not played yet this season.</div>}
            {gameRows.map((r, i) => item(r, i, "game", true))}
          </div>
        </div>
      )}
    </div>
  );
}
