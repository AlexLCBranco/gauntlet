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

From the owner's batch of 2026-12-28, evening (Claude chat, 18 items with pictures).

### GT-151 — Football in the combined Slate is lines, not cards
**In short:** Under the NBA games, football matches are one tidy line each across the widget, with the note opening only when asked.
**Batch:** M
**Why (owner, 2026-12-28, picture of nine NBA cards with three football cards under them):** "i know that the soccer slate has to adapt to the nba slate and thats still the case but this looks disgusting gimme some options here". He picked: "lines".
**What:**
1. Where: the football part of the combined Slate (`src/slate/sport/SportSlateWidget.tsx`). The NBA cards do not change in any way.
2. A thin heading "FOOTBALL · 3", then one line per match, the widget's full width, in columns that line up: start time · home (with its place in the table) · "v" · away · the round · each side's last result (W1, D1, L2) · the three prices as today · a pencil.
3. The note: hidden while empty. The pencil opens it under the line; a match whose note has text shows it open by itself. Same text, same saving as today (GT-29, GT-33: this replaces "notes shown by default" for football).
4. The hover is today's, unchanged (GT-24, GT-30), and now also holds what left the line: the squares of each side's last results and the stadium.
5. Right-click, Hide scores / Show score and everything else a match does today still work on its line.
**Tests:** unit: a line's pieces from a fixture match. e2e: three matches are three lines with equal column edges; the pencil opens a note that saves; a match with a note opens by itself; the hover shows the squares and the stadium; the NBA cards measure the same as before.
**Estimate:** build ~75 min · suite ~44 min

### GT-152 — Standings widget: West and East side by side
**In short:** A new widget puts the NBA standings on any board, both conferences side by side.
**Batch:** N
**Why (owner, 2026-12-28, picture of CalendarKit's Standings):** "i wanna have this as in the gauntlet somehow". Then: "initially just the standing side by side i dont need the last 5 next 3 thing and also add a widget for it cause i see some situations where i would wanna add that into other free boards im making on the fly".
**What:**
1. "Standings" in the widget picker. It draws CalendarKit's own table from its code and data (never a copy of its rules): seed, the move arrow, team, W, L, Pct, GB, L10, Strk, Diff, with the play-in and playoff lines. No "Last 5 · next 3" squares.
2. A live widget like the Slate: the hover and clicks of CalendarKit's table work here (a team opens its schedule).
3. Its day: on a board that has a day it shows the standings as they were before that day's games ("Before the games of Tue 29 Dec"). On a free board it shows today's and says so; its small menu has "Pin to a day…".
4. Like every widget it scales by its corners, arrives fitted to the page, and never changes size by itself.
**Tests:** unit: the table before a given day from fixture results. e2e: add it on a dated board and on a free one; pin a day; resize; the hover of a team works.
**Estimate:** build ~75 min · suite ~44 min

### GT-153 — "Extras": a second page for a day's board
**In short:** A day's board gets an "Extras" button that makes a page right after it, with that day's standings on top and the rest free to write on.
**Batch:** N
**Why (owner, 2026-12-28):** "i was thinking that every gauntlet page for a day gets a complimentary page full of extra useful information like this + space where i get to write shit". The standings on it: "the standings for that day before the games were played". How it appears: he left it to Claude chat ("its a complimentary page what do u suggest").
**What:**
1. On a day's board, one button "Extras" beside the day's other buttons. The first click makes the page, places it right after that day's board, names it "<the day> · Extras", puts GT-152's widget at its top pinned to that day, and goes there. Later clicks only go there. On the Extras page a button "Back to the day" does the reverse.
2. A day never clicked has no second page.
3. The rest of the page is an ordinary page: he writes and drops anything on it. More ready-made widgets can be added to what it starts with later; it is built as a list of starters, with one entry today.
4. It is a page like any other for saving, the page count and the rule of the 30 newest pages; it moves to the saved boards together with its day.
**Chosen in Claude chat, not yet confirmed by the owner:** a button, not a page made by itself for every day (every day would get a second page whether used or not, and the page count is what slows the whiteboard).
**Tests:** unit: where the page goes and what it is called. e2e: the button makes the page once, the standings are that day's, the second click only goes there, "Back to the day" returns, a day without a click has one page.
**Estimate:** build ~60 min · suite ~44 min

### GT-154 — Bracket widget: the NBA playoffs and the NBA Cup, clickable
**In short:** A new widget drops a bracket on the board, filled with the NBA playoffs as they stand or with the NBA Cup, and a click on a team sends it to the next round.
**Batch:** O
**Why (owner, 2026-12-28, picture of CalendarKit's "if the season ended today" bracket):** "i need playable brackets like that for the gauntlet too thats one of the things that linkkit does well maybe look into that". Which sports: "nba with the playoffs and the cup and soccer with the cups and tennis in general cause its a tournament style system".
**What:**
1. No new bracket is written. Linkkit's bracket (its map kind `bracket`: a click on a player makes them the winner of their match, a hover lights the path, the "Rounds" menu, pinned rounds) is what is drawn; this widget only fills one in.
2. "Bracket" in the widget picker asks which: "NBA playoffs" or "NBA Cup". Football cups come with GT-155; a bracket typed by hand is Linkkit's own, as today.
3. NBA playoffs: seeded from CalendarKit's own picture (its `PlayoffPicture` rules) for the board's day (a free board: today), play-in included, home court marked. NBA Cup: this season's knockout round from CalendarKit's Cup bracket, the games already played filled in with their winners.
4. A click on a team advances it; a click on it again takes that back, and whatever hung on it further on. The play-in resolves into seeds 7 and 8 as he picks.
5. It is seeded once, when placed, and is his from then on: standings that move never wipe his picks. Its small menu has "Reset to the seeds" (asks first) and says which day it was seeded from. Two copies are two separate what-ifs.
6. If Linkkit's bracket cannot draw the play-in's second game (the loser of 7 v 8 against the winner of 9 v 10) as it is, build nothing fake: leave this item with a `Blocked:` line saying exactly what Linkkit lacks.
**Chosen in Claude chat, not yet confirmed by the owner:** picks only, no series score (4–2) to type.
**Tests:** unit: the seeds for a fixture day; a pick and its undo. e2e: place both kinds, advance a team to the final, undo, reset; a second copy keeps its own picks.
**Estimate:** build ~120 min · suite ~44 min

### GT-155 — Bracket widget: football cups
**In short:** The Bracket widget can also be filled with a football cup from footykit.
**Batch:** O
Blocked: waits for footykit FK-149
**Why (owner, 2026-12-28):** "soccer with the cups".
**What:** The picker's list of GT-154 gets the cups footykit hands over (FK-149), each with the rounds already played filled in. Two-legged ties are one match in the bracket, its aggregate in the hover. Everything else is GT-154's.
**Tests:** e2e: place a cup from a fixture, advance a team, reset.
**Estimate:** build ~45 min · suite ~44 min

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
