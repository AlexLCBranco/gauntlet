# Built — gauntlet

Shipped work only, newest first. Planned work is in `FEATURE_BACKLOG.md`, never here.
Entries dated before 2026-11-16 were backfilled from the git commit messages (data, docs, test-only, merge and
spec commits left out). New entries name their backlog ID (see CLAUDE.md, "Feature backlog, built list and ideas").

No version numbers here: gauntlet's package.json stays 0.1.0, so entries go under `## <YYYY-MM-DD>` only.

## 2027-01-01
- GT-166 — Smaller screens and split screen
  The whiteboard, game boards, ladder boards, the Library and Backups fit your small monitor and half a screen: nothing sideways, nothing over anything, every button in reach (and a football board's eyes, which were out of sight, are beside its note).
- GT-165 — Combined Slate: football is the small cards three across again, with bets, eyes and the note
  In the NBA + Football Slate each football match is a small card again, three across, with your bets and how they came out, the eyes, and your note in one line; right-click a match for "Write a note".
- GT-164 — Slate card bets: the last-five squares open their games
  Under "Your bets" in a game's menu, a click on a number square opens that game on Hoops Junkie (last season's on NBA.com); point at one for its day and opponent, and drag from one to move the Slate.

## 2026-12-30
- GT-155 — Bracket widget: football cups
  "Bracket" under "Add widget" (E) also lists FootyKit's football cups and the World Cup 2026, with the rounds already played filled in; two-legged ties are one match, both games' result shown when you point at it.
- GT-154 — Bracket widget: the NBA playoffs and the NBA Cup, clickable
  "Bracket" under "Add widget" (E) asks which one: the NBA playoffs with the play-in, from the standings of the board's day, or this season's NBA Cup with the games already played. Click a team to send it on, click it again to take it back; "Reset to the seeds" asks first.
- GT-163 — Day, sport and game boards: one line of links, and they move together
  A line at the top right like "Tue 29 Dec › NBA", with the boards under it, and "Tue 29 Dec › NBA › Mavericks @ Heat" on a game's board: each part is a link. A day goes to the Library with its sport boards and Extras, and "Send to whiteboard" brings them all back.
- GT-162 — A board per sport for a day
  A day's board has one button for each sport that plays that day (NBA, Football, Tennis); the first click makes that sport's own page right after it, with its Slate on top, and later clicks go there.
- GT-161 — Game menu: a bet logged twice is one line with "×2"
  Two identical bets are one line with one "×2" (the money is one bet's), in the menu and in the right-click list; once they differ, like one cashed out, each has its line again.
- GT-160 — Game menu: the player's last five for that stat
  Under a bet on a player's number, his five games before this one as small squares, oldest first: green when the number was enough for the bet, red when not; point at one for its day and opponent. A bet on a quarter or half shows his full games, in grey, and says so.
- GT-159 — Game menu: links that fit each bet
  Under each of "Your bets" in a game's menu: a player's last 10 for that stat, his rotations and the matchup; for a team its last 10 and the two teams' games this season. A bet the app can't read for sure gets none.

## 2026-12-29
- GT-153 — "Extras": a second page for a day's board
  "Extras" beside the page arrows, on a day's board: the first click makes a page right after it, with that day's standings on top and the rest free to write on; "Back to the day" returns, and both move to the Library together.
- GT-152 — Standings widget: West and East side by side
  "Standings" under "Add widget" (E): CalendarKit's own table, both conferences side by side; on a day's board as it was before that day's games, on a free board today's, or pinned to a day you pick.
- GT-151 — Football in the combined Slate is lines, not cards
  Under the NBA games each football match is one tidy line across the widget, with the columns lined up; a pencil opens its note, a match with a note shows it by itself, and resting on the line shows each side's last games and the stadium.
- GT-156 — Tennis Slate widget, live from TennisKit on this PC
  "Tennis" is one more choice under the Slate button: every match of the day as TennisKit shows it, live, with your notes and times saved in TennisKit, a day bar and a "Tournaments" list to tick; when TennisKit is off it says how to start it.
- GT-150 — Main menu: "Library" first, the rest tidied
  In the ☰ menu "Saved boards" is now "Library", first and highlighted, and saving, opening and importing files, the backups and Export are inside one line, "Files".
- GT-149 — Rosters widget never changes size by itself
  A player becoming Questionable or Out, or a site that does not answer, no longer moves any edge of the widget: the place for "Questionable" is always kept free, so the words in it are a little smaller than before.
- GT-148 — Stats window: "Which numbers?" follows what you picked
  For "A team's games" the buttons are now a team's: the result with the score, points for, points against, how much they won or lost by, and the team's totals; for players they are a player's, as before.
- GT-147 — Stats window: type any part of a name to find a team or a player
  In the Stats window you click a box to see the whole list, or type any part of a name: "blaz", "port" and "POR" all find the Trail Blazers, and "williams" finds every Williams.

## 2026-12-28
- GT-133 — A team's week of games opens only from its logo
  Pointing at a team's name, or at the space after it, opens nothing any more; its logo still shows the seven games, on every Slate, in the game bar and on saved boards.
- GT-142 — Ladder board: a link to the ladder's SelfChat talk
  "Chat" in the bar of a ladder's board, and beside "Board" on the Ladder widget, opens that ladder's messages in SelfChat in a new tab.
- GT-145 — Game boards for football matches
  Point at a football match on a Slate and click "Board" (or right-click it): it gets its own board with pages, with the match, its score, your bets on it and its links in the bar on top; the NBA's own tools are not on it.
- GT-144 — "Your bets" on a Slate card shows a bet logged twice as two lines
  A bet logged twice in bettracker is two lines in the menu of its game, each with a small "×2", its own stake and its own result, and the green button counts both.
- GT-143 — Rosters widget arrives at the top left, wide, and as tall as its players
  A new Rosters widget stands under the menu button at the left, 555 wide, and is as tall as its players by itself; once you size it by hand the size stays, and "Fit to content" in its right-click menu makes it follow its players again.

## 2026-12-27
- GT-141 — Rosters widget: undo a wrong click, and "Undo my changes" for the whole widget
  Ctrl+Z puts back a status or a "Why…" you set by mistake (also from the "Undo" in the note at the top), and "Undo my changes (5)" in the Rosters widget's "⋯" menu puts back everything you set by hand in it, hidden players too.
- GT-140 — Bug: after "Move up" the names in the page list do not follow
  After "Move up" the pages of a day always read "Page 1, 2, 3" from top to bottom (covered by GT-139).
- GT-139 — Page list: pages go by their day, not by "Page n"
  The page list has one group per day, the oldest day on top, and "Page 1, 2, 3" only counts the pages of that day; a page whose Slate or Bets shows another day goes to that day by itself.
- GT-138 — Ladder board: page 1 filled in, and a page per rung by itself
  A ladder's board starts with the ladder, the games being played, the picks planned next and the bets skipped with why; every rung gets a page of its own with its bets, their notes to write in, and a button to each game's board.
- GT-137 — Ladder board: a board for one ladder
  Every ladder can have its own board: "Board" on the Ladder widget, in its right-click menu, in the list of ladders and in bettracker opens it, with a bar on top that says how the ladder stands. Once the ladder is over its board is in Saved boards, under the day of its last bet, and opens to look at first.
- GT-136 — Ladder widget: no title line, and "Alive" with the money
  The Ladder widget starts with the ladder itself (its refresh mark is in the corner of the card) and says "Alive" with the money in blue; on a game, a ladder says "Alive" while its bet there is still open and "Lives" in green once that bet won.
- GT-135 — "Your bets" on a game: the picks you planned show too
  A pick you planned for a game adds a grey "+1" to the count on its card and in the game bar, and is listed under that game's bets with a "Planned" tag, also in the Bets widget on a game board; a click opens your planned picks in bettracker.
- GT-134 — "Your bets" on a game: this game's leg stands out
  In a game's list of bets the leg on that game comes first and bright; its legs on other games are dim, with "won" or "lost" when they ended, or the time their game starts. A ladder shows its name and that day's bet.
- GT-132 — Game board: the rosters are on the first page by themselves
  A new game board opens with both teams' rosters at the top left of its first page; a board you already have gets them in a free spot the next time you open it before the game starts. They stop changing when the game starts, and if you delete them they stay deleted.
- GT-131 — Game board bar: the season series as full squares, always there
  The bar on a game board shows every game of the two teams as a full square (logo, teams, winner, score, day), all the time; a click opens that game's page, or its board when it has one (a small blue mark says so). Who leads stands beside them, and a click on it keeps the box with all the games on the board, as before.
- GT-130 — Game board: named pages (Pregame, 1H live, Halftime, 3Q live, 4Q, 4Q live)
  On a game board "+ Add a page" opens a short list of names (Pregame, 1H live, Halftime, 3Q live, 4Q, 4Q live, or a blank page); a name you have already takes you to its page, and a page's menu can give it one of the names. Halftime makes what the "Halftime page" button made; that button is gone.
- GT-129 — Text box: change the look of some lines only
  While some lines of a text are picked, the colours and font sizes in the panel on the left change only those lines (the panel says "of the picked words"); before, they changed the whole box.
- GT-128 — Resizing a text box near the page's edge
  Dragging a text box's corner or side keeps the side across from it exactly where it is, also when the box touches the page's edge; before, the box crept along the edge and its letters changed size back and forth.
### Internal
- Tests follow calendarkit's new game menu (each team's last 10 games) and its finished cards without "Final"

## 2026-12-26
- GT-126 — "Your bets" on a game: a ladder being played says "Lives" in blue
  In a game's "Your bets" list a ladder still going says "Lives" in blue, a lost one "Dead" in red and a cashed one "Cashed" with its amount; other open bets still say nothing.

## 2026-12-25
- GT-127 — Rotation widgets look made for the whiteboard
  A rotation widget is now a compact card with one title line and text you can read at the size it lands; one already on a page keeps its width and gets larger text by itself.
- GT-125 — Stats card: "Change" opens the Stats window with this card's choices
  A "Change" button on a stats card (and in its right-click menu) opens the Stats window filled in with everything you picked; "Change this card" redraws it in place, "Add as a new card" puts a second one beside it.
- GT-110 — Hover a team's name: its week of games, on the Slate and in the game bar
  Hovering a team's name or logo on an NBA Slate card or in a game board's top bar shows its seven games in a row: three before, this one framed, three after, each with its date, opponent and score or start time. A click on a game opens it.
- GT-95 — Game board: the season series in the game bar, and a box you can pin
  The bar says which game of the season this is between the two teams and who leads, with a small square a game; hovering shows every game, and a click keeps them in a box on the board, with who is out tonight and how many of the earlier games they played, until its ✕.
- GT-124 — Rotation widgets from Hoop Rotations: a player's bars, one game, a team's first changes
  A "Rotations" button (Q) puts a player's rotation bars, one game's chart or a team's (or player's) first changes on the page in three clicks; they follow new games by themselves, and show the last picture, marked old, when Hoop Rotations does not answer.
- GT-123 — "Which ladder?": open ladders first, finished ones findable
  Under the ladders still going, a line "Finished" opens the ones that are over, newest first, each with its result and last day; a search box finds older ones by pick or name, and a click puts the card on the page.
- GT-103 — Slate widget: the game menu's new links
  A Slate game's little menu has NBA.com, and Hoop Rotations once the game is over; a right-click on the game shows the same links (it had stopped opening its menu). StatsHub is not there: calendarkit left it out.
- GT-113 — Angle card after the game: "Did the reason hold?"
  When the game is over the card shows the final score and ticks "won" or "lost" by itself; one click on Yes or No lights the one box that came true and puts the answer on that card's bets in bettracker.
- GT-112 — Angle cards tied to a player's status (scenarios)
  "If…" on an Angle card picks a player and "is out" or "plays". The status on the Rosters decides: the card that counts stays bright, the other one is dimmed, and each says why.
### Internal
- Two Rotations tests no longer depend on today's date

## 2026-12-24
- GT-122 — New things start in yellow
  Whatever you draw or write next is yellow each time the whiteboard or a game board opens; another colour you pick stays until you open it again, and things already on your pages keep their colour.
- GT-121 — Stamps: a small quick tray where the mouse is
  Y opens a small tray right at the mouse: today's date, your pinned stamps, then the last ones used, with your categories under them. A click puts the stamp there and closes the tray; Shift + click keeps it open for more.
- GT-120 — Stamps: categories, pins and a big library
  A new stamp asks for its category (or goes to "Unsorted"), and "All stamps" opens a big panel with every stamp under its category: pin, name, move, search or delete them there, click one to put it on the page, or drag it there.
- GT-119 — Rosters: say why you marked a player
  After you mark a player Questionable, Out or Playing, "Why…" in his menu takes a short reason (or one click on "Twitter" or "Rest spot"): it stands after the mark in Full, shows when the mouse is on the mark in Small, and is on the Injuries widget too; taking the mark off removes it.
- GT-111 — Angle card: moneyline, the edge, or both, on a game board
  A game board has an "Angle" button: pick the team, write why, and the card shows which bet pays in each of the four outcomes. "ML", "Edge" and "Both" put the bets on your plan in bettracker, and the card shows how each one is doing.
- GT-117 — A second page for a day says so, and stays on that day
  When a page has a day, "+ Page for Wed 23 Dec" beside the arrows adds a page right after it: it says "page 2 of 2" and keeps that day whatever you put on it; the page list writes each day over its pages, and "+ Empty page" is there.
- GT-116 — Text bar: switch the picked words between lower and UPPER case
  An "Aa" button after the highlighter in the small text bar turns the picked words into capitals, and a second click turns them back; bold, colour and links stay.
- GT-115 — Bets widget: much smaller, in rows and in cards
  A new Bets widget takes about half the width it did, with low lines, a bet's tags beside its name and narrow cards; the ones already on your pages stay as wide as they were and only get the lower lines.
- GT-114 — Right-click: "Add to stamps"
  Right-click a picture and "Add to stamps" is at the top of the menu (on other things a little lower); it puts a copy in the stamps tray. It was called "Add to tray".
- GT-109 — A new Slate starts at 3 columns, as wide as the page, right under the toolbar
  Any Slate you add fills the page from left to right in 3 columns, just under the toolbar; Slates already on your pages stay as they are.
- GT-108 — Game board: a button with the night's whole slate
  "Slate" beside the game's name shows all of that day's NBA games when the mouse is on it: time, teams, score, and a blue dot where there is a board; a click opens that game's board, or makes it.
- GT-107 — Pages can be put in another order
  In the list that opens from "1 / 2", drag a page up or down (or ⋮, "Move up" / "Move down"): the numbers follow, so page 2 put on top is page 1, on the whiteboard and on a game board.
- GT-105 — Planned widget: a day's planned picks on the page
  A "Planned" button next to Ladder (key H) puts the day's planned picks on the page: each says Planned, Placed, Skipped or Not placed, and "Place" opens it in bettracker. Once the day is over the list stays as it was.
- GT-102 — The text bar stays out of the way while selecting text
  The small bar (bold, italic, link, …) is gone while the mouse button is down; when you let go it sits above the whole text box, or below it when there is no room above, never on the words.

### Internal
- Test repaired: the stretch pop-up (stripscores 58) picked a game whose chip lay under the toolbar on a full night
- Test repaired: Shift + arrow on a Slate (slatehover 355) looked for the move after the page's edge had pulled the Slate back

## 2026-12-23
- Fix: a bet's note typed in two quick goes keeps its last words
  Click back into a note right after leaving it and what you add is saved in bettracker too (before, it could end up under the note as "You wrote: …", not saved), and the old text no longer comes back for a while after a save.
- GT-92 — Play check: every assist (or rebound, steal, block) of one player in a game, to tick off
  A "Play check" button next to Lines (key F) lists each play that counted for a player, with the game clock and the real time it happened; mark each one Good or Shaky, and the top says how many are on the sheet and how many you trust.
- GT-106 — Saved boards: the Slate's cards show that day's bets
  A saved board's Slate shows the green count and "Your bets" for a ladder or rollover on every day it had a bet, also after it went on to a later day (bettracker v0.228.0).
- GT-104 — Ladder widget: everything on it is a link, and it says what started the ladder
  On the Ladder widget the title, each bet and each NBA leg open in a new tab, and "Started from: …" says which bet started the ladder; dragging it by one of those links no longer throws it into the page's corner.

### Internal
- Fix: the two tests that compare the Slate with calendarkit's copy run again
  They waited 4 minutes each for a button that had moved into calendarkit's Share menu; now they pass, in about 15 seconds.
- GT-118 — The full check is one command with a time limit that fits it
  `npm run e2e:all` runs every test once, in fixed parts that each have their own time limit, and says how many minutes it took.
- Full checks that wait stand in line, first come first served; a session the build runner started goes first (`scripts/full-check.mjs`, backlogkit BL-77)
- Only one full check runs on the PC at a time: a second one waits its turn (`scripts/full-check.mjs`, backlogkit BL-76)

## 2026-12-22
- GT-93 — SelfChat link on the game board
  A "SelfChat ↗" link in the game bar, under "Past boards", opens SelfChat on that game in a new tab.
- GT-91 — Halftime page on a game board
  A "Halftime page" button next to "+ Add a page" makes one page with a list for the halftime lines (ready to type in), your bets on the game with their notes, and links to the box score on Hoops Junkie and the game on NBA.com; after that the button goes to it.
- GT-90 — A bet's Pre and Post notes can be written on the game board
  On a game board click a bet's note (or "Write why", and after the game "Write what happened"), type and click away: it is saved in bettracker too; if bettracker does not answer your words stay and are sent when you come back to the tab, and a note changed there meanwhile is never written over.
- GT-89 — This game's bets on its board, with each bet's Pre note always open
  On a game board a new Bets widget shows only that game's bets: under each one what you wrote before the game (and after it, with "After" in front), and how sure you were ("3/5") at the end of its row; "This game only" in its bar turns it off and on.
- GT-88 — Lines widget: lines typed by hand, each with its time and a "why"
  A "Lines" button next to Rosters (key D) puts a small list on the page: type the lines you want to remember; each shows the time you typed it and, under it, why you care.
- GT-87 — Game board: "Past boards" for the same teams, and a fact sheet saved with every game board
  "Past boards" beside the calendar links on a game board lists these two teams' earlier games this season and your other boards with each team, and a click opens one; the board also quietly keeps the game's facts once it is over.
- GT-86 — A status changed on the Rosters shows on the Injuries widget, and back
  Mark a player Out or Questionable on a game's roster and he is on that day's Injuries list with the yellow dot; a click on a status there changes it on the roster too, and the dot goes back to what ESPN says in both.
- GT-85 — Right-click on the Slate, Bets, stat card and Injuries
  Right-click a basketball game on a Slate for its links, its board and your bets on it, an injured player to watch him or stop, and the stat card to refresh it or open StatMuse; each widget's title, and the Bets widget, has its own few choices over copy and paste.
- GT-84 — Right-click menus inside live widgets (the Rosters first)
  Right-click a player in the Rosters for his own menu (his links, Playing / Questionable / Out, Hide) and nothing else on the whiteboard reacts; right-click the widget's title for Small / Full, "Hide under 10 min" and "Show hidden", with copy and paste under them.
- GT-83 — Rosters: hide the players who do not matter
  "Hide" in a player's menu, or "Hide under 10 min" in the widget's "⋯" menu, takes players off that team's rosters on every board; "5 hidden" at the bottom shows them again, each with "Show" to bring him back.
- GT-82 — Rosters: a player's links, and "Stats without…"
  A click on a player's name opens StatMuse builder or Hoop Rotations on him, or a question like "Knicks without Brunson"; "Stats without…" under a team lets you tick up to 3 missing players and pick this or last season.
- GT-81 — Rosters widget
  A "Rosters" button next to Injuries (key O) puts both teams of a game on the page, most minutes first, with who is Out or Questionable; a click on a mark changes it, "Full" shows full names, games and why, and from the game's start on it stays as it was.
- GT-80 — Injuries widget
  An "Injuries" button next to Ladder (key U) puts a small live list on the page: who is out or doubtful in the day's games, from ESPN; a star puts a player on top, and "Watched only" shows just those.
- Stats button: a whole team, and "without" a player
  The Stats button (N) can now show a team's games or a team's players (each one's averages), and any of its tables can count only the games one player missed ("Wizards players without Anthony Davis"); a click opens the game or the player on ESPN.
- Stats: a lost game's score starts with the player's own team
  In a player's table a lost game now reads "Lost 91-116", not "Lost 116-91"; on a table you already have, press ⟳ once.
- GT-79 — Ladder widget
  A "Ladder" button next to Bets (key J) lists your open ladders in bettracker; a click puts one on the page as a small live widget with its goal bar, its rungs and what is next.

### Internal
- Tests: the Slate pop-up tests scroll to the chip they need, and the stretch pop-up test opens the right team's chip (they broke when the newest night changed)
- Saving the backlog, ideas and reports no longer uses up one of Vercel's 100 deployments a day (backlogkit BL-74)
  Checked live: the push with this change made exactly one deployment; this line was then saved in a push of its own, to check that it makes none.
- Tests: the check for test browsers left open works again while a program with an odd sign in its command line is running

## 2026-12-21
- GT-78 — "Your bets" on a game: "Banked win", and rollovers stand out
  In a game's bets list a banked win says "Banked win", and a rollover has a blue ROLLOVER tag and background and starts with the bet that is on this game.
- GT-77 — Bets widget: rows, with LIVE and PRE
  The Bets widget shows a day as one list of even rows, each saying LIVE or PRE, also the ones already on your pages; "Show as: Rows · Cards" in its bar brings the cards back.

### Internal
- Test: the Bets widget's saved picture is lined up with the screen before the two are compared (it sits 1 pixel higher)

## 2026-12-20
- GT-76 — Slate: a game with bets shows a green count on its menu button
  On the whiteboard's Slate and a game board's top bar, a game you have bets on shows its menu button in green with the number of bets before the small arrow ("2⌄"); on a very cold night the number stands before the "❄".

### Internal
- The spare copy of calendarkit (used when its site can't be reached) is v1.170.0, with the new menu button
- Security update of Vite, the tool that builds the app (8.3.4 to 8.4.4)
- Tests: the edges test grabs a Slate's side beside its buttons, and the pop-up tests move the Slate so the chip is on screen (both broke as the real nights changed)

## 2026-12-19
- GT-75 — Saved boards opens on a page to pick a board
  Saved boards opens on "Pick a board": one month of big pictures, one per day, with that night's game boards under each, arrows to change month, "Today" and a search; a click opens the board, and "‹ All boards" comes back to the month with that board marked.
- GT-74 — Saved boards: the top line lies over the board and can be hidden
  A saved board fills the window from the very top, as on the whiteboard; the top line lies over its top row, with that day's game boards in it, and "Hide" leaves only a small "Show" tab so you can see what is written under it.
- GT-73 — Game board: clean-up list
  Inside a game's own board its card has no "Board" button, "‹ Back to whiteboard" goes to that day's page, ‹ › and a click on the game's name go to the night's other game boards, the ☰ button is level with the toolbar, and "+ Add a page" sits by the page arrows.
- GT-72 — Game board: the game is a fixed header
  On a game's own board the game sits in a fixed bar at the top of every page (time, teams, records, odds, bets, notes, the score, and links to both teams' calendars and to both schedules), the page starts under it, and the old card on page 1 is gone.
- The "Board" and "Show score" buttons are no longer missing on a Slate
  A Slate you add when the games are already loaded now has its "Board" button on every NBA card, and its "Show score" buttons when its scores are hidden.
- GT-71 — A game's bets on its Slate card
  On every Slate with NBA games, a game you have bets on shows how many next to its "⋯", and the "⋯" menu starts with "Your bets": one line per bet (what it is, odds, stake, and how it came out), and a click opens that bet in bettracker.
- Links open their tabs in the owner's Chrome again
  Clicking the "@", the ↗, a score, a team or a record on a Slate card opens its page in a new tab, and so do "Saved boards" and "Backups" in the menu, even in a browser that blocks new tabs opened by a page.

### Internal
- The local test run's clean-up no longer stops the test browsers of another session's run that is still going

## 2026-12-18
- GT-69 — The "@" on a Slate card opens both schedules, as in calendarkit
  Clicking the "@" between the two teams on any NBA card opens CalendarKit's "Both schedules" page for that game in a new tab, without picking or moving the Slate.
- Clicks inside a Slate do something again
  Clicking an empty part of a card picks the Slate again, so its day arrows, columns, resize and delete are back, and clicking a chip (record, streak, series, ⋯) opens its pop-up even when the mouse slips a little; holding the mouse still for a moment before dragging a card moves the Slate too.
- GT-70 — No Countdown button on the whiteboard's Slates
  The "⏱ Countdown" button is gone from the top line of every Slate on the whiteboard (NBA, Football, NBA + Football, NBA + My Slate); the day, the kind and "Underdog ↗" stay, with no gap where it was.
- GT-68 — A click inside a Slate no longer flashes the style box
  Clicking a card, a note, a chip, a link or the "⋯" inside a Slate (and the links and ⟳ on the Bets and Stats widgets) no longer picks the widget, so the box with Opacity, Layers and Actions never shows; clicking a Slate's top line still picks it, and dragging from a card still moves it.

### Internal
- calendarkit pin moved to v1.166.0 (45b3c02), which has no Countdown (CK-114)

## 2026-12-17
- GT-67 — Widgets: everything clickable inside a pop-up also works on the whiteboard
  On a Slate on the whiteboard, the pointer can go from a chip like "4in6" or a streak straight into its pop-up, even across other chips on the way, and the pop-up stays open, so its game squares, games, links and buttons open as on the site, without picking or moving the Slate, at every size and zoom.
- GT-66 — Slate notes on the whiteboard: scrolling up and down inside a note works
  With the pointer on a long Slate note (NBA, Football, NBA + Football, NBA + My Slate), the wheel scrolls the note and never moves the whiteboard, also at the note's ends, clicked into or not, at any size and zoom, and dragging the note's scrollbar scrolls it without picking or moving the Slate.
- GT-64 — NBA + Football Slate: the football matches fill the empty spot after the last NBA game
  On the "NBA + Football" Slate the football matches now carry on right after the last NBA game in the same grid, each the size of an NBA card with a small "⚽ Football" mark, with no "Football" line starting a new row, and Columns and "Last row" count all the cards together.
- GT-63 — The Slate on the whiteboard gets CalendarKit's new header and pop-ups
  Every Slate with NBA games now reads like "SLATE · Wed 16-12 · NBA" (also "NBA + Football" and "NBA + My Slate"), the season-series pop-up shows one "Both:" line for a back-to-back meeting, and a click on a chip (record, streak, series, ⋯) keeps its pop-up open until you click elsewhere, press Escape or click the chip again, without picking or moving the Slate.
- GT-52 — Board cards and list titles: colour only the words you selected
  Select a few words while typing in a board's card or list title on the whiteboard, or in a card free on the page, and a small bar over them makes just those words a whiteboard colour (the dark ones and your own too), bold, slanted, underlined, crossed out or highlighted; it stays after a reload, in copies and in the PNG.

### Internal
- Tests for the pop-up clicks: e2e/popupclicks.e2e.ts; popscale.e2e.ts now reaches a streak along its card's row.
- CalendarKit pin moved to v1.158.0 (CK-85 to CK-88 and later).
- BoardKit pin moved to v0.0.121 (BD-10, BD-11).

## 2026-12-16
- GT-62 — The Underdog button works inside the Slate
  "Underdog ↗" in a Slate's top line now opens Underdog NBA's page on X in a new tab, on the NBA Slate, on the combined NBA + Football Slate (which shows it now too) and in a saved board, and a drag that starts on it still moves the Slate.

## 2026-12-15
- GT-61 — Game boards are backed up, listed and can be deleted
  Game boards are now in every backup (the file and the backup folder) and come back with a restore, "Game boards" in the main menu and on the Saved boards page lists them newest day first ("14 Dec · Knicks @ Rockets · 3 pages") with a Delete that asks first, a day's game boards show under that day's saved board, and a link to a game with no board asks before making one.
- GT-60 — A board for every NBA game
  Point at an NBA game on a Slate and a "Board" button shows; it opens a whiteboard just for that game (its own address, a strip on top with "‹ Back to whiteboard", the game and day, and "Not in your backup yet"), page 1 starts with that game's card, you can add as many pages as you want, and a game that has a board shows a small blue mark.
- GT-59 — "Hide scores" also hides the green and red of the stretch pop-up
  When a Slate hides its scores, the busy-stretch pop-up (3in4, 4in6) shows every game square in the plain not-played colour, so no green or red gives a result away; "Show score" on a game brings its square's colour back, and "Show scores" brings them all back.
- GT-58 — Stats card: drop the line that explains MIN, PTS, REB, AST
  The stats card no longer has the "MIN = minutes · PTS = points …" line, so it is a line shorter; point at a column name to see the full word, and "Numbers from ESPN on …" stays.
- GT-57 — NBA + My Slate: the football matches fill the empty spot after the last NBA game
  On the "NBA + My Slate" widget your picked football matches now carry on in the same grid as the NBA games, starting in the free spot next to the last one, each the size of an NBA card with a small "⚽ Football" mark, and Columns and "Last row" count all the cards together.
- GT-53 — Bets widget: stack the cards top to bottom, and show the day's plus / minus
  Select a Bets widget and its bar has "Cards: Row · Column" (Column puts one card per line, same size, kept with the widget, its copies and saved boards), and next to the title the day's result over its settled bets shows in green "+R$ 29,50" or red "−R$ 7,50", one number per kind of money (R$, B$, H$), with "2 pending" when some are not settled yet.

### Internal
- Smaller picture copies are kept per board: opening a game board no longer throws away the main whiteboard's copies (and back).
- CalendarKit pin moved to v1.133.0 (its stretch pop-up colours, CK-78).

## 2026-12-14
- GT-54 — "Which Slate": NBA + my football Slate
  The Slate list (S) and the widget picker have "NBA + My Slate": the day's NBA games on top, then only the football games you starred in FootyKit, with notes on show; a day with no star shows the NBA games and "No football games picked for this day".
- GT-56 — The NBA Cup table counts for the page's day
  An NBA Cup table copied with CalendarKit's "Copy as image" and pasted on the whiteboard now keeps its day, and a page with only that table shows it (a Slate or Bets on the page still wins); a new page made right after a page with a day starts with that day.

### Internal
- CalendarKit pin moved to v1.130.0 (its Cup table day, CK-76).

## 2026-12-13
- GT-55 — Double-clicking a widget never makes a text box
  A double-click on a Slate, Bets, board, card, map, Stats, web page or picture (like a Cup table) no longer drops an empty text box on it; their own double-click (edit a card, a note, a map) still works, and a double-click on empty page space still makes a text box.
- Saved boards: nothing sits on the board
  The ‹ › arrows to the day before and after are now in the top bar beside the day; the calendar opens down the left side and ⚙ down the right side, the board making room for them (✕ or Escape closes them); Add changes' pens get their own row under the bar.
- Saved boards: a Pages list beside the board, in place of the strip along the bottom
  Nothing covers the board any more: it fills everything under the top bar, and "Pages ›" opens the small pictures of your saved boards, newest first, down the left side, where the board makes room for them; a click opens one and the list stays until you close it (the button, its ✕ or Escape).
- Saved boards: the board stays put, as on the whiteboard
  A saved board now opens at 100% with its top-left corner in the corner, like a page on the whiteboard, and the wheel only moves it as far as what is on it: no more scrolling off into empty space.
- GT-51 — The whiteboard keeps 7 pages
  The whiteboard now keeps its newest 7 pages (your saved 30 became 7 once; change it with ⚙ in Saved boards): older ones move to Saved boards one by one, only once their copy is checked, with one line like "21 pages moved to Saved boards", and the menu's "Move to Saved boards" moves the page you are on right away, with Undo.
- GT-50 — "Send to whiteboard": the Saved boards tab stays Saved boards
  "Put back in the whiteboard" is now "Send to whiteboard": the board shows up as the last page of your open whiteboard tab (or the next time the whiteboard opens) while you stay in Saved boards, which says "It's in the whiteboard now" with Undo and "Go to whiteboard"; a board already there says "In the whiteboard".
- GT-49 — A link for each day
  /library/?date=2026-11-14 opens that day in Saved boards and the address follows as you flip, so Back and bookmarks work; a day with no board shows the closest one with a note ("No board on 14 Nov. Showing 13 Nov."), and the whiteboard's own /?date= link now opens Saved boards when that day's page has left the whiteboard.
- GT-48 — Calendar and search to jump to any day
  Click the day at the top of Saved boards and a month calendar opens with the days that have a board lit; click one to go there, and type a team or a word in its search box to keep only the days whose boards have it (page name, day, texts, card and list names, the teams in NBA Slates), with a short list to jump from.
- GT-47 — A strip of days along the bottom
  Small pictures of your boards sit in a row along the bottom of Saved boards, the day under each and the open one outlined; click one to jump there, scroll the row with the wheel or by dragging, and "Hide days" (or ↓, ↑ to bring it back) gives the board the whole screen, remembered.
- GT-46 — Saved boards opens on a board and flips day by day
  Saved boards now opens straight on your newest board, filling the screen, with its day written big on top ("Sat 14 Nov · 1 of 2" when a day has two pages); ← → or the big arrows on the sides flip to the day before or after, and the ⚙ button holds "how many pages the whiteboard keeps" and "Fix days".
- GT-45 — "Fix days": set the day of the old boards in one go
  Saved boards shows a "Fix days" button while some boards only know the day they were saved; it lists them oldest page first with their picture and a guessed day (their Slate or Bets day, else a day typed on the board like "14/11", else a day between the boards around them, those two marked "Not sure"), and "Yes", "Change day" or "Yes to all" sets the day for good.
- GT-44 — A small picture of every saved board
  Each saved board now has a small picture beside its copy in your save folder (made when the page changes, never slowing the save); Saved boards shows it next to the day, makes one for old copies the first time it shows them, and a plain dark tile with the day until then.
- GT-43 — Every board knows its real day
  Each page now shows its day next to the page arrows ("Day: Sat 14 Nov 2026"): the day you set with "Change day", else its Slates' or Bets' day, else the day the page was made, else the day in its name; saved boards keep that day, and a day link (/?date=) finds a page by it even when its name has no day.
### Internal
- e2e: Saved boards' send test uses two tabs; the keep-pages reload waits for tldraw's save (it failed on the old code too)
- Saved boards: the tab icon is part of the page, so flipping asks the site for nothing
- e2e: the bottom-right test allows the page's day beside ‹ N / M › (GT-43); pictures, days and Fix days have their own tests (pageday, thumbs, fixdays)
- e2e: map/link tests match LinkKit's new spelling ("Link to BoardKit…", "Linked to BoardKit", LinkKit LK-2)

## 2026-12-12
- GT-41 — Slate widgets: game marks and styled notes arrive on the whiteboard
  On every Slate on the whiteboard (NBA, Football, NBA + Football, My Slate) the eyes under a note open the marks menu next to them, marks are the game's and show on the sites too, coloured words in notes show and can be styled, and the style bar stays right over the words you select.
- Slate notes on the whiteboard open for typing again
  Since CalendarKit and FootyKit can colour words in notes, a click on a football card's note on the whiteboard did nothing and the style panel no longer stepped aside for a note under it; both work again, and a press on a note's eyes or its marks menu no longer moves the Slate.
- GT-39 — Hover popups grow and shrink with their widget
  A Slate's hover popups (record, streak, season series, game links, football windows) are now drawn as big as the Slate is drawn on the whiteboard, zoom included, down to half their full size, and still fit inside the window next to what you hovered.
- GT-42 — Kit apps are written with a capital K
  The whiteboard now writes your apps as BoardKit, LinkKit, CalendarKit and FootyKit: the Add existing board / map lists, the backup page, My Slate's help and the error messages.
- GT-40 — Colour or style only the part of a text you selected
  While typing in a text box (or a shape's or arrow's label), pick a few words and a small bar shows over them: bold, italic, underline, strikethrough, highlight, a link and "A" for a colour (the whiteboard's colours, the dark ones and your own); only those words change, they stay after a reload, in copies, in saved boards and in the PNG, and each change is one undo (board cards and list titles come with GT-52).
### Internal
- Pin: FootyKit to ebf9575 (v0.129.1, FK-119); the style bar test is no longer marked expected to fail
- Pins: CalendarKit to 34d6b73 (v1.122.0, CK-68), FootyKit to 9bd7931 (v0.129.0, FK-118); the style bar test grows the selection letter by letter, so FootyKit FK-119's bug fails it every run
- Pins: CalendarKit to 4eefb29 (v1.121.0), FootyKit to f824dc6 (v0.128.0); e2e reads Slate notes as editable boxes; e2e/slatemarks.e2e.ts (GT-41's marks and styled notes)
- e2e: the Combined Slate test waits until both Slates' football badges have settled before comparing their cards (FootyKit's short-name badges come late).
- e2e: tests no longer send the whole whiteboard back from the page (it got too big to send once texts gained colours), which had broken the Bets crash test.

## 2026-12-10
- GT-35 — A live stat card on the whiteboard instead of a StatMuse screenshot
  The new Stats button (N) asks for a player, a team (or any team) and how many games, and puts a small table on the page: one row per game (day, home or away, the other team, won or lost, then the numbers) and an Average row, with the day the numbers are from; ⟳ gets them again, the title opens the question on StatMuse and a game's row its box score on ESPN.
- GT-34 — Slate widget: pick 1, 2 or 3 columns
  Click a Slate and its bar has "Columns: 1 · 2 · 3" (NBA, Football, My Slate and NBA + Football, there per sport), and when the last row is not full, "Last row: left · middle · right" says where its cards sit; both stay after a reload and undo brings the old one back.
- GT-32 — Saved boards stay alive: a library to open them, and a way to put them back
  Last step: the whiteboard keeps its newest 30 pages (you can change the number on the Saved boards page), older ones move to Saved boards on their own once their copy there is checked, and a page you keep with "Keep this page in the whiteboard" (menu ☰) never moves.
- "Put back in the whiteboard" on a saved board (fourth step of "Saved boards stay alive")
  An opened saved board has a "Put back in the whiteboard" button: the board comes back as the whiteboard's last page, working and changeable, with your marks, and with its board and pictures even if they were deleted since; a board still in the whiteboard is just shown.
- "Add changes" on a saved board: write and draw on top (third step of "Saved boards stay alive")
  An opened saved board has an "Add changes" button: pen, red marker, arrows and text go on top and are kept with that board after a reload, while everything that was on the board stays exactly as it was; "Done" makes it look-only again.
- GT-38 — Bets widget: change its day, like a Slate
  Click a Bets widget and the Slate's little bar shows above it, ‹ Tue, Dec 8, 2026 ›: the arrows (or ← →) move it to the day before or after, its cards follow, undo brings the old day back, and an empty day keeps the arrows.
- GT-37 — Bets widget: show every bet of the day, hypothetical and bonus too
  The Bets widget now shows all of a day's bets, real, bonus (B$, amber) and hypothetical (H$, violet), and says "No bets" only when the day has none at all.
- GT-36 — Bug: the Bets widget crashes ("This bets widget failed")
  The crash came from a page opened before an update of the whiteboard: now such a page says "The whiteboard was updated. Reload the page" with a button, "Try again" really starts again, and bets the page cannot draw say so with the day instead of crashing.
- "Saved boards": a page to look at every saved page (second step of "Saved boards stay alive")
  In the whiteboard menu, "Saved boards" opens a page listing every saved page, newest day first, with a search; click one and it opens as it was, still working (point at things, open links, a Slate shows its night with today's scores), but nothing on it can be moved or changed.
- Every page saves itself to a library in your save folder (first step of "Saved boards stay alive")
  About 20 seconds after you change a page, a copy of it (live, nothing frozen, with what each board, map, Slate and Bets widget showed) is written to a "gauntlet-library" folder inside your save folder, then read back to check nothing is missing; there is nothing to see on the whiteboard yet.
### Internal
- The live site's build failed after GT-35: its unit test read saved ESPN answers from the e2e folder, which Vercel leaves out; they now sit next to the test, and a check stops any app file from reaching into a folder Vercel leaves out.

## 2026-12-09
- GT-30 — Football Slate: hover without glitches
  On a Football Slate and an NBA + Football Slate, a football card's window (streak, season series, competition, game links) now closes at once when you pan or zoom, only one window is ever open (football or NBA), and every window is drawn above anything laid over the Slate.
- GT-31 — NBA Slate: no empty band round its edges
  The NBA Slate on the whiteboard now ends where its cards end: its box and selection line sit right on the header and the outer cards; Slates already on a board lose the band too, their cards staying where they were.
- GT-33 — "My Slate" on the whiteboard: your picked football matches, notes on show
  The Slate button has a 4th kind, "My Slate (starred football)": only the matches you starred (☆) in footykit for that day, with their notes on show from the start; star or unstar a match in footykit and the card comes or goes, and a day with no star says how to star one.
### Internal
- Boardkit's pinned copy moved to v0.0.118 (BD-3 to BD-8) and calendarkit's to v1.107.1; a press on a card's hidden buttons no longer counts as a press on them (Boardkit now fades them as one group); board and Slate tests follow both apps.
- footykit's pinned Slate copy moved to v0.119.0 (its hover windows can be closed at once and drawn in the whiteboard's layer).
- footykit's pinned Slate copy moved to v0.112.0 (it knows the stars).

## 2026-12-08
- GT-29 — Football Slate: notes, exactly like the NBA Slate's
  Pick a Football Slate or an NBA + Football Slate and click "Show notes" on its little bar: every football card gets a note box (PRE / LIVE / POST with ⇄, 3 lines high with its own scrollbar); click it to type, click away to save, and the note is the same one footykit shows for that match.
- GT-19 — Things stick to a card
  Drop a text, a shape, a picture or a drawing on a card (the card lights up blue) and it is stuck to it: it goes wherever the card goes, gets bigger or smaller with its board, and is deleted with the card; drag it off the card and it is let go.
- GT-25 — Combined Slate layout: one block per sport, no box inside a box
  On the NBA + Football Slate the NBA games are together on top and the football matches together under them, each under a thin heading ("NBA · 7", "Football · 8"); an NBA card fills its box with one line round it, and the football cards are drawn a little smaller (91%) so both blocks are the same width.
- GT-24 — The NBA + Football Slate does everything the single Slates do
  Last step, the game's "⋯" button: every NBA card on the NBA Slate and on the NBA + Football Slate has calendarkit's small "⋯" button; point at it and a little window opens with links to player props, each team's injuries and the official injury report, and on a very cold game the button is a "❄" and the window says how cold it feels.
- "Hide scores" on every Slate on the whiteboard (fourth step of "The NBA + Football Slate does everything the single Slates do")
  Pick an NBA, Football or NBA + Football Slate and click "Hide scores" on its little bar: every score goes, and so do the record, the streak and the grey name that would tell who won; each game that has a score gets a "Show score" button for that game only, and "Show scores" brings them all back.
- NBA cards take notes on the NBA + Football Slate (third step of "The NBA + Football Slate does everything the single Slates do")
  Pick an NBA + Football Slate and click "Show notes" on its little bar: every NBA card gets the same note box as on the NBA Slate (PRE / LIVE / POST with ⇄, the same note everywhere), at its full size, and the football cards make room; a new Slate starts with notes hidden.
- Football cards hover and click on the Football Slate and the NBA + Football Slate (second step of "The NBA + Football Slate does everything the single Slates do")
  Point at a football card's streak (W3), its meeting chip (2/3) or its competition icon and the same little window opens as in footykit; a click on a team name or logo opens that club's calendar and ↗ opens the match's search, each in a new tab, and a drag from a card still moves the Slate.
- GT-28 — The Bets widget stays live
  Settle or edit a bet in bettracker and the cards on the whiteboard show it when you come back to the tab, open the widget's page, or click the small ⟳ next to its title; after "Log in to bettracker", coming back shows the cards.
- GT-27 — Bets widget: a day's bets from bettracker as cards on the whiteboard
  A new "Bets" button next to Slate (key G) puts a day's bets on the page as bettracker's own cards, sized and moved like a Slate: the day in the page's name, or today; it says "No bets on 07/12", "Log in to bettracker" or shows the last cards marked as old when bettracker does not answer.
- GT-26 — gauntlet-home.vercel.app/bets opens bettracker
  bettracker now opens at gauntlet-home.vercel.app/bets, like /calendar and /football; you log in there once and stay logged in, and the whiteboard and the backup page are as before.
### Internal
- Pin calendarkit v1.102.0 (600b40d): the fallback copy can draw the "⋯" game button
- Tests never reach the weather service (Open-Meteo): each test that needs an answer gives its own

## 2026-12-07
- NBA cards hover and click on the NBA + Football Slate (first step of "The NBA + Football Slate does everything the single Slates do")
  On the combined Slate, point at an NBA card's record, tired-team chip, streak or season series and the same little window opens as on the NBA Slate; a click on ↗, a final score or a team name opens its page in a new tab.
- GT-23 — A link opens the page of a given day
  Open gauntlet with a day in the address (gauntlet-home.vercel.app/?date=2026-11-24, for example from bettracker) and it jumps to the whiteboard page whose name has that day in it ("24/11/2026", "24/11/26", "2026-11-24" or "24/11", with any other words around it); with no such page, a small note says "No board for 24/11/2026" and goes away.
- GT-6 — Cards go anywhere
  Cards on the whiteboard are things of their own: one click picks a card, a drag moves it to another list or out onto the page, and it is copied and deleted like anything else. This last step checked the speed of a page with many boards and cards: nothing got slower, so nothing changes on screen.
### Internal
- test: a new speed check for a page of 6 boards and 360 cards (pan, zoom, a board dragged, a card dragged, the pointer swept over the cards, a selection box)

## 2026-12-06
- Cards are copied and deleted on the whiteboard (third step of "Cards go anywhere")
  Pick a card and press Ctrl+D: a copy lands right under it. Copy and paste, or a drag with Alt held, copy too. Delete sends a list's card to its board's trash; Ctrl+Z brings it back. A double-click types in a card that is loose on the page.
- GT-22 — Past-season games in the Slate widget's season-series popup are clickable
  In the NBA Slate on the whiteboard, point at a card's season-series chip, press ◀ for an earlier season, and click a game: NBA.com's games of that day open in a new tab; the widget stays where it is, not selected.
- GT-16 — Countdown button in the Slate widgets
  Every Slate on the whiteboard (NBA, Football, NBA + Football) has a "⏱ Countdown" button in its top line: a click opens halftime-timer in a new tab, counting down to the day's first game (the next one once it has started); with no game left it is greyed out and says so.
- The Slate button asks which Slate
  Press S (or click the button): a small list asks "Which Slate?" (1 NBA, 2 Football, 3 NBA + Football); type the number, or Enter for the one you used last. Each kind arrives at the size you last gave one of it, so a Football Slate shrunk once stays small.
- GT-21 — Combined Slate widget (football plus NBA)
  The "Add widget" list has an NBA + Football Slate: the day's football matches and NBA games together in start-time order under "SLATE · 18-11 · NBA + Football", a small ⚽ or 🏀 on each card; an NBA game after midnight belongs to the night before.
- GT-14 — Football Slate widget
  The "Add widget" list has a Football Slate (today, yesterday, tomorrow): the day's football matches as footykit's own cards under "SLATE · 18-11 · Football", with live scores; a match that starts before 05:00 São Paulo time is on the day before.
### Internal
- Pin calendarkit v1.101.0 (d39ac0b): the fallback copy can draw one game card on its own, for the Combined Slate
- Pin footykit v0.99.0 (395e96c): the fallback copy for the Football Slate when footykit's live kit can't load
- test: the local e2e run also starts footykit's build (port 4190, under /football/)

## 2026-11-24
### Internal
- test: `npm run e2e` runs locally (scripts/local-e2e.mjs); the live site only through the new `npm run e2e:live`; Playwright has no default site and refuses a deployed one without it
- docs: new "Blocked" rule in CLAUDE.md: a Blocked line that only waits for other items unblocks itself at the next build; a question needs a "?" and still waits for the owner; GT-16 and GT-21 Blocked lines rewritten in that form

## 2026-11-21
- Cards leave their list (second step of "Cards go anywhere")
  Drag a card off its board and let go on the empty page: it leaves its list (and /boardkit, and a linked map) and stays on the page; drag it onto any list and it is that list's card again; one Ctrl+Z either way.
- Cards are picked with one click and dragged between lists (first step of "Cards go anywhere")
  Click a card on a board to pick it (no double-click first), drag it to another place, list or board (a blue line shows where it lands), and double-click it to type; each move is one Ctrl+Z.
- GT-17 — Main menu button matches the toolbar
  The ☰ button at the top left is now a floating box like the toolbar: same height, corners, background and shadow, on the same line, the same distance from the top edge.
### Internal
- Pin Boardkit v0.0.110 (a1e5f6b): it takes a card off a board, puts one back and draws one card on its own, for the whiteboard
- test: the Slate popup check (GT-13) points at its chip again until the right popup shows (it failed now and then on a busy live run: the cards were still settling when it measured)
- Pin Boardkit v0.0.109 (80d0e18): it moves cards for the whiteboard
- Phase 4 (cards go anywhere) cut to four steps; arrows on cards, things stuck to cards and arrows on map boxes are separate Held items; old phases 5-6 moved to IDEAS.md; GAUNTLET-PLAN.md moved to docs/ (history)
- Phase 4 (cards go anywhere) moved to Ready (owner's "go" and answer); its step plan is docs/GT-6-PLAN.md, no code yet
- Pin calendarkit v1.92.1 (7d6ca62): the fallback copy is the version /calendar serves again (was v1.78.1)
- test: 5 Slate / archive checks follow calendarkit v1.79-v1.92 (the ⇄ switch always on a widget's cards, the header line counted as a box of the Slate, cards told apart from Cup squares)

## 2026-11-18
- GT-15 — Browser tab title follows the page
  The tab title says which whiteboard page you are on ("Gauntlet · Page 2"), and changes as you switch, add or rename pages.
- GT-13 — Slate popup on the whiteboard same as calendarkit's
  A back-to-back or 3-in-4 popup on a whiteboard Slate shows each game day's opponent (logo, "vs NYK" / "@ DET", a link to the game), as /calendar does.
- GT-12 — Hide the style menu while editing a widget under it
  The style panel (Opacity / Layers / Actions) hides while a board, map, web embed or Slate note under it is being edited, and comes back when the editing ends.
- GT-11 — Slate notes box: fixed 3 lines, scroll inside
  Every note box on a Slate, on the whiteboard and in /calendar, is 3 lines tall, empty or not, so all cards are the same height; a longer note scrolls inside its box (the wheel scrolls an open note, not the whiteboard); copied pictures still show each note whole.
### Internal
- Pin calendarkit v1.78.1 (e5b8800): its Slate kit exports the day strips' matchups (stripGamesOf)
- test: the Slate request count answers the odds itself (a failed ESPN answer made calendarkit wait a minute, so the count followed ESPN)
- Pin calendarkit v1.78.0 (b70f90c): the 3-line note box
- test: the widget-vs-copy pixel check lays calendarkit's copy out with the widget's 3-line note boxes; the hover popup check draws its rectangle under the hovered card

## 2026-11-17
- GT-10 — Save a board as a frozen archive file, load it back and edit
  Main menu → "Save board to file" keeps the current page with its widgets' data as they are; "Open board file…" adds it as a new page whose boards, maps and Slates show that saved data (badge "Frozen d/m"), are edited there only, and "Go live" shows today's data again (Ctrl+Z undoes it).
- GT-5 — Slate step 5: live scores and changes reach the widget
  A Slate shows a game's final score within minutes of the end; a newer schedule, and any new calendarkit Slate design, reach an open whiteboard without a reload (checked every 5 minutes and when you come back to the tab).
- GT-3 — Today's date in one click
  The stamps tray (Y) starts with a "Today" item showing the date (e.g. 5/11, São Paulo time); a click drops it where the pointer was, a drag drops it where you let go, as normal text you can edit, that never changes by itself.
- GT-2 — Resizing a text box scales its font
  Dragging a text box's corner makes the text bigger or smaller with the box (the style panel shows the new size, e.g. "Font size · 36.5 px"); a side handle still changes only the width and re-wraps; one undo puts the old size back.
- GT-1 — One broken widget never breaks the page
  A board, map, Slate or web embed that fails shows a small "This … widget failed" box with Try again, and can still be selected, moved and deleted; the rest of the whiteboard keeps working.
- GT-4 — Slate step 4: notes on the whiteboard
  Click a note on a Slate to type in it (Enter adds a line, ⇄ switches PRE/LIVE/POST); clicking away saves it; it is the game's note, the same in /calendar and in backups.
- GT-9 — Slate hover popups close as soon as the cursor leaves (calendarkit CK-6 on the whiteboard)
  On the whiteboard a Slate popup closes within 100 ms of leaving, only one is ever open across Slates, and a pan, zoom or press elsewhere closes it at once.
### Internal
- REPORTS.md: the end-of-batch reports (new rule, CLAUDE.md), starting with GT-1, 2, 3, 5, 10
- test: the archive Slate test and the odds-request count no longer assume a night the snapshot lists as upcoming has no ESPN finals (on the live site it may)
- test: the archive hover check points at the record where it is now (a just-drawn widget may still be settling its size)
- Pin calendarkit v1.77.0 (abedce8): calendarDataFromRaw for archived Slates
- test: text-scaling e2e measures the text after its font has loaded (it was measured in the narrower fallback font, then dragged from a stale edge)
- Pin calendarkit v1.76.0 (d8e9c79): the Slate kit and same-night finals; the pinned copy is now the fallback
- ALL_BUILT.md, its script and daily workflow moved to backlogkit (BL-2 there), which now also writes ALL_BACKLOG.md
- Pin calendarkit v1.75.0 (448cd3c): notes open for typing in its copy layout (SlateCopy editNotes)
- test: copies and paste-at-cursor e2e wait for Ctrl+C / Ctrl+X to land in the clipboard before pasting (a quick paste took an earlier test's clipboard)

## 2026-11-16
- GT-8 — Slate tight grid (calendarkit CK-7 on the whiteboard)
  The Slate widget's cards touch, split by one 1 px line with square corners, with notes shown or hidden (calendarkit v1.74.0).
- GT-7 — Slate looks like the calendarkit copy: 2 columns, notes shown or hidden
  A Slate is always 2 columns like the copy-paste, starts with notes shown, and a "Hide notes" button in its date bar switches to calendarkit's info-only cards (saved per Slate, one undo; notes are never changed).
### Internal
- test: the Slate odds-request check picks a night not over (an over night's odds are asked once; the data now has finals)
- test: edges e2e places its Slate at a whole height (the text under it sat on tldraw's 16 px side-handle limit at 50%, by float rounding)
- test: the Slate copy comparisons block odds in both browsers (live odds arrived in one side only)

## 2026-11-14
- Serve footykit at /football (rewrites to footykit.vercel.app, like /calendar); the local dev proxy and its tests know it
- A board or map widget copied on the whiteboard shows its own new board or map (speed session Part 6)
- Hovering a board's card or a map's box on the whiteboard works as in its app (speed session Part 5)
- Pin calendarkit v1.65.1 (0a6cb17): the Slate's cards take calendarkit's copy width
- Page export draws boards, maps and Slates as the screen does (speed session Part 9)

## 2026-11-13
- slatehover e2e: the popup's close after a zoom is seen by the page itself (the browser's re-hover raced the poll on the live site)
- Slate step 3 (speed session Part 4): hovering a Slate shows calendarkit's own popups as in /calendar, without selecting, above every item at reading size; ↗, score and team li…
- HANDOFF: within 100 lines; Part 3 done
- Nothing arrives too big: pictures, Slate, boards and maps placed new land inside the window at 100%; a new Slate starts a third of the window wide (speed session Part 3)
- Speed session: the owner's Parts 9-11 (board export, text scaling, date stamp) word for word
- HANDOFF: map-making round done; Linkkit v0.0.117 pinned
- npm run dev:local starts again: its Vite mode is "local-apps" (Vite refuses "local", which clashes with .env.local files)
- Linkkit's +, Enter chain, border arrows and list paste in a map being edited: a top box's toolbar is no longer cut off; pin Linkkit v0.0.117 (3e802ab) for the paste
- A new map goes straight to typing: Enter on its name opens it with the first box's name open; a double-click on an empty map adds the box in that one gesture
- Pin Linkkit v0.0.116 (7b6653b): its map-making round; e2e follow its renamed + New entries

## 2026-11-12
- Images on the page: no picture as data: text in a record, smaller copies for pictures shown small (speed session Part 2)
- HANDOFF: within 100 lines
- Saving that scales: pictures as their own files, the save read in a worker (speed session Part 1)
- Speed session Part 0: perf test for 19 pages of screenshots (measures only)

## 2026-11-05
- HISTORY: Edges round results (local, live, numbers)
- GIF / video / sound check, report only (Edges round item 9)
- Two-way sync tests for every widget type, both open and one open (Edges round item 8)
- Case switcher: Aa / AA / aa for texts and labels, a display style; the typed text is kept (Edges round item 7)
- Stamps tray v0: own stickers from the selection or a pasted/dropped picture, placed by click or drag, same on every page, in backups (Edges round item 6)
- Style panel: collapse to an edge tab, left/right switch, both remembered; never over the toolbar or bottom controls (Edges round item 5)
- Add any widget in 2-3 actions; single-list widgets; paste a board, list or map copied in its app; paste at the cursor (Edges round items 3-4)
- Page edges and packed pages; one clear save (Edges round items 1-2)
- Slate widget on calendarkit v1.40.1 (7c606c6): tight cards, odds (one request per night per page), series chip; notes format unchanged
- Edges round: the owner's request word for word in docs/ROUND-EDGES.md

## 2026-10-31
- HISTORY: Slate widget step 2 results (local, live, perf, bundle)
- Toolbar e2e: Slate on the bar; everything pinned now fits from ~670 px windows
- Slate widget step 2: calendarkit's Slate as a static whiteboard widget
- dev-proxy: an app server cutting a reply after its headers no longer kills the proxy
- Serve calendarkit at /calendar (rewrite to calendarkit-brown.vercel.app/calendar/)

## 2026-10-23
- HANDOFF: keep the phase 2.5 hand-test item; shorter embed-mode note
- HANDOFF: links step 2 live results
- Links on everything: every whiteboard item, board, list, card and map box holds a link, set from the right-click menu or Ctrl+K, opened only from its icon (new tab, noopener); h…
- Leftover check counts hidden windows of a finished run's test browsers; a run still going (its launching node alive) is ignored

## 2026-10-22
- HANDOFF: toolbar step 4 live results
- DECISIONS, HANDOFF: toolbar rework step 4
- Markup (K, replaces the laser): red marks that stay until cleared, never saved, gone on leaving the page or a reload; while it's on, Arrow and Line draw red markup (straightened…
- unfurl: startsWith for the link-local prefix (lint)
- Web embeds: a pasted address (or ⋮ Web embed, key I) becomes a preview card (title, picture, from this site's own /api/unfurl); the live site loads only after "Load site"; sit…
- Group and Ungroup at the top of the right-click menu (tldraw had them only in its Edit submenu)
- Lines and arrows drawn within 5° of horizontal or vertical come out exactly straight (Shift keeps tldraw's 15° steps)
- Leftover-windows check counts only windows on screen: a running headless test browser's hidden window made it fail when run during an e2e run
- HANDOFF: selection fix live results
- A reload brings back the selection you had, not an older one (the flaky Delete: a stale selection made the click open the shape's text); big-map zoom speed judged on the median …
- HANDOFF: ghost fix + full bar live results; unsaved.e2e.ts:142 flaked again live
- Toolbar: the dragged icon follows the pointer (drawn on the body, out of the toolbar's transform); the bar never overflows (a pin with no room is refused with a message; on a na…
- HANDOFF: toolbar step 3 live results
- Toolbar rework step 3: drag tools between the bar and the ⋮ menu (pin, unpin, reorder; menu stays open mid-drag); Select stays on the bar; layout kept in localStorage; "Reset …
- HANDOFF: font + licences live results
- Toolbar: Excalidraw's UI font (Assistant Regular) self-hosted; THIRD_PARTY_LICENSES with Excalidraw MIT, Tabler MIT and Assistant SIL OFL; e2e checks the text is drawn in Assistant
- HANDOFF: toolbar step 2 live results
- Toolbar rework step 2: Excalidraw's exact look and size (values from its source, file by file in toolbar.css), its icons, key hints and tooltips; keys B board, M map, I web embe…
- Live runs without a bypass secret (none exists: gauntlet-home has no Deployment Protection): no header, no error; 2 browsers at once on a deployed site; a 403 stops the run inst…
- Live tests through Vercel's automation bypass (header only to the deployed site; secret in env or git-ignored .env.e2e); slow deploy check (scripts/wait-deploy.mjs); tldraw's In…
- Toolbar rework step 1: our own bar (Select, Rectangle, Arrow, Line | Board, Map, ⋮), never overflowing; ⋮ menu holds Insert image, Web embed, Lasso selection, Markup (greyed…
- HANDOFF: map fixes live results
- DECISIONS, HISTORY, HANDOFF: hand test passed, item 8 dropped to IDEAS, map fixes, hover speed, clickaway hang
- clickaway e2e: on the whiteboard, wait for map editing to end after a click away (a race left a click waiting 5 minutes on an inert map)
- Hover speed: the canvas shows the cursor itself and the items' layer doesn't inherit it (a cursor change re-styled every element of every item, 8 ms with 400); control lookup on…
- Map fixes from the owner's hand test: editing a map dims the rest as one layer (a filled box still hides what's under it); the label says what adds a box under the map's rules; …
- HANDOFF: move cursor live results
- Move cursor over items, as in Excalidraw: select tool at rest shows move over any unlocked item's body (selected or not), resize edges/handles win, text editing/hand/drawing too…
- Item 4 closed: Alt+Tab tiles gone after removing the Edge Run entries (owner)
- DECISIONS: backup path
- HANDOFF: backup path
- DECISIONS, HANDOFF: Edge auto-launch Run entries removed (owner), backup kept
- HANDOFF: hand-test round results
- Pin Linkkit v0.0.111 (c333d3d); map draws over its name; HANDOFF, HISTORY for the hand-test round
- Linked boards visible: pickers mark linked boards (+ map) and maps (+ board); Add map view on a board widget (one click) links a new map; Unlink map in the board's ⋯ menu, one…
- leftovers test: plain path in the sample command line
- leftovers: lint fixes
- Map editing on the whole page: double-click anywhere adds a box to the edited map (nearest free spot), widget grows any way with boxes kept in place (Linkkit's shift), others di…

## 2026-10-21
- Live runs wait until /boardkit and /linkkit work before testing (e2e/global-setup.ts) and keep a screenshot of failures; scripts/boardkit-load.mjs measures /boardkit's load; DEC…
- leftovers.mjs: also list test-browser windows titled Linkkit/Boardkit/Gauntlet and stale Playwright profile folders (--kill removes them); DECISIONS: what the Alt+Tab tiles are
- Resize from the edge without selecting first: resize cursor over an unselected item's sides and corners, one press-and-drag selects and resizes (src/whiteboard/hoverResize.ts, e…
- Toolbar no bigger than Excalidraw's (measured 542 x 44): 13 tools + more at 37 px = 520 x 44; lasso and highlighter only in the more menu, keys unchanged; tool lock beside the r…
- Imported Excalidraw colours follow Excalidraw's dark mode: its exact invert(93%) hue-rotate(180deg) in dark mode (src/style/colors.ts excalidrawDark), stored colours in light mo…
- HANDOFF: results of the Excalidraw parity runs
- HANDOFF, HISTORY: Excalidraw parity items 0-3
- Crop in the style panel's Actions row for one selected picture, starting tldraw's own crop mode (the floating button stays); e2e/crop.e2e.ts
- Excalidraw paste and import that keep everything: our own converter (src/import/excalidraw/) for pasted Excalidraw content, dropped .excalidraw files and the main menu's Import …
- Style panel: dark fixed colours (black, dark grey, dark red, brown, olive, dark green, dark blue, dark purple) and a custom colour picker with the last 5 custom colours, in Stro…
- Tests and scripts leave no window open: explicit headless (HEADED=1 or --headed to show), drag-feel headless by default and always closes its browser, local-e2e stops everything…
- Typing at once after a one-click + keeps every character; a map's + label works on the whiteboard; Linkkit v0.0.110 (no scroll inside a map widget); e2e for every inline field k…
- Hand-test fixes: a click away saves typed text everywhere (Boardkit v0.0.104, Linkkit v0.0.109 pinned); one click on a board's hover controls; text alignment idea in IDEAS
- Phase 3 done: HANDOFF, HISTORY
- Enter in a new map's name field no longer starts editing the map (its key-up reached the whiteboard); e2e: empty new maps leave Linkkit with their widget; page-list rename waits…
- Phase 3 steps 6-7: real data (every map as a widget, linked boards as Map and Both: no stored byte changes), a 150-box map within the big board's speed limits; docs
- Phase 3 steps 4-5: one undo across whiteboard, card and map edits (e2e); failed map saves show the banner (e2e). Fixed: a double-click that starts editing a map now renames the …
- Phase 3 steps 1-3: Linkkit maps as whiteboard widgets (src/maps/), Map picker with + New map, List | Map | Both on a board with a linked map; Linkkit v0.0.108 and Boardkit v0.0.…
- Phase 3 start: PHASE-3.md, owner's decisions; the Ctrl+D + close-tab test is back (duplicate through the editor)
- Pin Boardkit v0.0.102 (new list opens its card field)
- New list + Enter opens its card field (Boardkit v0.0.102, synced); e2e on the whiteboard and /boardkit; HANDOFF flaky note
- Pin Boardkit v0.0.101 (board widget look)
- Board widget look after the owner's hand test: card + row inside the list, ghost column for a new list, header count at the right; a slim + press opens at its own point
- Skip the flaky Ctrl+D-then-close unsaved test (testing rule; no app cause found, 4/4 alone on old and new code)
- Delete the old canvas's saved data (gauntlet:canvas, gauntlet:scroll) on opening the whiteboard (owner's OK)
- HANDOFF.md: phase 2.5 results (local, live, CI)
- Pin Boardkit v0.0.100 (4061861); fullpage no-jump checks compare floats to 6 decimals; HANDOFF and HISTORY for phase 2.5
- Phase 2.5 group E: CI runs lint, unit tests and build on every push (e2e stays local)
- Phase 2.5 groups C and D: board widget polish, save-failed banner, one undo for the page, empty new boards leave Boardkit

## 2026-10-20
- Phase 2.5 item 14: the whiteboard is the home page; /whiteboard redirects to /; old iframe canvas deleted
- Phase 2.5 item 13: pages: only ‹ N / M › bottom right beside the watermark, N / M opens the page list, no Present, ←/→ keys
- Phase 2.5 items 7-12: tldraw pinned to 5.5.2, 0x0 window test, honest chunk limit, Backups in a new tab, 10% zoom steps, no Laser/Note/Frame
- Phase 2.5 group A: HANDOFF under 100 lines (rest in docs/HISTORY.md), missing DECISIONS, phase rules, test-run rules
- HANDOFF.md: live e2e result for the backup folder
- Backups: each automatic backup also written to a folder picked on /backup/; favicon
- HANDOFF.md: live e2e result for placing existing boards in the view
- Whiteboard: an existing board picked in the Board menu goes in the middle of the view
- HANDOFF.md: live e2e result for New board
- Whiteboard: + New board makes a Boardkit board in the middle of the view, name typed in place
- HANDOFF.md: Linkkit full-run failures were test races; perf limit 108 ms; results
- perf e2e: zoom p95 limit 6.5 refreshes (108 ms), off the 6-refresh boundary
- HANDOFF.md: live e2e result for the unsaved-drawings journal
- Keep drawings made just before a reload or tab close; perf zoom p95 limit 100 ms
- HANDOFF.md: perf 0/25 failures, save waits replace sleeps, gone-page test

## 2026-10-19
- HANDOFF.md: flaky fullpage:314 was a lost page change on reload; fixed
- Whiteboard reopens on the page you were on, even right after a page change
- HANDOFF.md: renamed board shows everywhere; opening from Linkkit's menu writes nothing
- Canvas names a linked Linkkit map after its board; real-data test opens maps from the menu
- HANDOFF.md: Linkkit v0.0.106 (explicit zoom sticks), stale-name readers listed
- HANDOFF.md: Linkkit fit to view on open is live (v0.0.105)
- HANDOFF.md: Linkkit v0.0.104 (Tips toggle, header test), fit-to-view and stale-name reports
- HANDOFF.md: Linkkit header overlap fixed (v0.0.103), live e2e 16/16
- HANDOFF.md: Linkkit read-only opening is live; e2e results
- Real-data test: opening each Linkkit map changes no stored byte
- HANDOFF.md: phase 2 is live; 67 e2e pass against the live site
- Phase 2 goes live: Boardkit boards on the whiteboard, Excalidraw-style pages
- HANDOFF.md: phase 2 ready to go live, waiting for the owner's OK; real-data findings; next round
- Pin Boardkit 1a9f283 (whiteboard branch, v0.0.97, main merged in)
- Call things placed on the board widgets, not stones, in comments and docs
- Boards on the whiteboard have no panel behind their lists
- Smaller windows work like Excalidraw, and page edges are a wall while dragging
- HANDOFF.md: fullscreen-page experiment, preview link and results
- Whiteboard page fills the window: no bars, page resizes with it
- HANDOFF.md: automatic backups are live on main
- HANDOFF.md: automatic backups live, 28 e2e pass against the live site
- HANDOFF.md: Boardkit fix live, crash answer, speed check alone, backup ships from backup-live
- HANDOFF.md: automatic backups on backup-live, the owner's storage and quota questions answered
- Automatic backups on the backup page, within a storage budget, with a warning
- Speed check runs alone, with limits in whole screen refreshes
- HANDOFF.md: parity and backup done on phase-2, preview limits, live Boardkit bug, waiting for the owner's re-test
- Vercel installs with npm ci, so a new Boardkit pin is really used
- Pin Boardkit 1e3a413: a dragged card crosses lists at most once per pointer position
- Backups of the Boardkit, Linkkit and home-page data, with a Backups page
- Phase 2 parity: Boardkit's menus, panels and drags work on the whiteboard board
- Phase 2 parity (in progress): whiteboard boards run Boardkit's own code
- HANDOFF.md: backup page live, waiting for the owner to save their backup
- Backup page: e2e round trips (empty browser, over changed data, wrong file); docs and owner's steps
- Backup page at /backup/: one file with all of this site's browser storage, and restore
- PROJECT.md, HANDOFF.md: owner's go-live conditions, home page stays, previews open without login
- Owner's decisions: go-live needs hand test + restorable backup; home page stays; previews open without login
- HANDOFF.md: phase 2 done on phase-2, waiting for the owner's hand test
- Boards show Boardkit's card looks: number formats and emphasis, highlights, check circles, keep/maybe/cut
- Board button is a toolbar tool (shares the row and overflow menu); toolbar shows as many tools as fit

## 2026-10-18
- HANDOFF.md: two re-test decisions live; phase 2 resumes on phase-2
- Whole page at 100% with dark bars (no scrolling); one Ctrl+Z undoes a shape after Escape; Ctrl+Y redoes
- HANDOFF.md: phase 1 fixes live, owner re-tests; how phase 2 picks them up
- Item 10: drag smoothness measured (no difference from Excalidraw); scripts/drag-feel.mjs
- Phase 1 fixes 1-9: page fills the window (100%), Excalidraw layout and style panel, smaller fonts, background and text colours, Clear page, drag outline
- HANDOFF.md on the fixes branch: key, branches, owner's 1-10 fix list
- tldraw evaluation key (expires 2026-11-01) set in Vercel; license e2e; docs on swapping it
- HANDOFF.md: rest of the owner's phase 1 fix list (items 7-10)
- HANDOFF.md: owner's phase 1 fix list (do before phase 2); full e2e passed
- HANDOFF.md: all work lives on branch phase-2; main stays phase 1 (live)
- tldraw evaluation key (expires 2026-11-01) set in Vercel; license e2e; docs on swapping it
- Phase 2 (paused): Boardkit boards as live whiteboard objects, not yet pushed
- boards: read and edit Boardkit's own board record (rename, add, move, trash, undo)
- Phase 2 started: board object shares Boardkit's record (owner's choice)
- HANDOFF.md: hobby license applied for, waiting on tldraw's email
- HANDOFF.md: phase 1 done and live; GAUNTLET-PLAN.md marked superseded
- Whiteboard e2e (9 tests); fix Excalidraw number keys and Escape mid-lasso
- Whiteboard at /whiteboard (phase 1): tldraw, lasso, fixed sheet, page arrows, present
- PROJECT.md: the owner's whiteboard plan (replaces the old file); add HANDOFF.md
- GAUNTLET-PLAN.md, PROJECT.md: phase 4 done (the canvas), notes for phase 5
- Canvas v0 on the home page (gauntlet phase 4)
- GAUNTLET-PLAN.md, PROJECT.md: phase 3 done, local e2e route, notes for phase 4
- Add a local copy of the site for e2e before a push
- GAUNTLET-PLAN.md: all tests, e2e included, pass before pushing to main; how to run e2e before a push
- Add GAUNTLET-PLAN.md: approved canvas plan, decisions and phase status
- PROJECT.md: canvas plan from phase 0 (serving, storage, field mapping, proposal)

## 2026-10-09
- Add CLAUDE.md and AGENTS.md with the testing policy

## 2026-10-06
- Forward /linkkit to Linkkit and link it from the home page
- Create Gauntlet: home page and Boardkit forwarding
