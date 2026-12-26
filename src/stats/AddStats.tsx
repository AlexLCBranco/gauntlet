import { useEffect, useState } from "react";
import {
  createShapeId,
  TldrawUiButton,
  TldrawUiButtonLabel,
  TldrawUiDialogBody,
  TldrawUiDialogCloseButton,
  TldrawUiDialogFooter,
  TldrawUiDialogHeader,
  TldrawUiDialogTitle,
  useEditor,
  type Editor,
  type TLShapeId,
  type TLUiToolItem,
} from "tldraw";

import { pageBox } from "../pages/keepFilled";
import { insideDelta, SHEET } from "../pages/sheet";
import { placed } from "../slate/AddSlate";
import { cursorOnPage } from "../widgets/WidgetPicker";
import { besideSpot, EMPTY_FIELDS, fieldsOf, gamesKey, madeFrom, orderStats } from "./changeStats";
import { MAX_GAMES, readStatsPaste, STAT_LABELS, STAT_NAMES, TEAMS, type OutPlayer, type StatsKind, type StatsQuestion } from "./espn";
import { getRoster, getTeamOf, searchPlayers } from "./getGames";
import { STATS_TYPE, type StatsShape } from "./StatsShape";
import "./stats.css";

/** GT-35: the toolbar's "Stats" button (key N): asks for the player, the other team and how many games. */
export function statsToolItem(openDialog: () => void): TLUiToolItem {
  return { id: "stats", label: "tool.stats" as never, icon: <div />, onSelect: openDialog };
}

/** A question as the shape keeps it. */
const propsOf = (q: StatsQuestion) => ({
  kind: q.kind ?? ("player" as const),
  team: q.team ?? "",
  out: [...(q.out ?? [])],
  espn: q.espn,
  player: q.player,
  opp: q.opp,
  last: q.last,
  stats: [...q.stats],
  statmuse: q.statmuse ?? "",
});

/** What the card keeps when its question becomes `q`: its numbers too when it is about the same games (ESPN gave every
    number of a game), else nothing, and it asks ESPN by itself (StatsWidget.tsx). */
function changedProps(card: StatsShape, q: StatsQuestion) {
  const { games, lines, season, asOf, statmuse } = card.props;
  const kept = gamesKey(card.props) === gamesKey(q) ? { games, lines, season, asOf, statmuse } : { games: [], lines: [], season: "", asOf: "" };
  return { ...propsOf(q), ...kept };
}

/** GT-125, "Change this card": the card asks `q` from now on, where it is and as large as it is. One undo step; none
    when nothing was changed. */
function changeCard(editor: Editor, card: StatsShape, q: StatsQuestion) {
  if (gamesKey(card.props) === gamesKey(q) && card.props.stats.join() === q.stats.join()) return;
  editor.markHistoryStoppingPoint("change stats");
  editor.updateShape<StatsShape>({ id: card.id, type: STATS_TYPE, props: changedProps(card, q) });
}

/** GT-125, "Add as a new card": a card for `q` beside `card`, as large as it. One undo step. */
function addBeside(editor: Editor, card: StatsShape, q: StatsQuestion) {
  const { w, h } = editor.getShapeUtil<StatsShape>(STATS_TYPE).getDefaultProps();
  const b = editor.getShapePageBounds(card);
  const page = pageBox.get() ?? SHEET;
  const at = besideSpot(b ?? { x: card.x, y: card.y, w: card.props.w, h: card.props.h }, { w, h }, [page]);
  const d = insideDelta({ ...at, w, h }, page);
  const id = createShapeId();
  madeFrom.set(id, card.id);
  editor.markHistoryStoppingPoint("add stats");
  editor.createShape<StatsShape>({ id, type: STATS_TYPE, x: at.x + d.x, y: at.y + d.y, props: changedProps(card, q) });
  return placed(editor, id);
}

/** One undo step: a Stats widget for `q`, its top-left corner at `corner` (else in the middle of the view), inside
    the page, selected. It asks ESPN and sizes itself once drawn (StatsWidget.tsx). */
export function insertStats(editor: Editor, q: StatsQuestion, corner?: { x: number; y: number } | null) {
  const { w, h } = editor.getShapeUtil<StatsShape>(STATS_TYPE).getDefaultProps();
  const view = editor.getViewportPageBounds();
  const at = corner ? { x: corner.x, y: corner.y, w, h } : { x: view.midX - w / 2, y: view.midY - h / 2, w, h };
  const d = insideDelta(at, pageBox.get() ?? SHEET);
  const id = createShapeId();
  editor.markHistoryStoppingPoint("add stats");
  editor.createShape<StatsShape>({
    id,
    type: STATS_TYPE,
    x: at.x + d.x,
    y: at.y + d.y,
    props: propsOf(q),
  });
  return placed(editor, id);
}

/** A paste of statmuse-builder's "Put on whiteboard" text (espn.ts, readStatsPaste) makes a Stats widget at the
    cursor. Seen first (capture), before tldraw. Returns a stop function. */
export function pasteStats(editor: Editor): () => void {
  const paste = (e: ClipboardEvent) => {
    const t = e.target as Element | null;
    if (t?.closest?.("input, textarea, [contenteditable='true']") || editor.getEditingShapeId() || editor.getIsReadonly()) return;
    const q = readStatsPaste(e.clipboardData?.getData("text/plain") ?? "");
    if (!q) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    insertStats(editor, q, cursorOnPage(editor));
  };
  window.addEventListener("paste", paste, true);
  return () => window.removeEventListener("paste", paste, true);
}

const KINDS: readonly { readonly kind: StatsKind; readonly name: string }[] = [
  { kind: "player", name: "One player's games" },
  { kind: "games", name: "A team's games" },
  { kind: "players", name: "A team's players" },
];

/** The picker the Stats button opens; with `change`, the one a card's "Change" opens, filled in from that card. */
export function StatsDialog({ onClose, change }: { onClose: () => void; change?: TLShapeId }) {
  const editor = useEditor();
  const [card] = useState(() => (change ? editor.getShape<StatsShape>(change) : undefined));
  const [first] = useState(() => (card ? fieldsOf(card.props) : EMPTY_FIELDS));
  const [text, setText] = useState(first.player?.name ?? "");
  const [found, setFound] = useState<{ espn: string; name: string }[]>([]);
  const [searching, setSearching] = useState<"idle" | "busy" | "failed">("idle");
  const [player, setPlayer] = useState<{ espn: string; name: string } | null>(first.player);
  const [kind, setKind] = useState<StatsKind>(first.kind);
  const [team, setTeam] = useState(first.team);
  /** The picked player's own team: its players are the ones who can be missing. */
  const [hisTeam, setHisTeam] = useState<string | null>(null);
  const [roster, setRoster] = useState<OutPlayer[]>([]);
  const [rosterFailed, setRosterFailed] = useState(false);
  const [out, setOut] = useState<readonly OutPlayer[]>(first.out);
  /** "All games this season": ticked by itself for "without" and for a team's players, until he sets it. */
  const [allSet, setAllSet] = useState<boolean | null>(first.all);
  const [opp, setOpp] = useState(first.opp);
  const [last, setLast] = useState(first.last);
  const [stats, setStats] = useState<string[]>([...first.stats]);

  useEffect(() => {
    const t = text.trim();
    if (t.length < 2 || (player && player.name === t)) {
      setFound([]);
      setSearching("idle");
      return;
    }
    let on = true;
    setSearching("busy");
    const timer = setTimeout(() => {
      searchPlayers(t).then(
        (list) => {
          if (!on) return;
          setFound(list);
          setSearching("idle");
        },
        () => on && setSearching("failed"),
      );
    }, 250);
    return () => {
      on = false;
      clearTimeout(timer);
    };
  }, [text, player]);

  useEffect(() => {
    setHisTeam(null);
    if (!player) return;
    let on = true;
    getTeamOf(player.espn).then(
      (t) => on && setHisTeam(t),
      () => on && setRosterFailed(true),
    );
    return () => void (on = false);
  }, [player]);

  const rosterOf = kind === "player" ? hisTeam : team;
  useEffect(() => {
    setRoster([]);
    setRosterFailed(false);
    if (!rosterOf) return;
    let on = true;
    getRoster(rosterOf).then(
      (list) => on && setRoster(list),
      () => on && setRosterFailed(true),
    );
    return () => void (on = false);
  }, [rosterOf]);

  const others = kind === "player" ? roster.filter((p) => p.espn !== player?.espn) : roster;
  // a card's own missing player is there before ESPN gives the list, and when he has left the team since
  const outId = out.map((p) => p.espn).join("+");
  const outs = out.length && !others.some((p) => p.espn === outId) ? [{ espn: outId, name: out.map((p) => p.name).join(" and ") }, ...others] : others;
  const pickOut = (id: string) => id !== outId && setOut(others.filter((p) => p.espn === id));
  /** Another team's players can be missing now. */
  const pickKind = (k: StatsKind) => {
    if (((k === "player" ? hisTeam : team) || null) !== (rosterOf || null)) setOut([]);
    setKind(k);
  };
  const all = allSet ?? (kind === "players" || out.length > 0);
  const n = Number(last);
  const games = all ? 0 : Number.isInteger(n) && n >= 1 && n <= MAX_GAMES ? n : null;
  const shown = orderStats(stats, card?.props.stats).filter((l) => !(kind === "games" && l === "MIN"));
  const ready = (kind === "player" ? !!player : !!team) && games !== null && shown.length > 0;
  const done = (how: "add" | "change") => {
    if (!ready) return;
    onClose();
    const about = kind === "player" ? { espn: player!.espn, player: player!.name } : { espn: "", player: "", team };
    const q: StatsQuestion = { kind, ...about, out, opp, last: games, stats: shown };
    // as it is now: it may have been moved or refreshed in another tab, or be gone
    const now = card && editor.getShape<StatsShape>(card.id);
    if (!now) insertStats(editor, q);
    else if (how === "change") changeCard(editor, now, q);
    else addBeside(editor, now, q);
  };
  const toggle = (l: string) => setStats((s) => (s.includes(l) ? s.filter((x) => x !== l) : [...s, l]));

  return (
    <>
      <TldrawUiDialogHeader>
        <TldrawUiDialogTitle>{card ? "Change this stats card" : "Stats"}</TldrawUiDialogTitle>
        <TldrawUiDialogCloseButton />
      </TldrawUiDialogHeader>
      <TldrawUiDialogBody>
        <div className="gst-pick" data-testid="stats-picker">
          <div className="gst-pick-label">
            What do you want to see?
            <div className="gst-pick-stats">
              {KINDS.map((k) => (
                <button key={k.kind} type="button" aria-pressed={kind === k.kind} data-testid={`stats-kind-${k.kind}`} onClick={() => pickKind(k.kind)}>
                  {k.name}
                </button>
              ))}
            </div>
          </div>
          {kind !== "player" && (
            <label>
              Which team?
              <select data-testid="stats-team" value={team} onChange={(e) => (setTeam(e.target.value), setOut([]))}>
                <option value="">Pick a team</option>
                {TEAMS.map((t) => (
                  <option key={t.abbr} value={t.abbr}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {kind === "player" && (<>
          <label>
            Which player?
            <input
              data-testid="stats-player"
              autoFocus
              placeholder="Type a name, like Wembanyama"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setPlayer(null);
                setOut([]);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && ready) done(card ? "change" : "add");
                else if (e.key === "Enter" && found[0]) {
                  setPlayer(found[0]);
                  setText(found[0].name);
                }
              }}
            />
          </label>
          {player ? (
            <span className="gst-pick-hint" data-testid="stats-picked">
              Picked: {player.name}
            </span>
          ) : searching === "failed" ? (
            <span className="gst-pick-hint">ESPN did not answer. Try again in a moment.</span>
          ) : searching === "busy" ? (
            <span className="gst-pick-hint">Looking on ESPN…</span>
          ) : found.length > 0 ? (
            <div className="gst-pick-results">
              {found.map((p) => (
                <button
                  key={p.espn}
                  type="button"
                  data-testid="stats-found"
                  onClick={() => {
                    setPlayer(p);
                    setText(p.name);
                  }}
                >
                  {p.name}
                </button>
              ))}
            </div>
          ) : text.trim().length >= 2 ? (
            <span className="gst-pick-hint">No NBA player with that name.</span>
          ) : null}
          </>)}
          <label>
            Without which player? (only games he did not play)
            <select data-testid="stats-out" value={outId} disabled={outs.length === 0} onChange={(e) => pickOut(e.target.value)}>
              <option value="">Nobody: count every game</option>
              {outs.map((p) => (
                <option key={p.espn} value={p.espn}>
                  {p.name}
                </option>
              ))}
            </select>
            {rosterFailed && <span className="gst-pick-hint">ESPN did not give the team's players. Close this and try again in a moment.</span>}
          </label>
          <label>
            Against which team?
            <select data-testid="stats-opp" value={opp} onChange={(e) => setOpp(e.target.value)}>
              <option value="">Any team</option>
              {TEAMS.map((t) => (
                <option key={t.abbr} value={t.abbr}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            How many games? (the last ones)
            <input data-testid="stats-last" type="number" min={1} max={MAX_GAMES} disabled={all} value={last} onChange={(e) => setLast(e.target.value)} />
          </label>
          <label className="gst-pick-tick">
            <input data-testid="stats-all" type="checkbox" checked={all} onChange={(e) => setAllSet(e.target.checked)} />
            All games this season
          </label>
          <div className="gst-pick-label">
            Which numbers?
            <div className="gst-pick-stats">
              {STAT_LABELS.filter((l) => kind !== "games" || l !== "MIN").map((l) => (
                <button key={l} type="button" aria-pressed={stats.includes(l)} title={STAT_NAMES[l]} data-testid={`stats-pick-${l}`} onClick={() => toggle(l)}>
                  {l} <span className="gst-pick-hint">{STAT_NAMES[l]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </TldrawUiDialogBody>
      <TldrawUiDialogFooter className="tlui-dialog__footer__actions">
        <TldrawUiButton type="normal" onClick={onClose}>
          <TldrawUiButtonLabel>Cancel</TldrawUiButtonLabel>
        </TldrawUiButton>
        <TldrawUiButton type={card ? "normal" : "primary"} data-testid="stats-add" disabled={!ready} onClick={() => done("add")}>
          <TldrawUiButtonLabel>{card ? "Add as a new card" : "Add"}</TldrawUiButtonLabel>
        </TldrawUiButton>
        {card && (
          <TldrawUiButton type="primary" data-testid="stats-change-card" disabled={!ready} onClick={() => done("change")}>
            <TldrawUiButtonLabel>Change this card</TldrawUiButtonLabel>
          </TldrawUiButton>
        )}
      </TldrawUiDialogFooter>
    </>
  );
}
