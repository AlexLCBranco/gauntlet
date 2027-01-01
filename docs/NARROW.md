# Smaller windows: what each page gives up (GT-166)

The rules are calendarkit's (its `docs/NARROW.md`, CK-201). The owner's standing rule (2026-12-31), word for word: "a public
version of any of his sites must work on every screen size, because it is public; a private site only has to fit the screens
he uses". The gauntlet has no public version, so it fits his screens.

Checked by `e2e/narrow.e2e.ts` (what does not fit: `e2e/fit.ts`) at 1900 x 870, 1536 x 890, 1366 x 890, **1280 x 890** (his
small monitor, measured in calendarkit), 1280 x 650, 960 x 870 and 650 (half of the big screen), 640 x 870 and 650 (half of the
small one). A new page, panel or menu goes on its list. `NARROW_LOOK=<folder>` saves a picture of each.

What gives way, in order: empty space; secondary things (to a button or a hover); then things go under each other. Never: a
team's name, the time, the score, the back-to-back mark. A widget on a board keeps the size he gave it.

| Page | 1280 | 960 | 640 |
|---|---|---|---|
| Whiteboard, tools | nothing | nothing on a day's page; tools that do not fit wait in "⋮" | the last tools wait in "⋮" |
| Whiteboard, the day's line | nothing | a "Day ▾" button with the same list | the same |
| Whiteboard, page controls | nothing | two lines | two or three lines |
| An NBA game's board (under 1600) | two rows; a game of the series is one line, without its logos | three rows; the series' games are behind "2–2" | the note has a row of its own; "Back to whiteboard" is "Back" |
| A football match's board (under 1400) | two rows, nothing dropped | three rows, nothing dropped | the competition and the note have rows of their own |
| A ladder's board | nothing | a long name ends in "…" sooner | the same; "This ladder is over" has a row of its own |
| A board in the Library (under 1600) | the sentence "Look only: point at things and click links." | the day over the buttons, its game boards under them | the same |
| The Library's month, Backups, every menu and pop-up | nothing | nothing | nothing |

The styles: `src/games/narrowBar.css` (the bars; their height is `--gs-bar-h`), `src/pages/dayLine.css` and `DayLineBar.tsx`,
`src/pages/pages.css`, `src/library/page/library.css`.

Each page at 1280 x 890: `docs/narrow-1280.jpg` (made-up boards).
