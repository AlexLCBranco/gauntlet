import { useCallback, useEffect, useState } from "react";

import { ladderFacts, usableLadder, LADDERS_API, LADDERS_URL, type LadderFacts } from "../bets/ladder";
import { BETS_LOGIN_URL } from "../bets/urls";
import { addLadderBoard } from "./ladderBoards";
import "./games.css";

// GT-137: the address of a ladder that has no board (bettracker's Board button): as a game's (NewGameBoard.tsx), nothing
// is made until the click.

async function findLadder(id: string): Promise<LadderFacts | "gone" | "login" | "failed"> {
  try {
    const r = await fetch(`${LADDERS_URL}?id=${encodeURIComponent(id)}`, { cache: "no-cache", credentials: "same-origin" });
    if (r.status === 401) return "login";
    const body = (await r.json()) as { error?: unknown };
    if (r.status === 404 && typeof body?.error === "string") return "gone";
    const answer = r.ok ? usableLadder(body, id, LADDERS_API) : null;
    return answer ? ladderFacts(answer) : "failed";
  } catch {
    return "failed";
  }
}

export default function NewLadderBoard({ ladder }: { ladder: string }) {
  const [got, setGot] = useState<Awaited<ReturnType<typeof findLadder>> | "looking">("looking");
  const look = useCallback(() => {
    setGot("looking");
    void findLadder(ladder).then(setGot);
  }, [ladder]);
  useEffect(look, [look]);
  useEffect(() => {
    // back from logging in, in bettracker's tab
    const back = () => document.visibilityState === "visible" && got === "login" && look();
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [got, look]);
  const facts = typeof got === "object" ? got : null;
  useEffect(() => {
    document.title = `Gauntlet · ${facts?.name ?? "Ladder board"}`;
  }, [facts]);
  return (
    <main className="gs-new-board" data-testid="new-ladder-board" data-ladder={ladder} data-state={facts ? "ready" : (got as string)}>
      <a href="/" data-testid="new-ladder-board-back">
        ‹ Back to whiteboard
      </a>
      {got === "looking" && <p>Looking up this ladder…</p>}
      {got === "gone" && <p>This ladder is not in bettracker any more.</p>}
      {got === "login" && (
        <p>
          <a href={BETS_LOGIN_URL} target="_blank" rel="noopener">
            Log in to bettracker ↗
          </a>{" "}
          first. Then come back here.
        </p>
      )}
      {got === "failed" && (
        <>
          <p>bettracker did not answer.</p>
          <button type="button" data-testid="new-ladder-board-retry" onClick={look}>
            Try again
          </button>
        </>
      )}
      {facts && (
        <>
          <p data-testid="new-ladder-board-text">
            “{facts.name}” has no board yet.
            {facts.picks && (
              <>
                <br />
                Its bets: {facts.picks}
              </>
            )}
          </p>
          <button
            type="button"
            data-testid="new-ladder-board-make"
            onClick={() => {
              addLadderBoard(ladder, facts);
              location.reload();
            }}
          >
            Make a board for this ladder
          </button>
        </>
      )}
    </main>
  );
}
