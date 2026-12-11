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

### GT-42 — Kit apps are written with a capital K
**In short:** Wherever the whiteboard names one of your apps, it reads "BoardKit", "LinkKit", "CalendarKit", "FootyKit" and so on.
**Batch:** F
From the owner, 2026-12-10 and 2026-12-11: "should be written like BacklogKit low caps feels stupid", "that should be a
standard for all apps", and "anything with kit should have the K of kit in caps".
- Every text the owner reads on the whiteboard and its menus (toolbar, widget pickers, messages, errors, help) writes
  the apps' names with the capital K: BoardKit, LinkKit, CalendarKit, FootyKit, BacklogKit, RotationKit, VennKit.
  Words that are not an app's name are left alone.
- Nothing in addresses (`/boardkit`, `/linkkit`), file names, package names or storage keys changes.
**Tests:** e2e: a search of the visible text of the whiteboard, its menus and each widget picker finds none of the
old spellings.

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
