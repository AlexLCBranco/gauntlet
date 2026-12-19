// Pure, no DOM; tested in month.test.ts. Months written "2026-11": for the calendar beside a board (GT-48) and the page
// where you pick a board (GT-75).

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** "2026-11" moved by `by` months. */
export function addMonths(month: string, by: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y!, m! - 1 + by, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** "November 2026" for "2026-11". */
export function monthName(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return `${MONTHS[m! - 1]} ${y}`;
}

/** The days of a month's grid, Monday first ("" for the blanks before the 1st). */
export function monthDays(month: string): string[] {
  const [y, m] = month.split("-").map(Number);
  const first = (new Date(Date.UTC(y!, m! - 1, 1)).getUTCDay() + 6) % 7;
  const n = new Date(Date.UTC(y!, m!, 0)).getUTCDate();
  return [...Array<string>(first).fill(""), ...Array.from({ length: n }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];
}

/** Every month you can look at, newest first: from the oldest board's to the newest board's or today's. */
export function monthList(days: readonly string[], today: string): string[] {
  const all = [...days, today].map((d) => d.slice(0, 7)).sort();
  const list: string[] = [];
  for (let m = all.at(-1)!; m >= all[0]!; m = addMonths(m, -1)) list.push(m);
  return list;
}

/** The address of the page where you pick a board, on a month. */
export const monthAddress = (month: string) => `?month=${month}`;

/** The month an address asks for; without one (or one you can't look at), the newest board's. */
export function monthOf(search: string, days: readonly string[], today: string): string {
  const asked = new URLSearchParams(search).get("month");
  if (asked && monthList(days, today).includes(asked)) return asked;
  return ([...days].sort().at(-1) ?? today).slice(0, 7);
}
