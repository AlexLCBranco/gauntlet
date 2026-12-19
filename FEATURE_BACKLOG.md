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

Dropped, never built, IDs not to be reused: GT-65 (2026-12-16, the "GAME Spurs @ Cavs" label with ticks over it is a SelfChat message tag, not a whiteboard label; filed by mistake here, now selfchat SC-45).

## Ready

### GT-73 — Game board: clean-up list
**In short:** A game's own board loses the things that make no sense there: no "Board" button that opens the board you are in, a way back to that day's page, and a way to step to that night's other game boards.
**Batch:** C
Owner, 2026-12-18 (screenshot: the "Board" button showing on the card inside that game's own board): "i cant have the option of opening that games board inside that games board u see shit like that is fucked on this page there are several no brainer improvements that u know that should be done man just make me a list save us both some time".
The list, written in Claude chat from the owner's screenshots and this repo's code (not from the live page: check each against the live build first; one that is already so is skipped and named in the report). After GT-72.
1. No "Board" button and no "has a board" mark for the game whose board is open.
2. "‹ Back to whiteboard" goes to the whiteboard page of that game's day when the whiteboard has it; otherwise to the whiteboard as today (today it always opens "/").
3. Next to the game's name: ‹ › to step to the other game boards of the same night, and a click on the name lists them (as Saved boards' "Game boards this day" does). Hidden when the night has no other board.
4. The ☰ button sits on the same line and has the same height as the toolbar (in the screenshot it is lower).
5. The page arrows ("1 / 1") and the Saved mark stay; a new page of a game board gets a clear "Add a page" way from there if it has none today.
6. The browser tab's title stays "Gauntlet · Knicks @ Wizards · 18 Dec"; the bar says the day with its weekday ("Fri 18 Dec").
**Tests:** e2e for each point built: no Board button inside the game's own board (still there on every other card); back lands on the day's page; ‹ › step between two boards of one night and hide with one; ☰ and toolbar share top and height.

### GT-74 — Saved boards: the top line lies over the board and can be hidden
**In short:** In Saved boards the board is drawn exactly where it is on the whiteboard, the top line (Whiteboard, Pages, Game boards, the day, Add changes) lies over the board's top row where the toolbar is on the whiteboard, and one click hides it to show what is written under it.
**Batch:** D
Owner, 2026-12-18 (screenshots of Saved boards and of the whiteboard's toolbar): "instead of this library being placed on top of the gauntlet lets to make a version of this header but like placing it where the menu usually is on the regular whiteboard cause thats usually just dead space anyway", then: "better yet on this one instead of just that menu gimme like that whole line as a header but like sometimes i write stuff on those sides so make that menu disappeareable so that i can see what was written there".
Today the top line (and the "Game boards this day" line under it) sits above the board and pushes it down. What to build:
- The saved board fills the window from the very top, at the same place and size as on the whiteboard.
- The top line keeps its whole width and everything in it, and lies over the board's top row (the row the toolbar floats in on the whiteboard).
- "Game boards this day" is no longer a line of its own: it goes inside the top line (next to "Game boards ›").
- A hide button at the line's right end. Hidden, only a small tab stays at the top middle of the window; a click on it (or moving the pointer to the top edge and clicking) brings the line back. The choice is remembered. ← → still flip days while it is hidden.
- "Add changes" works with the line shown or hidden; with the line shown, a press on the line never draws on the board under it.
**Tests:** e2e: the board's top is the window's top with the line shown and hidden; text in the top corners is readable once hidden; hide is remembered after a reload; flipping days, Pages, Game boards and Add changes still work.

### GT-75 — Saved boards opens on a page to pick a board
**In short:** Saved boards no longer opens on the newest board: it opens on a page that shows your boards so you pick one.
**Batch:** E
Owner, 2026-12-18: "lets talk this page through again this isnt what i want still" and "i dont think that the library should start in the latest board i think it should be a library type page where i get to select a board in an insane way usability wise". The page below is Claude chat's proposal; he said go on 2026-12-18: "its a library so i guess that works lets see how it looks" (he will judge it live, so expect changes after). After GT-74.
What to build:
- Opening Saved boards shows "Pick a board": one month on screen as a grid of days, newest month first, no scrolling inside a month. Each day that has a board is a big tile with a small picture of the board, the day in large type, and under the picture the names of that night's game boards as their own small links. Days with nothing saved are faint and empty.
- ‹ › and a month name to change month; a "Today" button; the search box (it is inside the calendar today) on top, searching what is written on the boards.
- A click on a tile opens that board as today (look only, ← → flip days, top line of GT-74). The top line gets "‹ All boards" to come back to the same month, scrolled to nothing, with the board just seen marked.
- Two pages on one day: the tile shows both pictures side by side.
- The pictures are the small ones Saved boards already keeps (no new requests per tile beyond what the day strip makes today); the page must open as fast as the board does now.
**Tests:** e2e: opens on the pick page; tile → board → "‹ All boards" returns to the same month; game board links; search; months with no boards.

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
