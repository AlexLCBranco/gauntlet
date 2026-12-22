import { useEffect, useState } from "react";

import { getTeamOf, searchPlayers } from "../stats/getGames";
import { shortName, teamName } from "./injuries";
import { setWatched } from "./injuriesData";

/** GT-80: "+ Watch a player" in the widget's bar: any NBA player by name (ESPN's search), also one on no injury list. */
export function WatchPlayer({ playsToday }: { playsToday?: (team: string) => boolean }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [found, setFound] = useState<{ espn: string; name: string }[] | null>(null);
  const [note, setNote] = useState("");

  useEffect(() => {
    const t = text.trim();
    setFound(null);
    if (t.length < 2) return;
    let on = true;
    const timer = setTimeout(() => {
      setNote("Looking on ESPN…");
      searchPlayers(t).then(
        (list) => {
          if (!on) return;
          setFound(list);
          setNote(list.length ? "" : "No NBA player with that name.");
        },
        () => on && setNote("ESPN did not answer. Try again in a moment."),
      );
    }, 250);
    return () => {
      on = false;
      clearTimeout(timer);
    };
  }, [text]);

  const add = (p: { espn: string; name: string }) => {
    setNote(`Adding ${p.name}…`);
    setFound(null);
    getTeamOf(p.espn).then(
      (team) => {
        if (!team) return setNote(`${p.name} is on no NBA team now.`);
        setWatched({ id: p.espn, name: shortName(p.name), full: p.name, team }, true);
        setText("");
        setNote(playsToday && !playsToday(team) ? `Watching ${p.name}. The ${teamName(team)} do not play on this day, so he shows on a day they do.` : `Watching ${p.name}.`);
      },
      () => setNote("ESPN did not answer. Try again in a moment."),
    );
  };

  return (
    <div className="gin-watch" onPointerDown={(e) => open && (e.target as Element).tagName === "INPUT" && e.stopPropagation()}>
      <button
        type="button"
        className="gs-slate-notes"
        aria-expanded={open}
        title="Watch a player by name, also one who is not hurt"
        data-testid="injuries-watch"
        onClick={() => {
          setOpen(!open);
          setText("");
          setNote("");
        }}
      >
        + Watch a player
      </button>
      {open && (
        <div className="gin-watch-box" data-testid="injuries-watch-box">
          <input
            autoFocus
            data-testid="injuries-watch-name"
            placeholder="Type a name, like Brunson"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setNote("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && found?.[0]) add(found[0]);
              else if (e.key === "Escape") setOpen(false);
            }}
          />
          {found?.map((p) => (
            <button key={p.espn} type="button" data-testid="injuries-watch-found" onClick={() => add(p)}>
              {p.name}
            </button>
          ))}
          {note && <div data-testid="injuries-watch-note">{note}</div>}
        </div>
      )}
    </div>
  );
}
