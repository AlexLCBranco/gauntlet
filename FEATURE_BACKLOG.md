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

### GT-66 — Slate notes on the whiteboard: scrolling up and down inside a note works
**In short:** With the pointer on a Slate note that is longer than its box, the wheel scrolls the note smoothly up and down, every time, and the whiteboard stays still.
**Batch:** R
**What:** bug, from the owner 2026-12-17: "scrolling up and down inside the notes on the gauntlet is still fucked" ("still": GT-11 gave the notes a fixed 3-line box that scrolls inside, and the owner asked for this on 2026-11-19 because the scrollbar "causes glitches on the whiteboard"). The owner did not say what exactly goes wrong, so reproduce before changing anything, on the live whiteboard's own setup: a Slate widget with notes shown, a note of 10+ lines, and try each of these, writing in the report which ones fail: wheel down and back up over a note not clicked into; the same after clicking into it; reaching the note's top or bottom and continuing to turn the wheel; dragging the note's scrollbar; the widget scaled small and large by its corners; the page zoomed; a trackpad's fine scrolling; the same on a Football Slate, an NBA + Football Slate and "NBA + My Slate". Wanted, in all of them: the note's text moves by the wheel's amount in the wheel's direction, without jumping back, flicker or a trail; the whiteboard never pans or zooms while the pointer is over a note that can scroll; at the note's end the wheel does nothing (it does not hand over to the whiteboard mid-gesture); dragging the scrollbar scrolls the note and never drags the widget or starts a selection; scale and zoom do not change any of this. If the cause is in calendarkit's or footykit's Slate package (the note box is theirs), fix it there, bump the pinned package here and say so in the report; do not paper over it on the gauntlet side.
**Tests:** e2e on the whiteboard, for an NBA Slate and a Football Slate, at widget scale 0.6, 1 and 1.6: wheel down 3 steps then up 3 steps over a long note leaves scrollTop back at 0 and above 0 in between; the camera's x, y and zoom are identical before and after; wheel at the note's bottom leaves the camera unchanged; dragging the scrollbar changes scrollTop and leaves the widget's position unchanged.

### GT-67 — Widgets: everything clickable inside a pop-up also works on the whiteboard
**In short:** Chips like "4in6" open their pop-up on the whiteboard as on the site, and whatever can be clicked inside any widget's pop-up (a game square, a team, a link) can be clicked there too.
**Batch:** S
**What:** from the owner 2026-12-17, with a screenshot of a "4in6" chip from a Slate on the whiteboard: "the clickable text on these and every other thing that spawns a pop up should also work in the gauntlet". On the sites, pointing at a chip opens a pop-up and the things inside it are clickable (a square opens that game, a team opens its schedule); on the whiteboard they are not. Reproduce first and write in the report what happens today for each (the pop-up closes when the pointer moves onto it, the click selects or drags the widget, or the link is dead). Then, for every widget that has pop-ups (NBA Slate, Football Slate, NBA + Football, "My Slate", Bets, the stat card), and every pop-up in them (stretch chips, B2B, streak, season series, rest, competition, bet details ...: list them from the packages, do not go by this list):
- the pop-up stays open while the pointer travels from the chip onto it and while it is on it;
- every link or button inside does what it does on the site, opening outside pages in a new tab; in-site targets (a team's schedule) open that site in a new tab;
- a click inside a pop-up never selects, moves or edits the widget, and never draws on the page with the tool in hand;
- it works at every widget size (GT-39 keeps the pop-up in scale) and page zoom.
If the cause is in a widget's package (calendarkit, footykit, bettracker), fix it there, bump the pinned package here and say so in the report. Must not make the whiteboard slower: no listener per chip added on the whiteboard side.
**Tests:** e2e on the whiteboard, for an NBA Slate and a Football Slate at scale 0.6, 1 and 1.6: hover a stretch chip, move onto the pop-up, it is still there after 500 ms; click a game square, a new tab is asked for with that game's link; the widget's position and the selection are unchanged; with the draw tool in hand no shape is created. One test per other widget that has a pop-up with a link.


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
