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

From the tenniskit plan (2026-12-29, Claude chat; the owner's answers are in tenniskit TK-20 and TK-21). TennisKit is private and runs only on the owner's PC (`http://localhost:4270`), with no Vercel: these three items cost the site no requests.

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

A batch from the owner (2026-12-31, Claude chat, 24 numbered notes with pictures of his live apps; the gauntlet ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo: what they showed is written in each item. Choices he made in the chat are written as decided; what Claude chat chose alone is under "Chosen in Claude chat, not yet confirmed by the owner" in the item.

### GT-164 — Slate card bets: the last-five squares open their games
**In short:** Each number square under "Last 5" on a Slate card's bets opens that game on Hoops Junkie.
**Batch:** R
**Why (owner, 2026-12-31, note 12, "these number squares should be clickable and direct me to the respective game on hoops junkie"):** the picture showed a Slate card's "Your bets": "Brunson 8 ass / Hart 8 ass · 1.82", then "Last 5 assists (needs 8+)" with the squares 12, 4, 7, 5, 7 for Brunson and 8, 4, 9, 3, 6 for Hart, coloured hit or miss; the squares do nothing.
**What:**
1. Where: `src/slate/PickLinks.tsx`, the squares of the last five games.
2. Each square is a link to that game's Hoops Junkie page, in a new tab, built the way the Slate's own "↗" builds it for a game. Hover: the date and the opponent ("Dec 27 · @ ATL").
3. A game with no Hoops Junkie page (an older season) opens its NBA.com page, the Slate's rule.
4. A drag that starts on a square still moves the widget.
**Tests:** e2e: a click on a square opens the right address; a drag from it moves the widget and opens nothing.
**Estimate:** build ~20 min · suite as the repo's full check

### GT-165 — Combined Slate: football is the small cards three across again, with bets, eyes and the note
**In short:** In the NBA + Football Slate the football matches are FootyKit's small cards three across (not lines), each with your bets on it, the eyes and its note.
**Batch:** S
**Why (owner, 2026-12-31, notes 5 and 9, "WHERE ARE THEY EYES FOR THE FOOTBALL GAMES" and "this is what the combined slate should look like use the extra space with the smaller soccer cells to put something gimme some options"; of three drawings he picked C):** the picture showed the NBA cards three across with their note boxes and, under "SLATE · 29-12 · Football", the football matches as small cards three across. Today the combined Slate draws football as one line per match (GT-151, `src/slate/sport/FootyLine.tsx`), with a pencil for the note and no eyes.
**What:**
1. Blocked until FootyKit's FK-163 is built and pinned here: it gives the small card its eyes, its bets place and its one-line note.
2. The combined Slate's football block draws FootyKit's small cards, three across, under the NBA cards, the same cards as the Football Slate widget. The lines of GT-151 go; what a line showed on hover (each side's last games, the stadium) is on the card already.
3. Bets: each card gets the owner's bets on that match from bettracker, read the way the NBA cards' "Your bets" reads them (`src/slate/CardBets.tsx`, `src/bets/gameBets.ts`), as short lines with the result ("Brighton G ×2 · won", "Brighton 2h G · lost").
4. Eyes and note: the card's own (FK-163), saved where FootyKit saves them, so they are the same on the FootyKit site.
5. A Slate already on a page changes to the cards by itself; its width stays, its height follows the cards.
**Chosen in Claude chat, not yet confirmed by the owner:** the reading that the combined Slate should go back from lines to cards (he said the picture "is what the combined slate should look like" and did not correct this reading when it was stated in the chat).
**Tests:** e2e: a combined Slate shows football cards three across; a match with two fixture bets shows both lines; the eyes save a mark; the old line component is gone.
**Estimate:** build ~60 min · suite as the repo's full check

### GT-166 — Smaller screens and split screen
**In short:** Every page of the gauntlet stays usable on the owner's smaller monitor and in a half-screen window.
**Batch:** T
**Why (owner, 2026-12-31, Claude chat, "we gotta fix the view of all our websites on smaller screens and split screens man its fucking terrible", "i started using a smaller monitor and our fucking shit loses a lot of value", and, when the first items only covered five sites, "it should go fro all my apps"):** the sites were drawn for one big window (about 1900 x 870). CalendarKit goes first (CK-201) and writes the rules down; this is the same pass here.
**What:**
1. Blocked until CalendarKit's CK-201 is built: read its `docs/NARROW.md` on that repo's `main` and follow its rules and its order of what gives way.
2. The size that comes first and must look right, not only pass: his smaller monitor, 1280 x 1024 at 100% scale, a full browser window of about 1280 x 890 (measure it). Then half of his big screen (960 wide), half of the small one (640 wide), and his big window (about 1900 x 870), which must not get worse.
3. At each: no sideways scroll of the page, no text over other text, every control reachable.
4. The whiteboard: the top bar, the tool bar, the style panel, the page list and every menu and pop-up fit and never cover each other at 1280 x 890; a panel that cannot fit folds to a button. Widgets on a page keep the size he gave them: this item does not resize what is on a board.
5. The other pages (Library, the home page, widget pickers) follow the same bar.
6. Owner's standing rule (2026-12-31): "a public version of any of his sites must work on every screen size, because it is public; a private site only has to fit the screens he uses". If this repo has a public version, that one is walked from 360 px to 2560 px wide (the sizes of CalendarKit's CK-202).
7. An automated walk with the repo's own browser test tool opens every page at those sizes and fails on sideways overflow or overlapping boxes, in the full check, so he does not test it by hand.
8. The report shows each page at 1280 x 890 and lists what each one drops at each width.
**Tests:** the overflow walk at the sizes above.
**Estimate:** build ~60 to 120 min · suite as the repo's full check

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
