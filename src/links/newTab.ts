// New tabs are opened by clicking a real link, never by `window.open` (owner, 2026-12-19: "nothing here is clickable").
// The owner's AdBlock refuses every tab a page opens with `window.open`, even on a click, and says nothing: the "@", ↗,
// a score, a team, the menu's "Saved boards" all did nothing, while every test browser allowed them. The same browser
// opens a link's own click, also one made by code. So `window.open(url, "_blank", "noopener")` is made to click a link:
// same tab, same `null` back (what "noopener" always gives). Here and not at each caller, because tldraw and the sport
// kits (footykit's scorelines) call `window.open` themselves.

/** Opens `href` in a new tab that knows nothing of this one. */
export function openInNewTab(href: string, rel = "noopener") {
  const a = document.createElement("a");
  a.href = href;
  a.target = "_blank";
  a.rel = rel;
  // not in the page: the click reaches no handler of the whiteboard
  a.click();
}

/** From now on `window.open` for a plain new tab goes through a link. Any other use of it is as before. */
export function installNewTabs() {
  const open = window.open.bind(window);
  window.open = (url, target, features) => {
    if (!url || (target && target !== "_blank") || !/noopener|noreferrer/.test(features ?? "")) return open(url, target, features);
    openInNewTab(String(url), /noreferrer/.test(features!) ? "noopener noreferrer" : "noopener");
    return null;
  };
}
