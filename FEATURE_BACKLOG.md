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

### GT-68 — A click inside a Slate no longer flashes the style box
**In short:** Clicking inside a Slate on the whiteboard no longer makes the small box with Opacity, Layers and Actions show for a moment and vanish.
**Batch:** A
Owner, 2026-12-18 (screenshot): "if i click inside the slate in the gauntlet this box appears for a split second and then vanishes it shouldnt appear at all". The box is the style panel (Opacity slider, Layers, Actions: copy, crop, delete).
First reproduce it on the live build and write down which clicks do it (a card, a note, a chip, a link, the Slate's header) and why (most likely the press picks the Slate for a moment and the pick is dropped, as the Board button does). Then fix it so the panel is never drawn for a pick that is dropped in the same press. Picking a Slate on purpose (to move, resize or delete it) still shows the panel as today. Check the Bets widget, the stats card and the football Slates for the same flash and fix them the same way.
**Tests:** e2e: press on a card, a note, a chip and a link inside a Slate, watching every frame: the style panel is never in the page; picking the Slate by its edge still shows it.

### GT-69 — The "@" on a Slate card opens both schedules, as in calendarkit
**In short:** Clicking the "@" between the two teams on a Slate on the whiteboard opens the same "both schedules" page that the "@" opens in calendarkit.
**Batch:** A
Owner, 2026-12-18: "the @ in the calendarkits slate gauntlet should direct me to the same thing that the @ directs me to on calendarkit". In calendarkit the "@" opens the matchup page (CK-62: the two teams' schedules side by side, tooltip "Both schedules"; `slate/matchupLink.tsx`). On the whiteboard it must open that same page for that game, in a new tab, with one click, without picking or moving the Slate (as the other links on a card do since GT-67). Every NBA Slate kind (NBA, NBA + Football, NBA + My Slate) and the game board's own card or header (GT-71). A neutral-court "N" behaves as it does in calendarkit. If the pinned calendarkit package does not give what is needed, move the pin; if calendarkit itself lacks it, leave a `Blocked:` note saying exactly what calendarkit must export.
**Tests:** e2e: click "@" on a card at 100% and at a small widget size: a new tab opens calendarkit's matchup page for that game; the Slate is not picked.

### GT-70 — No Countdown button on the whiteboard's Slates
**In short:** The "Countdown" button is gone from the top line of every Slate on the whiteboard.
**Batch:** A
Owner, 2026-12-18: "cut the live scores thing from everything man nd keep it as an idea or something ill do it when i have more resources same for countdown". Remove the "⏱ Countdown" button from the header of every Slate kind on the whiteboard and on game boards (calendarkit's link and the gauntlet's own `gs-sport-countdown`), with its code, styles and tests. The header's other things (date, kind, Underdog link) stay where they are, with no gap left. Kept as IDEAS.md I-13. (calendarkit CK-114 and footykit FK-140 remove it on the sites, together with the live scores window.)
**Tests:** e2e: no Slate kind shows a Countdown button; the header has no empty gap.

### GT-71 — A game's bets on its Slate card
**In short:** On a Slate on the whiteboard, a game you have bets on shows a small mark on its "⋯" button, and the "⋯" menu lists those bets.
**Batch:** B
Owner, 2026-12-18 (screenshot of the "⋯" menu: Player props, GSW injuries, TOR injuries, Official NBA injury report): "gimme the bets that involve the game of the card maybe inside the ... button or always on display inside the card if u find some space".
Chosen in Claude chat: inside the "⋯" menu, because the cards must not grow (owner's rule) and a card has no free room. What to build:
- A game with at least one bet (real, bonus or hypothetical, as the Bets widget counts them since GT-37) shows a small count on its "⋯" button ("⋯ 2"), all the time, without making the card bigger.
- The "⋯" menu gets a "Your bets" part above the links: one line per bet with what the Bets widget's card shows in short (label or selection, odds, stake, and W / L / cash-out once settled; a dutch or a rollover is one line with its name). A click on a line opens that bet in bettracker in a new tab.
- A bet belongs to a game the way bettracker itself matches bets to NBA games (its game row, BT-113, and box score links). Bets with more than one game show under each of their games. Bets are read as the Bets widget reads them (same request, shared when a Bets widget of that day is on the page; nothing asked again per card).
- Works on every NBA Slate kind and in the game board header (GT-72). Football cards: not yet.
If what bettracker gives the whiteboard does not say which game a bet is on, build nothing: leave a `Blocked:` note saying what bettracker must send.
**Tests:** unit: bets matched to games (one game, two games, none, dutch, rollover). e2e (stand-in bets): the count on "⋯", the lines in the menu, the click, no change in card size; a day with no bets shows nothing new and makes no extra request per card.

### GT-72 — Game board: the game is a fixed header
**In short:** On a game's own board, the game sits in a fixed bar at the top of every page, with more detail and with links to both teams' calendars, instead of being a card that floats on the page.
**Batch:** C
Owner, 2026-12-18 (screenshot of the Knicks @ Wizards board: the one-game Slate card in the top left corner of an empty page): "for the individual game boards since its just one game that game cant be placed randomly in the page gimme a detailed look and in a fixed conventient spot on the page so as a header that way i can have more space to sketch stuff". And: "maybe on the board for the game theres links to calendarkit for both teams and this screen [calendarkit's both-schedules page] maybe not exactly like this cause its too big but u get my point".
What to build:
- One bar across the top of the game board, the same on every page of that board. It cannot be picked, moved, resized or deleted, and nothing is drawn under it: the page's drawing space starts below it. It takes as little height as it can.
- It replaces the thin strip (GT-60): "‹ Back to whiteboard" is at its left end. No second line above it.
- It shows everything the Slate card shows for that game, laid out wide instead of stacked: time and day, both teams with logo, record and streak, the rest and busy chips (2d, B2B, 3in4, 4in6…), the season series (G2/4), TV, odds, the watch marks, the "⋯" menu, the score once there is one (Hide scores still applies). Every chip, pop-up and link works as on a Slate (GT-67).
- The notes (pregame / live / postgame, the same texts as on the Slate and in calendarkit) take the rest of the bar's width, shown in full up to a sensible height, then their own scroll (GT-66). The switch between the three stays.
- Links, each in a new tab: the away team's calendar and the home team's calendar in calendarkit (a click on the team, as everywhere), and "Both schedules" (the "@", GT-69).
- The Slate's own top line ("SLATE · Fri 18-12 · NBA") is not shown here; the Underdog link moves into the bar.
- Boards that exist already: the one-game card that was put on page 1 is removed, and everything the owner drew or wrote stays; anything that would end up under the bar is moved down by the bar's height (all of it together, so nothing changes place against anything else). Saved copies of game boards in Saved boards show the bar too.
A small live view of the two schedules on the board itself is IDEAS.md I-14.
**Tests:** e2e: the bar is on every page of a game board, cannot be picked or moved, drawing starts below it; chips, pop-ups, notes and the three links work; an old board loses its card and keeps its drawings in place against each other; a backup and a saved copy keep the bar.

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

## Held (needs the owner's "go"; never built from "build the backlog")

### GT-75 — Saved boards opens on a page to pick a board
**In short:** Saved boards no longer opens on the newest board: it opens on a page that shows your boards so you pick one.
Owner, 2026-12-18: "lets talk this page through again this isnt what i want still" and "i dont think that the library should start in the latest board i think it should be a library type page where i get to select a board in an insane way usability wise". Needs his "go" on the page below (Claude chat's proposal, not his words) before it is built. After GT-74.
Proposal:
- Opening Saved boards shows "Pick a board": one month on screen as a grid of days, newest month first, no scrolling inside a month. Each day that has a board is a big tile with a small picture of the board, the day in large type, and under the picture the names of that night's game boards as their own small links. Days with nothing saved are faint and empty.
- ‹ › and a month name to change month; a "Today" button; the search box (it is inside the calendar today) on top, searching what is written on the boards.
- A click on a tile opens that board as today (look only, ← → flip days, top line of GT-74). The top line gets "‹ All boards" to come back to the same month, scrolled to nothing, with the board just seen marked.
- Two pages on one day: the tile shows both pictures side by side.
- The pictures are the small ones Saved boards already keeps (no new requests per tile beyond what the day strip makes today); the page must open as fast as the board does now.
Open, for the owner: is a month of big tiles the right page, or does he want something else (a long list by week, a shelf of only the last 30 days first)?
**Tests:** e2e: opens on the pick page; tile → board → "‹ All boards" returns to the same month; game board links; search; months with no boards.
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
