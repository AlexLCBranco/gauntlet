import { read, shared, write } from "../widgets/shared";

// GT-83: the players hidden from the rosters, per team, for every board and page of this browser. Hidden until the owner
// brings a player back: nothing un-hides by itself.

const KEY = "gauntlet:rosters:hidden";
/** The NBA's short name of a team → its hidden players' ids. */
type Hidden = Readonly<Record<string, readonly number[]>>;
const NONE: readonly number[] = [];

const load = (): Hidden => {
  const v = read<unknown>(KEY, {});
  if (!v || typeof v !== "object" || Array.isArray(v)) return {};
  return Object.fromEntries(Object.entries(v).filter(([, ids]) => Array.isArray(ids) && ids.every((id) => typeof id === "number")));
};
const hidden = shared<Hidden>(load);
// hidden in another tab
window.addEventListener("storage", (e) => (e.key === KEY || e.key === null) && hidden.set(load()));

export const useHidden = (team: string): readonly number[] => hidden.use()[team] ?? NONE;

/** Hides players of a team, or brings them back. */
export function setHidden(team: string, ids: readonly number[], hide: boolean) {
  // read again: another tab may have written since
  const all = load();
  const others = (all[team] ?? NONE).filter((id) => !ids.includes(id));
  const next = { ...all, [team]: hide ? [...others, ...ids] : others };
  hidden.set(next);
  write(KEY, next);
}
