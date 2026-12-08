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


### GT-24 — The NBA + Football Slate does everything the single Slates do
**In short:** On the combined Slate every card hovers, clicks and takes notes exactly like the NBA Slate and the Football Slate.
**Batch:** A
Blocked: hover and clicks on the NBA cards are built (2026-12-07, REPORTS.md has the list). What is left needs your answers: (1) Notes: an NBA card with its note box is much wider than its 561 × 96 cell, and this item says sizes do not change; where do the notes go, or do they wait for GT-25? (2) The Football Slate itself takes nothing from the pointer today (no hover, no click, no notes), so the football cards already match it; should football cards hover and click, on both Slates? (3) Archive files freeze no sport Slate today (Football or NBA + Football); build that here? (4) "Hide scores / Show score" and "⋯" are on no Slate widget today; what should they do?

From the owner, 2026-12-07: "the combined slates have to be hoverable and have every other function that the usual
slates have". Checked that day: `SportSlateWidget.tsx` draws the NBA cards with calendarkit's `SlateGame` but has none
of what `SlateWidget.tsx` wires up for them (hover popups, notes).
- List every behaviour of the NBA Slate widget (`SlateWidget.tsx`) and of the Football Slate, then make each one work
  on the combined Slate: hover popups (back-to-back, 3-in-4, season series with ◀ and clickable games, streak,
  football's last / next squares and any other), their closing rules (GT-9: one popup at a time, close within
  100 ms, close on pan / zoom), every click (team, game, links, ⋯), notes with ⇄ PRE / LIVE / POST (GT-4, GT-11),
  Hide scores / Show score, live scores and new kits arriving (GT-5), frozen boards, copy.
- Put that list in the report with a tick per behaviour. Anything that cannot work gets a `Blocked:` line saying why.
- Owner, 2026-12-07: "it should work just like the individual slate, no differences", only the design may differ
  slightly. Any difference left at the end is a bug, not a choice.
- Card sizes and the layout do not change here (layout is GT-25).
- Tests: e2e on a combined Slate for each behaviour, reusing the single Slates' checks.

### GT-26 — gauntlet-home.vercel.app/bets opens bettracker
**In short:** bettracker opens at gauntlet-home.vercel.app/bets, like /calendar and /football.
**Batch:** B

From the owner, 2026-12-07: the bet cards of bettracker will "mainly be displayed in the gauntlet whiteboard", as a
live widget like the Slate (plan agreed in chat; bettracker BT-80 to BT-83). bettracker's bets sit behind a password
on its own address; served under gauntlet's address, its login is valid for the whiteboard.
Blocked: waits for bettracker BT-80
- `vercel.json`: `/bets`, `/bets/` and `/bets/:path+` rewrite to bettracker's production address (written in
  bettracker's README.md by BT-80), as the other apps. Same for the local setup (`scripts/dev-proxy.mjs`, e2e site).
- Logging in at `/bets` works and stays logged in (the cookie comes back through the rewrite).
- The backup page and the whiteboard are untouched; bettracker keeps nothing in this site's browser storage.
- Tests: `/bets` answers bettracker's page through the local proxy; the other apps' rewrites still work.

### GT-27 — Bets widget: a day's bets from bettracker as cards on the whiteboard
**In short:** A new "Bets" button next to Slate puts a day's bets on the page as bettracker's own cards, sized and moved like a Slate.
**Batch:** C

From the owner, 2026-12-07 (see GT-26). His rule for this, same day: "its gonna have to be really smooth man it cant
slow down the website".
Blocked: waits for gauntlet GT-26, bettracker BT-81, bettracker BT-82
- Built like the Slate (`src/slate/`): its own folder, a tldraw shape scaled like a picture whose box follows the
  content, the cards drawn by bettracker's betkit loaded at run time from `/bets/betkit/manifest.json` (bettracker
  BT-82) with the data from bettracker's one-day read (BT-81). A card redesign in bettracker reaches the whiteboard
  with bettracker's deploy.
- Inserting: a "Bets" button on the toolbar next to Slate. The widget is pinned to a day when inserted and never
  follows "today" by itself: the day in the page's name when it has one (`src/pages/dayLink.ts` reads it), otherwise
  today, where a day runs until 5:00 (bettracker's rule, BT-43). It arrives at a size that fits the page.
- Read only in this item: no settling or editing from the board. The widget's title (the day) opens `/bets` in a
  new tab.
- Empty and failing states, never an empty box: "No bets on dd/mm"; not logged in → "Log in to bettracker" opening
  `/bets/login`; bettracker unreachable → the last cards it had, marked as old (as `widgetfail.e2e.ts` covers for
  the others).
- Works with what every widget has: copy / paste / delete, undo, lasso, PNG export (`exportStyles.tsx`), frozen
  boards (GT-10), the backup file.
- Speed, the owner's rule, each one a test:
  - A page without a Bets widget loads none of this (no kit, no stylesheet, no request).
  - The widget draws at once from the last answer kept in this browser; the network never holds up drawing, panning
    or page changes.
  - One request per day however many widgets show that day; widgets on other pages ask nothing.
  - `perf.e2e.ts`, as for the Slate: a page with 3 Bets widgets (20 cards each) and a board zooms, pans and follows
    the pointer as smoothly as the same page without them; a file with one on each of 30 pages opens about as fast
    as without.
- Tests: e2e with a stand-in for `/bets` (fixture answers and a fixture kit): insert, the pinned day, each state
  above, export, frozen; the speed tests above.

### GT-28 — The Bets widget stays live
**In short:** Settle or edit a bet in bettracker and the cards on the whiteboard show it when you come back to the tab, or on a click of the widget's refresh.
**Batch:** C

From the owner, 2026-12-07 (see GT-26, GT-27 and his speed rule there).
Blocked: waits for gauntlet GT-27
- The widgets on the page in view ask again when the tab comes back, when their page is opened, and on a small
  refresh mark on the widget. No timer asking every few seconds: Vercel requests are a budget shared by all the
  owner's sites, and a request through `/bets` likely counts on both projects.
- At most one request per day every 30 seconds whatever the trigger; an answer with the same stamp (BT-81) redraws
  nothing.
- A newer betkit is picked up as the Slate picks up a newer slatekit (`src/slate/kit.ts`).
- After logging in from the "Log in to bettracker" state, coming back to the tab shows the cards.
- Tests: e2e: a changed answer shows after the tab comes back and after the refresh mark; an unchanged stamp causes
  no redraw; no request while the tab is hidden; the 30-second limit; the hover speed check of `perf.e2e.ts` still
  passes with Bets widgets on the page.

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

### GT-25 — Combined Slate layout: one block per sport, no box inside a box
**In short:** The combined Slate shows football together and NBA together, and the NBA cards stop floating inside bigger empty boxes.
From the owner, 2026-12-07 (screenshot): "is this really the best layout for both slates when they combine". Claude's
answer and proposal, waiting for his "go":
- Today every cell is footykit's card size (561 × 96) and an NBA card (509 × 78) sits centred in it, so each NBA game
  is a box inside a box with dead space round it; and cards are in start-time order, so on nights when South American
  football overlaps the NBA the two kinds of card alternate.
- Owner, 2026-12-07: "NBA will always be the priority", so the NBA block is on top.
- Proposal: NBA block first, football block under it, each in start-time order, each with a thin heading
  ("NBA · 7", "Football · 8"). The NBA card keeps its size (owner, 2026-11-21) but loses its own frame inside the
  cell: the cell's line is its only border.
- Needs to be tried live before it is final (owner's rule for layouts).
