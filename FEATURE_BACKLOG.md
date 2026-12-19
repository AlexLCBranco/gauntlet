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

### GT-76 — Slate: a game with bets shows a green count on its menu button
**In short:** On the whiteboard's Slate, a game you have bets on shows its menu button in green with the number of bets before the small arrow ("2⌄"), instead of a blue number hanging off three dots.
**Batch:** A
Blocked: waits for calendarkit CK-119
Owner, 2026-12-19, on the "⋯2" of GT-71: "the button design aint it", "im fine with the popup"; he picked option A drawn in Claude chat. src/slate/gameBets.css and CardBets.tsx only; the pop-up ("Your bets" above the links) is unchanged.
- After CK-119 the kit's button is a chevron in a thin box. With bets (`data-gs-bets`): the count sits inside the box, before the chevron, 12px, weight 600; the box gets a green border (#1D9E75), a dark green fill (#12352a) and green text and chevron (#5DCAA5). No blue, no number outside the box.
- The box grows only into the free space left of the team's logo: no card, row or logo moves, with 1 and with 2 digits.
- A cold game with bets: the count, then the "❄" in its cold colour, in the green box.
- No bets: the kit's button untouched.
**Tests:** e2e: a game with 2 bets shows "2" inside the button's box and the green look; one without shows the plain chevron; the card's size and the logo's position are the same with and without bets; the pop-up still lists the bets.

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
