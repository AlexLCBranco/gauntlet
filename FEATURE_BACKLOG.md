# Feature backlog — gauntlet

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are GT-1, GT-2, ... (never reused; GT is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

Moved here 2026-11-16 from the open parts of `docs/SPEED-SESSION.md` (Parts 7, 10, 11), the Slate track in PROJECT.md
DECISIONS (2026-10-31, steps 4-5) and PROJECT.md section 6 (phase 4). Those docs are now history; this file is the plan.
Speed session Part 8 (write phase 4 decisions, no code) is dropped: its decisions are inside GT-6 below.

General rules for every item: one item at a time, stop and report after each (what changed in one or two lines, test
results in one line), update HANDOFF.md. Testing policy in CLAUDE.md: everything automatable is automated, no manual
checklists, no browser windows left open. tldraw is pinned at 5.5.2: check its own source before relying on behaviour.

## Ready

### GT-14 — Football Slate widget
**In short:** A new Slate widget on the whiteboard showing the day's football matches (footykit's Slate), next to the NBA one.
**Batch:** A
**What:** next to the NBA Slate widget, a Football Slate widget: footykit's Slate for one day, loaded live from footykit's kit at `/football/slatekit/manifest.json`, the same way the NBA Slate widget loads calendarkit's kit (same fallback rule as the NBA widget has). Cards as footykit draws them (561 × 96). Header: "SLATE · 18-11 · Football". Live scores and updates as GT-5. A game counts for the day it starts on in São Paulo time, and a game that starts before 05:00 São Paulo time counts for the day before (owner's rule, 2026-11-21: a late NBA game belongs to the night it is part of; football in South America and Europe never starts that late).
The Combined Slate (football plus NBA) is now GT-21.
**Answered (2026-11-21):** Is a pinned footykit package enough, or should footykit get a kit served at run time like calendarkit's? → A kit served at run time, like calendarkit's (footykit FK-76).
Blocked: waits for footykit FK-76 (footykit serves its Slate kit live).
**Tests:** e2e: the Football Slate widget renders the day's matches; a 04:30 São Paulo start shows on the day before.

### GT-21 — Combined Slate widget (football plus NBA)
**In short:** A new Slate widget on the whiteboard with football and NBA games together in start-time order, a small sport mark on each card.
**Batch:** A
**What:** split from GT-14 (2026-11-21). One Slate with both sports' games sorted by start time, a small sport mark on each card. Can be placed on its own, like NBA only and Football only. Header: "SLATE · 18-11 · NBA + Football". Live scores and updates as GT-5. Cards come from the two kits' single-card exports (footykit FK-77, calendarkit CK-34).
**Answered (2026-11-21):** footykit's cards are 561 × 96 and calendarkit's 509 × 78: how do the two sit in one grid? → Neither card changes size (the NBA card must stay 509 × 78). Every cell of the grid is 561 × 96; an NBA card sits centred in its cell with empty space around it.
**Answered (2026-11-21):** Which games are "18-11" in a combined Slate? → A game counts for the day it starts on in São Paulo time, and a game that starts before 05:00 São Paulo time counts for the day before (owner's rule, 2026-11-21: a late NBA game belongs to the night it is part of; football in South America and Europe never starts that late). So "18-11" is every football match and every NBA game that starts from 05:00 on the 18th to just before 05:00 on the 19th, São Paulo time.
Blocked: waits for footykit FK-77, calendarkit CK-34, gauntlet GT-14.
**Tests:** e2e: the combined widget is in start-time order with both sports and a sport mark on every card; an NBA game starting 01:00 São Paulo time on the 19th shows under 18-11; NBA cards are 509 × 78 inside 561 × 96 cells.

### GT-16 — Countdown button in the Slate widgets
**In short:** The Slate widgets on the whiteboard get the same "⏱ Countdown" button as calendarkit and footykit, opening halftime-timer counting down to the first game.
**Batch:** B
**What:** after calendarkit CK-22 (and footykit FK-61 for the football / combined Slate, GT-14) ship, bump the pinned packages and make sure the button works inside the widgets (opens halftime-timer in a new tab, doesn't interfere with selecting or dragging the widget). Combined Slate: counts to the first game of either sport.
Blocked: waits for calendarkit CK-22, footykit FK-61 (FK-61 is for the football and combined Slates).
**Tests:** e2e: the button is in the NBA Slate widget and its link points to halftime-timer with the right time.

### GT-22 — Past-season games in the Slate widget's season-series popup are clickable
**In short:** In the Slate widget on the whiteboard, the past-season games of the season-series popup open NBA.com in a new tab, as in calendarkit.
**Batch:** B
**What:** the popup comes from calendarkit's kit (`kit.useSeriesPopup` in `src/slate/hover.tsx`), so the links arrive with calendarkit CK-35. After it ships: bump the pinned calendarkit package (the fallback) and make sure a click on a past-season square inside the widget opens the link in a new tab and doesn't select or drag the widget.
Blocked: waits for calendarkit CK-35.
**Tests:** e2e: in the NBA Slate widget, open the season-series popup, switch to an earlier season; each square is a link to `nba.com/games?date=` and clicking it leaves the widget unselected and in place.

### GT-6 — Cards go anywhere
**In short:** Cards become real whiteboard objects you can grab and move anywhere, in or out of lists.
**Batch:** C
Build one step at a time (docs/GT-6-PLAN.md), stopping to report after each.
Owner's decisions (2026-10-20, 2026-11-12):
- Cards become real whiteboard objects: directly clickable, draggable, selectable by box and lasso, no double-click
  to enter a board first. No interim "two clicks" mode.
- A board works like a frame: a named container, moved by its title AND by the gaps between its lists, or by
  selecting it. Dragging a board's corner still scales everything together.
- A card dropped on the empty page leaves its list and lives only on the whiteboard until dropped into a list again.
  If its board has a linked map, the card leaves the map too.
- A copied card is a new, independent card.
- While dragging a card, a line shows where it will land and the target list is highlighted.
- Ctrl+Z on the whiteboard undoes a card move that also changed Boardkit data, in one step.
- Every card change on the whiteboard saves to Boardkit too (same live board in /boardkit).
Scope cut 2026-11-21 (owner, chat): GT-6 is only the four steps in docs/GT-6-PLAN.md (pick and move cards, cards
leave their list, copy and delete, speed and clean-up). Arrows on a card, things stuck to a card and arrows on a
map box are now GT-18, GT-19, GT-20 under Held: decided after the owner has used GT-6 for real.
**Answered (2026-11-21):** How do you edit a card's text without entering the board first? → Double-click the card.
**Answered (2026-11-21):** A card dragged out of a board scaled to 50%: small or full size? → It stays small; dropped into another board, it takes that board's size.
Owner said "go" 2026-11-21, steps OK'd. Step 1 (pick and move cards) and step 2 (cards leave their list) built 2026-11-21; steps 3-4 wait for the owner's word, one at a time.

### GT-23 — A link opens the page of a given day
**In short:** Opening gauntlet with a day in the address (for example from bettracker) jumps straight to the whiteboard page named with that day, or says there is no board for it.
**Batch:** D
**What:** from the owner, 2026-11-24. He wants to click a day in bettracker and land on that day's whiteboard page. The whiteboard lives in this browser's IndexedDB under gauntlet's address, so another site cannot look inside it: the link can only carry the day, and gauntlet finds the page. His stopgap until a better system: he names each daily page with its day by hand (page rename already exists).
- Address: `/?date=YYYY-MM-DD` on the whiteboard's own address. Read once when the whiteboard has loaded; it wins over the page remembered for a reload (`src/pages/rememberPage.ts`). After the jump (or the miss) the `date` part is removed from the address without a reload, so a later reload behaves as today.
- Which page is "that day's": the page whose NAME has that day in it. Accepted ways of writing the day in a name, with any other text around it ("24/11 NBA" counts): `24/11/2026`, `24/11/26`, `2026-11-24`, and `24/11` with no year. Leading zeros optional (`5/11` = `05/11`). Day first, then month, always.
- A name with no year matches that day and month of any year. If more than one page matches, a name with the right year wins over a name with no year; if still more than one, open the one furthest down the page list.
- Found: switch to that page, nothing else changes (no selection, no edit, nothing saved by the jump itself).
- Not found: stay on the page it would have opened anyway and show a short note that goes away by itself: "No board for 24/11/2026". Same note, with the text typed, when `date` is not a real day ("No board for <text>"). Never an error screen.
- No new button or menu in gauntlet for this item.
**Tests:** unit: the name matching (each accepted way, text around the day, no-year names, the tie rules, not-a-day input). e2e with throwaway pages: name a page "24/11/2026", open `/?date=2026-11-24`, land on it and the address no longer has `date`; open a day with no page, see the note and stay put; two matching pages, the right one opens.

## Held (needs the owner's "go"; never built from "build the backlog")

### GT-18 — Arrows attach to one card
**In short:** An arrow's end can snap to a single card and stays on it wherever the card goes.
**What:** after GT-6. An arrow's end snaps to a single card (in a list or free on the page) and stays attached when
the card, its list or its board moves, and when the card changes list. Deleting the card deletes its arrows.
**Tests:** e2e: attach, then move card / list / board / to another list / out to the page; delete card.

### GT-19 — Things stick to a card
**In short:** Text, shapes, pictures or drawings can be attached to a card and then follow it everywhere.
**What:** after GT-6. Anything can be attached to a card (owner, 2026-11-21); it follows the card through list
moves, board moves and scaling, and is deleted with it.
**Open question (not asked yet: the owner decides after using GT-6 for real, 2026-11-21):** how does a thing get
attached: by dropping it on top of the card (and dragging it off lets go), or some other way? If the owner says "go"
before answering, don't build: put a `Blocked:` note with this question.
**Tests:** e2e: attach each kind; follows through list moves, board moves, scaling; delete; detach; undo.

### GT-20 — Arrows attach to one box of a map
**In short:** An arrow's end can snap to a single box inside a Linkkit map and stays on it.
**What:** after GT-18. Same as GT-18, for a single box inside a map on the whiteboard. Needs a Linkkit release.
**Open question (not asked yet: the owner decides after using GT-6 and GT-18 for real, 2026-11-21):** do only arrows
attach to map boxes, or do boxes also become objects picked with one click, like cards? If the owner says "go" before
answering, don't build: put a `Blocked:` note with this question.
**Tests:** e2e: attach; edit the map so the box moves; move/scale the map; delete the box.
