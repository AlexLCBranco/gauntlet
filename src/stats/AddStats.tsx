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
  type TLUiToolItem,
} from "tldraw";

import { pageBox } from "../pages/keepFilled";
import { insideDelta, SHEET } from "../pages/sheet";
import { placed } from "../slate/AddSlate";
import { cursorOnPage } from "../widgets/WidgetPicker";
import { DEFAULT_STATS, MAX_GAMES, readStatsPaste, STAT_LABELS, STAT_NAMES, TEAMS, type StatsQuestion } from "./espn";
import { searchPlayers } from "./getGames";
import { STATS_TYPE, type StatsShape } from "./StatsShape";
import "./stats.css";

/** GT-35: the toolbar's "Stats" button (key N): asks for the player, the other team and how many games. */
export function statsToolItem(openDialog: () => void): TLUiToolItem {
  return { id: "stats", label: "tool.stats" as never, icon: <div />, onSelect: openDialog };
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
    props: { espn: q.espn, player: q.player, opp: q.opp, last: q.last, stats: [...q.stats], statmuse: q.statmuse ?? "" },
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

/** The picker the Stats button opens. */
export function StatsDialog({ onClose }: { onClose: () => void }) {
  const editor = useEditor();
  const [text, setText] = useState("");
  const [found, setFound] = useState<{ espn: string; name: string }[]>([]);
  const [searching, setSearching] = useState<"idle" | "busy" | "failed">("idle");
  const [player, setPlayer] = useState<{ espn: string; name: string } | null>(null);
  const [opp, setOpp] = useState("");
  const [last, setLast] = useState("5");
  const [stats, setStats] = useState<string[]>([...DEFAULT_STATS]);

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

  const n = Number(last);
  const games = Number.isInteger(n) && n >= 1 && n <= MAX_GAMES ? n : null;
  const ready = !!player && !!games && stats.length > 0;
  const add = () => {
    if (!ready) return;
    onClose();
    insertStats(editor, { espn: player.espn, player: player.name, opp, last: games, stats: STAT_LABELS.filter((l) => stats.includes(l)) });
  };
  const toggle = (l: string) => setStats((s) => (s.includes(l) ? s.filter((x) => x !== l) : [...s, l]));

  return (
    <>
      <TldrawUiDialogHeader>
        <TldrawUiDialogTitle>Player stats</TldrawUiDialogTitle>
        <TldrawUiDialogCloseButton />
      </TldrawUiDialogHeader>
      <TldrawUiDialogBody>
        <div className="gst-pick" data-testid="stats-picker">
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
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && ready) add();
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
            How many games? (his last ones)
            <input data-testid="stats-last" type="number" min={1} max={MAX_GAMES} value={last} onChange={(e) => setLast(e.target.value)} />
          </label>
          <div className="gst-pick-label">
            Which numbers?
            <div className="gst-pick-stats">
              {STAT_LABELS.map((l) => (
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
        <TldrawUiButton type="primary" data-testid="stats-add" disabled={!ready} onClick={add}>
          <TldrawUiButtonLabel>Add</TldrawUiButtonLabel>
        </TldrawUiButton>
      </TldrawUiDialogFooter>
    </>
  );
}
