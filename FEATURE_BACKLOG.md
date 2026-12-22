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

### GT-81 — Rosters widget: both teams of a game, in minutes order, with who is out
**In short:** A small widget lists both teams' players, the ones who play most on top, with "Out" and "Questionable" marks you can change with a click.
**Batch:** D
Blocked: waits for gauntlet GT-80
**Why (owner, 2026-12-21, walking through how he makes the Knicks @ Cavaliers game board):** "first thing i want both complete rosters with the available players and known out players since we cant get live injury reports i should get the option of changing the status of people manually". Then, on the first sketch: "way too big bro like last names only or like j. brunson". Then: "revisiting is also a key thing here ... imma go back and look at these boards a lot if they are good". A first live version for him to judge by using it; expect changes after.
**What:**
- A new widget, "Rosters", for one game. On a game board it is added for that board's game in one click. On the main whiteboard it asks which game of the page's day.
- Two columns, away team left, home team right, each under the team's name with a thin line in the team's colour. One line per player, all the same height: name, then minutes a game at the right in grey. No title bar, no legend, no scroll bar inside: the widget is as tall as its lines. It scales from a corner like every widget.
- **Small** (what it starts as; about 340 px wide and 450 px tall at 100% for 17 and 19 players): last name only, with the first initial only when two team-mates share a last name ("F. Wagner"), minutes as a whole number.
- **Full** (a switch on the widget): full name, games played, minutes with one decimal, and the reason next to a status ("Out · wrist"). For a page where the roster may take most of the space (owner: "first page could be more of a detailed view like this so covering the whole page wouldnt be that bad").
- Order: most minutes a game first; a player with no games last; then by name.
- Status: a player with nothing wrong shows no mark. "Questionable" is a yellow word in a pill, "Out" a red one. A player who is Out sits at the bottom of his column, greyed, under a thin line. Colour is used for nothing else.
- A click on the status place of a line changes it: Playing → Questionable → Out → Playing. A status the owner set has a small yellow dot in front of it and wins over the list until he clears it (a click on the dot gives the list's status back).
- Revisiting: the widget is live until the game's start time. From then on it keeps its lines as they were (saved in the widget, like the stat card keeps its numbers) and never reads again; a small grey line says "As of 21 Dec, tip-off". If the board was never open before the start time, it keeps what it gets at the first open and says "Saved after the game, 22 Dec" so it never passes off later news as that day's.
**Where the players come from (read by Claude chat, 2026-12-21):** Hoop Rotations (rotationkit, https://rotationkit.vercel.app) builds one file per team at every deploy, `data/<season>/teams/<TEAM>.json`: every game of that team, oldest first (rotationkit `scripts/lib/generated.ts`). The roster is worked out exactly as rotationkit's own roster panel does it: `teamRoster` in rotationkit `src/domain/roster.ts` (everyone in the team's box scores whose latest team of the season is this one, plus players only ever on its inactive lists; most minutes a game first) and `shortNames` in `src/app/names.ts` for the short names. Read those files; copy the rules, never guess them. Checked on the real data of 2026-12-21: Knicks 17 players (Brunson 35.3 minutes over 28 games on top), Cavaliers 19.
- rotationkit sends no cross-site permission header on `/data/` (its `vercel.json` only sets the cache time, 300 s), so the whiteboard cannot read those files itself. One small server answer here (like `api/unfurl.js`) reads the team file, keeps only the roster lines (player id, short name, full name, games, minutes a game) and is kept for about ten minutes. It is asked once per team when a board opens, however many widgets show it. Vercel requests are a budget: no reading in a loop.
**Where the statuses come from:** GT-80's injuries answer (ESPN), matched to a player by full name with accents and "Jr." folded. No match = no status, never a guess. The owner's own marks are saved in one place per player and day so GT-86 can share them with the Injuries widget.
**Not in it:** links on a name (GT-82), hiding players (GT-83), right-click (GT-84), minutes actually played after the game (GT-99, Held).
**Tests:** unit: a saved copy of a team file gives the same order and short names as rotationkit's own roster tests; an Out player sorts under the line; the owner's mark wins over the list and the dot clears it; a name with an accent matches. e2e with saved copies, never the live sites: add on a game board in one click; Small and Full; click through the three statuses; reload keeps marks; no inner scroll bar; after the start time the widget does not ask the server again and shows the "As of" line; Hoop Rotations unreachable says so in plain words and keeps the last roster.

### GT-82 — Rosters: a player's links, and "stats without" the players who are out
**In short:** A click on a player's name opens StatMuse builder or Hoop Rotations on him, and one more click asks "Knicks without Brunson".
**Batch:** D
**Why (owner, 2026-12-21):** "i think i should be able to easily search that player on statmuse builder and also their page on hoop rotations" and "if a player is out or questionable i should be able get the option quickly going to statmuse builder with the search 'team x stats withot x player this season' that has a lot of branches like multiple players being out". On last season: "last season might work like on this particular game but its gonna vary a lot ... a team like the knicks didnt change much but theres other teams where last seasons stuff wont help a lot".
**What:** after GT-81. Every link opens in a new tab. Nothing is built in the other two apps: both already take these addresses (read by Claude chat, 2026-12-21).
- A click on a player's name opens a small menu:
  - "StatMuse builder" → `https://statmuse-builder.vercel.app/?player=<full name>` (statmuse-builder `src/domain/url.ts`: every box has a name in the address).
  - "Hoop Rotations" → `https://rotationkit.vercel.app/player?name=<full name>` (rotationkit `src/app/route.ts`: a player by full name, made for links from other apps).
  - When he is Out or Questionable: "Knicks without Brunson" → `?player=<team nickname>&without=<full name>` (a team's nickname in the Player box makes a team question, statmuse-builder `src/domain/query.ts` `playerBoxTeam`; nicknames are `TEAMS` in `src/domain/options.ts`).
  - When he is playing and team-mates are Out: "Towns without Brunson" → `?player=<his full name>&without=<each Out team-mate>`, at most 3 (statmuse-builder `MAX_NAMES` is 3; with more than 3 Out, the 3 with the most minutes a game).
- Under each column a small button, "Stats without…". It opens a short list of that team's Out and Questionable players with tick boxes: Out ticked, Questionable not, at most 3 ticked (a 4th tick is refused with one plain line: "StatMuse builder takes 3 names"). A switch "This season / Last season", This season first. "Go" opens the team question with the ticked names (`&without=A&without=B`). The season goes in the `period` box of the address: read its exact values from `PERIOD_OPTIONS` in statmuse-builder `src/domain/options.ts`, never guess one. The button is not shown for a team with nobody Out or Questionable.
- Names go in the address as NBA.com spells them (what the roster already has), accents included and encoded.
**Tests:** unit: each address for a player with an accent, a "Jr.", one name out, three names out, last season. e2e: the menu on a playing player and on an Out player; "Stats without…" with two ticks opens the expected address (caught, not followed); no button when nobody is out.

### GT-83 — Rosters: hide the players who do not matter
**In short:** A player can be hidden from the roster, alone or everyone under 10 minutes a game at once, and stays hidden for that team until you bring him back.
**Batch:** D
**Why (owner, 2026-12-21, on the small sketch):** "i should get the option of hidng some of these players cause even if they play it wont matter that much". Asked whether a hidden player stays hidden on every future board of that team until he brings him back: "yeah".
**What:** after GT-82.
- "Hide" in a player's name menu takes him off the list.
- "Hide under 10 min" in the widget's own menu hides every player of both teams under 10 minutes a game, in one click.
- Hidden players become one small grey line at the bottom of their column: "5 hidden". A click on it shows them again, greyed, each with "Show" to bring one back for good; a second click folds them away.
- A hidden player who is Out or Questionable stays hidden.
- Hidden is remembered per team, not per board: hide Akins on one Knicks board and he is hidden on every later Knicks roster, on any page. A roster that has frozen (GT-81) keeps what was hidden on its day.
- A player hidden by "under 10 min" who later plays 10 or more a game stays hidden; nothing un-hides by itself.
**Tests:** e2e: hide one; hide under 10; the count line; show again; a second roster of the same team on another page starts with the same players hidden; a frozen roster does not change when the team's hidden list changes later.

### GT-84 — Right-click menus inside live widgets, built once (the Rosters first)
**In short:** A right-click on a player in the Rosters opens that player's own menu, and nothing else on the whiteboard reacts.
**Batch:** E
**Why (owner, 2026-12-21):** "right click while hovering on these widgets would help a lot"; all live widgets: "all live widgets would be cool"; and "as long as the right click doesnt glitch everything". The whiteboard has clashed with widgets before (GT-68: the style box flashed on a click inside a Slate; GT-30: a glitchy hover).
**What:**
- One shared right-click menu piece that every live widget uses, so there is one place to get right. Read first what reacts to a right-click today: the whiteboard's own menu (`src/whiteboard/ContextMenu.tsx`), the boards' and maps' own handling (`src/boards/BoardShape.tsx`, `src/maps/MapView.tsx`), the Slate pop-ups that swallow it (`src/slate/popLayer.tsx`) and `src/links/opener.ts`.
- The rule, the same in every widget:
  - Right-click a thing inside a widget = that thing's menu.
  - Right-click the widget's title or edge = the widget's own menu, with the whiteboard's usual items (copy, paste, layers) under it.
  - Right-click empty page = the whiteboard's menu, as today.
- Only one thing answers: inside a widget the whiteboard's menu does not open, the widget is not selected or moved, and the style box does not show.
- It always goes away: a click anywhere else, Escape, a page change or a scroll closes it. Never two menus at once, never one left on another page.
- Switched on for the Rosters only in this item. A player's menu: GT-82's links, then "Playing / Questionable / Out" (and "Back to the list's" when the status is his), then "Hide". The widget's menu: Small / Full, "Hide under 10 min", "Show hidden". The left-click on a name keeps working.
**Tests:** e2e on the Rosters: the player's menu opens at the pointer and the whiteboard's menu does not; the widget is not selected and has not moved; the style box is not in the page; closes on click-away, Escape, page change and scroll; right-click on empty page still gives the whiteboard's menu; right-click on the widget's edge gives its menu with copy and paste. Speed: with the full test board, dragging is no slower with the piece in (the repo's perf check).

### GT-85 — Right-click on the Slate, Bets, stat card and Injuries
**In short:** The same right-click menus work on a game of the Slate, a bet, the stat card and a line of the Injuries widget.
**Batch:** E
Blocked: waits for gauntlet GT-77, gauntlet GT-80
**Why:** same talk as GT-84 (owner, 2026-12-21: "all live widgets would be cool").
**What:** after GT-84, one widget at a time, each finished and tested before the next. No new actions are invented: a menu only gathers what that thing can already do.
- A game on any Slate: what its "@" opens (calendarkit's game links), "Board" (not on that game's own board, GT-73), "Your bets" when it has any.
- A bet row of the Bets widget (GT-77): only what a click on it already does there; if a row does nothing on a click, bets get no menu in this item, and the report says so.
- The stat card: "Refresh", "Open on StatMuse".
- A line of the Injuries widget (GT-80): watch / stop watching, and set the status once GT-86 is built.
- Every rule and test of GT-84 holds on each of them. If a widget's own pop-ups (the Slate's hover, the "@" pop-up) fight the menu, stop on that widget and say what was found.
**Tests:** GT-84's e2e list, run on each of the four widgets; the Slate's hover and "@" pop-up still work after a right-click menu was opened and closed.

### GT-86 — A status changed on the Rosters shows on the Injuries widget, and back
**In short:** Mark a player Out on a game's roster and the day's Injuries list shows it too, and the other way round.
**Batch:** F
Blocked: waits for gauntlet GT-80, gauntlet GT-81
**Why (owner, 2026-12-21):** asked whether a status set on a game board should also change the day's Injuries widget: "sure both if we cant do it automatically ill just refresh underdog constantly and keep adding sstuff to the injury board/widget wording names isnt as easy as i thot". Typing names is the slow part; the roster already has every name.
**What:**
- The owner's marks (GT-81) are one shared list per day. The Injuries widget (GT-80) reads it: a player he marked Out or Questionable on a roster is on the Injuries list with the yellow dot, even when ESPN's list does not have him.
- On the Injuries widget a click on a line's status changes it the same way (Playing → Questionable → Out), and the roster of that game shows it.
- His mark wins over ESPN's until he clears it, in both widgets. A cleared mark is cleared in both.
- GT-80's "add a player by name" stays for a player on no roster on the board.
**Tests:** e2e with saved copies: mark on the roster, see it on Injuries; mark on Injuries, see it on the roster; clear in one, cleared in the other; reload keeps it; a frozen roster (after the start time) no longer changes.

### GT-87 — Game board: "Past boards" for the same teams, and a fact sheet saved with every game board
**In short:** A game board lists your earlier boards with the same teams, and each board quietly keeps the game's facts so boards can be searched by situation later.
**Batch:** F
**Why (owner, 2026-12-21):** "if i had board access for a longer time i would get the option of getting to look at past boards like what did the past version of myself do in a similar or relevant situation". Asked whether the search by similar situation goes to ideas, with only the same-teams list and the fact sheet built now: "ideas" (it is I-15).
**What:**
- "Past boards" in the game bar (by the calendar links). A click opens a list, newest first, in three short groups:
  - these two teams' earlier games this season: the game board when there is one, or else that day's page in Saved boards when there is one (the day link GT-73 uses), or else the plain line "7 Nov · no board";
  - other game boards with the away team;
  - other game boards with the home team.
  At most 10 lines a group. A click opens that board to look at, as "Game boards" does (GT-61). No boards = "No past boards yet."
- The earlier games come from Hoop Rotations' team file (the server answer of GT-81), not from a guess. Checked on 2026-12-21: Knicks and Cavaliers met on 7, 11 and 25 Nov.
- The fact sheet: the first time a game board is open after its game is final, save with the board: the two teams, the day, the final score, the rest marks the bar showed (B2B, 3in4 and so on), the odds the bar showed, and, from a Rosters widget on that board if there is one, who was Out and who was Questionable on each side and which marks were the owner's. Saved once, never rewritten, and inside every backup like the board itself (GT-61).
- Nothing new shows on screen from the fact sheet: it is there for I-15.
**Tests:** unit: the three groups from a saved list of boards and a saved team file; the fact sheet from a saved final game. e2e: the list on a board with and without past boards; open one; the fact sheet is written once at final and survives a backup and restore.

### GT-88 — Lines widget: lines typed by hand, each with its time and a "why"
**In short:** A small list where you type the lines you want to remember; each one shows the time you typed it and, under it, why you care.
**Batch:** G
**Why (owner, 2026-12-21):** among what he wants on a game's board: "main lines that i would like to remember"; asked where they come from: "initially imma just type them in"; and "i think the bets widget and the relevant lines being with a fixed decsription here would help me go on tangents and research more stuff".
**What:**
- A new widget, "Lines". One line of text each ("Cavs ML 1.80"). Under it, in smaller text, an optional "why", always open: no hover, no scroll bar.
- Typing: a click on "+ line" (or Enter on the last line) starts the next one. Enter or a click away saves; nothing is ever lost by clicking away (the owner's rule for every widget).
- Each line shows, small and grey, the time it was first typed ("15:09"; with the day when it is not the board's day). Changing the text later keeps the first time.
- Lines can be deleted; no other controls in this first version.
- It scales from a corner; as tall as its lines.
**Tests:** e2e: type three lines with and without a "why"; click-away saves; the time shows and does not change on an edit; delete; reload keeps everything; no inner scroll bar.

### GT-89 — This game's bets on its board, with each bet's Pre note always open
**In short:** On a game board the Bets widget can show only that game's bets, each with what you wrote before the game under it.
**Batch:** G
Blocked: waits for bettracker BT-158, gauntlet GT-77
**Why (owner, 2026-12-21):** "bets i have for this game" and "i think the bets widget and the relevant lines being with a fixed decsription here would help me go on tangents and research more stuff cause i currently have cavs ML and im like: knicks without brunson cant fucking generate 2s ...". A confidence level per bet: "confidence number would work yeah".
**What:**
- The Bets widget (rows, GT-77) gets one more choice, "This game only", offered on a game board and on by default there: only the bets that are on that board's game, matched as "Your bets" in the game bar already matches them (`src/bets/gameBets.ts`).
- Under each bet row, the bet's Pre note in full, always open, no hover and no scroll bar. After the game, its Post note under that, with the word "After" in front. A bet with no note shows nothing extra.
- The confidence the bet has in bettracker (BT-157), when it has one, at the end of the row as "3/5".
- A game with no bets: "No bets on this game."
- The notes and the confidence come with the day's cards (BT-158). Nothing is written from here (GT-90 does that).
**Tests:** e2e with a saved day of cards: only the game's bets show; a long Pre note is fully visible and the widget grows; Post shows after it; "3/5" shows; the empty line; the main whiteboard's Bets widget is unchanged unless the choice is picked.

### GT-90 — A bet's Pre and Post notes can be written on the game board
**In short:** Click a bet's note on the game board, type, click away: it is saved in bettracker too.
**Batch:** G
Blocked: waits for bettracker BT-159
**Why (owner, 2026-12-21):** "im assuming that this will be the main place for notes pregame/postgame and ill ramble on selfchat mid game". He writes about a game in three places today (SelfChat, bettracker's notes, the Slate note); the board is to be the home for before and after, so its text and bettracker's must be one text.
**What:** after GT-89 in this batch; if GT-89 is still blocked, this one is not built either.
- In GT-89's widget a click on a bet's Pre note (or on a faint "Write why" where there is none) edits it in place. A click away or Enter on an empty line saves. After the game the same for the Post note ("Write what happened").
- Saving sends it to bettracker (BT-159). While it is being sent the text stays as typed; if bettracker does not answer, a plain line says "Not saved in bettracker yet. Trying again." and it is tried again when the tab comes back, never dropped.
- The Live note is not shown or edited here (mid-game is SelfChat).
- bettracker changed the same note meanwhile (its stamp differs): show bettracker's text and say "This note was changed in bettracker.", never overwrite it silently.
**Tests:** e2e with a pretend bettracker: write a Pre note, reload, still there; bettracker down then up: saved on return; a changed stamp shows the other text and the line; Live is never touched.

### GT-91 — Halftime page on a game board
**In short:** One button adds a page already set up for halftime: a list for the halftime lines, your bets on the game, and links to the box score.
**Batch:** H
Blocked: waits for gauntlet GT-88
**Why (owner, 2026-12-21):** "i think i would add a halftime lines page if the game is promissing and im watching it its only 15 minutes". On first-half numbers: "the hoops junkie link and the nba.com link work i dont think i can place every stat i would want inside the board at this point".
**What:**
- On a game board, a "Halftime page" button next to "+ Add a page". It adds one page named "Halftime", already laid out, and goes to it. A board has one halftime page: after that the button goes to it.
- On the page, top to bottom at the left: a Lines widget (GT-88) headed "Halftime lines", its first line open for typing; this game's bets with their notes (GT-89) when that is built, else nothing in its place; two links, "Box score on Hoops Junkie" and "Game on NBA.com". The rest of the page is empty for writing.
- The Hoops Junkie address is built the way Hoop Rotations builds its "Box score" button (rotationkit `src/app/gameLinks.ts`, `https://hoopsjunkie.io`): read it there. The NBA.com address: use one the owner's apps already build for a game (look in calendarkit's game links and rotationkit); if none of them builds one, do not make one up: leave that link out and put a `Blocked:` note asking the owner for the address he uses.
- No timer here (the halftime timer is I-18).
**Tests:** e2e: the button adds the page with the three things in place and the cursor in the first line; a second press goes to the same page; both links carry this game's id (caught, not followed); the page is in the board's backup.

### GT-92 — Play check: every assist (or rebound, steal, block) of one player in a game, to tick off
**In short:** Pick a player and a stat, and the board lists each play that counted, with its time, so you can mark the ones you trust.
**Batch:** H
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

### GT-93 — SelfChat link on the game board
**In short:** A "SelfChat" link in the game bar opens SelfChat on that game, where you ramble during it.
**Batch:** H
**Why (owner, 2026-12-21):** "selfchat link initially cause i still gotta figure out a consistent note/rambling system im varying between selfchat and betracker live/post descriptions and the gauntlet slate one imma figure that out eventually" and "ill ramble on selfchat mid game".
**What:**
- One more link in the game bar, with the calendar links: "SelfChat ↗", opening in a new tab.
- SelfChat (https://selfchat.alexlcb.workers.dev) already opens on one game from an address: `?ramble=game:<date>:<game key>` (selfchat `app-core.js`, `parseRambleAddress`; made for bettracker's links). Build it exactly as bettracker does (`rambleGameUrl(date, key)` in bettracker `src/lib/ramble.ts`, used in `BetTable.tsx`): read both to get the date and the game key right for a game with no bet on it (SelfChat lists every NBA game of the day since SC-43).
- If the key cannot be made from what the game bar knows, do not guess: leave the item with a `Blocked:` note saying what is missing. Nothing is built in SelfChat by this item.
**Tests:** unit: the address for a saved game equals what bettracker's builder gives for the same game. e2e: the link is in the bar of a game board and carries that address.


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

### GT-104 — Ladder widget: everything on it is a link, and it says what started the ladder
**In short:** On the Ladder widget a click on the title, a rung or a leg goes somewhere, and a line says which bet started the ladder.
**Batch:** J
Blocked: waits for bettracker BT-170
**Why (owner, 2026-12-22):** "the ladder widget has to be clickable and direct me to places man its currently just dead in the whiteboard and i would also want to know what triggered the ladder".
**What:** Take bettracker's ladder card with BT-170 (and BT-167's "Woulda won" wording). On the whiteboard, on a game board and on a saved board: the title opens the ladder in bettracker, a rung opens its bet, a leg opens its game's board, each in a new tab; the "Started from: …" line shows and is a link. A click on a link must not pick or drag the widget (as chips on the Slate, GT-67).
**Tests:** e2e with saved copies: each of the three links opens the right address; a drag starting on empty card space still moves the widget; the line is absent for a ladder with no record.
**Estimate:** build ~20–30 min · suite ~5 min

### GT-105 — Planned widget: a day's planned picks on the page
**In short:** A "Planned" button puts the day's planned picks on the page as a small live list.
**Batch:** J
Blocked: waits for bettracker BT-171
**Why (owner, 2026-12-22):** "planned bets should also get a widget in the gauntlet".
**What:** A "Planned" button next to Ladder. It puts bettracker's planned-picks card (BT-171) on the page for the page's day (today when the page has none), sized and moved like the Bets widget, its day changeable like a Slate's. Lines of one height; "Place" opens bettracker in a new tab. It says "No planned picks on 23/12" when there are none. Live until the day is over, then it keeps its lines as they were.
**Tests:** e2e with saved copies: add it, the day's picks show, change the day, the empty text; a saved board shows the kept lines.
**Estimate:** build ~30–40 min · suite ~5 min

### GT-106 — Saved boards: the Slate's cards show that day's bets
**In short:** On a saved board, a game you had bets on shows its green bet count and opens "Your bets", as on the whiteboard.
**Batch:** J
**Why (owner, 2026-12-22, on the saved board of Tue 15 Dec):** "is it possible to get the bets here on earlier boards inside the widgets or not".
**What:** First find out why a saved board's Slate cards show the plain arrow with no bet count (GT-76) for a day that has bets in bettracker, and write the reason in the report. Then make it work: the bets are asked for by the Slate's own day, once per board opened, and the "Your bets" pop-up opens on a saved board as it does on the whiteboard. If the saved day truly has no bets on a game, the plain arrow is right.
**Tests:** e2e with saved copies: a saved board whose day has 2 bets on one game shows "2⌄" in green and the pop-up lists them; a game with none shows the plain arrow; one request per board.
**Estimate:** build ~30–45 min · suite ~5 min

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
