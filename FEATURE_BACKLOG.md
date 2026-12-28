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

Dropped, never built, IDs not to be reused: GT-65 (2026-12-16, the "GAME Spurs @ Cavs" label with ticks over it is a SelfChat message tag, not a whiteboard label; filed by mistake here, now selfchat SC-45), GT-146 (2026-12-27, owner: his bets and whiteboard marks do not have to appear on Hoop Rotations too, so the site does not move to gauntlet-home.vercel.app/rotations).

## Ready

### GT-133 — Slate on the whiteboard: hovering a team's name shows its week
**In short:** Pointing at a team's name on a Slate card shows the same week of games that pointing at its logo shows.
**Batch:** C
**Answered (2026-12-28):** it could not be made to happen (2026-12-27). Every team's name opened the pop-up, as its logo does: Pacers @ Jazz of 26 December too, on the NBA Slate and the NBA + Football one, at 60, 100 and 150 %, picked or not, with and without notes, with scores hidden, during and after a game, in the game bar, and on the live site. Only the letters of the name open it, not the empty space between the name and the record. Does it still happen to you, and is the pointer then on the letters or on the empty space after them? → Reverse this item. The week pop-up must open only while the pointer is on the team's logo. Hovering the team's name, or the space between the name and the record, must open nothing. Today the name opens it; remove that. Applies to every Slate card (NBA and NBA + Football), the game bar, and the live site.
**Why (owner, 2026-12-26, in Claude chat):** "hovering over the team logo on the slate gives me the popups but hovering over team names here doesnt give me the popups this is the slate inside the gauntlet if it isnt clear" (the names "Pacers" and "Jazz" beside their logos).
**What:**
1. GT-110 says name or logo; on his whiteboard only the logo works. Reproduce on the Slate widget at 100% and scaled, with full names and with short ones, and find why the name is not a hover target there (it may be covered, or only the logo carries the handler in the whiteboard's copy).
2. Name and logo both open the pop-up, on Slate cards and in the game bar; the pop-up follows the widget's size (GT-39).
3. If the cause is in calendarkit's Slate kit and cannot be fixed from here, leave this item with `Blocked:` naming the calendarkit item needed.
**Tests:** e2e: hover the name on a Slate card and in the game bar: the seven-game row shows; same on a scaled widget.
**Estimate:** build ~30 min · suite ~5 min

### GT-142 — Ladder board: a link to the ladder's SelfChat talk
**In short:** The bar of a ladder's board has a "Chat" button that opens that ladder's messages in SelfChat, next to the link back to the ladder in bettracker.
**Batch:** G
Blocked: waits for gauntlet GT-137, bettracker BT-263, selfchat SC-60
**Why (owner, 2026-12-26, in Claude chat):** "also figure out a way of linking ladders and the ladder boards and the ladder selchat thing".
**What (the way chosen in chat, not confirmed by the owner):**
1. The ladder board's bar (GT-137) shows two links read from bettracker's `GET /api/ladders?id=`: the ladder in bettracker (as GT-137 has it) and `chat`, the ladder's SelfChat address (BT-263). No address is built here.
2. The Ladder widget (GT-104 / GT-136) gets the same small "Chat" link beside its "Board" link.
3. No `chat` in the answer (an older bettracker): no button, nothing else changes.
**Tests:** unit: the bar with and without `chat`. e2e: the button opens the address in a new tab.
**Estimate:** build ~30 min · suite ~3 min

A batch from the owner (2026-12-27, Claude chat, notes with pictures of the live whiteboard). His words are in quotes.

### GT-143 — Rosters widget arrives at the top left, wide, and as tall as its players
**In short:** A new Rosters widget lands under the menu button at the left edge, at the width of the owner's picture, and its height fits the longer roster by itself.
**Batch:** H
**Why (owner, 2026-12-27, picture of Hornets / Heat Rosters at 100% zoom: left edge of the page, top right under the "☰" button, about 555 px wide and 735 px tall, 18 lines, the "Stats without…" button and "⋯ Full" all in view):** "size and placement of the roster widget has to start like this on the screen i know that the heights are gonna change so tell me if its possible for this widget to be like this but also adjusting to size on default".
**What:**
1. Today (`src/rosters/RostersShape.tsx`): a new widget is 340 × 440 wherever it is dropped.
2. A new Rosters widget (toolbar, right-click, a game board's one-click widget) is placed with its left edge at the page's left margin and its top just under the "☰" button's row, 555 wide at 100% zoom. If something already sits there, it goes to the first free spot to the right, never on top of another widget.
3. Height by itself: as tall as its content at that width (the longer of the two rosters, the "out" players under the line, "Stats without…" and the "⋯ Full" line), no empty band under it and nothing cut off.
4. The height keeps following while he has not sized it by hand: a player hidden or brought back, a status changed to out, "Full" switched, the rosters' data arriving. Once he drags a corner, his size stays (as with every widget: the content scales), and "Fit to content" in the widget's right-click menu gives the automatic height back.
5. Never taller than the page: a roster too long for the page at that width scales down to fit.
6. Widgets already on boards keep their size and place.
**Tests:** unit: the height for 17 and 13 lines with 1 and 4 players out; the free-spot rule. e2e: add Rosters on an empty page → at the top left, 555 wide, no scroll and no empty band; hide two players → shorter; resize by hand, hide one → size stays.
**Estimate:** build ~70 min · suite ~5 min

### GT-144 — "Your bets" on a Slate card shows a bet logged twice as two lines
**In short:** A bet logged twice in bettracker is two lines in the card's menu and counts as 2 on the green button.
**Batch:** H
Blocked: waits for bettracker BT-278
**Why (owner, 2026-12-27, picture of the Jazz @ Kings card menu: the button says "1" and "Your bets" has one line, "Acuff 30 pts or 10 ass 1.59 H$ 1.000,00"):** "HERE THE ACUFF BET SHOULD APPEAR TWICE TOO" ("too": as bettracker's own table does since its BT-252).
**What:**
1. Where: `src/bets/gameBets.ts` (`lineOf`, the day's bets by game), `src/slate/CardBets.tsx`, `src/slate/GameRightClick.tsx`, `src/bets/OneGameBets.tsx`.
2. Each of the two entries bettracker gives (BT-278) is its own line, one under the other, each with a small "×2" mark, its own stake and its own result. Nothing merges two lines because their words are the same.
3. The count on the card's button, in the game bar and in the right-click menu counts both.
4. If BT-278's report says bettracker already gave two entries, find where the whiteboard drops one (a key used twice is the first place to look) and fix it here.
**Tests:** unit: two entries with the same text and different keys → two lines, count 2. e2e: fixture day with a twice-logged bet.
**Estimate:** build ~35 min · suite ~4 min

### GT-145 — Game boards for football matches
**In short:** A football match gets its own board with pages, made and opened the same way as an NBA game's.
**Batch:** I
**Why (owner, 2026-12-27, in Claude chat):** "i should be able to create boards for soccer games too just like with the nba ones". Idea I-11 (2026-12-14) promoted.
**What:**
1. Everything GT-60 / GT-61 do for an NBA game, for a football match of footykit's Slate: "Board" on the match's card in the football Slate, My Slate and the NBA + Football Slates (card menu and right-click), the board with its own pages, the list of game boards, the backup, Saved boards.
2. The match's key is footykit's own match id, never the teams' names; the address is `?match=<id>` beside the NBA's `?game=<id>` (bettracker BT-279 links to it). Say the exact address in the report so BT-279 can be built.
3. The game bar (GT-72) for a match: home x away (football's order), competition, kick-off in the owner's time, the score live and final as the Slate has it, and the links the football card already has (Sofascore, FotMob, footykit's day). No calendarkit links.
4. Widgets that are NBA only (Rosters, Lines from the NBA, Play check, Without, the halftime page's NBA parts) are not offered on a football board; Bets of the game, Angle, notes, stamps, text and pictures work as on any board. "Your bets" in the bar reads bettracker's football bets for that match.
5. The slate pop-up for picking a game board (GT-108) lists the day's football matches under the NBA games.
6. Nothing changes for NBA boards.
**Tests:** unit: the key and address of a match; which widgets a football board offers. e2e: Board on a football card → a board with the match's bar; a second click opens the same board; it is in the list and in the backup.
**Estimate:** build ~120 min · suite ~6 min

A batch from the owner (2026-12-28, Claude chat, 24 numbered notes with pictures of his live apps; the gauntlet ones are below). His words are in quotes. Pictures are not in the repo.

### GT-147 — Stats window: type any part of a name to find a team or a player
**In short:** In the Stats window the team and player lists become boxes you can type in, and "blaz" or "port" both find the Trail Blazers.
**Batch:** J
**Why (owner, 2026-12-28, picture of the Stats window with the "Which team?" list open):** "this search box is weird it only works with the first letter".
**What:**
1. Where: `src/stats/AddStats.tsx`. Today they are the browser's own lists, which only jump by first letter. Every list of that window ("Which team?", "Which player?", "Without which player?", "Against which team?") becomes one box: click it and the whole list shows; type and it keeps the names that have those letters anywhere (city, nickname, short name "POR"; a player's first or last name; accents ignored).
2. Arrows and Enter pick, Esc closes, clicking away keeps what was there. "Any team" stays the first choice where it is one.
3. If the app already has such a box (the rosters' or the game picker's), use it; do not draw a second kind.
**Tests:** e2e: type "blaz" → Portland Trail Blazers only; "port" → the same; "williams" → Robert Williams III among the players.
**Estimate:** build ~35 min · suite ~4 min

### GT-148 — Stats window: "Which numbers?" follows what you picked
**In short:** For "A team's games" the number buttons are a team's numbers, not a player's.
**Batch:** J
**Why (owner, 2026-12-28, picture of "Change this stats card" on "A team's games", Portland without Robert Williams III, with the buttons PTS, REB, AST, STL, BLK, TO, FG, FG%, 3PT, 3P%, FT, FT%, PF):** "team options for the \"which numbers\" section have to be dynamic".
**What:**
1. Where: `src/stats/AddStats.tsx`, `src/stats/teamStats.ts`. The buttons under "Which numbers?" depend on the first choice. "One player's games" and "A team's players": a player's numbers, as today.
2. "A team's games": what a team has in a game, from what the box score read by `teamStats.ts` / `espn.ts` really gives: the result and score (W 112-104), points for, points against, the margin, and the team's totals (rebounds, assists, turnovers, shots, 3s, free throws, with their %). Offer only numbers that source has; none it lacks.
3. Switching the first choice keeps the ticks that exist on both sides and drops the others; a card made before this keeps what it shows.
**Chosen in Claude chat, not yet confirmed by the owner:** the list of team numbers of step 2.
**Tests:** unit: the list per choice; ticks kept or dropped on a switch. e2e: pick "A team's games" → "Result" and "Points against" are offered.
**Estimate:** build ~45 min · suite ~4 min

### GT-149 — Rosters widget never changes size by itself
**In short:** A player becoming Questionable or Out no longer makes the Rosters widget wider or taller, so what you placed around it stays put.
**Batch:** K
**Why (owner, 2026-12-28, picture of the Rosters widget, Trail Blazers and Pistons, "Smith · Questionable · 11"):** "the size changes of this widget are fucking with my boards cause im placing stuff around this widget and then he gets bigger cause someones questionable and there goes my spacing how do we fix that".
**What:**
1. Where: `src/rosters/RostersWidget.tsx`, `RostersShape.tsx`, `rosters.css`. Each team's column has fixed parts: the name, a place for a status chip that is always kept free (as wide as the widest chip, "Questionable"), the minutes. A chip showing up fills its place; nothing gets wider.
2. The widget's size on the page changes only when he changes it (Small / Full, or resizing it). A refresh of the data never changes its width or its height.
3. Height: a player moving between the playing list and the list of those out keeps the number of lines. If a refresh brings one line more or fewer (a player added to a team), the widget keeps its top left corner and its width, and only then its height follows; say so in the report if this case can be avoided too.
4. A name too long for its place goes to its short form before anything is cut.
5. Goes with GT-143 (how it arrives): build after it if GT-143 is still waiting.
**Tests:** e2e: with stubbed data, a player turning Questionable, then Out, leaves the widget's four edges where they were to the pixel.
**Estimate:** build ~45 min · suite ~4 min

### GT-150 — Main menu: "Library" first, the rest tidied
**In short:** "Saved boards" is renamed "Library" and sits first in the menu, highlighted; the rarely used file items move into one "Files" line.
**Batch:** L
**Why (owner, 2026-12-28, picture of the ☰ menu: Add existing board…, Add existing map…, Clear page, Save board to file, Open board file…, Import Excalidraw file…, Keep this page in the whiteboard, Move to Saved boards, Game and ladder boards, Saved boards, Backups, Edit, View, Export, Preferences, Language, Keyboard shortcuts):** "this menu needs some work on the gauntlet theres a lot of trash here main thing should be change the saved boards buttoin to library and make it highlighted and shit".
**What:**
1. Where: `src/whiteboard/MainMenu.tsx`. "Saved boards" becomes "Library" everywhere it is written (the menu, its page `src/library/page`, "Move to Saved boards" → "Move to Library", "Let this page move to Saved boards" → "…to Library", every message). No address changes.
2. Order: **Library** first, alone in its group, drawn as the menu's main line (bold, the accent colour, its icon). Then "Game and ladder boards". Then this page: "Keep this page in the whiteboard", "Move to Library", "Clear page". Then "Add existing board…", "Add existing map…". Then one line "Files ›" holding "Save board to file", "Open board file…", "Import Excalidraw file…", "Backups", "Export". Then Edit, View, Preferences (Language inside it), Keyboard shortcuts.
3. Nothing is removed from the app: every item is still one or two clicks away.
**Chosen in Claude chat, not yet confirmed by the owner:** the order and the "Files ›" line (he said only: Library, highlighted, and that there is "a lot of trash").
**Tests:** e2e: the menu's first item is "Library" and opens the library; no "Saved boards" text is left anywhere; every moved item still does its job.
**Estimate:** build ~40 min · suite ~4 min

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

### GT-94 — "Without" widget: how a team did without the players who are out
**In short:** A small widget shows a team's record and its list of games without the players who are out tonight, this season and last.
**Why (owner, 2026-12-21, what he wants to know before Knicks @ Cavaliers):** "brunsons first game out this season how much is that gonna affect them so i gotta check stats of the games where he didnt play and possibly get links to watch the games since the team didnt change a lot last seasons stats are worthy even more so cause he played every game this season up until this point". The widget is Claude chat's proposal; the owner has not said "go".
**What:** for one team of a game and the players marked Out on its roster (GT-81; up to 3, any of them can be unticked): "Knicks without Brunson". Two lines of record, "This season: 0 games" and "Last season: 3-5 (8 games)", then the games, newest first, one line each: day, opponent, home or away, score, W or L; each line opens that game on Hoop Rotations. "Without" means none of the ticked players played in that game. Frozen with the board at the start time, like the roster.
- From Hoop Rotations' team files of both seasons (the server answer of GT-81). Checked on 2026-12-21: Brunson played all 28 Knicks games this season; last season the Knicks' file has 8 games without him, 3 won, 5 lost.
- Links to watch a game are not in it: no source is known (I-21).
**Tests:** unit from saved team files: the 8 games and 3-5 for Brunson; two players ticked = only games neither played. e2e: add from a roster with one Out player; untick; a game line opens Hoop Rotations' game address (caught, not followed).

### GT-96 — "Last night" widget: did a team on a back-to-back rest its main players
**In short:** For a team playing the second night in a row, a small widget shows each main player's minutes last night next to his usual minutes.
**Why (owner, 2026-12-21):** "cavaliers are on the second night of a b2b inside a 6in9 did they prepare for this game by managing their main guys last game". The widget is Claude chat's proposal; the owner has not said "go".
**What:** offered on a game board for a team whose bar shows the B2B mark. One line on top: last night's game and score ("Beat Utah 119-115"). Then the team's players by minutes a game, down to 15 a game: name, "36.6 last night", "34.0 usual", and the gap in colour only when it is 4 minutes or more either way; a main player who did not play shows "Did not play". Frozen with the board at the start time.
- From Hoop Rotations' team file (the server answer of GT-81), which has a game once it is over; if last night's game is not in it yet, say "Last night's game is not in yet." and try again when the tab comes back.
- Checked on 2026-12-21: Cavaliers beat Utah 119-115 on 20 Dec; Mitchell 36.6 (34.0 usual), Mobley 35.6 (32.2), Harden 34.1 (33.8); Tyson and Proctor did not play.
**Tests:** unit from a saved team file: those numbers; "Did not play"; the not-in-yet case. e2e: offered only for a B2B team.

### GT-97 — Game board: the note in the game bar opens to full size
**In short:** A click on the note in a game board's bar opens the whole note over the page, however long it is.
**Why (owner, 2026-12-21, on the 3-line note box of GT-72):** "on the individual page there should be more space this is technically the first playable individual board version im open to suggestions". This is Claude chat's suggestion; the owner has not said "go".
**What:** the bar stays 72 px high. A click in the note opens it downward over the page at the height its text needs (to most of the window; past that it scrolls), for reading and typing; a click away or Escape folds it back to 3 lines and saves. No scroll bar inside the folded bar. The same text as the Slate's note for that game, as today.
**Tests:** e2e: a 12-line note opens whole, folds back, keeps its text; the page under it is not moved; typing while open saves on click-away.

### GT-98 — Empty game board: one-click widgets for this game
**In short:** An empty page of a game board shows a short row of widgets to add for that game in one click.
**Why (owner, 2026-12-21, on a new game board being only the bar and an empty page):** "yeah im open to suggestions here too man i get thi (img 1) and thats it"; later "i think it should be a bunch of possible widgets depending on the search and we only gonna get this right after a big sample size". No fixed first page is laid out (I-22). This row is Claude chat's suggestion; the owner has not said "go".
**What:** on a game board's page with nothing on it, a quiet row in the middle: "Rosters", "Bets on this game", "Lines", "Stat card", and each widget for a game board that exists when this is built (Play check, Without, Last night; not Series: GT-95 put it in the game bar). A click puts that widget on the page for this game and the row goes away; it is back only while the page is empty. It is never shown on the main whiteboard.
**Tests:** e2e: the row on an empty game-board page; one click adds the widget for the board's game; gone once the page has anything; back after the page is emptied; never on the main whiteboard.

### GT-99 — Rosters after the game: minutes each player really played
**In short:** Once a game is over, its frozen roster also shows how many minutes each player played in it.
**Why:** the owner, 2026-12-21: "revisiting is also a key thing here". Claude chat's suggestion, so a board shows what he expected next to what happened; the owner has not said "go".
**What:** after GT-81. When Hoop Rotations has the finished game (its team file, the server answer of GT-81), a frozen roster adds one small column, "played", with each player's minutes in that game ("—" for one who did not play), and a link to that game's rotations on Hoop Rotations. Read once, then kept. Nothing else on the roster changes.
**Tests:** e2e with saved copies: before the game is in, no column; after, the column and the link; read once.

### GT-100 — Text on a game board is marked Pregame, Halftime or Postgame by the clock
**In short:** Notes on a game board get a small mark saying whether they were written before the game, at halftime or after it.
**Why (owner, 2026-12-21):** "im assuming that this will be the main place for notes pregame/postgame". Marking them by the clock is Claude chat's suggestion, so that on a later visit he can tell what he believed before from what he concluded after without labelling anything; the owner has not said "go".
**What:** every text box, Lines line and bet note on a game board remembers when it was first written. A small grey mark by it says "Pregame" (before the start time), "Halftime" (on the halftime page, GT-91) or "Postgame" (after the game is final); text written while the game is on gets "Live". The marks can be switched off for a board in its menu. Text written before this item has no mark.
**Open question (not asked yet):** marks always shown, or only on a hover? If the owner says "go" without saying, don't build: put a `Blocked:` note with this question.
**Tests:** e2e with the clock set: text written at three times gets the three marks; switch off and on; reload keeps them.

### GT-101 — A private count of which widgets are used on game boards
**In short:** Nothing changes on screen: the whiteboard counts, on this PC only, which widgets you put on game boards, so a first page can be designed from what you really do.
**Why (owner, 2026-12-21):** "we only gonna get this right after a big sample size". Counting it is Claude chat's suggestion; the owner has not said "go".
**What:** on game boards only, keep a small tally in the browser: per widget kind, how many times it was added, how many were deleted within a minute, and which size it was left at; per board, which kinds it ended with. No service, no request, nothing leaves the PC; it is inside the backup. One plain page under the main menu, "What I use on game boards", lists the counts. Used later to lay out I-22.
**Tests:** unit: the tally from a saved run of adds and deletes. e2e: add and delete widgets on a game board, the page shows the counts; nothing is counted on the main whiteboard; no network request is made by it.
