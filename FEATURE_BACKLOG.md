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

### GT-103 — Slate widget: the game menu's new links
**In short:** The Slate widget's little game menu shows calendarkit's new links (Hoop Rotations, StatsHub, NBA.com).
**Batch:** I
Blocked: waits for calendarkit CK-165
**What:** take the calendarkit build that has CK-165 (the pinned package in `package.json`); `e2e/slatemenu.e2e.ts` names the old links ("Official NBA injury report"): change it to the new ones. GT-85's right-click entries for a Slate game follow the same list.
**Tests:** the e2e above, on the new labels.

### GT-110 — Hover a team's name: its week of games, on the Slate and in the game bar
**In short:** Hovering a team's name on a Slate card or in a game board's top bar shows that team's seven games around this one.
**Batch:** K
Blocked: waits for calendarkit CK-170
**Why (owner, 2026-12-22):** "hovering over something here should get me the schedule of the team in like a week setting of today being the middle game".
**What:** Take calendarkit with CK-170. The pop-up must open from a team's name on the whiteboard's Slate, on a game board's top bar and on a saved board, follow the widget's size (GT-39) and not be cut by the page's edge.
**Tests:** e2e with saved copies: hover the away team's name in the game bar, the strip shows 7 games with this one in the middle; same on a Slate card at 60% size.
**Estimate:** build ~15–25 min · suite ~5 min

### GT-112 — Angle cards tied to a player's status (scenarios)
**In short:** Each Angle card can say "if Green is OUT" or "if Green plays", and the roster's status decides which card is lit.
**Batch:** L
Blocked: waits for GT-111
**Why (owner, 2026-12-22):** "Each card can be tied to a player status from the Rosters widget ... Changing the status on the roster marks which card is active; the others stay visible but dimmed." The owner wrote that this waits for the Rosters widget: it is built (GT-81, statuses shared by GT-86), so only GT-111 is in the way.
**What:** On a card, "If…": pick a player of either team and "is out" or "plays". The card shows it as a chip ("if Green is OUT"). The status comes from the same place the Rosters widget reads and writes, so a click on the roster, on the Injuries widget or ESPN's own change all move it. A card whose condition is true is normal; one whose condition is false is dimmed but readable and still clickable. Questionable counts as not decided: both cards stay normal. A card with no condition is never dimmed.
**Tests:** unit: lit or dimmed for Out, Playing, Questionable and no condition. e2e: two cards on one player, change his status on the Rosters, the lit one swaps.
**Estimate:** build ~35 min · suite ~5 min

### GT-113 — Angle card after the game: "Did the reason hold?"
**In short:** When the game is over the card asks one yes / no question and fills in the win or loss by itself.
**Batch:** M
Blocked: waits for bettracker BT-184
**Why (owner, 2026-12-22):** "One click on the card: 'Did the reason hold?' Yes / No. Win or loss fills in by itself from the final score. The answered card stays on the saved board for revisiting."
**What:** Once the game is final the card shows the final score, marks the grid's column that happened (team won / lost), and asks "Did the reason hold?" with Yes and No. One click lights the one cell that came true and sends the answer to every bet the card made (BT-184). The answer can be changed. The card, answered or not, is kept as it was on the saved board.
**Tests:** unit: the lit cell for the four outcomes. e2e with saved copies: a finished game, click Yes, the cell lights and the answer is sent; the saved board shows the answered card.
**Estimate:** build ~30 min · suite ~5 min

### GT-123 — "Which ladder?": open ladders first, finished ones findable
**In short:** The ladder list on the whiteboard shows the ladders still going first and lets you find one that is over.
**Batch:** R
Blocked: waits for bettracker BT-202
**Why (owner, 2026-12-24):** "the alive ladders should be put first but i should have the option of finding a finished/dead ladder into the gauntlet somehow".
**Read in the code (Claude chat):** the list is `src/bets/AddLadder.tsx`, fed by bettracker's ladder list, which today answers open ladders only.
**What:** The list keeps the open ladders at the top as now. Under them a line "Finished" that opens the ladders that are over, newest first, each with its result (Won, Lost, Cashed out) and last day, and a search box (pick or name) for older ones. Clicking one puts its card on the page like an open one. With no open ladder the list opens on "Finished" instead of saying there is none.
**Tests:** e2e with a saved copy of the list: open ones first; "Finished" opens; search finds a lost ladder; clicking it puts the card on the page.
**Estimate:** build ~30 min · suite ~5 min

### GT-124 — Rotation widgets from Hoop Rotations: a player's bars, one game, a team's first changes
**In short:** Three new live widgets put Hoop Rotations on the whiteboard: a player's rotation bars, one game's rotation chart and a team's usual first changes, in place of pasted screenshots.
**Batch:** S
Blocked: waits for rotationkit RK-48
**From I-24**
**Why (owner, 2026-12-24):** "there should be rotationkit widgets in the gauntlet somehow im currrently having to paste dead screenshots"; "ok to all 3" views.
**What:** A "Rotations" button in the toolbar with the other widgets. It asks which of the three, then what: a player (search by name) and a range; a game (team, then one of its played games, newest first; on a game board the board's own game is offered first); a team or player and a range. The widget is drawn by rotationkit's kit, loaded at run time like bettracker's (`src/bets/betKit.ts`: the manifest kept in this browser, the kit's files cached, a page without the widget loads nothing), from rotationkit's own site. It behaves like the other live widgets: resized from the corners with everything scaling, hover readouts that follow its size (GT-39), a refresh mark, its choices changeable afterwards from its menu, kept in saves, backups and saved boards, and when rotationkit cannot be reached the last picture it drew, marked as old. A player's bars and a team's boxes follow new games by themselves; a game's chart never changes. Adding one must be faster than pasting a screenshot: three clicks at most from the toolbar to the widget on the page.
**Tests:** e2e with a saved copy of the kit and its data: add each of the three, change the player, resize to 60% and hover a stint; reload keeps them; with the kit unreachable the old picture shows with its mark; a page with none loads no kit file.
**Estimate:** build ~90 min · suite ~10 min

### GT-95 — Game board: the season series in the game bar, and a box you can pin
**In short:** A game board's bar always shows which game of the season series this is and who leads, with one small square a game; a click pins the full series box on the board until you close it.
**Batch:** T
**Why (owner):** 2026-12-21: "the matchups would be very important normally this is the 4th game between them and i think it deserves a fixed spot on the screen here but since brunson aint playing theres a huge chunk of shit that wont matter". 2026-12-24, on calendarkit's season-series pop-up ("DEN – GSW · 4 meetings · GSW leads 2–0", one square a game): "i think this thing should be always on the screen on individual game boards or maybe like a clickable widget that cdan stay on screen gimme some options". Given three options in chat, he took Claude chat's pick: "3 ok to ur suggestion" (always in the bar, and a click pins the big one).
**Read (Claude chat):** the picture he means is calendarkit's own pop-up (`src/slate/series.tsx` in that repo, already in the Slate kit this repo installs), not a new drawing. The game bar is `src/games/GameBar.tsx`, 72 px high (GT-72). Not checked: whether the bar has the room at his window size (about 1900 wide).
**What:**
1. In the game bar, always: "Game 3 of 4 · GSW leads 2–0" and one small square per game of the series, a played one in its winner's colour with the winner's letters, tonight's outlined, one to come grey. "First game between them this season." when there is none before. The bar stays 72 px and nothing in it is cut: if the words do not fit at 1900 wide, the squares stay and the words go to the hover; say in the report which it was.
2. Hover on it: calendarkit's full series pop-up, as on the Slate.
3. A click pins that pop-up as a small box on the board: it can be dragged, stays where it was put on every page of that board, and stays after a reload, until its ✕. One per board. It is not a thing on the page: it is not in a copied or saved picture and the marquee does not pick it.
4. In the pinned box, under the games, one plain line per player marked Out on the rosters (GT-81): "Brunson played all 3" or "Brunson played 1 of 3", so he sees how much the earlier games still say. From Hoop Rotations' team file (the server answer of GT-81); no roster or no file: the line is not drawn, never a guess. Checked on 2026-12-21: 7 Nov Knicks 109-97 in Cleveland, 11 Nov Cavaliers 115-107 in New York, 25 Nov Knicks 121-102 in New York; Brunson played in all three.
5. Each game in the box opens that game on Hoop Rotations, as the squares do on the Slate today.
6. The placed "Series" widget this item used to be is not built: the bar and the box take its place. GT-98's row of one-click widgets leaves "Series" out.

Claude chat's addition, not the owner's words on 2026-12-24: part 4 (it was in this item since 2026-12-21 and in the pick as written here, but the chat's short list did not spell it out). Say so in the report.
**Tests:** unit from a saved schedule and team file: the lead line and squares for a 2–0 series with two to come; the first-meeting text; the "played" line. e2e: a game board's bar shows the squares at 1920 wide and is 72 px high; hover shows the pop-up; a click pins it, a drag moves it, a reload keeps it, ✕ removes it; never on the main whiteboard.
**Estimate:** build ~75 min · suite ~10 min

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
