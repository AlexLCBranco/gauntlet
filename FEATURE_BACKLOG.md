# Feature backlog — gauntlet

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are GT-1 and up: a new item takes the highest GT number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; GT is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Moved here 2026-11-16 from the open parts of `docs/SPEED-SESSION.md` (Parts 7, 10, 11), the Slate track in PROJECT.md
DECISIONS (2026-10-31, steps 4-5) and PROJECT.md section 6 (phase 4). Those docs are now history; this file is the plan.
Speed session Part 8 (write phase 4 decisions, no code) is dropped: its decisions are inside GT-6 below.

General rules for every item: one item at a time, stop and report after each (what changed in one or two lines, test
results in one line), update HANDOFF.md. Testing policy in CLAUDE.md: everything automatable is automated, no manual
checklists, no browser windows left open. tldraw is pinned at 5.5.2: check its own source before relying on behaviour.

## Ready


### GT-52 — Board cards and list titles: colour only the words you selected
**In short:** Select a few words in a board's card or list title on the whiteboard and make just those red, bold and so on.
From the owner, 2026-12-12 (split from GT-40: "Text boxes now, cards later").
Blocked: waits for boardkit BD-10
- Bring BoardKit's new card text in (the pinned package). Inside a board on the whiteboard, and in a card free on the
  page, selecting words shows the same bar as GT-40 (the whiteboard's colours, bold, italic, underline,
  strikethrough, highlight) and changes only those words.
- Saved with the page, kept by copy / paste and duplicate, by the saved boards (GT-32) and in the PNG export. One undo
  step per change. Old boards open unchanged.
**Tests:** e2e: colour two words of a board card, reload → still coloured; the same in a list title and a free card;
copy / paste keeps it; export shows it; undo; a board made before this item still opens.

### GT-53 — Bets widget: stack the cards top to bottom, and show the day's plus / minus
**In short:** The Bets widget can show its cards in one column instead of a row, and its title shows how much the day won or lost.
**Batch:** L
From the owner, 2026-12-13 (picture: "Bets · 11/12/2026", four cards in a row): "option of displaying it vertically and the daily +-".
Blocked: waits for bettracker BT-99 (owner, 2026-12-14: "Bettracker first": the day's cards carry no won / lost amount yet)
- A switch on the widget (shown on hover / when selected): Row | Column. Column = one card per line, same card size. Saved with the widget, kept by copy and by saved boards.
- Next to the title: the day's result over every settled bet shown, green with "+" or red with "−", in the same money format as the cards. Each kind of money (real, bonus, hypothetical; GT-37) gets its own number, never added together. Pending bets are not counted; a small "2 pending" follows when there are any.
**Tests:** e2e: switch to Column, reload → still Column; a day with one win and three losses shows the right total; pending bets left out.

### GT-57 — NBA + My Slate: the football matches fill the empty spot after the last NBA game
**In short:** On the "NBA + My Slate" widget the picked football matches continue in the same grid, starting in the free spot next to the last NBA game, and the column choice counts for all of it.
**Batch:** M
From the owner, 2026-12-14 (picture: 11 NBA games in 2 columns, the spot right of "Pelicans @ Lakers" empty, then a separate "MY SLATE · 1" strip under it with Hull v Spurs): "the football slate should fill that open space on the right side of the last game of the nba slate ... and collumn flexible too they should work as one slate".
This changes GT-25 (one block per sport) for the "NBA + My Slate" kind (GT-54) only. "NBA + Football" (all matches) keeps its two blocks: it can hold many matches.
- One grid: the NBA games first, in their order, then the picked football matches straight after, so the first match sits in the free spot of the last NBA row when there is one. No "MY SLATE" heading line and no gap between the sports; a football card carries a small "Football" mark instead.
- NBA cards keep their size (owner, 2026-12-08: NBA is the priority). A football card takes exactly one spot of the grid: same width and height as an NBA card, notes box included (GT-33), its content fitted inside.
- The 1 / 2 / 3 columns switch (GT-34) lays out all the cards together, and its "last row: left / middle / right" choice applies to the last row of the whole grid.
- Everything the cards do today still works: hover, notes, hide scores, links, the day's arrows.
**Tests:** e2e: 11 NBA games + 1 match in 2 columns → the match is in row 6, column 2, same box size as its neighbour; 3 columns → all 12 in 4 full rows; 10 NBA games + 1 match → the match starts a new row; hover and notes work on the match; "NBA + Football" still shows two blocks.

### GT-58 — Stats card: drop the line that explains MIN, PTS, REB, AST
**In short:** The stats card no longer explains its short column names; the "Numbers from ESPN on ..." line stays.
**Batch:** M
From the owner, 2026-12-14 (picture: "Deni Avdija · Last 5 games"): "the description explaining what the abrreviations mean is unecessary but keep the numbers from espn thing".
- Remove the "MIN = minutes · PTS = points · REB = rebounds · AST = assists" line from `StatsWidget.tsx`. The column heads keep the full word on hover.
- "Numbers from ESPN on <day>." stays (and its "ESPN did not answer ..." form). "Click a game to see its full box score on ESPN." stays: he did not ask to remove it.
- The card gets shorter by that line; nothing else moves.
**Tests:** e2e: the card shows no "= minutes" text, still shows the "Numbers from ESPN" line; hovering "REB" shows "rebounds".

### GT-59 — "Hide scores" also hides the green and red of the stretch pop-up
**In short:** When a Slate widget hides its scores, the busy-stretch pop-up does not give results away with its new green and red squares.
**Batch:** M
Blocked: waits for calendarkit CK-78
From Claude, 2026-12-14, a consequence of the owner's CK-78 (green for wins, red for losses in the 3in4 / 4in6 pop-up): without this, "Hide scores" would leak who won.
- Bring in the calendarkit package with CK-78. While a Slate widget has "Hide scores" on (`src/slate/hideScores.tsx`), squares with `data-result` are drawn in the not-played colour; a game opened with "Show score" gets its colour back; "Show scores" brings them all back.
**Tests:** e2e: scores hidden → no green or red square in the pop-up; "Show scores" → they return.

### GT-60 — A board for every NBA game
**In short:** Each NBA game on a Slate gets a "Board" button that makes, or opens, a whiteboard just for that game, with as many pages as he wants.
**Batch:** N
From the owner, 2026-12-14 (promoted from I-9): "the option of creating a board for each game and every one of those board would have the option of having multiple pages cause thats where the real rambling and writing starts". NBA only for now: "nba first man ill eventually start translating stuff from calendarkit to footykit". Plan agreed in chat.
How it is stored (found in the code): the whiteboard is one tldraw document under one `persistenceKey` (`Whiteboard.tsx`), and the 7-page rule (`library/keep.ts`) is about that document. A game board is a document of its own, with its own key made from the game's id. It is never pages inside the main whiteboard.
- **The button:** on every NBA card of the Slate widgets (NBA, NBA + Football, NBA + My Slate), drawn by the gauntlet over the card the way "Show score" is, shown on hover. A game that already has a board shows a small mark all the time. Football cards get nothing yet.
- **Opening:** the button opens the app at an address of its own for that game (the game's id in it). It is the same whiteboard, with every tool and widget, on that game's document. A thin strip on top says "‹ Back to whiteboard" and the game and day ("Knicks @ Rockets · 14 Dec"); the browser's back button and the tab's title follow.
- **The first time:** the board is made on that click, never before. Page 1 starts with that game's own card on it, if the Slate kit can draw one game alone; if it cannot, page 1 starts empty and the report says so (no calendarkit change from this repo).
- **Pages:** as many as he wants, added and flipped as on the whiteboard. The 7-page rule and the move to Saved boards do not touch a game board. Its day is the game's day.
- **Speed (his standing rule; measured):** the main whiteboard loads nothing of any game board, and a game board does not load the main whiteboard's document. With 50 game boards in the browser, the main whiteboard's start is no slower than with none (perf test, before / after numbers in the report).
- **Until GT-61 is built** a game board is not in the backup: the strip says so in plain words ("Not in your backup yet"). Do not hide this.
**Tests:** e2e: click Board on a game → own address, strip with the right game and day, page 1 as above; draw, add two pages, reload → all there; back → the main whiteboard is unchanged and still has its own pages; the card now shows the mark; a second game's board is separate; the 7-page rule moves nothing out of a game board; the perf test above.

### GT-61 — Game boards are backed up, listed and can be deleted
**In short:** Game boards go into the backup like everything else, and one list shows them all by day.
**Batch:** O
From the owner's rules: nothing he writes may be lost (2026-12-08: the save "should never freeze anything", revisiting boards matters a lot). GT-60 alone leaves game boards outside the backup; this closes it. Plan agreed in chat, 2026-12-14.
- **Backup:** the folder backup and the backup file hold every game board (its pages and its pictures), and a restore brings them all back. First check what today's backup already carries (the archive store's notes say the backup file takes every IndexedDB database; the folder backup may not): report what was found, then close the gap. The "Not in your backup yet" line of GT-60 goes away only when a test proves a full round trip.
- **Pictures:** the "make pictures smaller" job (`images/smaller.ts`, which works per document) covers game boards too.
- **The list:** "Game boards" in the main menu and on the Saved boards page: every game board, newest day first, as "14 Dec · Knicks @ Rockets · 3 pages"; a click opens it. In Saved boards, a day that has game boards shows them under that day's board.
- **Delete:** from the list, with an "are you sure?" that names the game and its page count. A deleted board's mark leaves the card.
- A link to a game that has no board opens a small page with "Make a board for Knicks @ Rockets" and makes nothing until he clicks, so a stray link never leaves an empty board behind.
**Tests:** e2e (throwaway data): make two game boards with drawings and a picture → back up → wipe the browser's data → restore → both open with every page and picture; the list shows both with the right day and page count; delete one → gone from the list, the card's mark and the next backup; a link to a game with no board makes nothing until the click. Unit: the list's order and words.

## Held (needs the owner's "go"; never built from "build the backlog")

### GT-18 — Arrows attach to one card
**In short:** An arrow's end can snap to a single card and stays on it wherever the card goes.
**What:** after GT-6. An arrow's end snaps to a single card (in a list or free on the page) and stays attached when
the card, its list or its board moves, and when the card changes list. Deleting the card deletes its arrows.
**Tests:** e2e: attach, then move card / list / board / to another list / out to the page; delete card.

### GT-20 — Arrows attach to one box of a map
**In short:** An arrow's end can snap to a single box inside a Linkkit map and stays on it.
**What:** after GT-18. Same as GT-18, for a single box inside a map on the whiteboard. Needs a Linkkit release.
**Open question (not asked yet: the owner decides after using GT-6 and GT-18 for real, 2026-11-21):** do only arrows
attach to map boxes, or do boxes also become objects picked with one click, like cards? If the owner says "go" before
answering, don't build: put a `Blocked:` note with this question.
**Tests:** e2e: attach; edit the map so the box moves; move/scale the map; delete the box.
