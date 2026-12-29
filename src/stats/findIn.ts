import { plainLetters } from "../injuries/names";

// GT-147: which names a typed text keeps, for the Stats window's boxes (PickOne.tsx). Pure; tested in findIn.test.ts.

/** One line of a box's list. */
export interface Choice {
  readonly id: string;
  readonly name: string;
  /** Other ways it is written ("POR"): found by them too, never shown. */
  readonly also?: string;
  /** Small words after the name, to tell two of the same name apart. */
  readonly hint?: string;
}

/** The choices that have every typed word somewhere in their name, accents and capitals ignored. The ones where a word
    of the name starts with what was typed come first ("la": the Lakers before Atlanta); else their own order. */
export function findIn<C extends Choice>(list: readonly C[], typed: string): readonly C[] {
  const words = plainLetters(typed).split(" ").filter(Boolean);
  if (!words.length) return typed.trim() ? [] : list;
  const starts: C[] = [];
  const inside: C[] = [];
  for (const c of list) {
    const name = ` ${plainLetters(`${c.name} ${c.also ?? ""}`)}`;
    if (!words.every((w) => name.includes(w))) continue;
    (words.every((w) => name.includes(` ${w}`)) ? starts : inside).push(c);
  }
  return [...starts, ...inside];
}
