/** The saved board asked for in the address ("/library/?open=<file>"), or null: the newest. */
export const openFile = (): string | null => new URLSearchParams(location.search).get("open");
