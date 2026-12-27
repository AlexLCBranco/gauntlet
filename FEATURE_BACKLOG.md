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

### GT-128 — Resizing a text box near the page's edge
**In short:** Dragging a text box's handles behaves the same in a page's corner as in its middle.
**Batch:** A
**Why (owner, 2026-12-26, in Claude chat):** "trying to adjust the size of text boxes like this is weird especially at the corner of pages" (a three-line yellow text at the page's right edge).
**What:**
1. Reproduce first with a wrapped text box touching the right and the bottom edge, at 100% zoom on a 1900 x 870 window: drag each handle. Not read in the code what goes wrong: likely the page's wall (shapes may not leave the page) fighting the resize, or the font-size-follows-resize rule (2026-11-13). Say in the report what it was.
2. Wanted: a side handle changes only the wrap width; a corner handle scales the text; the box never jumps, shrinks by itself or changes font size from a side handle; at the wall it stops growing on that side and the other sides stay where they are.
3. Same for a box at the left and top edges.
**Tests:** e2e: resize by each handle in the four corners and in the middle: the opposite edge does not move, font size changes only from corners, the box stays on the page.
**Estimate:** build ~45 min · suite ~5 min

### GT-129 — Text box: change the look of some lines only
**In short:** Selecting a few lines inside one text box and changing their colour or style changes only those lines.
**Batch:** A
**Why (owner, 2026-12-26, in Claude chat):** "i should be able to change some of these lines inside the same text box on the gauntlet" (a ten-line text, one line per game).
**Read in the code (Claude chat, 2026-12-26):** BUILT.md GT-40: "While typing in a text box… pick a few words and a small bar shows over them".
**What:**
1. GT-40 (built) should do this: pick words while typing and a small bar gives bold, italic, colour and more. Check why it did not serve him: reproduce on a many-line text box in yellow: select three whole lines by dragging and by Shift+arrows.
2. Fix whatever fails (the bar not showing on a multi-line selection, the colour not applying to whole lines, the style panel's colour changing the whole box instead of the selection).
3. While a part of the text is selected, the style panel's colour and size apply to the selection, not the box (if they change the whole box today).
4. If all of it already works, change nothing and say so in the report with the steps, so Claude chat can tell him how.
**Tests:** e2e: three lines selected in a ten-line box turn another colour, the rest keep theirs; reload keeps it; one undo.
**Estimate:** build ~40 min · suite ~5 min

### GT-130 — Game board: named pages (Pregame, 1H live, Halftime, 3Q live, 4Q, 4Q live)
**In short:** Adding a page on a game board offers the names you use, so you can find where each part of the game starts.
**Batch:** B
**Why (owner, 2026-12-26, in Claude chat):** he had made a page by hand named "halftime": "high key forgot to press the halftime page button is it possible to set it later or change it to regular pages how does it work is there a 4q page"; then "initially i just need the name to facilitate finding where everything starts so pregame - 1h live - halftime - 3q live - 4q - 4q live somethinbg among those lines as presets if i actually create a page".
**Read in the code (Claude chat, 2026-12-26):** `src/games/HalftimeButton.tsx`: the button makes a new page with `meta.halftime`; a page named by hand is a plain page; no way to mark one later; no 4Q page.
**What:**
1. On a game board, "+ Add a page" opens a short list: Pregame, 1H live, Halftime, 3Q live, 4Q, 4Q live, and "Blank page". One click makes the page with that name and goes to it. A name already used on this board is shown as used and a click goes to that page.
2. The same list is in a page's menu as "Rename to…", so a page made earlier can take one of the names.
3. The "Halftime page" button is folded into the list (Claude chat's choice, he did not answer): the "Halftime" entry makes what the button makes today (the lines list, this game's bets, the links, GT-91). A page renamed to "Halftime" is only renamed; its menu gets "Add the halftime widgets" for the rest.
4. Pages keep the order they were made in; nothing is sorted by name.
5. Only on game boards. The main whiteboard's "+ Add a page" is unchanged.
**Tests:** e2e: each name makes its page; a used name goes to its page; Halftime makes the widgets; rename an old page; the main whiteboard has no list.
**Estimate:** build ~45 min · suite ~5 min

### GT-131 — Game board bar: the season series as full squares, always there
**In short:** The game bar shows every meeting of the two teams as the detailed squares, on screen all the time and clickable.
**Batch:** B
**Why (owner, 2026-12-26, in Claude chat):** "i wanted this always clickable and to look like the second one but always on screen the current button doesnt save me clicks its just this button on the 3rd image but on a different place bit looking way worse"; "img 5 is how it currentlyt is and its terrible its just img 7 but uglier it should look like img 6".
**What:**
1. In a game board's bar, replace the line "Game 2 of 4 · MIN leads 1–0" and its tiny squares (`src/games/series.ts`) with the squares of the Slate's series pop-up (calendarkit `src/slate/series.tsx`: home logo, "MIN @ OKC", winner, score, date; to come: muted with the date; this game outlined), with "MIN leads 1–0" beside them.
2. Always shown, no hover. Each square is a link: a played game opens its Hoops Junkie page, as in the pop-up; a square of a game that has a board opens that board (a small Board mark on it).
3. The bar stays 72 px high (GT-72): the squares must fit in it, in the room the note leaves. If four squares cannot fit at 1900 px with the note, the note box gives up width, not the squares.
4. The "G2/4" chip on Slate cards is not touched.
**Tests:** e2e on a game with one played and three to come: four squares in the bar without a hover, this game outlined, a click opens the link; the bar's height is unchanged.
**Estimate:** build ~50 min · suite ~5 min

### GT-132 — Game board: the rosters are on the first page by themselves
**In short:** A new game board starts with both rosters on its first page, and they freeze at tip-off as they do today.
**Batch:** B
**Why (owner, 2026-12-26, in Claude chat):** "rosters should always be on the first page of the board like this and freeze them once tipoff starts for resear4ch purposes like with the ml in the slate" (the Rosters widget at the top left of an otherwise empty page).
**Read in the code (Claude chat, 2026-12-26):** BUILT.md GT-81: "from the game's start on it stays as it was".
**What:**
1. When a game board is made, put the Rosters widget (GT-81) for its game at the top left of page 1, in the size of his picture (both teams side by side, short names).
2. A game board that exists and has no Rosters widget on page 1 gets one the next time it is opened before the game starts, in a free spot; one he deleted is not put back (remember the delete per board).
3. Freezing at the game's start is GT-81's and stays: check it holds for the widget placed this way, on saved boards too.
4. GT-98 (Held: one-click row of widgets on an empty game board) is not built here; when it is, its row leaves Rosters out.
**Tests:** e2e: a new game board has the widget on page 1; delete it, reopen, still gone; an old board without one gets it; after the start time the statuses no longer change.
**Estimate:** build ~35 min · suite ~5 min

### GT-133 — Slate on the whiteboard: hovering a team's name shows its week
**In short:** Pointing at a team's name on a Slate card shows the same week of games that pointing at its logo shows.
**Batch:** C
**Why (owner, 2026-12-26, in Claude chat):** "hovering over the team logo on the slate gives me the popups but hovering over team names here doesnt give me the popups this is the slate inside the gauntlet if it isnt clear" (the names "Pacers" and "Jazz" beside their logos).
**What:**
1. GT-110 says name or logo; on his whiteboard only the logo works. Reproduce on the Slate widget at 100% and scaled, with full names and with short ones, and find why the name is not a hover target there (it may be covered, or only the logo carries the handler in the whiteboard's copy).
2. Name and logo both open the pop-up, on Slate cards and in the game bar; the pop-up follows the widget's size (GT-39).
3. If the cause is in calendarkit's Slate kit and cannot be fixed from here, leave this item with `Blocked:` naming the calendarkit item needed.
**Tests:** e2e: hover the name on a Slate card and in the game bar: the seven-game row shows; same on a scaled widget.
**Estimate:** build ~30 min · suite ~5 min

### GT-134 — "Your bets" on a game: this game's leg stands out, a finished leg is dimmed
**In short:** In a game's list of bets, the leg on that game is the bright one and a leg that already ended is dim with its result.
**Batch:** C
Blocked: waits for bettracker BT-244
**Why (owner, 2026-12-26, in Claude chat):** "the grizzlies game and the shai 30 pts bet should be highlitghted differently cause the shai bet has already finished and the grizzlies bet is pending and is the bet of this specific game".
**What:**
1. A line for a rollover, combination or ladder rung shows its legs apart: the leg on this game first (GT-78) in the normal bright text; legs on other games after it, dim, each with a small result word when it ended ("won", "lost") or its start time when it has not.
2. Example: "Grizzlies ML" bright, then dim "Shai 30 pts · won".
3. Same list in the card's right-click menu and on saved boards.
**Tests:** unit on `gameBets` with BT-244's answer: order and state of the legs. e2e: the two looks on a rollover line.
**Estimate:** build ~30 min · suite ~5 min

### GT-135 — "Your bets" on a game: planned picks show too
**In short:** A game's list of bets and its count on the Slate card include the picks you planned for it.
**Batch:** C
Blocked: waits for bettracker BT-244
**Why (owner, 2026-12-26, in Claude chat):** "planned bets should appear here if they exist" (the count chip on a Slate card, "1 ⌄").
**What:**
1. Planned picks on a game are listed under its placed bets, each with a small "Planned" tag and its odds if it has them; a click opens it on bettracker's Planned tab.
2. The chip counts placed bets as today; planned ones add "+1" in a muted tone ("1 +1"), and a game with only planned picks shows the chip muted with "+1" (the look is Claude chat's choice).
3. Game boards: the game bar's bets and the board's Bets widget list them the same way.
**Tests:** unit: counts for placed only, planned only, both. e2e: the chip and the list.
**Estimate:** build ~30 min · suite ~5 min

### GT-136 — Ladder widget: no title line, and "Alive" with the money
**In short:** The Ladder widget loses its "Ladder" title line, and its header says "Alive H$ 15.337,14".
**Batch:** D
Blocked: waits for bettracker BT-239
**Why (owner, 2026-12-26, in Claude chat):** "no need for this first line saying just ladder on the widget its just taking up space and it shouldnt say lives on the header there it should say alive with the current amount"; "it should say lives next to result whenever a result just settled and alive whenever its not dead".
**What:**
1. Remove the line with "Ladder" and the ⟳ above the card; the refresh goes into the card's header as a small icon (or the right-click menu if there is no room).
2. The header pill reads "Alive H$ 15.337,14" in blue for a ladder being played, "Dead" in red, "Cashed <amount>" as today.
3. "Lives" is a result word only: a rung whose bet won while the ladder goes on, and, in a game's "Your bets" (GT-126), a ladder whose bet on that game won. A ladder still waiting on that game says "Alive" there.
4. Read the two fields bettracker BT-239 sends.
**Tests:** unit: words from a saved answer with an alive, a dead and a cashed ladder, and a rung just won. e2e: the widget without the title line; the pill.
**Estimate:** build ~30 min · suite ~5 min

### GT-137 — Ladder board: a board for one ladder
**In short:** Every ladder can have its own board: a bar with the ladder on top and pages under it, open from the Ladder widget or from bettracker.
**Batch:** D
Blocked: waits for bettracker BT-245
**Why (owner, 2026-12-26, in Claude chat):** "THERE SHOULD BE AN OPTION OF CREATING A LADDER BOARD ON THE GAUNTLET AND ALL THAT GOES WITH THAT LETS PLAN THIS OUT THERES AN INSANE AMOUNT OF BRANCHES HERE". Shape proposed in chat and not objected to; he added "every rung starts a new page too" (GT-138) and "ill come up with more shit once this feature is live".
**What:**
1. One board per ladder, built on the game boards' machinery (GT-60, GT-61): its own pages, its own backup, listed with the game boards.
2. A fixed bar on top (72 px, like GT-72): the ladder's name, "Alive H$ …" (GT-136's words), the rung it is on, the goal if it has one, "Started from: …" as a link, and links to bettracker's Ladders page and to this ladder's bets.
3. It opens from: a "Board" button on the Ladder widget, the widget's right-click menu, the ladder picker (GT-79), and bettracker's Board button (BT-245: define the address here, `?ladder=<id>` or as the game boards do).
4. The ladder lives across days: its board is not tied to a day. It stays with the open boards until the ladder is dead or taken, then moves to Saved boards (GT-43 on) under its last day, and still opens from bettracker's button, read-only first like any saved board.
5. No "Board" button inside the ladder's own board (GT-73's rule).
6. Speed: reads bettracker once on open and on ⟳, like the widget; nothing polls.
**Tests:** e2e with a saved ladder answer: open from the widget and from the address; the bar's words; a dead ladder's board is found in Saved boards; the main whiteboard is untouched.
**Estimate:** build ~120 min · suite ~5 min

### GT-138 — Ladder board: page 1 filled in, and a page per rung by itself
**In short:** A ladder board's first page comes filled with the ladder, and every new rung makes its own page.
**Batch:** D
Blocked: waits for bettracker BT-245
**Why (owner, 2026-12-26, in Claude chat):** the agreed shape of the ladder board; "every rung starts a new page too".
**What:**
1. After GT-137. Page 1, made with the board: the Ladder widget for this ladder (rungs so far), the planned picks for the next rung, the skipped bets with their reasons, and a link to the game board of each game on the rung being played (made on click if it does not exist).
2. Each rung gets a page by itself, named for it ("Rung 4 · Blazers ML + Grizzlies ML", cut at the page list's width with the full name on hover), made when the board is opened or refreshed and bettracker has a rung with no page. Rungs that existed before the board get their pages at once, in order.
3. A rung page starts with: that rung's bets with their Pre / Post notes (GT-89, GT-90, writable), and a link to each game's board. The rest is empty for writing. A dutch rung is one page with both splits.
4. A rung deleted or changed in bettracker: the page stays (it may hold writing), its name follows the rung, and a deleted rung's page says "this rung was removed".
5. Pages can be reordered and renamed by hand (GT-107); a page he deleted is not made again.
**Tests:** e2e with saved answers: three rungs give page 1 plus three pages in order; a fourth rung after refresh adds one page; a dutch rung is one page; a deleted page stays deleted.
**Estimate:** build ~120 min · suite ~5 min

### GT-139 — Page list: pages go by their day, not by "Page n"
**In short:** The page list shows one group per day with the day as its heading, and "Page 1, 2, 3" only counts the pages inside that day.
**Batch:** E

Owner's words: "the page numbers are stupid it should be by day and if theres extra
pages inside each day."

What it does:
1. The page list (opened from "5 / 7", src/pages/PageArrows.tsx) shows one group per day,
   oldest day at the top. The group's heading is the day ("Sat 26 Dec 2026").
2. A day with one page is one row. A day with more pages shows them under the heading as
   "Page 1", "Page 2", "Page 3": the number is the page's place inside its day, nothing else.
3. No whiteboard-wide "Page 8 … Page 16" numbers anywhere in the list.
4. All pages of one day always sit together. A page whose day changes (its Slate or Bets
   widget is set to another day) moves to that day's group by itself.
5. "Move up" / "Move down" and dragging only change a page's place inside its own day.
   The hint text becomes "Drag a page to change its place in its day".
6. A name the owner typed stays with its page and is shown in place of "Page n".
7. Which pages leave for Saved boards is unchanged (still by meta `came`, library.ts byArrival).
8. The day of a page comes from daysOfPages (src/pages/pageDayLive.ts), as today.

Replaces the naming rule of GT-107 (src/pages/pageOrder.ts namesAfterMove, movePages.ts).

Tests (automatic): a day with 3 pages reads Page 1/2/3 under one heading; moving page 2 up
makes it Page 1; a page of the same day made later lands in that day's group, not at the
end of the list; a typed name survives a move; the pages that leave for Saved boards are
the same before and after.

### GT-140 — Bug: after "Move up" the names in the page list do not follow
**In short:** After "Move up" the page names in the list read in the right order again (or the bug goes away with GT-139's new names).
**Batch:** E

Seen 26 Dec 2026: two pages of Sat 26 Dec, "Page 11" then "Page 12". Owner used ⋯ → Move up
on Page 12. The list then read "Page 12", "Page 11". By GT-107's rule (namesAfterMove) the
names stay in place, so it should read 11, 12. Also seen in the same list: a third page of
Sat 26 Dec ("Page 16") sat below Sun 27 Dec instead of with its day.
Find why the rename did not run on the live whiteboard (the e2e test passes with names
equal to positions; here the names were 8 to 16 with 14 and 15 deleted). If GT-139 is built
in the same batch and removes this naming, record the cause in REPORTS.md and close this
as covered by GT-139.

### GT-141 — Rosters widget: undo a wrong click, and "Undo my changes" for the whole widget
**In short:** A status clicked by mistake in the Rosters widget comes back with Ctrl+Z, and one button puts both teams back to what the injury list says.
**Batch:** F
**Why (owner, 2026-12-26, in Claude chat, with a picture of a Rosters widget):** "what happens if i click something here by mistake and would like to undo all my changes to this widget".
**What:**
1. Today (seen in the code): his statuses are kept per player and day in the browser (`src/rosters/marks.ts`, key `gauntlet:player-marks`), outside the whiteboard's undo. The only way back is one player at a time: the player's menu → "Back to the list's". There is no way to undo all of them.
2. Ctrl+Z right after a status change (or a "Why…" note) in a Rosters or Injuries widget puts that one change back, and Ctrl+Y redoes it, in step with the whiteboard's own undo order. A toast after each change: "Marked Mathurin Out · Undo".
3. In the widget's "⋯" menu: "Undo my changes (5)", shown only while something in this widget was set by hand. It puts back EVERYTHING he did by hand in it, in one step (owner, 2026-12-26: "undo all should undo everything i did manually"): every status and "Why…" note of both teams on that day, every player he hid (they show again), and anything else the widget lets him set by hand (the "Stats without…" ticks, a changed order or size of its lists, if it has them: look for every hand-set value the widget keeps and include it). The count is the number of things it will put back. The step is undoable (Ctrl+Z brings all of it back).
4. Hidden players are kept per team for every board (`src/rosters/hidden.ts`; his rule of 2026-12-21: hidden stays hidden on the team's next boards). So the menu line says what it reaches before he clicks: its hover lists "3 statuses · 2 hidden players (they come back on every board of these teams)". The widget itself is not moved, resized or deleted by it.
5. The Injuries widget of the same day follows by itself (same store, GT-86).
**Tests:** unit: clear both teams' marks for a day, other teams and days untouched; undo puts them back. e2e: mark a player Out, Ctrl+Z → back to the list's status; mark three and hide two, "Undo my changes (5)" → no yellow dots and the two are back; Ctrl+Z → all five are as he set them.
**Estimate:** build ~60 min · suite ~4 min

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
