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

### GT-55 — Double-clicking a widget never makes a text box
**In short:** A text box is only made by double-clicking empty space on the whiteboard, never on top of a widget.
**Batch:** K
From the owner, 2026-12-13 (picture: an empty text box sitting on a widget): "i shouldnt be able to create a writing box over a widget those should only be created by clicking on open space in the whiteboard".
- A double-click whose point is inside any widget (Slate, football Slate, combined, Bets, board, map, cup table, stats card) makes no text box, also on the widget's empty parts and its edge. The widget's own double-click actions (edit a card, a note) keep working.
- Double-click on empty page space still makes one. Text typed by the text tool chosen on purpose from the toolbar may still be placed anywhere.
**Tests:** e2e: double-click on each widget kind's empty area → no new text shape; on empty space → one.

### GT-56 — The NBA Cup table counts for the page's day
**In short:** A page that holds an NBA Cup table knows its day from that table, so a second page for the same day gets the right day.
**Batch:** K
From the owner, 2026-12-13 (picture: page 15 / 30, "NBA Cup · Group play, Through Wed, Nov 25", shown as "Day: Thu 10 Dec 2026"): "the date of this board is wrong this was a complimentary board/ second page of the board for the final cup group game day".
- Why it happened: a page's day comes from its Slates and Bets widgets (GT-43, `DAY_WIDGET_TYPES`); the Cup table is not in that list, so the page fell back to another guess. Add the Cup table (the day it was put in / is set to) to the widgets that give a page its day. Slates and Bets still win when both are there.
- A page with no day widget at all, made right after a page that has a day by hand or by widget, starts with that neighbour's day instead of the day it was made (it is usually a second page for the same day). "Change day" still overrides everything.
- Saved boards (GT-32) and "Fix days" (GT-45) use the same rule. First find out what the Cup table stores as its day and say in the report what page 15 gets.
**Tests:** unit: `pageDay` with only a Cup table; with a Cup table and a Slate; a new empty page after a dated page. e2e: a page with only the Cup table shows the table's day.

### GT-53 — Bets widget: stack the cards top to bottom, and show the day's plus / minus
**In short:** The Bets widget can show its cards in one column instead of a row, and its title shows how much the day won or lost.
**Batch:** L
From the owner, 2026-12-13 (picture: "Bets · 11/12/2026", four cards in a row): "option of displaying it vertically and the daily +-".
- A switch on the widget (shown on hover / when selected): Row | Column. Column = one card per line, same card size. Saved with the widget, kept by copy and by saved boards.
- Next to the title: the day's result over every settled bet shown, green with "+" or red with "−", in the same money format as the cards. Each kind of money (real, bonus, hypothetical; GT-37) gets its own number, never added together. Pending bets are not counted; a small "2 pending" follows when there are any.
**Tests:** e2e: switch to Column, reload → still Column; a day with one win and three losses shows the right total; pending bets left out.

### GT-54 — "Which Slate": NBA + my football Slate
**In short:** The Slate picker offers one more choice: NBA together with only the football games you picked ("My Slate").
**Batch:** L
From the owner, 2026-12-13: "add nba + my slate for football as one of the options on the gauntlet which slate section".
- In the widget picker's Slate part, next to NBA, football and NBA + football: "NBA + My Slate". It is the combined Slate (GT-24 rules: NBA cards keep their size, NBA first) with the football side being footykit's My Slate (FK-97) for that day. Notes on the football side follow GT-33.
- A day with nothing picked in My Slate shows the NBA part and one line "No football games picked for this day".
**Tests:** e2e: insert it on a day with 2 picked games → NBA cards + those 2 only; hover works on both sides; a day with none picked.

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
