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

### GT-77 — Bets widget: rows, with LIVE and PRE
**In short:** The Bets widget shows a day's bets as even rows in one list, each saying LIVE or PRE, instead of cards of different sizes.
**Batch:** A
**Why (owner, 2026-12-21):** "bets widget on the whiteboard sucks maybe instead of cards just use actual consistent in size lines and like rows and add live and pregame labels here very important".
**What:** the widget draws bettracker's new "Rows" look (BT-144) and that is how every Bets widget shows, old ones on saved pages too. The widget's choice of cards side by side / stacked (GT-53) becomes "Rows / Cards", Rows first. The day's +/- (GT-53), the date switch (GT-38) and all kinds of money (GT-37) stay. A new widget arrives at a width where no row wraps on a normal day, and is as tall as its rows: no scroll bar inside it (GT-66's trouble).
Blocked: waits for bettracker BT-144
**Tests:** e2e with a throwaway day: rows of one height, LIVE/PRE on each, no inner scroll bar; an old widget on a saved page opens as rows.

### GT-78 — "Your bets" on a game: "Banked win", rollovers stand out and start with this game's bet
**In short:** In a game's bets list, a banked win says "Banked win", and a rollover is highlighted and starts with the bet that is on this game.
**Batch:** A
**Why (owner, 2026-12-21, with a picture of the list on Suns @ Grizzlies: "Blazers ML + Coward 4 4q pts … Won"):** "banked wins should say banked win or something here and if its a rollover highlight it and start the text with the bet that involves the game".
**What:** in the pop-up's "Your bets" (src/slate/CardBets.tsx, src/bets/gameBets.ts):
- A won bet that is banked says "Banked win" where it now says "Won". A plain win still says "Won".
- A rollover's line has a small ROLLOVER tag (bettracker's own colour for it) and a tinted background, so it is told apart from a single bet at a glance.
- Its text starts with the piece on this game, then the others: on Suns @ Grizzlies, "Coward 4 4q pts + Blazers ML". More than one piece on this game: those first, in their own order.
- The same for a dutch with pieces on more than one game.
Blocked: waits for bettracker BT-145
**Tests:** unit (gameBets.test.ts): the Suns @ Grizzlies example gives "Coward 4 4q pts + Blazers ML"; banked win text; plain win unchanged. e2e: the tag and tint show.

### GT-79 — Ladder widget
**In short:** A ladder from bettracker can be put on the whiteboard as a small live widget: how far it is, its rungs, what is next.
**Batch:** B
**Why (owner, 2026-12-21):** "ladders should get their own widget inside the gauntlet".
**What:** Claude chat's proposal for the details. A new widget next to Bets in the toolbar's widgets, drawn with bettracker's kit (BT-147), loaded and kept the way the Bets widget's kit is (GT-27, GT-28): one request per ladder for the whole page, refreshed with the Bets widgets, never on a timer.
- Adding it: a list of the open ladders by name; one click puts that ladder on the page. A finished ladder stays as it ended (a saved page keeps showing it).
- Size: narrow by default, as tall as its rows, no scroll bar inside. Scales from the corners like every widget.
- Clicking the name opens that ladder in bettracker in a new tab.
- Not signed in to bettracker: the same message as the Bets widget.
Blocked: waits for bettracker BT-147
**Tests:** e2e with a throwaway ladder: add from the list, rows and amounts show, it survives a reload, a deleted ladder says so in plain words.

### GT-80 — Injuries widget: a short live list instead of screenshots
**In short:** A small list on the whiteboard of who is out or doubtful for the day's games, with the players you are watching on top.
**Batch:** C
**Why (owner, 2026-12-21, with a picture of a board holding two pasted Underdog tweets, "Joel Embiid (ankle) doesn't practice Sunday" and "Jalen Brunson (wrist) ruled out for Monday"):** "i need like an injury watchlist as a widget cause im fucking putting dead screenshots into the board what do u suggest i wanna look at like a list type thing for injuries but it has to be done very smoothly here it cant be really big on the whiteboard".
**What (Claude chat's suggestion; owner, 2026-12-21: "im fine with ur suggestions for 6 i just need a live version for me to feel it out"):** a first live version for him to judge by using it; expect changes after.
- One line per player, all the same height: team, player, status (Out / Doubtful / Questionable / Probable), the reason in two or three words ("wrist"), and when it last changed ("2 h ago"). Status is a coloured word, not an icon to learn.
- It follows a day, like the Slate: only the teams playing that day, in tip-off order, a thin line between games.
- Watching: a star on any line. Watched players sit on top. A "Watched only" switch makes the widget a handful of lines: that is the small version for a crowded board. A player can also be added by name before he is on any report.
- "New" mark on a line whose status changed since the board was last opened; a player who came OFF the report stays one day as "Back".
- No scroll bar inside: the widget is as tall as its lines.
- The line's "when it last changed" and the reason come from the source below; the expected return date, when the source has one, shows at the end of the line ("back ~Jan 10").
**Where the numbers come from (read by Claude chat, 2026-12-21):** ESPN's free injuries list, `https://site.api.espn.com/apis/site/v2/sports/basketball/nba/injuries`, the same ESPN the game menu's injury links open (calendarkit src/slate/gameLinks.tsx) and the stats card reads (GT-35). It is JSON: a list of teams, each with its players' `status` ("Out"), `date` (when it changed), `shortComment`, and `details` (`type` like "Achilles", `side`, `returnDate`). Only the first 100,000 of its 1.3 million characters were read: before building, read a whole answer and check every field used, never guess one. It is big, so the whiteboard never reads it straight: one small server answer (like api/unfurl.js) keeps only the lines needed, is kept for a few minutes, and is asked once per day for the whole page however many widgets show it, refreshed when the tab comes back or the refresh mark is clicked, never on a timer (Vercel budget). The widget says "Injuries from ESPN" in small print.
**Not in it:** reporters' news that is not on an injury list ("doesn't practice Sunday"): no free feed for those is known, so some screenshots will still be needed. The owner's injury site (backlogkit UNASSIGNED_IDEAS U-4) is the big version; nothing here waits for it.
**Tests:** unit: the server answer turns a saved copy of ESPN's list into the short lines (status, reason, changed, return); watched players sort on top; "New" and "Back" marks from two saved copies. e2e with a saved copy, never the live feed: add the widget, star a player, "Watched only", reload keeps it, no inner scroll bar; ESPN unreachable says so in plain words and keeps the last list.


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
