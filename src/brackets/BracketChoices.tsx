import { useEffect, useState } from "react";

import { BRACKET_NAMES, type BracketChoice } from "./fill";
import type { CupChoice } from "./footyCups";

const NBA = ["nba-playoffs", "nba-cup"] as const;

/** GT-154, GT-155: which bracket: the NBA's two at once, then the football cups as soon as FootyKit has given its list. */
export function BracketChoices({ busy, failed, onPick }: { busy: boolean; failed?: string; onPick: (choice: BracketChoice) => void }) {
  const [cups, setCups] = useState<readonly CupChoice[] | "loading" | "failed">("loading");
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let gone = false;
    import("./footyCups")
      .then((m) => m.cupChoices())
      .then(
        (list) => !gone && setCups(list),
        (error: unknown) => {
          console.warn("Gauntlet: the football cups didn't load", error);
          if (!gone) setCups("failed");
        },
      );
    return () => {
      gone = true;
    };
  }, [tries]);
  return (
    <>
      <div className="gs-kinds-title">{busy ? "Getting the teams…" : "Which bracket?"}</div>
      {failed && (
        <div className="gw-empty" role="alert">
          {failed}
        </div>
      )}
      <div className="gw-list">
        {NBA.map((kind) => (
          <button key={kind} type="button" role="menuitem" className="gw-item gw-bracket" data-testid={`bracket-${kind}`} disabled={busy} onClick={() => onPick({ kind })}>
            <span className="gw-kind">🏀</span>
            <span>{BRACKET_NAMES[kind]}</span>
          </button>
        ))}
        {cups === "loading" ? (
          <div className="gw-empty" role="status">
            Getting the football cups…
          </div>
        ) : cups === "failed" ? (
          <>
            <div className="gw-empty" role="status">
              The football cups did not load.
            </div>
            <button
              type="button"
              role="menuitem"
              className="gw-item gw-bracket"
              data-testid="bracket-cups-again"
              onClick={() => {
                setCups("loading");
                setTries((n) => n + 1);
              }}
            >
              <span className="gw-kind">⟳</span>
              <span>Try again</span>
            </button>
          </>
        ) : (
          cups.map((c) => (
            <button key={c.comp} type="button" role="menuitem" className="gw-item gw-bracket" data-testid="bracket-football-cup" data-id={c.comp} disabled={busy || !c.ready} onClick={() => onPick({ kind: "football-cup", comp: c.comp })}>
              <span className="gw-kind">⚽</span>
              <span>
                {c.label}
                {!c.ready && " · no teams yet"}
              </span>
            </button>
          ))
        )}
      </div>
    </>
  );
}
