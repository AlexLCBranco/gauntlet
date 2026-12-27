import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useEditor, useValue } from "tldraw";

import { openGameById } from "../games/findGame";
import { gameBoardIds, shortDay, subscribeGameBoards } from "../games/gameBoards";
import { useLinkPress } from "../slate/linkPress";
import { useInExport } from "../whiteboard/exportStyles";
import { askedAgain, watchBets } from "./betsData";
import { fitWidget } from "./fitWidget";
import { ladderFacts, type LadderAnswer } from "./ladder";
import { askForLadder, drawsLadders, patchLadder, refreshLadder, useLadder } from "./ladderData";
import type { LadderPartShape } from "./LadderPartShape";
import { plannedOfLadder, rungPageName, rungsOf, skippedOf, withRungNote, type Line, type Rung, type RungGame } from "./ladderRungs";
import { onNoteSaved, sendWaiting } from "./noteSave";
import { Notes } from "./OneGameBets";
import { BETS_LOGIN_URL } from "./urls";
import { useKitThat } from "./useKitThat";
import "./bets.css";
import "./ladderPart.css";

/** The ladders whose rungs were drawn here: a note saved in bettracker is changed in their answers too, also when its
    page has been left meanwhile. */
const drawn = new Set<string>();
onNoteSaved.add((of, slot, note) => drawn.forEach((id) => patchLadder(id, (a) => withRungNote(a, of, slot, note))));

/** GT-138: one rung of a ladder, or what comes next, on the ladder's own board. Asked with the bar on top and the Ladder
    widget: one request for all of them (ladderData.ts). */
export default function LadderPartWidget({ shape }: { shape: LadderPartShape }) {
  const editor = useEditor();
  const content = useRef<HTMLDivElement>(null);
  const inExport = useInExport();
  const { ladder, bets, name, scale } = shape.props;
  const { kit, failed, again } = useKitThat(drawsLadders);
  const d = useLadder(ladder);
  const looking = useValue("only looking", () => editor.getIsReadonly(), [editor]);
  const links = useLinkPress("a[href]");
  useEffect(() => {
    drawn.add(ladder);
    if (kit) askForLadder(kit, ladder);
  }, [kit, ladder]);
  useEffect(() => watchBets(), []);
  const edit = !inExport && !looking;
  useEffect(() => {
    if (!edit) return;
    sendWaiting();
    askedAgain.add(sendAgain);
    return () => void askedAgain.delete(sendAgain);
  }, [edit]);

  const answer = d.status === "login" || d.status === "gone" ? null : d.answer;
  const shown = !!answer || d.status === "login" || d.status === "gone" || d.status === "failed" || failed;
  useLayoutEffect(() => {
    const el = content.current;
    if (!shown || !el || inExport) return;
    const measure = () => fitWidget(editor, shape.id, el);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [editor, shape.id, shown, inExport]);

  const rung = answer && bets.length ? rungsOf(answer).find((r) => r.bets.some((b) => bets.includes(b.id))) : undefined;
  return (
    <div
      ref={content}
      className="gb-bets glp"
      data-testid={bets.length ? "ladder-rung-widget" : "ladder-next-widget"}
      data-state={answer ? (bets.length && !rung ? "removed" : "ready") : d.status}
      style={{ transform: `scale(${scale || 1})`, visibility: scale ? "visible" : "hidden" }}
      {...links}
    >
      {answer && !bets.length && <Next answer={answer} />}
      {rung && <OneRung rung={rung} edit={edit} />}
      {answer && bets.length > 0 && !rung && (
        <div className="glp-msg" data-testid="rung-removed">
          This rung was removed in bettracker.
          {name && <small>It was “{name}”.</small>}
        </div>
      )}
      {!answer && (
        <div className="glp-msg">
          {d.status === "login" ? (
            <a className="gb-link" href={BETS_LOGIN_URL} target="_blank" rel="noopener" draggable={false}>
              Log in to bettracker
            </a>
          ) : d.status === "gone" ? (
            "This ladder is not in bettracker any more."
          ) : d.status === "failed" || failed ? (
            <>
              bettracker did not answer
              <button type="button" className="gb-retry" disabled={d.waiting} {...still(editor)} onClick={() => (kit ? refreshLadder(kit, ladder) : again())}>
                {d.waiting ? "Trying again in a few seconds…" : "Try again"}
              </button>
            </>
          ) : (
            "Getting the ladder…"
          )}
        </div>
      )}
    </div>
  );
}
const sendAgain = () => sendWaiting();

/** A press on a button of the widget is the button's, not the whiteboard's. */
function still(editor: ReturnType<typeof useEditor>) {
  const own = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    editor.markEventAsHandled(e as never);
  };
  return { onPointerDown: own, onPointerUp: own };
}

const Numbers = ({ of }: { of: Pick<Line, "odds" | "stake" | "pill"> }) => (
  <>
    <span className="glp-odds">{of.odds}</span>
    <span className="glp-stake">{of.stake}</span>
    {of.pill.label && (
      <span className="glp-pill" data-tone={of.pill.tone}>
        {of.pill.label}
      </span>
    )}
  </>
);

function OneRung({ rung: r, edit }: { rung: Rung; edit: boolean }) {
  const dutch = r.bets.length > 1;
  return (
    <>
      <div className="glp-line glp-head" data-testid="rung-head">
        <b>{rungPageName(r)}</b>
        <Numbers of={r} />
      </div>
      {r.notes && <Notes notes={r.notes} date={r.day} edit={edit} over />}
      {r.bets.map((b) => (
        <div key={b.id} className={dutch ? "glp-split" : undefined} data-testid="rung-bet" data-bet={b.id}>
          {/* one plain bet: the line on top says it already */}
          {dutch && (
            <div className="glp-line">
              <span>{b.text}</span>
              <Numbers of={b} />
            </div>
          )}
          {b.notes && <Notes notes={b.notes} date={b.day || r.day} edit={edit} over />}
        </div>
      ))}
      <Games games={r.games} />
    </>
  );
}

/** The boards of these games: a click opens one, made then if the game has none. */
function Games({ games }: { games: readonly RungGame[] }) {
  const editor = useEditor();
  const boards = useSyncExternalStore(subscribeGameBoards, gameBoardIds);
  const [opening, setOpening] = useState("");
  if (!games.length) return null;
  return (
    <div className="glp-games">
      {games.map((g) => (
        <button
          key={g.id}
          type="button"
          data-testid="rung-game"
          data-game={g.id}
          disabled={opening === g.id}
          title={boards.has(g.id) ? "Open this game's board" : "Make a board for this game and open it"}
          {...still(editor)}
          onClick={() => {
            setOpening(g.id);
            void openGameById(g.id, g.name, g.day);
          }}
        >
          {[g.name || "This game", g.day && shortDay(g.day)].filter(Boolean).join(" · ")}
          <small>{opening === g.id ? "Opening…" : boards.has(g.id) ? "Open its board" : "Make its board"}</small>
        </button>
      ))}
    </div>
  );
}

function Next({ answer }: { answer: LadderAnswer }) {
  const now = rungsOf(answer).at(-1);
  const planned = plannedOfLadder(answer);
  const skipped = skippedOf(answer);
  const over = !!ladderFacts(answer).ending;
  return (
    <>
      {now?.pending && (
        <section data-testid="next-games">
          <h4>Games of rung {now.number}</h4>
          {now.games.length ? <Games games={now.games} /> : <p>No NBA game in this bet.</p>}
        </section>
      )}
      <section data-testid="next-planned">
        <h4>{over ? "This ladder is over" : "Planned for the next rung"}</h4>
        {!planned.length && <p>{over ? "There is no next rung." : "Nothing planned yet."}</p>}
        {planned.map((p) => (
          <div key={p.id} className="glp-line" data-testid="next-pick">
            <b>{p.text}</b>
            {p.odds && <span className="glp-odds">{p.odds}</span>}
            <small>{[p.game, p.day && shortDay(p.day)].filter(Boolean).join(" · ")}</small>
          </div>
        ))}
      </section>
      {skipped.length > 0 && (
        <section data-testid="next-skipped">
          <h4>Bets you skipped</h4>
          {skipped.map((s) => (
            <div key={s.id} data-testid="next-skip">
              <div className="glp-line">
                <span>{s.text}</span>
                {s.odds && <span className="glp-odds">{s.odds}</span>}
                <span className="glp-pill">{s.label}</span>
              </div>
              {s.why && <small>Why: {s.why}</small>}
            </div>
          ))}
        </section>
      )}
    </>
  );
}
