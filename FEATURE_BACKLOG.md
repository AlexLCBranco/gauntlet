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

Dropped, never built, IDs not to be reused: GT-65 (2026-12-16, the "GAME Spurs @ Cavs" label with ticks over it is a SelfChat message tag, not a whiteboard label; filed by mistake here, now selfchat SC-45), GT-146 (2026-12-27, owner: his bets and whiteboard marks do not have to appear on Hoop Rotations too, so the site does not move to gauntlet-home.vercel.app/rotations).

## Ready

A batch from the owner (2026-12-28, Claude chat, 24 numbered notes with pictures of his live apps; the gauntlet ones are below). His words are in quotes. Pictures are not in the repo.

From the owner's batch of 2026-12-28, evening (Claude chat, 18 items with pictures).

From the tenniskit plan (2026-12-29, Claude chat; the owner's answers are in tenniskit TK-20 and TK-21). TennisKit is private and runs only on the owner's PC (`http://localhost:4270`), with no Vercel: these three items cost the site no requests.

### GT-157 — A board for every tennis tournament
**In short:** A "Board" button next to a tournament in the Tennis Slate opens that tournament's own board: its draw, its matches of the day, and room to write.
**Batch:** Q
Blocked: waits for tenniskit TK-21, gauntlet GT-156
**Why (owner, 2026-12-28):** "each tournament with its own board". 2026-12-29, what goes on it: "the draw, that day's Slate for this tournament only, and space for notes".
**What:**
1. Each tournament's heading in the Tennis Slate gets a "Board" button, as game cards have. The first click makes the board; later clicks open the same one. One board per tournament and year. Challenger tournaments have no button (tenniskit has no draw for them).
2. Top bar, fixed as on game boards (GT-72): name, year, surface, level, first and last day, his note on the tournament (click to change it), and links to its pages in TennisKit.
3. Page 1: the draw, across the page. It is TennisKit's own draw piece (tenniskit TK-21): Full | Half | Quarter, real results with the green ✓, a click lets a player win (purple ✓), Reset. A small menu on it picks which draw (men's singles, women's singles, doubles). What-ifs are the same ones as in TennisKit.
4. Page 2: the Tennis Slate with only this tournament ticked, on today's date, on the left; the rest of the page is empty for his notes. More pages are added as on game boards.
5. A match in the draw and a line in that Slate both have the match's "Board" button (GT-158).
6. "Tennis draw" is also a widget of its own, for any free board: it asks which tournament and which draw.
7. Tournament boards are listed, backed up and deleted with the game boards (GT-61), under "Tennis".
8. TennisKit not running: the bar and the pieces show the messages of GT-156; everything he wrote or drew on the board is there as always.
**Chosen in Claude chat, not yet confirmed by the owner:** the draw alone on page 1 and the day's matches with the writing room on page 2 (the draw of a big tournament needs the whole page).
**Tests:** unit: one board per tournament and year; no button for a Challenger. e2e (saved copies of tenniskit's answers): open a board from the Slate, the bar, switch the draw, zoom to a quarter, pick a winner and Reset, page 2 shows only that tournament, the board is in the list and comes back from a backup.
**Estimate:** build ~150 min · suite ~44 min

### GT-158 — A board for one tennis match
**In short:** A "Board" button on a tennis match opens that match's own board, with the two players side by side on top and the rest free to write on.
**Batch:** Q
Blocked: waits for tenniskit TK-21, gauntlet GT-157
**Why (owner, 2026-12-28):** "each match gets an individual board". 2026-12-29: "the two players side by side, with ranking, head-to-head, last matches, days of rest", his numbers and notes; made "only when the owner clicks that match, never all at once".
**What:**
1. Every match line of the Tennis Slate and every match of a draw has a "Board" button. A board is made only by that click, never for a whole day or draw at once. A match whose two players are not both known yet has no button.
2. The top of the board is TennisKit's match sheet (tenniskit TK-21), fixed as a game board's header: both players with ranking and points, their last 5 matches, days and hours of rest, head-to-head (since 2023 and the typed career one), round, court, start, delays, the score once played, his numbers and his note. He can type notes, numbers, the career head-to-head and the end time right there; they are saved in TennisKit's file and show in TennisKit too.
3. Under it the page is empty. Pages are added as on game boards.
4. Links in the header: both players' pages in TennisKit, the draw, and this tournament's board (GT-157).
5. No "Board" button for this match inside its own board (the rule of GT-73).
6. Match boards are listed, backed up and deleted with the game boards (GT-61), under "Tennis", grouped by tournament.
7. TennisKit not running: the header shows the message of GT-156; what he wrote on the board is there as always.
**Tests:** unit: one board per match; no button when a player is not known. e2e (saved copies): open a match board from the Slate and from the draw, the header, type a note and an end time, add a page, the link back to the tournament board, the board is in the list and comes back from a backup.
**Estimate:** build ~120 min · suite ~44 min

A batch from the owner (2026-12-29, Claude chat, 27 numbered notes with pictures of his live apps; the gauntlet ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo.

A batch from the owner (2026-12-31, Claude chat, 24 numbered notes with pictures of his live apps; the gauntlet ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo: what they showed is written in each item. Choices he made in the chat are written as decided; what Claude chat chose alone is under "Chosen in Claude chat, not yet confirmed by the owner" in the item.

A batch from the owner (2027-01-01, Claude chat, 22 numbered notes with pictures of his live apps; the gauntlet ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo: what they showed is written in each item. Choices he made in the chat are written as decided; what Claude chat chose alone is under "Chosen in Claude chat, not yet confirmed by the owner" in the item.

### GT-167 — A page shrinks to fit a smaller window
**In short:** On a window smaller than the page, the whole page is drawn smaller so all of it shows, with one button to go back to full size.
**Batch:** R
**Why (owner, 2027-01-01, note 13, "gauntlet has to work better on my smaller monitor man figure it out its cutting half the fucking screen that cant be the case"; shown the choices he said "yeah 1 i gotta see the full slate man"):** two pictures, the same page on both monitors: on the big one the Slate's three columns, nine games; on the small one (1280 x 1024) the first two columns at 100% and the third off the right edge. GT-166 (built) fitted the tools and bars; it left his rule of 2026-10-19 in place, that a smaller window keeps the zoom and shows part of the page. This item replaces that rule.
**What:**
1. Where: the whiteboard and every board that is a page (game boards, ladder boards, sport boards, Extras), and a saved board in the Library.
2. When the window is narrower or shorter than the page, the camera zooms out until the whole page is in view (about 67% of a 1900-wide page at 1280). Nothing is resized or moved in the document: it is the view only, so the same page is unchanged on the big monitor.
3. Widgets stay live at that zoom: hover, clicks, typing in a note.
4. A button beside the zoom box: "Full size" / "Fit". Full size is 100% with dragging inside the page's edges, as before. The choice is remembered for each window size, not written into the page.
5. Where the page is the window's size or smaller, nothing changes.
**Tests:** e2e at 1280 x 890: a page made at 1900 x 870 shows its right-most widget whole; "Full size" gives 100%; the document's shapes have the same sizes before and after.
**Estimate:** build ~60 min · suite ~15 min

### GT-168 — The page bar in two groups
**In short:** The bar under the page says where you are on the left and holds the day's other boards on the right, with the date written once.
**Batch:** R
**Why (owner, 2027-01-01, note 20, "this section needs some work lets talk about it"; shown a redraw he said "ok"):** the picture showed the bar: "Saved · Day: Thu 31 Dec 2026 · page 1 of 2 · ‹ 4 / 7 › · + Page for Thu 31 Dec · NBA · Extras". The date is written twice, two counters stand side by side with nothing to tell them apart, and "NBA" and "Extras" do not look like what they are, the day's other boards.
**What:**
1. Where: `src/pages/PageArrows.tsx`.
2. Left group, after "Saved": "‹ Thu 31 Dec · page 1 of 2 ›", then "4 of 7 pages" in grey. A click on either still opens the page list.
3. Right group, after a thin line: "This day:" then buttons with an outline, "NBA board" (one for each sport of the day, GT-162), "Standings" (today's "Extras") and "+ Page" (GT-117, without the date).
4. On an Extras or sport board the right group is "Back to the day", as today.
5. Hover texts stay. The narrow layouts of GT-166 still hold: check `e2e/narrow.e2e.ts` and `docs/NARROW.md`.
**Chosen in Claude chat, not yet confirmed by the owner:** "Extras" is renamed "Standings". Claude chat told him it was the part it was least sure of; if he keeps other things on that page, keep "Extras".
**Tests:** e2e: the bar holds the day's date once; the buttons open the same pages as before.
**Estimate:** build ~40 min · suite ~15 min

### GT-169 — "+ New day" makes the first page of a day
**In short:** A new button makes the first page of a day that has no board yet, stamped with that day, so it can never be filed as page 2 of today.
**Batch:** R
**Why (owner, 2027-01-01, with note 20, "the adding page to the gauntlet is still confusing cause sometimes it adds a page 2 to a day when i wanna add the first paghe for a new day"; he said "ok to ur suggestions" to the three points below):** read on 2027-01-01 in `src/pages/pageDayLive.ts`: an empty page belongs to the day it was made on until a Slate or Bets widget gives it another, so a page made today for tomorrow is page 2 of today.
**What:**
1. "+ Page" (GT-168) adds one more page to the day of the page in view, as today.
2. "+ New day", beside it: a small box with a date already picked, the first day after the newest day that has a board, and Create. The date can be changed first. The page gets that day by hand (`meta.day`), from the start.
3. Picking a day that has a board already goes to that board and makes nothing.
4. "›" on the last page no longer makes a page; neither does PageDown. It stops there, and its hover text says "Last page".
**Tests:** e2e: "+ New day" on 31 Dec makes a page whose day is 1 Jan and is "page 1 of 1"; "›" on the last page leaves the page count as it was.
**Estimate:** build ~45 min · suite ~15 min

### GT-170 — Rosters: who is back, who is new on the list
**In short:** A player's row in Rosters is tagged "back · missed 9" when he missed the last game and is no longer out, and "new" when he played last game and is now on the injury list.
**Batch:** S
**Why (owner, 2027-01-01, note 6, "i need a changes from last game section somewhere here cause its keegan murrays first game back and i would like to highlight situations like that"; of two drawn options he chose the tags on the rows: "b cause the new section will take too much space"):** the picture showed the Rosters widget, Nets and Kings, each a list of names with minutes, "Questionable" on Hunter and Murray, and Out at the bottom.
**What:**
1. Where: `src/rosters/` (`rosters.ts`, `RostersWidget.tsx`). The minutes already come from Hoop Rotations' team file, which knows who played in each game.
2. "back" (green outline), after the name: he did not play in the team's last game and is not Out today, by ESPN's list or by the owner's mark. With "· missed n", the games in a row he missed, when that is 2 or more.
3. "new" (red outline): he played in the team's last game and is Out, Doubtful or Questionable today.
4. No new section and no extra row: the tags are on the player's own line. Where the line is too narrow, the tag is a coloured dot with the words in its hover text.
5. A hidden player (GT-83) shows no tag. The owner's own marks count as the list does.
6. If Hoop Rotations' file does not say who played the last game, say so in the report and build "new" and "back" from what it does say; do not guess.
**Tests:** unit, from fixtures: a player out for 9 and off the list is "back · missed 9"; one who played and is now Questionable is "new"; one healthy in both is untagged.
**Estimate:** build ~60 min · suite ~15 min

### GT-171 — databallr links in Rosters and on a game's board
**In short:** A player who is out gets links to databallr's "stat line shift" and "with or without" tools, and a game's bar gets one to its matchups.
**Batch:** S
**Why (owner, 2027-01-01, note 11, "incorporate databallr to everything thats relevant lets talk about it really cool website"; in the chat he said "im fine with ur suggestions": links first, its data later as an idea, I-25):** databallr (https://databallr.com, free) has tools the owner wants one click away. Read on 2027-01-01: its home page and llms.txt list only tool addresses (`/wowy`, `/StatLineShift`, `/last-games`, `/matchups`, `/dashboard`, `/live`), no address that opens a tool on one player, pair or game. So step 1 of this item is to find out, in a browser, whether a tool's address changes when a player (or pair, or game) is picked. Where it does, the link opens the tool already on him; where it does not, the link opens the tool and its hover text says "pick the player there". Never guess an address pattern.
**Addresses read in a browser (2027-01-02, Claude chat), so "step 1" is done for these:** player ids are the NBA's; a name is lower case with dashes and no apostrophe (`deaaron-fox`). Stat Line Shift: `https://databallr.com/StatLineShift/<TEAM>/<year>/<year>/<player id>,<teammate id>/regular` (NBA code in capitals, a season by its end year: `NYK/2027/2027/1626157,1628973/regular` is Towns with and without Brunson; the first id is the player whose line is shown; one id alone opens on him, `-` opens on the team). WOWY: `https://databallr.com/wowy?team=NYK&from=2027&to=2027` (on the team; an address with players picked was not read). Last X Games: `https://databallr.com/last-games/<player id>/<first-last>` (always opens on his last 5; `?games=10` was ignored). A player's table: `https://databallr.com/stats/player/<first-last>/<player id>`. Dashboard: no address on one player was read. Matchup Matrix is one player against another, not two teams: `https://databallr.com/matchups/<id>/<first-last>/<id>/<first-last>/<from year>/<to year>`; no address for two teams was found. A day: `https://databallr.com/live/<YYYY-MM-DD>`. A game: `/live/<date>/game/<its own game id>` with `?tab=lineups`, `pre-game`, `play-by-play`, `shots`, `flow`, `team`, and `?beyond=1` for the box score with potential assists: its game ids are not the NBA's (21718407 for SAS at WAS, 2027-01-01), so only the day can be linked.
So the game bar's link of step 2 cannot open on the two teams: by the rule above it opens the tool and its hover says "pick the players there".
**What:**
1. Rosters, a player who is Out or may not play: in his menu and beside "Stats without…", two links, "Stat line shift" (how his teammates' numbers move without him) and "WOWY".
2. A game board's bar: "databallr", the Matchup Matrix for the two teams.
3. Links only: no number of databallr's is drawn on the whiteboard (I-25).
**Tests:** unit: the links of an out player and of a game.
**Estimate:** build ~30 min · suite ~15 min

### GT-174 — Game board: links to Hoops Nightly and to Rotowire's depth charts
**In short:** A game board's bar gains links to the game on Hoops Nightly and to its day on databallr, and each team in Rosters gains a link to its depth chart on Rotowire.
**Batch:** S
Blocked: waits for calendarkit CK-209
**Why (owner, 2027-01-02, Claude chat, after a night of reading databallr and other sites in a browser: "yeah we gotta incorporate this fucking thing as much as possible", then of the list of links: "im cool with the list u made write it up"):** Hoops Nightly's game page has expected starters, who is out with return dates, the season series and rest and travel for both teams. Rotowire's depth chart has a team's starters, bench order and injuries on one page.
**What:**
1. A game board's bar, after GT-171's link: "Hoops Nightly", the game's page, by calendarkit CK-209's address and its codes (through the package; never a second list of codes here).
1b. The same bar: "databallr day", `https://databallr.com/live/<YYYY-MM-DD>` (calendarkit CK-209's "DB" link, through the package). Hover: "databallr, this day: injuries and lines before the game, lineups and potential assists after. Pick the game there."
2. Rosters widget, beside each team's name: "Depth chart ↗" to `https://www.rotowire.com/basketball/nba-depth-charts/<nickname>-depth-chart-<code>`. Read in a browser: `spurs-depth-chart-sas`. The other 29 were not read: step 1 reads them off `https://www.rotowire.com/basketball/nba-lineups.php`, where each team links to its own. A team not sure gets that lineups page and the hover says "pick the team there".
3. Links only: nothing of either site is drawn on the whiteboard.
**Tests:** unit: the links of a game and of a team.
**Estimate:** build ~30 min · suite ~15 min

### GT-172 — Popups open beside the widget, after a pause
**In short:** A hover popup of a widget never covers the row under the mouse, opens only after the mouse rests, and only from the chip that owns it.
**Batch:** S
**Why (owner, 2027-01-01, note 17, "i like that the popup appears away from the slate so i can hover around stuff freely theres a lot of situations where the poop up covers everything and i get popups that im not interested in being on the way of stuff theres a lot of cases where this happens on a bunch of these websites"; he said "record" to the three rules below):** the picture showed bettracker's Games list with the series popup opening beside it.
**What:**
1. First read the hover popups of this repo's own widgets (Bets, Rosters, Injuries, Lines, ladders) and list, in the report, which already follow each rule. The Slate's popups are calendarkit's (CK-205) and footykit's (FK-165) and arrive with their packages.
2. Place: beside the widget, in free space of the page, never over the row under the mouse or its neighbours.
3. Pause: about 300 ms of rest on the chip. Crossing a widget opens nothing.
4. Trigger: only the chip.
5. Same numbers as bettracker BT-371.
**Tests:** e2e: crossing a widget quickly opens no popup; resting on a chip opens one clear of the hovered row.
**Estimate:** build ~45 min · suite ~15 min

### GT-173 — The Slate widget shows bettracker's watched games
**In short:** The eyes of a Slate on the whiteboard follow the games marked watched in bettracker, and marking one here reaches bettracker.
**Batch:** T
Blocked: waits for calendarkit CK-206
**Why (owner, 2027-01-01, note 22, "if i click the watch button here is that information getting displayed on the slate on the gauntlet and vice versa"):** read on 2027-01-01: not today. The work is bettracker BT-372 and calendarkit CK-206; this item brings it to the whiteboard.
**What:**
1. Take the calendarkit package that has CK-206.
2. Check on the whiteboard that the eyes follow bettracker's answer and that a mark made here is sent. If the package needs the address of bettracker's door, give it the one the Bets widget uses.
**Tests:** e2e with a made-up answer: the Slate widget's eyes show watched.
**Estimate:** build ~20 min · suite ~15 min

From Claude chat, 2027-01-02 (a deep dive on PBP Stats, pbpstats.com, read in a browser; the owner's words are in quotes).

### GT-175 — Rosters: a PBP Stats link for the minutes without every player who is out
**In short:** A team with players out gets one "PBP Stats" link that opens each teammate's numbers in the minutes none of them was on the floor.
**Batch:** U
**Why (owner, 2027-01-02, Claude chat, of PBP Stats: "so what could we introduce via links or stuff that could be replaced completely by this", then "sure" to the links proposed, then "write the stuff for this one up"):** GT-171's databallr links are per player. PBP Stats (https://www.pbpstats.com, free, no login) takes several players off the floor in one address, which is the question when two or three are out.
**Read in a browser (2027-01-02, Claude chat):** in the owner's Chrome `https://www.pbpstats.com/wowy/nba?0Exactly0OnFloor=1628973&TeamId=1610612752&Season=2026-27&SeasonType=Regular%20Season&Type=Player` opened filled in, with the table (Knicks with Brunson off the floor: Towns 348 min, +42). Ids are the NBA's, for players and teams; a season is `2026-27`. Several players: ids with commas in the same filter (`0Exactly0OnFloor=1628973,1626157` = neither on, 115 min; read on its data feed, api.pbpstats.com, not yet on the page).
**What:**
1. Step 1, before any code, in a browser: open the page with two ids in the filter and write here whether it opens filled in. If it does not, the link carries the first out player only and its hover says "add the others there".
2. Rosters, a team with at least one player Out (or marked as maybe not playing and ticked): one link "PBP Stats" in the team's header menu and beside GT-171's links in an out player's menu. From a player's menu it carries him alone; from the team's it carries every Out player (up to 3).
3. Hover: "Each <team> player in the minutes without <names>, this season."
4. A player whose NBA id is not known is left out of the address; with none known the link opens `https://www.pbpstats.com/wowy/nba` and the hover says "pick the team and players there".
5. Links only: no number of PBP Stats is drawn here (that is GT-94's addition, Held).
**Tests:** unit: the address for one out player, for three, and with an unknown id.
**Estimate:** build ~25 min · suite ~10 min

### GT-176 — Rosters: a link to the team's depth chart on CraftedNBA
**In short:** Beside each team's name in Rosters, a "Crafted depth" link opens that team's depth chart on CraftedNBA, with the minutes it expects each player to play tonight.
**Batch:** U
**Why (owner, 2027-01-02, Claude chat, the deep dive on Crafted NBA; to the link proposed: "sure"):** CraftedNBA's depth chart (https://craftednba.com, free, no login) has, per position, the starter down to the last man, an injury tag on who is out, each player's projected minutes for tonight and a 10-man projected rotation. The projected minutes are the part GT-174's Rotowire link was not read for.
**Read in a browser (2027-01-02, Claude chat, the owner's Chrome, logged out):** `https://craftednba.com/depth-charts/denver-nuggets` answered with the whole chart and no lock. The 30 addresses, read off `https://craftednba.com/depth-charts`: ATL atlanta-hawks, BOS boston-celtics, BKN brooklyn-nets, CHA charlotte-hornets, CHI chicago-bulls, CLE cleveland-cavaliers, DAL dallas-mavericks, DEN denver-nuggets, DET detroit-pistons, GSW golden-state-warriors, HOU houston-rockets, IND indiana-pacers, LAC los-angeles-clippers, LAL los-angeles-lakers, MEM memphis-grizzlies, MIA miami-heat, MIL milwaukee-bucks, MIN minnesota-timberwolves, NOP new-orleans-pelicans, NYK new-york-knicks, OKC oklahoma-city-thunder, ORL orlando-magic, PHI philadelphia-76ers, PHX phoenix-suns, POR portland-trail-blazers, SAC sacramento-kings, SAS san-antonio-spurs, TOR toronto-raptors, UTA utah-jazz, WAS washington-wizards. Only Denver's was opened; the other 29 are the site's own links (the pairing with the three-letter codes is Claude chat's).
**What:**
1. Rosters widget, beside each team's name, after GT-174's "Depth chart" link when that one is there: "Crafted depth ↗" to `https://craftednba.com/depth-charts/<address>`, from the list above.
2. Hover: "CraftedNBA: who starts, who is out, and the minutes it expects each <team> player to play tonight."
3. A team with no address in the list gets `https://craftednba.com/depth-charts` and the hover says "pick the team there".
4. A link only: nothing of CraftedNBA is drawn or read by the app. Its terms allow personal use and forbid reading it by program, and its robots.txt closes its data addresses (`/api/`).
**Tests:** unit: the link of a team in the list, and of one not in it.
**Estimate:** build ~15 min · suite ~10 min

### GT-177 — Cleaning the Glass: each team's lineups in Rosters, and the night's games on a game board
**In short:** Beside each team's name in Rosters, a "CTG lineups" link opens every lineup that team has played with how it did, and a game board's bar gets a link to that night's games on Cleaning the Glass.
**Batch:** U
**Why (owner, 2027-01-02, Claude chat, the deep dive on Cleaning the Glass; to the five free links proposed: "add all these in"):** Cleaning the Glass (https://cleaningtheglass.com, by Ben Falk, who worked for the Sixers and the Blazers) takes garbage time and end-of-quarter heaves out of every number and puts a percentile beside each. It costs $5 a month or $50 a year, but every page shows its first table free and locks the rest. A team's Lineups page gives, free, every five it has played, by position, with its possessions, point differential and four factors on offense and defense. The Games page of a day gives every game's points per possession and four factors with percentiles, free and whole.
**Read in a browser (2027-01-02, Claude chat, the owner's Chrome, logged out; pages were loaded and read as text, not looked at):** `https://cleaningtheglass.com/stats/team/27/lineups` answered San Antonio's lineups (a table of 279 rows, no lock on it; the shooting and play-context versions are for subscribers). `https://cleaningtheglass.com/stats/games?date=2026-12-31` answered that day's nine games. A game's own page is `https://cleaningtheglass.com/stats/game_detail?game=276524846` (Spurs at Wizards, 2027-01-01), but that number is the site's own and no list of them was found except the day's page, so the link opens on the day. The site's own team numbers, read off `https://cleaningtheglass.com/stats/teams` (its 30 links, by team name; the pairing with the three-letter codes is Claude chat's): ATL 1, BOS 2, BKN 3, CHA 4, CHI 5, CLE 6, DAL 7, DEN 8, DET 9, GSW 10, HOU 11, IND 12, LAC 13, LAL 14, MEM 15, MIA 16, MIL 17, MIN 18, NOP 19, NYK 20, OKC 21, ORL 22, PHI 23, PHX 24, POR 25, SAC 26, SAS 27, TOR 28, UTA 29, WAS 30. `/stats/team/27` answered "San Antonio" and `/stats/team/8/lineups` answered "Denver"; the other 28 were not opened.
**What:**
1. Rosters widget, beside each team's name, after GT-176's "Crafted depth" link when that one is there: "CTG lineups ↗" to `https://cleaningtheglass.com/stats/team/<number>/lineups`, from the list above. Hover: "Cleaning the Glass: every five <team> has played and how it did, garbage time left out."
2. A team with no number in the list gets `https://cleaningtheglass.com/stats/teams` and the hover says "pick the team there".
3. A game board's bar, after GT-171's "databallr" when that one is there: "CTG ↗" to `https://cleaningtheglass.com/stats/games?date=<the game's date in the US, YYYY-MM-DD>`. Hover: "Cleaning the Glass, this night's games: points per possession and the four factors. Pick the game there once it is played."
4. Links only: nothing of the site is drawn or read by the app (I-29).
**Tests:** unit: the link of a team in the list and of one not in it; the day link of a game.
**Estimate:** build ~20 min · suite ~10 min

### GT-178 — A team on a back-to-back: how every team does with no day of rest
**In short:** On a game board, a team playing the second night of a back-to-back gets a link to Cleaning the Glass's table of how every team has done this season with no day of rest.
**Batch:** U
**Why (owner, 2027-01-02, Claude chat, the deep dive on Cleaning the Glass: "add all these in"; Claude chat called this one niche):** the site's league tables can be narrowed to a situation (days of rest, home or away, win or loss, how good the opponent is) and stay free and whole for all 30 teams, with the choice kept in the address.
**Read in a browser (2027-01-02, Claude chat, the owner's Chrome, logged out; pages were loaded and read as text, not looked at):** `https://cleaningtheglass.com/stats/league/fourfactors?days_rest=0` answered a table of 30 teams whose records were those games only (Phoenix 6-0, San Antonio 6-1), with no lock. The filter's own values, read off the page: `days_rest` -1 (any) and 0 to 10; `venue` home or away; `result` win or loss; `opp_pt_diff_rank`, `opp_off_rank` and `opp_def_rank` top, middle or bottom; `season` by its first year (2026 is 2026-27); `seasontype` regseason, playoffs or preseason. `?venue=home` on `/stats/league/summary` also answered a different whole table. The table is of all teams: no address was read that opens it on one team.
**What:**
1. A game board, for a team whose bar shows the B2B mark on its second night (the mark GT-96 goes by): a link "No rest ↗" to `https://cleaningtheglass.com/stats/league/fourfactors?days_rest=0`. Hover: "Cleaning the Glass: how every team has done this season with no day of rest. Find <team> in the table."
2. No mark, no link. Only the regular season (the address has no season in it, so it opens on the season being played).
3. A link only (I-29).
**Tests:** unit: a team on its second night gets the link, another team does not. e2e: the link is on a board with a B2B team and on no other.
**Estimate:** build ~20 min · suite ~10 min

### GT-179 — Game board: a link to BBall Index's projection of that game
**In short:** A game board's bar gets a "BBall Index" link that opens that very game on BBall Index: the score and win chance it expects, who is out, and the minutes and points it expects from every player.
**Batch:** V
**Why (owner, 2027-01-02, Claude chat, the deep dive on BBall Index; to the two links Claude chat said it would build: "yeah whatever u suggest man"):** BBall Index (https://www.bball-index.com, BBall Index LLC, home of the LEBRON impact rating) projects every game, free and with no account: spread, total, pace, each team's points and win chance, the players listed as out, and a box score of what it expects from every player (chance he plays, minutes, points, rebounds, assists). It is the one projection page read in this series that opens straight on the game by the NBA's own game id: DARKO's table cannot carry a game (idea I-31), Dunks & Threes locks it (I-26), CraftedNBA locks it (I-27).
**Read in a browser (2027-01-02, Claude chat, the owner's Chrome, logged out):** `https://www.bball-index.com/nba/games/0022600486` opened "SAS @ WAS, Friday, January 1" and the address became the site's own (`/nba/games/2627-YWF3`): the NBA's game id works, so no table of the site's ids is needed. The game of that night still to be played, NYK @ DEN, answered whole with no lock: "SPREAD DEN -4.5 TOTAL 227.5 PACE 96.8", NYK 111.5 points and 37.1%, DEN 116.0 and 62.9%, the players out for both teams, and a line per player (Jalen Brunson: plays 100%, 39.5 minutes, 29.9 points). The Spurs game, a few hours after it ended, still showed what was expected and not the real box score. `https://www.bball-index.com/nba/games` is the list of the day's games. Not read: a game older than one day.
**What:**
1. A game board's bar, after GT-177's "CTG ↗" when that one is there: "BBall Index ↗" to `https://www.bball-index.com/nba/games/<NBA game id>`. Hover: "BBall Index: what it expects from this game. Score, win chance, who is out, and every player's minutes and points."
2. The id is the NBA's ten-digit game id the board already has (the one `seasonOf` in `src/rosters/rosters.ts` reads, like "0022600411"), never a number made up. A board with no such id gets `https://www.bball-index.com/nba/games` and the hover says "pick the game there".
3. NBA game boards only.
4. A link only: nothing of the site is drawn or read by the app (I-33).
**Tests:** unit: the link of a game with an NBA id and of one without.
**Estimate:** build ~15 min · suite ~10 min

### GT-180 — Game board: after the game, a link to how it went on Inpredictable
**In short:** Once a game is over, its board's bar gets a "Win probability" link that opens that very game on Inpredictable: a line showing who was winning at every moment, and which players changed it most.
**Batch:** V
**Why (owner, 2027-01-02, Claude chat, the deep dive on Inpredictable; to the three links Claude chat said it would build: "whatever u suggest"):** Inpredictable (https://www.inpredictable.com, its tools at https://stats.inpredictable.com; one person's hobby site, free, no account) draws the win probability of every NBA game since 1996-97, moment by moment, and says which player moved it most. GT-179's link is for before the game; this one is for after it, and is the only page read in this series that shows how a finished game went.
**Read in a browser (2027-01-02, Claude chat, the owner's Chrome, logged out; pages were loaded and read as text, not looked at):** `https://stats.inpredictable.com/nba/wpBox.php?gid=0022600489` opened "Philadelphia 76ers 113, Milwaukee Bucks 101" (played 2027-01-01, read about three hours after it ended): the win-probability line of the whole game, "Excitement 1.9", "Comeback 1.4", "MVP Tyrese Maxey (PHI): +38.9%", a table per team of each player's win probability added, points and pace by quarter, each team's on/off and the games most like it. The id in the address is the NBA's own game id. A game still to be played answered HTTP 500 with no page at all (`?gid=0022600492`, CHA v CLE, and `?gid=0022600495`, NOP v MIA, both of 2027-01-02; ids from rotationkit's schedule), so the link is for finished games only. No login, lock or price on any page opened. Not read: how soon after the end the page is there, a game during play (the site's live page answered HTTP 500 at that hour), and what each column's short name means.
**What:**
1. A game board's bar, after GT-179's "BBall Index ↗" when that one is there: "Win probability ↗" to `https://stats.inpredictable.com/nba/wpBox.php?gid=<NBA game id>`. Hover: "Inpredictable: who was winning at every moment of this game, and which player changed it most."
2. Only on a game that is over (`status === "final"`, the rule `rotationsGame` in `src/games/series.ts` has for its own link). Before that there is no link: the page of a game not played is an error.
3. The id is the NBA's ten-digit game id the board already has, never a number made up. A board with no such id gets no link.
4. NBA game boards only.
5. A link only: nothing of the site is drawn or read by the app (I-35).
**Tests:** unit: the link of a finished game with an NBA id; none for a game still to play, and none without an id.
**Estimate:** build ~15 min · suite ~10 min

A batch from the owner (2027-01-02, Claude chat, 31 numbered notes with pictures of his live apps; the gauntlet ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo: what they showed is written in each item. Choices he made in the chat are written as decided; what Claude chat chose alone is under "Chosen in Claude chat, not yet confirmed by the owner" in the item.

### GT-181 — A counter for potential assists, clicked while watching
**In short:** A new widget: pick a player and click "Assist", "Missed shot", "Fouled, missed" or "Botched" as you watch; it keeps his potential assists for you.
**Batch:** W
**Why (owner, 2027-01-02, note 1, "pa counter tool for the gauntlet or somewhere where i manually click stuff as im watching lets plan this out with 1s and 0,5 if its a fouled attempt miss and something if its a clearly botched pa situation where the guy didnt shoot"):** he counts potential assists in his head during games; the sites give the number only after the game.
**What:**
1. A widget "Count", on any page and on a game board. On a game board it offers the two teams' players (the Rosters' names); anywhere a name can be typed.
2. Four big buttons: "Assist" (+1), "Missed shot" (+1), "Fouled, missed" (+0,5), "Botched (no shot)".
3. Its total line: "9,5 potential assists · 6 assists · 2 missed · 1 fouled" and, apart, "+ 2 botched". Botched passes are counted but are not in the total.
4. A quarter switch (Q1, Q2, Q3, Q4, OT), set by hand: each click goes to the quarter shown, and the widget shows the total of each quarter and of the game.
5. "Undo" takes back the last click, again and again. Every click keeps its time.
6. Saved with the page like any widget. Several can stand on one board, one per player.
7. Once the game is over, a "databallr ↗" link to that day (`https://databallr.com/live/<YYYY-MM-DD>`, GT-174's address) to compare with its number.
**Chosen in Claude chat, not yet confirmed by the owner:** a botched pass is counted apart and adds nothing to the total (he asked for "something"; offered 0,5 or apart, he did not answer); the quarter is picked by hand; the widget's name.
**Tests:** unit: the totals from a list of clicks, per quarter, with undo. e2e: add it on a game board, click each button, the line's words; undo; reload keeps it.
**Estimate:** build ~75 min · suite ~15 min

### GT-182 — A "Stretch" widget: a run of a team's games, as a row or as a list to write beside
**In short:** A new widget shows a team's run of games (a busy stretch, a road trip or any dates), as the row of squares of the pop-up or as a list with a line to write next to each game.
**Batch:** W
**Why (owner, 2027-01-02, note 4, "this image on the right here should be a puttable widget and theres something there like pulling a certain stretch of games like that or vertically in a way where i could write by the side of each game lets talk through it"):** the picture showed the Mavericks @ Rockets board with the Rosters widget and, beside it, a pasted picture of Houston's busy-stretch pop-up: "HOU — 4in6 · 4th", "4 games in 6 days (Dec 27 – Jan 1), tonight the 4th", "Record going in: 22-11", and eight day squares from Dec 27 to Jan 3 with the scores.
**What:**
1. First read whether calendarkit's package gives the gauntlet the pop-up's row of day squares. If it does not, write here `Blocked: waits for calendarkit <a new item>` saying exactly what the package must give, and stop: never a copy of its rules.
2. A widget "Stretch": pick a team, then its games: one of its busy stretches, road trips or homestands (calendarkit's own), or a first and a last day (14 days at most).
3. Two looks, a switch on the widget: "Row", the squares as in the pop-up, alive (a played game turns green or red, tonight's has its outline); "List", one line per day with the date, the opponent with "vs" or "@", the score once played, its marks, and a line to write on at the right.
4. What is written belongs to the widget and is saved with the page.
5. On a game board, "Stretch" opens already on that game's two teams' stretch of tonight, if they are in one.
**Chosen in Claude chat, not yet confirmed by the owner:** all of it: he asked to talk it through and did not answer the proposal (two looks; notes that are the widget's own, not the Slate's game notes; 14 days at most).
**Tests:** unit: the days of a picked run. e2e: add it for a team, switch Row and List, write on a line, reload keeps it.
**Estimate:** build ~2 h · suite ~15 min

### GT-183 — Share: the whole page as one picture
**In short:** A "Share" button on the whiteboard copies the whole page as a picture, or saves it as a file, with every widget as you see it.
**Batch:** X
**Why (owner, 2027-01-02, note 27, "i need a share option in the gauntlet where i get to take a screenshot of the full board"; note 28, "actually a share option for most places makes sense"):** today he takes a screenshot, which stops at the window's edge.
**What:**
1. First read what exists (a page could be saved as PNG from the page list in November, and that picture drew a Boardkit board wrong) and say in the report what works today.
2. "Share" in the page bar, on the whiteboard and on a game board: "Copy picture" and "Save picture".
3. The picture is the whole page at its own size, not the window: texts, pictures, arrows and every widget as drawn (Slate, Bets, Rosters, boards, maps).
4. A widget that cannot be drawn in the picture shows a plain box with its name, never an empty hole, and the report names it.
5. No button, toolbar or selection handle is in the picture.
**Tests:** e2e: a page with a text, a Slate and a board gives a picture of the page's size whose middle is not one flat colour; "Copied" shows.
**Estimate:** build ~90 min · suite ~15 min

### GT-184 — "Pick a board": a real picture and the day's facts on every tile
**In short:** In the board library each day shows a real small picture of its page, the day's label, and a line of facts: games, bets and result, games watched, pages, game boards.
**Batch:** X
**Why (owner, 2027-01-02, note 31, "bro come on this looks lazy manwhat the fuck theres so much potential for the library man gimme some visuals for improvements"; shown three drawings: "aye man whatever u think is best imma ask for later changes anyway i just need a playable version cause teh current version is unplayable"):** the picture showed "Pick a board", January 2027: only the first week tall, with two dark tiles (1 and 2) each holding a blue box that says "Slate", "76ers @ Bucks +4 more" under the first, and every other week collapsed to bare numbers. Claude chat picked the first drawing (the same month, richer tiles).
**What (`src/library/page/PickBoard.tsx`, `library.css`):**
1. A tile's picture is a real small picture of the day's first page as it looks, not labelled boxes. It is made when the page is saved and kept with it; a page with none yet gets one the first time the library opens.
2. Every week has the same height. A day with no board is a dashed tile, "+ New day" (GT-169's action), with "7 games" under it when the NBA plays.
3. A big day's label ("New Year's Day") is on its tile; today's tile has a yellow frame and "Today".
4. Under a tile, one line of facts: "6 games · 4 bets −1,59u · 2 watched · 2 pages". Games from the schedule already loaded; bets and their result from bettracker's day cards; watched from bettracker's watched games. Asked only for the days of the open month that have a board, once, and kept while the library is open. bettracker not answering: the line without bets, nothing waits.
5. The day's game boards as chips under the facts, "PHI @ MIL", the first two and "+3"; a chip opens its board.
6. "Show: all · with bets · with notes" beside the month.
7. Search, the arrows and "Today" stay as they are.
**Chosen in Claude chat, not yet confirmed by the owner:** everything past the drawing's look: where the facts come from, "+ New day" on empty days, the three "Show" choices.
**Tests:** unit: a day's facts line from made-up answers. e2e: a month with one board: its tile has a picture and the line; an empty day says "+ New day"; bettracker's answer missing leaves the games and pages.
**Estimate:** build ~2 h 30 min · suite ~15 min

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
- **Addition (2027-01-02, Claude chat; the owner said "sure" to "the GT-94 upgrade with teammates' numbers from the feed"; the item stays Held):** under the list of games, a small table "Without <names>: who did what": each teammate's games, minutes, points, rebounds and assists a game in those same games. From PBP Stats' data feed, which answered with no key on 2027-01-02: `https://api.pbpstats.com/get-wowy-stats/nba?0Exactly0PlayedInGame=<NBA player ids with commas>&TeamId=<NBA team id>&Season=2026-27&SeasonType=Regular%20Season&Type=Player` (rows in `multi_row_table_data`; `Type=Team` gives the team's one line). Read for Brunson alone: 48 team minutes, one game. Not read: two ids in `PlayedInGame`, and last season in the same call. No key, limit or terms are written in its list of calls (api.pbpstats.com/openapi.json), which does not mean there are none: ask once when the widget is added, keep the answer frozen with the board, never ask again on a page load, and if it fails show the widget without this table and one line "Teammates' numbers are not in right now."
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
