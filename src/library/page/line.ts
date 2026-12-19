// GT-74: the top line of Saved boards, shown or hidden ("Hide" at its right end). Remembered in this browser.

export const LINE_KEY = "gauntlet:library:line";

export function readLineHidden(): boolean {
  try {
    return localStorage.getItem(LINE_KEY) === "hidden";
  } catch {
    return false;
  }
}

export function writeLineHidden(hidden: boolean): void {
  try {
    if (hidden) localStorage.setItem(LINE_KEY, "hidden");
    else localStorage.removeItem(LINE_KEY);
  } catch {
    // storage refused: the choice holds until the page closes
  }
}
