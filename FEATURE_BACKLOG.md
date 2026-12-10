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

### GT-39 — Hover popups grow and shrink with their widget
**In short:** A popup that opens when you hover something in a widget is as big as the widget is drawn, not always full size.
**Batch:** F
From the owner, 2026-12-10, with a screenshot of a football Slate scaled small on the whiteboard and its streak popup
("MON · 3 wins in a row") drawn much larger than the cards around it: "popups have to be dynamic with widget sizes".
- Every hover popup of every widget (NBA Slate, Football Slate, My Slate, NBA + Football Slate, Bets, Stats when it
  exists, boards) is drawn at the same scale as its widget: the widget's own scale times the page zoom. A Slate drawn at
  half size shows popups at half size.
- A floor keeps them readable: the popup's text is never drawn smaller than 11 px on screen; below that the popup stops
  shrinking.
- The popup still stays inside the window (flips side or moves up when it would be cut) and still sits next to what
  was hovered.
- If the popups are drawn by the Slate code that comes from calendarkit / footykit and cannot be scaled from here, do
  not patch around it: stop, and say in the report what those repos must expose.
**Tests:** e2e: a Slate at 50 %, 100 % and 150 % → the popup's width divided by a card's width is the same in all three
(within 5 %); at 20 % the popup's text is 11 px; a popup near the window's edge is fully visible; the Slate speed tests
still pass.

### GT-40 — Colour or style only the part of a text you selected
**In short:** Select a few words inside a text with the cursor and change just those words' colour, bold and so on.
**Batch:** F
From the owner, 2026-12-10, with a screenshot of Slate notes on the whiteboard: "i should get the option of changing
the color and other forms of changing the text inside the slate inside the gauntlet and on the whiteboard in general and
not just the full text but like a portion of the text that i select with the cursor".
This item is the whiteboard's own text (text boxes, card text, list titles). Slate notes are calendarkit CK-56 and
footykit FK-114, and arrive here with GT-41.
- While editing a text, selecting part of it shows a small bar above the selection: colour (the whiteboard's own
  colours, the dark ones and the custom colour included), bold, italic, underline, strikethrough, highlight. It
  changes only the selected part. With nothing selected the style panel changes the whole text as today.
- First check what tldraw 5.5.2's text editor already allows per selection (read its source, as CLAUDE.md asks) and
  report it in one line before building; use its own way where it has one.
- Saved with the page, kept by copy / paste and duplicate, kept by the saved boards (GT-32) and drawn right in the PNG
  export. One undo step per change.
- Old texts open unchanged.
**Tests:** e2e: colour two words of a text box, reload → still coloured, the rest untouched; the same inside a board
card; copy / paste keeps it; export shows it; undo; a text made before this item still opens.

### GT-41 — Slate widgets: game marks and styled notes arrive on the whiteboard
**In short:** The eyes, stay-away and other game marks, and coloured words in notes, work in the Slates on the whiteboard exactly as on the sites.
**Batch:** G
From the owner, 2026-12-10 (same messages as calendarkit CK-55, CK-56 and footykit FK-113, FK-114).
Blocked: waits for calendarkit CK-55, calendarkit CK-56, footykit FK-113, footykit FK-114
- Bring the new Slate code in (the pinned packages, as every Slate update before).
- Marks set on the whiteboard show on the sites and the other way round (same storage as notes). The mark buttons sit
  where they sit on the site, scale with the widget, and each change is one undo step.
- Notes' styled words (CK-56 / FK-114) show and can be edited in the widget; the note keeps its fixed size and own scroll.
- NBA + Football Slate and My Slate included.
**Tests:** e2e: set each mark on a whiteboard Slate → reload keeps it, the site shows it; a note with a coloured word
shows coloured; the Slate speed tests still pass.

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
