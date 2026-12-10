/** The saved board open now ("/library/?open=<file>"), or null: the list. */
export const openFile = (): string | null => new URLSearchParams(location.search).get("open");

/** Shows the list, or one saved board; the browser's Back goes between them. */
export function go(file: string | null): void {
  history.pushState(null, "", file ? `?open=${encodeURIComponent(file)}` : location.pathname);
  window.dispatchEvent(new PopStateEvent("popstate"));
}
