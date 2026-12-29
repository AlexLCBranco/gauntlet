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

From the tenniskit plan (2026-12-29, Claude chat; the owner's answers are in tenniskit TK-20 and TK-21). TennisKit is private and runs only on the owner's PC (`http://localhost:4270`), with no Vercel: these three items cost the site no requests.

### GT-156 — Tennis Slate widget, live from TennisKit on this PC
**In short:** A new "Tennis" Slate can be dropped on a board: every tennis match of a day, live from TennisKit running on this PC.
**Batch:** P
Blocked: waits for tenniskit TK-20
**Why (owner, 2026-12-28):** he wants "full integration" of tenniskit with the gauntlet, tennis Slates first. 2026-12-29: nothing of tenniskit goes online, so the widget reads from his PC.
**What:**
1. "Tennis" is one more choice where a Slate is picked. It is a Slate of its own, never mixed into the NBA or football ones.
2. Its lines are TennisKit's own, from its kit at `http://localhost:4270/slatekit/manifest.json` (tenniskit TK-20), loaded as Hoop Rotations' kit is (`src/rotations/rotaKit.ts`: a kit from another address, drawn with this page's React, the kit asks for its own data). `usableManifest` allows exactly that address for this kit and no other. The kit's two files are kept in this browser as rotakit's are; the day's matches are never kept.
3. It behaves as the other Slates: the date bar with ← / →, the date box and "Today"; it arrives as wide as the page, under the bar (GT-109); it grows and shrinks from its corners, and its hover boxes follow its size (GT-39); a click away saves what was typed; "Hide scores"; its notes scroll inside themselves. A right click on a match has "Open in TennisKit" and "See the draw".
4. A small "Tournaments" menu on the widget ticks which tournaments show (all at first). The choice is saved with the widget.
5. When TennisKit cannot be reached, the widget says one of two things, with a "Try again" button, and tries by itself every 30 seconds and when the tab comes back:
   - this browser has reached TennisKit before: "Start TennisKit on this PC to see this."
   - it never has: "This only works on your PC. If this is your PC, start TennisKit."
6. A saved board (the library, the backup) keeps the widget as "Tennis, this day, these tournaments", never the matches: opened again with TennisKit running it is live, without it it shows the message of step 5.
7. A page with no Tennis Slate loads none of this. A Grand Slam day (over 100 lines) must not slow down dragging or drawing: a speed test says so.
8. If Chrome asks the owner once whether this site may reach his PC (tenniskit TK-20's report says exactly what it asks), the widget shows one line while it waits: "Chrome is asking if this page may reach your PC. Click Allow."
**Chosen in Claude chat, not yet confirmed by the owner:** with TennisKit off, a saved board shows the message, not the last matches it showed.
**Tests:** the tests never need TennisKit running: they use a saved copy of its kit and of two days (a Grand Slam day, an empty day), as the Rotations tests do. unit: the manifest rule lets that one address in and nothing else. e2e: place it, change the day, untick a tournament, resize, hover, type a note; both messages; "Try again"; the widget in a saved board. speed: a Grand Slam day.
**Estimate:** build ~150 min · suite ~44 min

### GT-157 — A board for every tennis tournament
**In short:** A "Board" button next to a tournament in the Tennis Slate opens that tournament's own board: its draw, its matches of the day, and room to write.
**Batch:** Q
Blocked: waits for tenniskit TK-21, gauntlet GT-156
**Why (owner, 2026-12-28):** "each tournament with its own board". 2026-12-29, what goes on it: "the draw, that day's Slate for this tournament only, and space for notes".
**What:**
1. Each tournament's heading in the Tennis Slate gets a "Board" button, as game cards have. The first click makes the board; later clicks open the same one. One board per tournament and year. Challenger tournaments have no button (tenniskit has no draw for them).
2. Top bar, fixed as on game boards (GT-72): name, year, surface, level, first and last day, his note on the tournament (click to change it), and links to its pages in TennisKit.
3. Page 1: the draw, across the page. It is TennisKit's own draw piece (tenniskit TK-21): Full | Half | Quarter, real results with the green ✓, a click lets a player win (purple ✓), Reset. A small menu on it picks which draw (men's singles, women's singles, doubles). What-ifs are the same ones as in TennisKit.
4. Page 2: the Tennis Slate with only this tournament ticked, on today's date, on the left; the rest of the page is empty for his notes. More pages are added as on game boards.
5. A match in the draw and a line in that Slate both have the match's "Board" button (GT-158).
6. "Tennis draw" is also a widget of its own, for any free board: it asks which tournament and which draw.
7. Tournament boards are listed, backed up and deleted with the game boards (GT-61), under "Tennis".
8. TennisKit not running: the bar and the pieces show the messages of GT-156; everything he wrote or drew on the board is there as always.
**Chosen in Claude chat, not yet confirmed by the owner:** the draw alone on page 1 and the day's matches with the writing room on page 2 (the draw of a big tournament needs the whole page).
**Tests:** unit: one board per tournament and year; no button for a Challenger. e2e (saved copies of tenniskit's answers): open a board from the Slate, the bar, switch the draw, zoom to a quarter, pick a winner and Reset, page 2 shows only that tournament, the board is in the list and comes back from a backup.
**Estimate:** build ~150 min · suite ~44 min

### GT-158 — A board for one tennis match
**In short:** A "Board" button on a tennis match opens that match's own board, with the two players side by side on top and the rest free to write on.
**Batch:** Q
Blocked: waits for tenniskit TK-21, gauntlet GT-157
**Why (owner, 2026-12-28):** "each match gets an individual board". 2026-12-29: "the two players side by side, with ranking, head-to-head, last matches, days of rest", his numbers and notes; made "only when the owner clicks that match, never all at once".
**What:**
1. Every match line of the Tennis Slate and every match of a draw has a "Board" button. A board is made only by that click, never for a whole day or draw at once. A match whose two players are not both known yet has no button.
2. The top of the board is TennisKit's match sheet (tenniskit TK-21), fixed as a game board's header: both players with ranking and points, their last 5 matches, days and hours of rest, head-to-head (since 2023 and the typed career one), round, court, start, delays, the score once played, his numbers and his note. He can type notes, numbers, the career head-to-head and the end time right there; they are saved in TennisKit's file and show in TennisKit too.
3. Under it the page is empty. Pages are added as on game boards.
4. Links in the header: both players' pages in TennisKit, the draw, and this tournament's board (GT-157).
5. No "Board" button for this match inside its own board (the rule of GT-73).
6. Match boards are listed, backed up and deleted with the game boards (GT-61), under "Tennis", grouped by tournament.
7. TennisKit not running: the header shows the message of GT-156; what he wrote on the board is there as always.
**Tests:** unit: one board per match; no button when a player is not known. e2e (saved copies): open a match board from the Slate and from the draw, the header, type a note and an end time, add a page, the link back to the tournament board, the board is in the list and comes back from a backup.
**Estimate:** build ~120 min · suite ~44 min

A batch from the owner (2026-12-29, Claude chat, 27 numbered notes with pictures of his live apps; the gauntlet ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo.

### GT-159 — Game menu: links that fit each bet
**In short:** In a Slate game's menu, each of "Your bets" gets links made for it: the player's numbers for that stat, his rotations, and the matchup.
**Batch:** R
**Why (owner, 2026-12-29, note 4, picture of the menu: "Your bets · Davion Mitchell 8 ass · 1.82 · H$ 1.000,00", then "NBA.com ↗", "Heat last 10 ↗", "Mavericks last 10 ↗"):** "i need dynamic stats to appear on this little menu that relate toi whatever bet i have so player rotations and stats for players and team stats and results for teams gimme some options". Offered: links only, numbers in the menu, or both; he took both ("C"). This item is the links; GT-160 is the numbers.
**What:**
1. Where: the "Your bets" part of a game's menu (`src/slate/CardBets.tsx`, `src/bets/gameBets.ts`).
2. Under a bet on a player's number ("Davion Mitchell 8 ass"): "Mitchell assists, last 10" (the StatMuse builder with the player, the stat and "last 10 games" filled in, as CalendarKit's CK-190 fills a team's), "Mitchell rotations" (Hoop Rotations, found by his name) and "Mitchell vs Mavericks" (the builder, his games against tonight's opponent).
3. Under a bet on a team (moneyline, spread, its own total): that team's last 10 (the builder) and the two teams' earlier games this season.
4. The player and the stat are read from the pick as bettracker's cards give it; a pick that cannot be read for sure gets no links, never a guess. A dutch or a combination gets links for each of its picks on this game, each pick once.
5. The menu's own links (NBA.com, each team's last 10) stay under them.
**Tests:** unit: the links for an assists pick, a moneyline, an unreadable pick, a dutch with two players. e2e: the menu of a game with one player bet shows its three links.
**Estimate:** build ~60 min · suite ~44 min

### GT-160 — Game menu: the player's last five for that stat, in the menu
**In short:** Under a bet on a player's number, the menu shows his last five games for that stat as small squares against the bet's line.
**Batch:** R
Blocked: waits for statmuse-builder SM-42
**Why (owner, 2026-12-29, note 4):** as GT-159; the numbers half of "C", so he sees them without a click.
**What:**
1. Under such a bet: five squares, oldest to newest, each with that game's number for the stat (7 · 9 · 4 · 11 · 8), green when it met the bet's line, red when not; a hover says the date and opponent.
2. The numbers: a free game log, first choice ESPN's (the source bettracker and the StatMuse builder already use), the player found through the StatMuse builder's `data/players.json` (SM-42). Asked for only when the menu is opened, kept for the session; never a request to a Vercel site.
3. Full-game stats only: a bet on a quarter or a half shows the full-game numbers with "full games" said beside them.
4. No sure player, or no free source that a page can read: no squares, nothing said. If no free source works at all, build nothing of this item and leave it with a `Blocked:` line saying what was tried.
**Tests:** unit: the squares and their colours from a fixture log; an over and an under. e2e (saved answers): the menu shows five squares for a points bet.
**Estimate:** build ~75 min · suite ~44 min

### GT-161 — Game menu: a bet logged twice is one line with "×2"
**In short:** Two identical "×2" bets in a game's menu are drawn as one line with one "×2".
**Batch:** R
**Why (owner, 2026-12-29, note 5, picture of the menu with "Acuff 30 pts or 10 ass ×2 · 2.05 · H$ 1.000,00" twice):** "for the sake of space here just gimme 1 x2 cell for situations like this one".
**What:** In "Your bets" (`src/slate/CardBets.tsx`, GT-144), two cards that bettracker marks as one pair (`twice`) and that still say the same thing are one line with the "×2" mark; its amount is one bet's, as each of them shows today. Its click opens the first of the two. A pair that no longer says the same (one settled, one cashed out) stays two lines. The right-click menu's list does the same.
**Tests:** unit: a pair is one line; a pair that differs is two. e2e: the picture's case shows one line.
**Estimate:** build ~25 min · suite ~44 min

### GT-162 — A board per sport for a day, made on a click
**In short:** A day's board gets one button per sport that plays that day (NBA, Football, Tennis); a click makes that sport's own board for the day, with its Slate on top.
**Batch:** S
**Why (owner, 2026-12-29, note 20):** "now that i think about it there will be a lot of days where ill need different boards for different sports how do we handle that i dont know if its worth having one general board for every sport for that day combined with invidual boards with the slates and whatever else for each sport and complementary boards for those plus the boards for individual games we gotta figure the system out". The system offered in chat: the day's board stays the hub, sport boards are made on a click, game boards hang off them. Asked whether the general board is still worth it: "initially yes lets see if it gets used cause its too many places to write stuff so its gonna be inconsistent but we aint gonna have everything flawless this quickly anyway so lets test shit out".
**What:**
1. On a day's board, beside its other buttons (and GT-153's "Extras"): one button per sport with games that day. A sport with nothing on shows no button.
2. The first click makes the page, right after the day's board, named "<the day> · NBA" (or Football, Tennis), puts that sport's Slate for the day at its top, and goes there; later clicks only go there. A day he never clicks stays one page.
3. Under the Slate the page is an ordinary page: he writes and drops anything on it.
4. The day's board keeps everything it has today (the combined Slate, his bets). This is a trial: the day's board is the part to cut if he ends up writing on the sport boards only, so nothing else is built to depend on it.
5. Tennis uses GT-156's Slate; until that ships, no Tennis button.
6. A sport board is a page like any other for saving and the page count.
**Chosen in Claude chat, not yet confirmed by the owner:** "Extras" (GT-153) stays one per day, not one per sport board; he was asked and did not answer.
**Tests:** unit: which buttons a day gets, the page's name and place. e2e: the button makes the page once with that sport's Slate; a second click only goes there; a day with no football has no Football button.
**Estimate:** build ~90 min · suite ~44 min

### GT-163 — Day, sport and game boards: one line of links, and they move together
**In short:** Every day, sport and game board has a line at the top like "Day › NBA › Mavericks @ Heat" to hop between them, and a day's boards are saved away together.
**Batch:** S
**Why (owner, 2026-12-29, note 20):** as GT-162: "we gotta figure the system out". With a day board, sport boards, Extras and game boards, getting between them and keeping the page count down is what makes it usable.
**What:**
1. A line of links at the top of a day's board, its sport boards, its Extras page and its game boards: the day, then the sport, then the game. Each part is a link; on a day or sport board the line also lists the boards under it that exist.
2. A game's board is under its sport's board when that exists, else straight under the day.
3. When a day's board moves to the saved boards (the rule of the 30 newest pages), its sport boards, Extras page and game boards move with it as one group, and come back together.
4. The line is not part of a copied picture.
**Tests:** unit: the line's parts for each kind of board; what moves with a day. e2e: hop day → NBA → a game → back; saving a day away takes its sport board along.
**Estimate:** build ~75 min · suite ~44 min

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
