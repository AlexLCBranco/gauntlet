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
