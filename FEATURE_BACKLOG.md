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
**Unblocked (2026-12-15):** boardkit BD-10 shipped (v0.0.120)
**Answered (2026-12-16):** boardkit BD-10 (shipped) gives cards and list titles BoardKit's own bar with the board's 8 colours (slate, red, orange, yellow, green, teal, blue, purple), and it can save only those 8; GT-40's bar has the whiteboard's colours, the dark ones, your own colours and a link. Use BoardKit's bar and its 8 colours as they are, or first a BoardKit item so cards take the whiteboard's colours? - Bring BoardKit's new card text in (the pinned package). Inside a board on the whiteboard, and in a card free on the page, selecting words shows the same bar as GT-40 (the whiteboard's colours, bold, italic, underline, strikethrough, highlight) and changes only those words. - Saved with the page, kept by copy / paste and duplicate, by the saved boards (GT-32) and in the PNG export. One undo step per change. Old boards open unchanged. → BoardKit item first: cards and list titles must accept any colour (whiteboard's colours, dark ones, custom) plus highlight, not just the 8. GT-52 waits for it, then uses the GT-40 bar as specced.
Blocked: waits for boardkit BD-11
**Tests:** e2e: colour two words of a board card, reload → still coloured; the same in a list title and a free card;
copy / paste keeps it; export shows it; undo; a board made before this item still opens.

### GT-63 — The Slate on the whiteboard gets CalendarKit's new header and pop-ups
**In short:** A Slate on the whiteboard reads "SLATE · Wed 16-12 · NBA", shows one "Both: back-to-back meeting…" line, and a click keeps a pop-up open.
**Batch:** Q
From the owner, 2026-12-16 (his screenshot of the header was the whiteboard's Slate).
Blocked: waits for calendarkit CK-85, calendarkit CK-86, calendarkit CK-87, calendarkit CK-88
- Move CalendarKit's pinned copy to the version that has all four. Every Slate kind (NBA, NBA + Football, NBA + My Slate, saved boards) shows the weekday in its top line; the Football part of the line is FootyKit's and is not changed here.
- A click on a chip inside a Slate pins its pop-up (CK-88) only if that click does not select or move the Slate in a way the owner would notice; if it does, leave hover as it is and say so in the report.
**Tests:** e2e: the NBA Slate's top line has the weekday; the combined Slate's too; older Slate tests follow the new line.

### GT-64 — NBA + Football Slate: the football matches fill the empty spot after the last NBA game
**In short:** On the "NBA + Football" Slate the football matches carry on right after the last NBA game, in the same grid, with no empty spot and no new row just for football.
**Batch:** Q
From the owner, 2026-12-16, with a screenshot of the 16-12 NBA + Football Slate (13 NBA games, 5 football): "u can see that this is fucked up still, i thot we fixed it on an earlier batch".
**Answered (2026-12-16):** which part is it: A) the empty spot next to Lakers @ Wolves (GT-57 filled that spot only on "NBA + My Slate", this Slate still has "FOOTBALL · 5" starting on a new row), B) the Slate's selection box being bigger than the Slate, C) football team names cut short ("Bournemou…"), or D) something else (say what)? → A. The owner's picture, a dot for an NBA game and a 1 for a football match, 8 NBA and 4 football in 3 columns: today it is "... / ... / .. / 111 / 1", he wants "... / ... / ..1 / 111".
- Do on "NBA + Football" exactly what GT-57 did on "NBA + My Slate": the football matches continue in the NBA games' grid, starting in the free spot next to the last NBA game, each the size of an NBA card with the small "⚽ Football" mark; Columns and "Last row" count all the cards together. Use GT-57's code, not a second copy of it.
- Owner, 2026-12-16: in this shared grid the football cards "could adjust a little", so fitting them to the NBA card's size (the stadium line moving or going into the hover, as on "NBA + My Slate") is fine.
- The "FOOTBALL · n" line that starts football on a new row goes, as on "NBA + My Slate"; the top line keeps "NBA + Football". If "NBA + My Slate" shows the two counts somewhere, show them the same way here.
- A night with no NBA games, or no football, looks as it does today. Notes, marks, hide scores, hover windows and the saved boards keep working on both kinds of card.
**Tests:** e2e: a night with 13 NBA games and 5 football matches in 2 columns: the first football card sits beside the last NBA card, no empty spot before the last row; 8 + 4 in 3 columns gives rows of 3, 3, 3, 3; Columns 1 · 2 · 3 and "Last row" still work; a Slate already on a board reflows the same way after reload.

### GT-65 — Game boards: the "GAME Spurs @ Cavs" label glitches
**In short:** The small "GAME Spurs @ Cavs" label misbehaves; the owner has to say how before it can be fixed.
**Batch:** Q
From the owner, 2026-12-16, with a screenshot of the label (dark box, "GAME", "Spurs @ Cavs", two faint ticks): "these are glitching".
Blocked: what does the glitch look like: A) the label flickers or jumps, B) it shows the wrong game or stays after leaving, C) the two ticks at its right are wrong, or D) something else (say what, and where on the whiteboard it happens)?
**Tests:** written with the answer.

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
