/** How see-through `el` really is on screen: its own opacity times every
    parent's up to (not including) `root`. Boardkit fades a card's buttons
    as one group since its BD-3 (v0.0.113), so a hidden button's own opacity
    is 1; only the group's is 0. */
export function shownOpacity(el: Element, root: Element, opacityOf: (e: Element) => number = (e) => Number(getComputedStyle(e).opacity)): number {
  let o = 1;
  for (let n: Element | null = el; n && n !== root; n = n.parentElement) o *= opacityOf(n);
  return o;
}
