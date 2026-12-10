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

## Ready


### GT-36 — Bug: the Bets widget crashes ("This bets widget failed")
**In short:** A Bets widget put on the page shows "This bets widget failed" and a "Try again" button instead of the day's bets; it should show the bets.
**Batch:** A
From the owner, 2026-12-10 02:26, with a screenshot, on his first live test of the widget: a Bets widget on the
whiteboard shows only "This bets widget failed" and "Try again".
What is known (Claude chat, same night, from the code and one request):
- The text is the crash screen of `src/widgets/WidgetBoundary.tsx`: something threw while the widget was drawing. It
  is not one of the widget's own states (no bets, log in, bettracker not answering): those have their own words.
- bettracker's kit list answered fine at that time (`/bets/betkit/manifest.json`: api 1, version 0.123.0).
- Not known: what threw. The browser console has it, on a line starting "[gauntlet] The bets widget failed:". The
  owner was asked for that line in chat; it was not given.
- At 02:38 the same night the owner put a widget on again and it did not crash (it drew "No bets on 09/12", see
  GT-37). Nobody knows why it stopped, so the crash is not explained: still find what can throw.
- A lead, not a finding: the only code that went live that night was GT-32 step 1 (every page saves itself, 00:03).
What to do:
- Reproduce locally with the kit bettracker serves today (0.123.0) and days of every kind: no bets, solo bets, a dutch
  with its own label and notes (BT-73), a rollover, a ladder, a cashed-out bet, not logged in. Find what throws; fix it
  here, or say in the report that the fix belongs in bettracker and what it is (do not edit bettracker from here).
- Whatever the kit or the day's answer holds, the widget must never crash: an answer it cannot draw shows a plain
  sentence saying so, with the day, and "Try again".
- "Try again" on the crash screen must really start over (load the kit and the day again), not draw the same crash.
**Tests:** an e2e that puts a Bets widget on a page for each kind of day above against the real kit build, and a unit
test feeding the widget a broken answer: none may show the crash screen.

### GT-37 — Bets widget: show every bet of the day, hypothetical and bonus too
**In short:** The Bets widget shows all of a day's bets, whatever money they were made with, instead of saying "No bets" on a day that has hypothetical bets.
**Batch:** A
From the owner, 2026-12-10 02:38, with a screenshot of a widget titled "Bets · 09/12/2026" saying "No bets on 09/12":
"there were bets this day", then "include hypotheticals and everything".
Why (read in the code, Claude chat): `src/bets/betsData.ts` asks `kit.dayCardsUrl(date)` with nothing else, and
bettracker's address then answers real money only (real and bonus; `byMoney` in bettracker's `src/lib/scope.ts`), so a
day of hypothetical bets comes back empty. bettracker already has an "All" choice (`money=both`, the kit's
`dayCardsUrl(date, unitsView, money)`): nothing is needed from bettracker.
- The widget asks for every kind of money (`both`), always. No switch on the widget.
- Each card must say which money it is, as bettracker's own cards do (R$, B$, H$ on the stake): check that this shows
  on the whiteboard, and say so in the report if a hypothetical card cannot be told from a real one at a glance.
- "No bets on dd/mm" only when the day has no bet of any kind.
- Not confirmed by the owner: that his 09/12 bets were hypothetical. If the day still comes back empty after this, the
  next thing to check is the day itself (bettracker matches the bet's game date), and it goes in the report.
**Tests:** unit: the address asked for carries `money=both`; e2e with the real kit build: a day with one real, one
bonus and one hypothetical bet shows three cards, each with its money; a day with none says "No bets".

### GT-38 — Bets widget: change its day, like a Slate
**In short:** The Bets widget gets the Slate's ‹ › arrows in its title bar, so you can move it to the day before or after without making a new widget.
**Batch:** A
From the owner, 2026-12-10 02:41: "and the date has to be changeable like the slates". Today a Bets widget keeps the
day it was made with (`date` in `src/bets/BetsShape.tsx`); a Slate has previous / next buttons in its date bar
(`slate-prev`, `slate-next`, `step()` in `src/slate/SlateWidget.tsx`).
- The same two arrows, in the same place and look as the Slate's, around the widget's date. A click moves the widget
  one day back or forward and its cards follow at once (what is kept for that day first, then bettracker's answer).
- Everything else the Slate's date change does, the Bets widget does the same way (the day is saved with the widget,
  one undo brings the old day back, the keyboard arrows if the Slate has them when selected). Copy the Slate's
  behaviour; where the two cannot match, say so in the report instead of inventing a difference.
- A day with no bets says "No bets on dd/mm" and keeps the arrows, so you can go on to the next day.
**Tests:** e2e: arrows change the day and the cards, reload keeps the new day, undo brings the old one back, an empty
day still has both arrows.

### GT-32 — Saved boards stay alive: a library to open them, and a way to put them back
**In short:** A saved board opens with every widget working as on the day you made it, nothing frozen, from a list of all your saved boards.
**Batch:** C
From the owner, 2026-12-08: "the saves needs improvement in general it should never freeze anything it should save a
live copy of the thing that i can access through a secondary vieweing app and or a put it back in the gauntlet im
open to suggestions cause revisiting boards is very important". Today (GT-10, `src/archive/`): "Save board to file"
writes a file; opening it adds frozen copies with an archive badge. Claude's proposal, with the owner's answers below; his "go": 2026-12-08.
- A "Saved boards" page inside gauntlet (its own address, a second app for looking): every saved board listed by its
  day and name, newest first, with a search. One click opens it.
- An opened board is the whiteboard itself, alive: hovers, clicks, notes, links all work; nothing is frozen and there
  is no archive badge. A Slate shows the day it was saved for, with what is known now (final scores), and falls
  back to what the file holds when the source no longer has that day.
- "Put back in the whiteboard" adds the board as a page of the main whiteboard, alive.
- Saving is not a button to remember: each page is saved to the library on its own (the backup folder already
  exists). The main whiteboard can then hold only recent pages and stay fast.
- **Answered (2026-12-08):** should old boards be editable or look-only by default? → "look only at first but
  hoverable and slightly editable through an add changes button but subtle changes like writing stuff on top like on
  excaildraw slideshow so to make real changes i would have to open that board in the gauntlet". So: an opened saved
  board is look-only and fully hoverable and clickable. An "Add changes" button turns on marking only: write and draw
  on top (text, pen, arrows, the red laser marks that stay), saved with that board. Nothing under the marks can be
  moved, edited or deleted there. Real changes need "Put back in the whiteboard".
  Only the marks are saved into the board's file, never anything into today's whiteboard.
- **Answered (2026-12-08):** how many pages stay in the main whiteboard? → "i have 26 pages currently so put 30
  right now so it doesnt glitch" (screenshot: page 25 / 26). So: the newest 30 pages stay. Only when there are more
  than 30 do the oldest leave the main whiteboard on their own, each one only after its copy in the library has been
  checked. Nothing leaves at the moment this ships (26 pages today). The number is a setting he can change, and a
  page he pins stays (the setting and the pin are Claude's additions, 2026-12-08).
- Build order inside this item, one step at a time, each with its report: (1) pages save themselves to the library,
  with the check that a copy is whole; (2) the "Saved boards" page and the look-only, alive view; (3) "Add changes";
  (4) "Put back in the whiteboard"; (5) pages past the newest 30 leave the main whiteboard.
- The old "Save board to file" / "Open board file…" and its frozen copies (GT-10) keep working until step 2 is
  live; say in the report when they can go, do not remove them unasked.
- Tests: e2e for each step: a page appears in the library after an edit; an opened board hovers and clicks and
  cannot be edited; marks from "Add changes" survive a reload and move nothing; put back gives a live page; with 31
  pages the oldest leaves only after its copy is checked, and a pinned page stays. Speed: the main whiteboard's
  existing speed tests still pass.

### GT-34 — Slate widget: pick 1, 2 or 3 columns
**In short:** A Slate on the whiteboard gets a "Columns: 1 · 2 · 3" switch, so a big night can sit in three columns instead of two.
**Batch:** D
From the owner, 2026-12-10, with a screenshot of the NBA Slate of 10/12 (13 games, 2 columns, notes shown): "gotta
have the option of splitting the gauntlet into like 3 collums here and styles like that somehow".
Today (GT-7, `SLATE_COLS` in `src/slate/SlateWidget.tsx`, and `src/slate/sport/SportSlateWidget.tsx`): always 2 columns.
- A "Columns:" switch with 1, 2 and 3 in the Slate's date bar, next to "Hide notes". 2 stays the start value.
- Saved per Slate, one undo, like "Hide notes". The cards keep their own width and look: only the number of columns
  changes, and the widget's box follows (wider with 3, narrower with 1). Notes keep their fixed size and own scroll.
- Works the same on the NBA Slate, the Football Slate, "My Slate" and the NBA + Football Slate (there: per sport block,
  NBA cards never shrink, owner's rule of 2026-12-08).
- A Slate with fewer games than columns shows no empty column.
- **Answered (2026-12-10):** what are the "styles like that"? → "if there are 8 games position 3 collumns and the final 2
  games are slithly alidned through the middle or through the left or through the right". So: when the last row is not
  full (8 games in 3 columns leaves 2), a second switch, "Last row: left · middle · right", says where those cards sit:
  from the left edge, centred under the rows above, or against the right edge. Start value: left. Saved per Slate with
  the columns, one undo. The switch only shows when the last row is not full. No other styles.
**Tests:** unit for the column count and the last row's place; e2e: 8 games in 3 columns with the last row left,
middle and right; switch 2 → 3 → 1 on each Slate kind, reload keeps it, undo brings it back,
hover and notes still work in each, the existing Slate speed tests still pass.

### GT-35 — A live stat card on the whiteboard instead of a StatMuse screenshot
**In short:** You pick a player and a question (say Wembanyama against the Celtics, last 2 games) and a small live table of his numbers sits on the page, instead of a pasted screenshot.
**Batch:** E
From the owner, 2026-12-10: "can we make statmuse stats look smoother in the gauntlet like lets say i want wemby stats
against the celtcis and i want to display the stats of his last 2 games can we get a better way of putting the stats
into the gauntlet without necessarily getting a dead screenshot pasted into the thing".
The owner's "go": 2026-12-10 ("ok for everything then"), after seeing the card drawn in chat and hearing where the
numbers come from.
- Where the numbers come from (checked in chat, 2026-12-10): ESPN's free, unofficial game log, one request per player:
  `site.web.api.espn.com/apis/common/v3/sports/basketball/nba/athletes/<espn id>/gamelog`. It answered for
  Wembanyama (id 5104157) with this season's games, each with date, opponent, result and score, and the columns MIN, FG,
  FG%, 3PT, 3P%, FT, FT%, REB, AST, BLK, STL, PF, TO, PTS. statmuse-builder already holds every player's ESPN id
  (`src/domain/data/bios.ts`), and calendarkit and footykit already read ESPN's addresses.
  Still not checked (do this first, report, build nothing else): the per-game numbers themselves were past the part of
  the answer Claude could read; whether past seasons can be asked for (a "vs Celtics, last 2 games" may reach back a
  season); and that it has no quarter numbers, so quarter questions stay a StatMuse link. It is unofficial: ESPN can
  change or close it without notice, so the widget must keep its last numbers and say so when ESPN does not answer.
  StatMuse itself gives no data feed that Claude knows of.
- Proposal: a "Stats" widget. It takes what statmuse-builder builds (player, opponent, last N games, the stats
  wanted), shows one row per game (date, opponent, minutes, points, rebounds, assists and the stats asked for) and a
  totals or average row, in the whiteboard's own look; it scales by its corners like a Slate; a click on its title
  opens the same question on StatMuse.
- The quick way in: a "Put on whiteboard" button in statmuse-builder that copies the question, and a paste on the
  whiteboard makes the widget (needs a statmuse-builder item when this gets its "go").
- The widget keeps the numbers of the day it was made, and a small ⟳ gets them again.
**Answered (2026-12-10):** game by game rows, only the averages line, or both? → "ok for everything": as drawn in chat, one
row per game (date, home or away, opponent, W or L, then the numbers) and an Average row under them.
- As drawn: the title is the player and the opponent with a small "Last 2 games" chip, a ⟳ and "StatMuse ↗" at the
  right, a click on a game's row opens its box score, and a small line under the table says the day the numbers are from.
- What the widget reads when pasted is decided here and written in the report, so statmuse-builder SM-12 (its "Put on
  whiteboard" button) can be built after it. Until then the widget can also be made from the whiteboard's toolbar by
  picking the player, the opponent and how many games.
**Tests:** unit for picking the games (opponent, last N) and the Average row from a saved ESPN answer; e2e with that
saved answer (never ESPN live in tests): make the widget, scale it, ⟳, ESPN not answering keeps the last numbers and
says so, the title link and a game row's link open the right pages.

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
