import { useEffect, useMemo, useState } from "react";
import { useValue, type Editor } from "tldraw";

import { watchBets } from "../bets/betsData";
import { ladderFacts } from "../bets/ladder";
import { askForLadder, drawsLadders, refreshLadder, useLadder } from "../bets/ladderData";
import { BETS_LADDERS_URL, BETS_LOGIN_URL } from "../bets/urls";
import { useKitThat } from "../bets/useKitThat";
import { ladderTabTitle } from "./LadderBar";
import { noteLadder } from "./ladderBoards";
import { keepRungPages } from "./rungPages";

/** GT-137: the bar's part that comes from bettracker: asked once when the board opens and on ⟳, with the board's Ladder
    widget (one request for both: ladderData.ts), never on a timer. */
export default function LadderBarInfo({ ladder, over, editor }: { ladder: string; over?: string; editor: Editor }) {
  const { kit, failed, again } = useKitThat(drawsLadders);
  const d = useLadder(ladder);
  useEffect(() => {
    if (kit) askForLadder(kit, ladder);
  }, [kit, ladder]);
  useEffect(() => watchBets(), []);
  const facts = useMemo(() => (d.answer ? ladderFacts(d.answer) : null), [d.answer]);
  useEffect(() => {
    if (facts) noteLadder(ladder, facts);
    document.title = ladderTabTitle(ladder);
  }, [facts, ladder]);

  // GT-138: a page for every rung, from bettracker's answer of now only (not the one kept from the last time)
  useEffect(() => {
    if (d.status === "ready" && d.answer) keepRungPages(editor, d.answer);
  }, [editor, d.status, d.answer]);

  // A ladder that is over: its board opens to look at only, as a saved board; a click makes it one to write on.
  const [writes, setWrites] = useState(false);
  // bettracker's own word once it is there (`over` is what it said the last time)
  const ended = d.status === "ready" && facts ? !!facts.ending : !!over;
  const known = ended || d.status === "ready";
  useEffect(() => {
    if (known && !writes) editor.updateInstanceState({ isReadonly: ended });
    // it ends while its board is open: the pen is not taken away
    if (known && !ended) setWrites(true);
  }, [editor, known, ended, writes]);
  const looking = useValue("only looking", () => editor.getIsReadonly(), [editor]);
  const write = () => {
    setWrites(true);
    editor.updateInstanceState({ isReadonly: false });
  };

  const trouble = d.status === "gone" ? "This ladder is not in bettracker any more." : d.status === "failed" || (failed && !facts) ? (facts ? "Old: bettracker did not answer." : "bettracker did not answer.") : null;
  return (
    <>
      <div className="gs-ladder-facts" data-testid="ladder-bar-facts">
        <p>
          {facts && (
            <>
              <b className="gs-ladder-pill" data-tone={facts.pill.tone} data-testid="ladder-bar-pill">
                {facts.pill.label}
              </b>
              <span data-testid="ladder-bar-rung">{facts.rung}</span>
            </>
          )}
          {!facts && !trouble && d.status !== "login" && <span>Getting the ladder…</span>}
          {d.status === "login" && (
            <a href={BETS_LOGIN_URL} target="_blank" rel="noopener" data-testid="ladder-bar-login">
              Log in to bettracker ↗
            </a>
          )}
          {trouble && (
            <span className="gs-ladder-trouble" data-testid="ladder-bar-trouble">
              {trouble}
            </span>
          )}
          <button
            type="button"
            data-testid="ladder-bar-refresh"
            disabled={d.waiting}
            title={d.waiting ? "bettracker was asked a moment ago. It is asked again in a few seconds, by itself." : "Get the ladder from bettracker again"}
            aria-label="Get the ladder from bettracker again"
            onClick={() => (kit ? refreshLadder(kit, ladder) : again())}
          >
            ⟳
          </button>
        </p>
        {!!facts?.goals.length && <p data-testid="ladder-bar-goal">Goal: {facts.goals.join(" · ")}</p>}
        {facts?.from && (
          <p>
            Started from:{" "}
            <a href={facts.from.url} target="_blank" rel="noopener" data-testid="ladder-bar-from">
              {[facts.from.name, facts.from.how].filter(Boolean).join(" · ")}
            </a>
          </p>
        )}
      </div>
      {looking && (
        <div className="gs-ladder-looking" data-testid="ladder-bar-looking">
          This ladder is over. You can look, not write.
          <button type="button" data-testid="ladder-bar-write" title="Lets you write and move things on this board again" onClick={write}>
            Write on it
          </button>
        </div>
      )}
      <nav className="gs-bar-links" aria-label="This ladder's links">
        <a href={`${BETS_LADDERS_URL}?sel=${encodeURIComponent(`rollover:${ladder}`)}`} target="_blank" rel="noopener" data-testid="ladder-bar-ladders">
          Ladders page ↗
        </a>
        <a href={`/bets?sel=${encodeURIComponent(`rollover:${ladder}`)}`} target="_blank" rel="noopener" data-testid="ladder-bar-bets">
          This ladder's bets ↗
        </a>
        {facts?.chat && (
          <a href={facts.chat} target="_blank" rel="noopener" title="This ladder's messages in SelfChat" data-testid="ladder-bar-chat">
            Chat ↗
          </a>
        )}
      </nav>
    </>
  );
}
