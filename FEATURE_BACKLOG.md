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

### GT-118 — The full check is one command with a time limit that fits it
**In short:** Nothing changes on screen: the final check before a push stops being cut off at 10 minutes and started again in pieces, so a batch finishes sooner.
**Batch:** A
**Why (owner, 2026-12-23):** "why do ganutlet and calendarkit batches take so much longer to build than other batches", then "ok" to the fixes. Read in the runner's status history: gauntlet 87 min a built batch; bettracker 34, footykit 14. REPORTS.md: "The full run takes 21.7 minutes (378 tests, 2 at a time): over the 10-minute limit for one test command" (the suite is 671 tests now), and since then "Full local e2e, in parts ... parts hit the 10-minute limit; what they had not reached was run after" in almost every batch. Each session cuts the suite into parts its own way.
**What:**
- One command (say `npm run e2e:all`) runs the whole local suite as fixed parts, each its own Playwright process, one after the other, on one build and one set of the five app servers that `scripts/local-e2e.mjs` starts (started once, not once a part). The speed tests run last and alone, as today. calendarkit's `scripts/e2e-all.ts` does this already: same idea here.
- Time each part alone on a quiet PC, three times; each part's limit is twice its slowest time. A part over its limit is stopped and named; nothing is started again by itself. Write the times in CLAUDE.md.
- CLAUDE.md: the 10-minute rule stays for every other test command; the full check is run only through this command, once, on a clean tree. If backlogkit BL-76 has shipped, it runs through that lock.
- The report's test line ends with the minutes the whole check took ("full check 31 min"), so a check that grows is seen.
- While timing, list the ten slowest tests with their seconds in the report (the "slow real-data tests, about 2 minutes each" of an earlier report). Change none of them here: the list is for the owner to decide.
**Not in this item:** dropping, skipping or rewriting tests; the known old failures in HANDOFF.
**Tests:** `node --test` for the script with stand-in parts: a part over its limit is stopped, named, and the command fails; the servers are stopped however it ends; the minutes are printed.
**Estimate:** build ~40–50 min · suite ~40 min (the three timed rounds)

### GT-92 — Play check: every assist (or rebound, steal, block) of one player in a game, to tick off
**In short:** Pick a player and a stat, and the board lists each play that counted, with its time, so you can mark the ones you trust.
**Batch:** H
**Answered (2026-12-23):** (2026-12-22) the NBA's play-by-play file did not open. A plain request from this PC was refused (error 403). Hoop Rotations' scripts read it by sending a browser's name and nba.com as the page they come from; Claude Code's safety check stopped a test read done that way, so it is not known if it can be read during a game, from the site's server, or how late it runs. May the whiteboard's server ask the NBA the same way Hoop Rotations' scripts do, or should the plays come from somewhere else? → Try ESPN first: the same summary feed family the whiteboard's server already uses for injuries. Before building, read one whole game and check each play has: quarter, clock, the assister / stealer / blocker, and the real time of day it happened. Also check during a live game how far behind it runs. - If all of that is there: build GT-92 on ESPN, through the site's server. - If the time of day is missing: stop and report, do not build without it. Only if ESPN fails: the whiteboard's server may read the NBA's cdn play-by-play file with the same headers as rotationkit's scripts/lib/http.ts, once a minute at most, one game at a time. If that is refused from the server, stop and report.
**Answered (2026-12-23):** (2026-12-23) ESPN has everything a line needs, but no game was on when this was checked (04:30 your time), so it is not known if a play shows up during a game, or how late. Should the next session check that during a game and then build (tonight's first games start at 21:00 your time: say "build GT-92" once one is on), or may it be built now and the delay measured after? - Read on 2026-12-23: `https://site.api.espn.com/apis/site/v2/sports/basketball/nba/summary?event=<ESPN game id>` (about 0.45 MB, open to a plain request), two whole games: 401910160 Knicks @ Cavaliers and 401910171 Mavericks @ Warriors. Every entry of `plays` has `period.number`, `clock.displayValue`, `wallclock` (the real time of day, UTC), `id` and `text`. The player is `participants[1].athlete.id` on an assist ("(James Harden assists)"), a steal ("(Sam Merrill steals)") and a block ("James Harden blocks ..."), and `participants[0]` on a rebound; a team rebound counts for no player. Counted this way, every player's assists, rebounds, steals and blocks equal the box score in both games. - The shot's distance is only in the words ("24-foot three point jumper"). ESPN has no `edited` time, so there can be no "Changed" mark, only "Taken away". The time of day steps back once or twice a game: keep ESPN's own order. → Build it now. Measure the delay during the first live game after it's built, and set the refresh interval and any "may lag" note from that measurement. Keep ESPN's own play order.
**Why (owner, 2026-12-21):** "lets say brunson has 6 assists at ht and the line is 3 more in the 2h -> u would think they would just count the assists that he gets in the second half ... BUT NO IT GOES TO THE WHOLE FUCKING NUMBER -> so i gotta guarantee that all his assists arent gonna be discounted so i gotta go back into the game and find every assist and watch that play with my own eyes so there should be a widget on this situation where i would say WAS AN ASSIST or something like that". And: "most of the games in a slate im not watching right i can only watch one so i gotta still live with some box score assumptions".
**What:**
- A new widget, "Play check". On a game board it is for that game; elsewhere it asks which game of the day. Then pick a player of either team and a stat: Assists, Rebounds, Steals or Blocks.
- One line per play that counted, oldest first, all the same height: quarter and game clock, who scored and the shot ("Q1 11:44 · Maxey 3-pointer, 28 ft"), and at the end the real time of day it happened on the owner's clock ("20:18"), which is how he finds it in a replay.
- Two small buttons on each line: "Good" and "Shaky". Nothing is marked at the start.
- One count on top: "6 on the sheet · 5 you trust" (trust = on the sheet minus the ones marked Shaky).
- While the game is live it reads again once a minute, only while the tab is in view, and on a click of its refresh mark. A play that was on the list and is gone from the feed stays as a struck-through line marked "Taken away", so he sees which one the scorers removed.
- When the game is final it keeps its lines and marks and reads no more (revisiting).
**Where the plays come from (read by Claude chat, 2026-12-21):** the NBA's live play-by-play file, the same address rotationkit's scripts read: `https://cdn.nba.com/static/json/liveData/playbyplay/playbyplay_<gameId>.json`. A real saved one is in rotationkit, `tests/fixtures/0022600002.raw.json.gz` (under `playbyplay`): each action has `period`, `clock` ("PT11M44.00S"), `timeActual`, `actionType`, `subType`, `shotDistance`, `description` ("T. Maxey 28' 3PT  (3 PTS) (J. Embiid 1 AST)"), `personId`, and on an assisted basket `assistPersonId`, `assistPlayerNameInitial`, `assistTotal`; steals and blocks have `stealPersonId` and `blockPersonId`; rebounds are their own actions. Read a whole file and check every field used before building, never guess one.
- Not known yet, to check first: whether the file can be read during a game from a small server answer here (the whiteboard must not read it straight), and how far behind the game it runs. If it cannot be read while a game is on, stop and leave the item with a `Blocked:` note saying what was found.
- Each action also has an `edited` time. Look at two saved copies of one game taken apart in time: if `edited` changes when the scorers revise a play, mark such a line "Changed"; if it does not tell that, leave the mark out and say so in the report.
- There is no video address in the file: no "watch" link in this version.
**Tests:** unit from the saved file: Embiid's assists of that game listed in order with clock and total; steals, blocks and rebounds of one player; a play missing from a second copy becomes "Taken away". e2e with saved copies, never the live feed: pick player and stat; mark Good and Shaky and see the count; reload keeps marks; final game reads no more; the feed unreachable says so in plain words and keeps the list.

### GT-102 — The text bar stays out of the way while selecting text
**In short:** The small format bar (bold, italic, link, ...) never sits on the text you are selecting: it waits until the mouse is released and then sits outside the text box.
**Batch:** I
**Why (owner, 2026-12-22):** "this fucking box is popping up while im trying to write on the text box i cant really get around it like if i want to select a portion of the text to delete or highlight im screwed it goes away if i just click on it normally selecting stuff is the problem". His picture: the bar lying across the middle of a selected paragraph.
**What:** the bar is `src/text/TextBar.tsx` (tldraw's rich-text toolbar, 5.5.2: read its source for how it is placed).
- While the mouse button is down in the text (a drag-select, a double or triple click still held, Shift + click), the bar is not shown and nothing of it takes the pointer.
- Once the selection is made, the bar shows above the whole text box (the shape's top edge), never over any line of its text; if there is no room above, below the box. It does not jump while the selection grows with Shift + arrows.
- Selecting with the keyboard, typing, Delete and the highlight button work with the bar there.
**Tests:** e2e: drag-select the second line of a three-line text: during the drag the bar is not in the page; after it, the bar's box does not overlap the text box; a second drag starting where the bar used to appear selects text; Bold and Highlight still apply to the selection.

### GT-103 — Slate widget: the game menu's new links
**In short:** The Slate widget's little game menu shows calendarkit's new links (Hoop Rotations, StatsHub, NBA.com).
**Batch:** I
Blocked: waits for calendarkit CK-165
**What:** take the calendarkit build that has CK-165 (the pinned package in `package.json`); `e2e/slatemenu.e2e.ts` names the old links ("Official NBA injury report"): change it to the new ones. GT-85's right-click entries for a Slate game follow the same list.
**Tests:** the e2e above, on the new labels.

### GT-105 — Planned widget: a day's planned picks on the page
**In short:** A "Planned" button puts the day's planned picks on the page as a small live list.
**Batch:** J
**Unblocked (2026-12-23):** bettracker BT-171 shipped (v0.227.0)
**Why (owner, 2026-12-22):** "planned bets should also get a widget in the gauntlet".
**What:** A "Planned" button next to Ladder. It puts bettracker's planned-picks card (BT-171) on the page for the page's day (today when the page has none), sized and moved like the Bets widget, its day changeable like a Slate's. Lines of one height; "Place" opens bettracker in a new tab. It says "No planned picks on 23/12" when there are none. Live until the day is over, then it keeps its lines as they were.
**Tests:** e2e with saved copies: add it, the day's picks show, change the day, the empty text; a saved board shows the kept lines.
**Estimate:** build ~30–40 min · suite ~5 min

### GT-107 — Pages can be put in another order
**In short:** Drag a page up or down in the Pages list to change its place, on the whiteboard and on a game board.
**Batch:** K
**Why (owner, 2026-12-22, on a game board):** "i should be able to change positions of pages cause this will be page 2 not page 1".
**What:** In the Pages list a page is dragged to a new place; its ⋮ menu also has "Move up" and "Move down". Page numbers follow the place (as today). The order is saved, is in backups, and Ctrl+Z puts it back. On the main whiteboard the order does not change which pages move to Saved boards: that still goes by the page's day.
**Tests:** unit: the new order and the numbers. e2e: drag page 2 above page 1 on a game board, reload, order kept; undo; a backup and restore keep it.
**Estimate:** build ~30–40 min · suite ~5 min

### GT-108 — Game board: a button with the night's whole slate
**In short:** A small button in a game board's top bar shows all of that day's games on hover, and a click on one goes to its board.
**Batch:** K
**Why (owner, 2026-12-22):** "a hoverable button with a full slate of the day here where i select which board i wanna go would help".
**What:** Next to the ‹ game name › in the game bar, a "Slate" button. Hovering it (or a click) opens a list of that day's NBA games in start order: time, teams, score if hidden scores are off, a dot on the games that already have a board, the current game marked. A click on a game opens its board, making it first if it has none, exactly as "Board" on the Slate does. The list closes when the mouse leaves; Esc closes it.
**Tests:** e2e with saved copies: the list shows the day's games with the current one marked; a click on a game with a board opens it; a click on one without makes it; the bar's height does not change.
**Estimate:** build ~25–35 min · suite ~5 min

### GT-109 — A new Slate starts at 3 columns, as wide as the page, right under the toolbar
**In short:** A Slate you add lands with 3 columns, filling the page's width, its top just under the toolbar.
**Batch:** K
**Why (owner, 2026-12-22, with a picture of the Christmas slate placed that way by hand):** "the default for the gauntlet slate should always be three collums and fit the gauntlet right under the menu thing like this".
**What:** A Slate added from the toolbar (NBA, Football, My Slate, NBA + Football, NBA + My Slate) starts with Columns: 3, its left edge at the page's left, its width the page's width, its top right under the toolbar's line. If something already sits there it still lands there (he moves things himself). Columns and Last row can be changed after, as today (GT-34). Slates already on pages do not change.
**Tests:** e2e at 1900 × 870: a new NBA Slate has 3 columns, spans the page's width within 2 px and starts under the toolbar; an old Slate keeps its columns after a reload.
**Estimate:** build ~15–25 min · suite ~5 min

### GT-110 — Hover a team's name: its week of games, on the Slate and in the game bar
**In short:** Hovering a team's name on a Slate card or in a game board's top bar shows that team's seven games around this one.
**Batch:** K
Blocked: waits for calendarkit CK-170
**Why (owner, 2026-12-22):** "hovering over something here should get me the schedule of the team in like a week setting of today being the middle game".
**What:** Take calendarkit with CK-170. The pop-up must open from a team's name on the whiteboard's Slate, on a game board's top bar and on a saved board, follow the widget's size (GT-39) and not be cut by the page's edge.
**Tests:** e2e with saved copies: hover the away team's name in the game bar, the strip shows 7 games with this one in the middle; same on a Slate card at 60% size.
**Estimate:** build ~15–25 min · suite ~5 min

### GT-111 — Angle card: moneyline, the edge, or both, on a game board
**In short:** A new card on a game board: type the reason you like a team, see the four outcomes drawn for you, and click ML, Edge or Both to plan the bets.
**Batch:** L
Blocked: waits for bettracker BT-183
**Why (owner, 2026-12-22):** "On a game board I keep deciding between: the team's moneyline, a specific bet on the team's main advantage (the reason I think they win), or both. Drawing this in Linkkit by hand is too slow. The decision has the same shape every time, so it should be a fixed card: I type one line and click."
**Read in the code on 2026-12-23 (Claude chat):** game boards, their fixed game bar with the note and the odds, the Rosters widget with player status (GT-81 to GT-86) and writing to bettracker from a game board (GT-90) are all built. bettracker's planned pick is one line of text with rough odds and a day: it has no single / dutch / combination choice, that is chosen when the pick is placed. So "Edge" below opens bettracker's plan line, not a second form. Nothing of Linkkit is needed: the grid is four fixed cells.
**What:**
- "Angle" button with the other game-board widgets (game boards only, never the main whiteboard). Mouse only.
- One text line, the reason ("Green + Steph out, Flagg drives free"), with a small "From the note" that copies the game bar's note into it.
- Team picker: the board's two teams. Its moneyline odds come from the game bar and can be typed over.
- A fixed 2x2 grid, drawn by the card, never edited: rows "Reason holds" / "Reason fails", columns "<Team> wins" / "<Team> loses"; each cell says which bet pays: ML pays where the team wins, Edge pays where the reason holds (so: both, ML only, Edge only, neither).
- Confidence 1 to 5, passed to the picks.
- Three buttons. "ML": one planned pick in bettracker (the team's moneyline, this game, the odds shown). "Edge": opens bettracker's plan line for this game in a new tab with the reason and the confidence filled in; what the edge bet is (single, dutch, combination) is chosen there when it is placed. "Both": two separate picks, ML and Edge, never one combination.
- Every pick carries the game, the reason, the choice, the confidence and this board's address (BT-183).
- The card lists the picks and bets it made with their live state (planned, open, LIVE, won, lost), like the board's Bets widget.
- Compact; same look, sizing and scaling rules as the other live widgets. More than one card can be on a board.
- bettracker not answering: the click says so and nothing is half-made; "Both" makes both picks or none.
**Tests:** unit: the four cells for both teams; "Both" asks for exactly two separate picks; odds typed over win over the bar's. e2e with saved copies: add the card, pick a team, click ML, the pick shows on the card; bettracker down shows the message. Only the card's look is left to the owner's eye.
**Estimate:** build ~75–90 min · suite ~5 min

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

### GT-114 — Right-click: "Add to stamps"
**In short:** The right-click entry that makes a stamp is called "Add to stamps" instead of "Add to tray".
**Batch:** N
**Why (owner, 2026-12-23, on a pasted picture):** "right clicking on an image hasb to have add to stamps as an option".
**Read in the code (Claude chat):** it exists: right-click on anything selected has "Add to tray" (`src/whiteboard/ContextMenu.tsx`), which makes a stamp of it. The owner did not find it under that name.
**What:** Rename the entry to "Add to stamps" and, on a picture, put it in the first group of the menu. Check it shows when a picture is right-clicked without being selected first (the click should select it); fix if not.
**Tests:** e2e: right-click an unselected picture, "Add to stamps" is there, a click puts it in the stamps tray.
**Estimate:** build ~10 min · suite ~5 min

### GT-115 — Bets widget: much smaller, in rows and in cards
**In short:** A Bets widget arrives small enough to sit beside other things on the page, in both its views.
**Batch:** N
**Why (owner, 2026-12-23, on a day's Bets widget in rows):** "the bets widget has to be smaller to be more whiteboard friendly its way too big this view and the cards view".
**What:** Rows view: tighter lines (less padding, the tags on the name's line instead of under it, the game column narrower) and a new widget arrives at about 55% of today's width for the same content, text still readable at 100% zoom. Cards view: the same cut. Widgets already on pages keep their size and get only the tighter lines. A child line of a dutch or rollover stays one line. Show before / after pictures of the owner's 22/12 day in the report; the exact size is his to judge.
**Tests:** e2e: a new widget's width and a row's height are under the new limits in both views; nothing is cut with "…"; the saved-picture test updated.
**Estimate:** build ~35 min · suite ~5 min

### GT-116 — Text bar: switch the picked words between lower and UPPER case
**In short:** One more button in the small text bar turns the picked words into capitals, and back.
**Batch:** N
**Why (owner, 2026-12-23, on the text bar's B I U S H buttons):** "one of these options should be the case switcher to change 'potato' to 'POTATO' or vice versa".
**What:** An "Aa" button after the highlighter in the text bar (`src/text/TextBar.tsx`). With words picked: any lower-case letter in them → all capitals; all capitals already → all lower case. It changes the letters themselves (so copy and export keep them), keeps bold, colour and links, and one undo brings the words back. Works in plain text, in notes and wherever the bar shows.
**Tests:** unit: "potato" → "POTATO" → "potato", mixed "Potato" → "POTATO", accents (é → É), marks kept. e2e: pick a word, click, undo.
**Estimate:** build ~15–20 min · suite ~5 min

### GT-117 — A second page for a day says so, and stays on that day
**In short:** Adding a page to a day's board is its own clear button, and the new page shows "Wed 23 Dec · page 2 of 2" and keeps that day whatever you put on it.
**Batch:** N
**Why (owner, 2026-12-23):** "i think it has to be clearer that im adding a secondary page to that days whiteboard cause currently i always open one or two days slates in the gauntlet for reference of future slates so it gets confusing".
**Read in the code (Claude chat):** a page added right after a page with a day already starts on that day (GT-56, `startDay` in `src/pages/pageDay.ts`), but nothing on screen says so, and a page's day can come from the widgets on it (`mostDays`), so Slates of other days opened for reference can count toward it.
**What:**
- On the main whiteboard, when the page has a day, the button by the page arrows reads "+ Page for Wed 23 Dec"; "+ Empty page" (today's behaviour on a page with no day) sits in the pages menu.
- A page added that way has its day fixed, as if set with "Change day": Slates or Bets widgets of other days put on it never change it. Check whether the same reference Slates can move the day of the first page too; if they can, say so in the report and fix nothing there without the owner's word.
- Next to the page arrows, pages of one day read "Day: Wed 23 Dec 2026 · page 2 of 2", and the pages list shows them together under the day, in order.
- A day link (/?date=) and bettracker's link open the day's first page. Saved boards keep both pages under that day.
**Tests:** unit: the new page's day stays after a Slate of another day is added. e2e: add a page for a day, the label says "page 2 of 2", put a future Slate on it, the label does not change; the day link opens page 1.
**Estimate:** build ~35 min · suite ~5 min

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

### GT-95 — "Series" widget: this season's games between the two teams
**In short:** A small widget lists this season's earlier games between the two teams and says which of tonight's missing players played in them.
**Why (owner, 2026-12-21):** "the matchups would be very important normally this is the 4th game between them and i think it deserves a fixed spot on the screen here but since brunson aint playing theres a huge chunk of shit that wont matter". The widget is Claude chat's proposal; the owner has not said "go". Where its fixed spot is (in the game bar or on the page) is for him to say when he does.
**What:** one line on top, "Knicks lead 2-1"; then each earlier game: day, score, where ("7 Nov · Knicks 109-97 · in Cleveland"), each opening that game on Hoop Rotations. Under the list, one plain line per player marked Out on the rosters (GT-81): "Brunson played all 3" or "Brunson played 1 of 3", so he sees at once how much the earlier games still say.
- From Hoop Rotations' team file (the server answer of GT-81). Checked on 2026-12-21: 7 Nov Knicks 109-97 in Cleveland, 11 Nov Cavaliers 115-107 in New York, 25 Nov Knicks 121-102 in New York; Brunson played in all three.
**Open question (not asked yet):** where is its fixed spot: a line in the game bar, or a widget he places? If the owner says "go" without saying, don't build: put a `Blocked:` note with this question.
**Tests:** unit from a saved team file: the three games, the lead line, the "played" line. e2e: on a game board with and without earlier games ("First game between them this season.").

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
**What:** on a game board's page with nothing on it, a quiet row in the middle: "Rosters", "Bets on this game", "Lines", "Stat card", and each widget for a game board that exists when this is built (Play check, Without, Series, Last night). A click puts that widget on the page for this game and the row goes away; it is back only while the page is empty. It is never shown on the main whiteboard.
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
