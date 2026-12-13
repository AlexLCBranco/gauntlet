import { useMemo, useState } from "react";

import { guessDays, type FixBoard, type Guess } from "../fixDays";
import { listedDay, longDay, type ListedBoard } from "../list";
import { setCopyDay } from "../shelf";
import { Thumb } from "./Thumb";

/** GT-45: the boards "Fix days" asks about, with what to guess from; the others count as neighbours. */
export function fixGuesses(boards: readonly ListedBoard[]): Guess[] {
  const all: FixBoard[] = boards.map((b) => ({
    file: b.file,
    order: b.order ?? "",
    savedAt: b.savedAt,
    savedDay: listedDay({ day: null, savedAt: b.savedAt }),
    known: b.fix ? null : listedDay(b),
    widgets: b.fix?.widgets ?? [],
    texts: b.fix?.texts ?? [],
  }));
  return guessDays(all);
}

/**
 * GT-45: "Fix days". Each old board whose day is only a guess from when it
 * was saved, oldest page first: its picture, the day guessed, "Yes" and
 * "Change day". "Not sure" marks the guesses to look at first. Saying yes
 * sets the day by hand (GT-43), so it sticks.
 */
export function FixDays({ boards, onDone, onClose }: { boards: readonly ListedBoard[]; onDone: () => void; onClose: () => void }) {
  const guesses = useMemo(() => fixGuesses(boards), [boards]);
  const byFile = useMemo(() => new Map(boards.map((b) => [b.file, b])), [boards]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [changing, setChanging] = useState<string | null>(null);

  const yes = async (list: readonly { file: string; day: string }[]) => {
    setBusy(true);
    setProblem(null);
    for (const { file, day } of list) {
      const p = await setCopyDay(file, day);
      if (p) {
        setProblem(p);
        break;
      }
    }
    setBusy(false);
    onDone();
  };

  return (
    <section className="lib-fix" data-testid="fix-days" aria-label="Fix days">
      <header className="lib-fix-head">
        <h2>Fix days</h2>
        <button type="button" className="lib-fix-close" onClick={onClose}>
          Close
        </button>
      </header>
      <p className="lib-lead">These boards only know the day they were saved. Here is our guess for each one. Is it right?</p>
      {problem && <p className="lib-note">{problem}</p>}
      {!guesses.length && <p className="lib-note">Every board knows its day now.</p>}
      {guesses.length > 0 && (
        <button type="button" className="lib-fix-all" data-testid="fix-days-all" disabled={busy} onClick={() => void yes(guesses)}>
          Yes to all
        </button>
      )}
      <ul className="lib-list">
        {guesses.map((g) => {
          const b = byFile.get(g.file)!;
          return (
            <li key={g.file} className="lib-fix-item" data-testid="fix-day" data-file={g.file} data-day={g.day} data-sure={g.sure ? "yes" : "no"}>
              <Thumb file={b.file} has={!!b.picture} day={longDay(g.day)} />
              <span className="lib-day">{longDay(g.day)}</span>
              <span className="lib-name">
                {b.page}
                {!g.sure && (
                  <span className="lib-unsure" data-testid="fix-day-unsure">
                    Not sure
                  </span>
                )}
              </span>
              <span className="lib-fix-buttons">
                <button type="button" disabled={busy} onClick={() => void yes([g])}>
                  Yes
                </button>
                {changing === g.file ? (
                  <input
                    type="date"
                    aria-label="Change day"
                    data-testid="fix-day-input"
                    defaultValue={g.day}
                    autoFocus
                    onKeyDown={(e) => e.key === "Escape" && setChanging(null)}
                    onChange={(e) => {
                      if (!e.target.value) return;
                      setChanging(null);
                      void yes([{ file: g.file, day: e.target.value }]);
                    }}
                  />
                ) : (
                  <button type="button" disabled={busy} onClick={() => setChanging(g.file)}>
                    Change day
                  </button>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
