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
Blocked: waits for calendarkit CK-66, footykit FK-116
Found 2026-12-12 (Batch F): both kits' popups work out their place from their full size (offsetWidth / offsetHeight
and the window's edges) and take no size, so they cannot be scaled from here. Owner, 2026-12-12: "Yes, write both
items". Once they ship, this item sets `--slate-pop-scale` (widget scale × page zoom, with the 11 px floor) on each
Slate widget.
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
**Answered (2026-12-12):** Card text and list titles are BoardKit's plain text, so they cannot hold coloured words without a BoardKit change: build the whiteboard's text boxes now and cards later? → Text boxes (and shape and arrow labels) now; card text and list titles are GT-52, which waits for boardkit BD-10.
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

### GT-43 — Every board knows its real day
**In short:** Each board shows the day it is about, not the day it was saved.
**Batch:** H
From the owner, 2026-12-11 (Saved boards redesign, planned in Claude chat; was idea I-10). His picks: the Slate's day decides.
- A page's day is picked in this order: the day set by hand; else the day of its Slate or Bets widget (if they differ, the day most of them have; tie = the earliest); else the day the page was made; else the day in its name; else the day it was saved.
- New pages remember the day they were made, from now on.
- The day is kept on the page and written into its library copy (`day` is no longer only "the day the name says").
- The whiteboard shows the page's day near the page name. Click it, pick a day, done. A day set by hand always wins.
- The day link `/?date=2026-11-24` (GT-23) finds the page by this day, not only by its name.
- Words on screen: "Day", "Change day". Nothing else.
**Tests:** unit tests for the picking order (hand > Slate/Bets > made > name > saved, the tie rule, a page made past midnight with a Slate of the day before); e2e: a page named "Page 5" with a Slate of 14 Nov is saved with day 2026-11-14; changing the day by hand rewrites the copy and survives a reload; `/?date=` opens a page whose name has no day.

### GT-44 — A small picture of every saved board
**In short:** Each saved board gets a small picture, so you can spot a day at a glance.
**Batch:** H
From the owner, 2026-12-11 (Saved boards redesign).
- When a page's copy is saved, a small picture of the page (about 320 px wide) is saved beside it in the save folder. Only when the page really changed, and never slowing down or blocking the save.
- Copies that have no picture yet get one the first time Saved boards shows them; until then they show a plain dark tile with the day.
- Pictures live only in the save folder. Nothing is added to the site and no request goes to Vercel for them.
- Deleting a copy deletes its picture.
**Tests:** e2e (disk config): saving a page writes its picture; an unchanged page does not rewrite it; a copy without a picture gets one when shown; the save-time budget of the speed tests still passes; the network log shows zero requests for pictures.

### GT-45 — "Fix days": set the day of the old boards in one go
**In short:** One screen shows your old boards with a guessed day each; you say yes or change it.
**Batch:** H
From the owner, 2026-12-11: pages are named "Page 1" to "Page 28", so all show 11 December; the oldest only have the day written by hand on the board ("14/11"). His pick: the app guesses, he confirms.
- Saved boards shows a "Fix days" button while any board's day is only a guess from when it was saved.
- The screen lists those boards, oldest page first: the small picture (GT-44), the guessed day, a "Yes" button and a "Change day" button. "Yes to all" at the top.
- The guess, in order: the board's Slate or Bets day; else a day typed on the board ("14/11", "14/11/2026", "14 Nov"; no year = the closest one not in the future); else a day between its neighbours, by page order.
- Guesses from typed text or from neighbours are marked "Not sure", so he looks at those first. A day drawn with the pen can't be read: that board is "Not sure".
- Saying yes sets the day by hand (GT-43), so it sticks. The button goes away when nothing is left to fix.
**Tests:** unit tests for the guess order and the typed-day reader (with and without year, wrong dates like 31/02 ignored); e2e: 3 copies all saved on one day (one with a Slate, one with "14/11" typed, one empty) show three different guesses, two marked "Not sure"; "Yes to all" writes the days and the button disappears.

### GT-46 — Saved boards opens on a board and flips day by day
**In short:** Saved boards opens straight on your newest board, full screen, and ← → flips to the next day.
**Batch:** I
From the owner, 2026-12-11: "You can't flip from one board to the next. That's the whole point." Like Excalidraw's slideshow, but good. His layout pick: board fills the screen + strip of days (GT-47) + calendar (GT-48).
- `/library/` no longer shows the list of cards. It opens the newest board, filling the screen. The old list page is removed.
- Big arrows on the left and right edges, and the ← → keys: left = older, right = newer. Flipping feels instant: the board before and the board after are read from the folder ahead of time (those two only).
- The day (GT-43) is written at the top, big: "Sat 14 Nov 2026". Two pages on one day: "Sat 14 Nov · 1 of 2", and → goes to the day's second page before the next day.
- The board stays as today: look-only but alive (hovers, links, Slates), with "Add changes". While he is typing a text in "Add changes", ← → move the cursor and don't flip.
- At the oldest or newest board the arrow on that side is gone.
- Folder permission is asked once, as today. Dark theme. Everything on screen easy for a 5-year-old: short words, no "library", "archive" or "snapshot".
**Tests:** e2e: opens on the newest board; → and ← and both arrow buttons flip in day order; two pages on one day flip 1 of 2 then 2 of 2; hover on a Slate still works after a flip; keys don't flip while typing; network log: flipping 5 boards makes no request to the site beyond what one open board makes today.

### GT-47 — A strip of days along the bottom
**In short:** Small pictures of your days sit along the bottom; click one to jump there.
**Batch:** I
From the owner, 2026-12-11 (Saved boards redesign).
- A row of the small pictures (GT-44), one per board, the day under each ("14 Nov"), the open one outlined and kept in the middle.
- Click a picture = jump to that board. Mouse wheel or drag scrolls the row.
- "Hide days" button and the ↓ key hide the row so the board has the whole screen; ↑ or "Show days" brings it back. The choice is remembered.
- Only the pictures near the visible part of the row are loaded.
**Tests:** e2e: clicking a picture opens that board and outlines it; flipping with → moves the outline; hide and show work by button and by key and survive a reload; with 60 copies, only the pictures near the view are read.

### GT-48 — Calendar and search to jump to any day
**In short:** Click the day at the top and a calendar opens; days with a board are lit, and you can search by word.
**Batch:** I
From the owner, 2026-12-11. His pick: keep the search, inside the calendar.
- Clicking the day at the top opens a month calendar. Days with a board are lit, the others are dim. Click a day = jump. Arrows change month. Esc or a click outside closes it.
- A search box sits in the calendar: type a team or a word and only the days whose boards have it stay lit, with a short list under the calendar ("14 Nov · Page 12"). It searches what today's search does (page name and day) plus the words on the board: texts, list and card names, the teams in its Slates.
- The search reads the copies in the folder; nothing is sent to the site.
**Tests:** unit tests for the word index (text, card name, Slate team, day written three ways); e2e: the calendar lights exactly the days with boards; clicking a day opens it; a search for a team keeps only its days lit and the list jumps to the board; Esc closes.

### GT-49 — A link for each day
**In short:** A link like /library/?date=2026-11-14 opens that day's board straight away.
**Batch:** I
From the owner, 2026-12-11 (Saved boards redesign).
- `/library/?date=2026-11-14` opens that day. The address changes as he flips, so the browser's back button and bookmarks work.
- No board on that day: the closest day opens with a small note, "No board on 14 Nov. Showing 13 Nov."
- The whiteboard's own day link (`/?date=`, GT-23, used by bettracker): if that day's page has left the whiteboard, it opens that day in Saved boards instead of doing nothing.
- No new page or file on the site: it is the same `/library/` page (shared Vercel request budget).
**Tests:** e2e: `?date=` opens the right board; flipping updates the address; back returns to the board before; a day with no board shows the note and the closest day; `/?date=` for a day no longer in the whiteboard lands on `/library/?date=` of that day.

### GT-50 — "Send to whiteboard": the Saved boards tab stays Saved boards
**In short:** Sending a board to the whiteboard no longer turns your Saved boards tab into a whiteboard.
**Batch:** J
From the owner, 2026-12-11: "I want the whiteboard tab to always stay the whiteboard." His pick: send it, stay here.
- "Put back in the whiteboard" becomes "Send to whiteboard". The Saved boards tab never leaves `/library/` (today it goes to `/?putback=`).
- If a whiteboard tab is open, the page shows up there by itself, as the last page, with everything GT-32 step 4 already does (same ids, marks as drawings, missing boards, maps and pictures restored).
- If no whiteboard tab is open, the page waits and is added the next time the whiteboard opens.
- Saved boards says "It's in the whiteboard now" with "Undo" and "Go to whiteboard". Undo takes it out of the whiteboard again; the saved copy is never touched either way.
- A board that is already in the whiteboard shows "In the whiteboard" instead of the button.
**Tests:** e2e with two tabs: sending adds the page in the whiteboard tab while the Saved boards tab keeps its address and board; with no whiteboard tab, the page is there on the next open; Undo removes it and the copy is byte-for-byte the same; sending twice never adds the page twice.

### GT-51 — The whiteboard keeps 7 pages
**In short:** The whiteboard holds today and the last few days; everything older lives in Saved boards.
**Batch:** J
From the owner, 2026-12-11. His pick: 7 (was 30, GT-32 step 5).
- The whiteboard keeps its newest 7 pages. The number saved in his browser is set to 7 once; he can still change it.
- The "how many pages to keep" setting moves out of the removed list page (GT-46) into a small settings button in Saved boards.
- A page still leaves only when its copy is checked and up to date (GT-32 rule, unchanged), and "Keep this page in the whiteboard" still holds a page forever. The first run moves about 21 pages: one by one, never blocking drawing, with one quiet line, "21 pages moved to Saved boards".
- Each page in the whiteboard gets "Move to Saved boards": it leaves right away, with "Undo". If its copy isn't checked yet, it saves and checks first, then leaves.
**Tests:** unit tests for the new default and the one-time change from 30; e2e: with 10 pages, the 3 oldest leave and all 3 copies are checked first; a kept page stays; a page whose copy fails the check does not leave; "Move to Saved boards" then "Undo" gives back the same page; drawing stays smooth while pages move (speed test budget).

### GT-52 — Board cards and list titles: colour only the words you selected
**In short:** Select a few words in a board's card or list title on the whiteboard and make just those red, bold and so on.
From the owner, 2026-12-12 (split from GT-40: "Text boxes now, cards later").
Blocked: waits for boardkit BD-10
- Bring BoardKit's new card text in (the pinned package). Inside a board on the whiteboard, and in a card free on the
  page, selecting words shows the same bar as GT-40 (the whiteboard's colours, bold, italic, underline,
  strikethrough, highlight) and changes only those words.
- Saved with the page, kept by copy / paste and duplicate, by the saved boards (GT-32) and in the PNG export. One undo
  step per change. Old boards open unchanged.
**Tests:** e2e: colour two words of a board card, reload → still coloured; the same in a list title and a free card;
copy / paste keeps it; export shows it; undo; a board made before this item still opens.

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
