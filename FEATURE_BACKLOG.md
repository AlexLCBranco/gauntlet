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

### GT-110 — Hover a team's name: its week of games, on the Slate and in the game bar
**In short:** Hovering a team's name on a Slate card or in a game board's top bar shows that team's seven games around this one.
**Batch:** K
Blocked: waits for calendarkit CK-170
**Why (owner, 2026-12-22):** "hovering over something here should get me the schedule of the team in like a week setting of today being the middle game".
**What:** Take calendarkit with CK-170. The pop-up must open from a team's name on the whiteboard's Slate, on a game board's top bar and on a saved board, follow the widget's size (GT-39) and not be cut by the page's edge.
**Tests:** e2e with saved copies: hover the away team's name in the game bar, the strip shows 7 games with this one in the middle; same on a Slate card at 60% size.
**Estimate:** build ~15–25 min · suite ~5 min

### GT-125 — Stats card: "Change" opens the Stats window with this card's choices
**In short:** A stats card has a "Change" button that reopens the Stats window filled in with everything you picked, to change it or to add a second card from it.
**Batch:** L
**Why (owner, 2026-12-25, in Claude chat, on the Murray vs Warriors card and the Stats window):** "there should be a button inside the widget where i get to get everything that i selected from the widget on the second screen cause lets say i wanted the same widget but with steals now i would have to re type everything in the search".
**What:**
1. "Change" in the card's title line (beside refresh) and in its right-click menu opens the Stats window with this card's answers: what to see, player or team, without which player, against which team, how many games or all season, and the numbers picked.
2. Two buttons there: "Change this card" (the card is redrawn in place, same spot and size, one undo step) and "Add as a new card" (this one stays, the new one lands beside it).
3. Cancel changes nothing. A card saved before this item opens the window with what its question can still tell.

**Not confirmed by the owner (Claude chat chose; say so in the report):** the second button, "Add as a new card".
**Tests:** unit: a card's question fills every field of the window and comes back unchanged. e2e with saved ESPN copies: Change, add steals, "Change this card" shows STL in place; "Add as a new card" leaves two cards; undo.
**Estimate:** build ~35 min · suite ~5 min

### GT-126 — "Your bets" on a game: a ladder being played says "Lives" in blue
**In short:** In a game's "Your bets" list, a ladder that is still alive says "Lives" in blue instead of nothing.
**Batch:** L
Blocked: waits for bettracker BT-228
**Why (owner, 2026-12-25, in Claude chat, on the list where "Ladder ×2 3.43 H$ 3.495,04" had no word after it):** "ladder should say 'lives' in blue".
**Read in the code (Claude chat, 2026-12-25):** `src/bets/gameBets.ts` gives an open bet an empty result; BT-228 makes bettracker's answer say "Lives" (tone "alive") for a playing ladder, and "Dead" and "Cashed <amount>".
**What:** Show the pill bettracker sends for a ladder: "Lives" in blue while played, "Dead" in red, "Cashed <amount>" as cash-outs are drawn. Other open bets stay as today. Same on a saved board and in the right-click list.
**Tests:** unit on `gameBets` with a saved answer holding a living, a dead and a cashed ladder; e2e: the blue "Lives" on the Slate's list.
**Estimate:** build ~15–20 min · suite ~5 min

### GT-127 — Rotation widgets look made for the whiteboard
**In short:** A rotation widget on the whiteboard is readable at the size it lands, with its own compact look instead of a shrunken copy of the website.
**Batch:** L
Blocked: waits for rotationkit RK-49
**Why (owner, 2026-12-25, in Claude chat, on a player's bars widget drawn small and unreadable on a page):** "doesnt work in a gauntlet setting it has to look differently than the website".
**What:** Take rotationkit with RK-49. The three widgets (GT-124) land at a size where their text reads at 100% zoom on a 1900 x 870 page, keep that look when resized (the content scales with the widget, as the Slate does), and the kept picture (shown when Hoop Rotations does not answer) is of the new look. Pop-ups follow the widget's size (GT-39).
**Tests:** e2e with saved copies: a new player widget's smallest text is at least 11 px tall on screen at 100% zoom @size; resized to half, everything is still inside the frame; the kept picture after a refresh.
**Estimate:** build ~20–30 min · suite ~5 min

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
