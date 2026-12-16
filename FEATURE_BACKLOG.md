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


### GT-52 — Board cards and list titles: colour only the words you selected
**In short:** Select a few words in a board's card or list title on the whiteboard and make just those red, bold and so on.
From the owner, 2026-12-12 (split from GT-40: "Text boxes now, cards later").
**Unblocked (2026-12-15):** boardkit BD-10 shipped (v0.0.120)
**Answered (2026-12-16):** boardkit BD-10 (shipped) gives cards and list titles BoardKit's own bar with the board's 8 colours (slate, red, orange, yellow, green, teal, blue, purple), and it can save only those 8; GT-40's bar has the whiteboard's colours, the dark ones, your own colours and a link. Use BoardKit's bar and its 8 colours as they are, or first a BoardKit item so cards take the whiteboard's colours? - Bring BoardKit's new card text in (the pinned package). Inside a board on the whiteboard, and in a card free on the page, selecting words shows the same bar as GT-40 (the whiteboard's colours, bold, italic, underline, strikethrough, highlight) and changes only those words. - Saved with the page, kept by copy / paste and duplicate, by the saved boards (GT-32) and in the PNG export. One undo step per change. Old boards open unchanged. → BoardKit item first: cards and list titles must accept any colour (whiteboard's colours, dark ones, custom) plus highlight, not just the 8. GT-52 waits for it, then uses the GT-40 bar as specced.
Blocked: waits for boardkit BD-11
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
