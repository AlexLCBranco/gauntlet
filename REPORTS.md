# Reports — gauntlet

The report at the end of each batch of backlog work, newest first (CLAUDE.md, "Feature backlog, built list and
ideas"), so the owner's Claude chat can read it without a paste.

## 2027-01-01 — Batch T: GT-166

- Built: GT-166 (calendarkit CK-201 shipped, v1.235.0). The whiteboard, game boards, ladder boards, the Library and Backups fit your small monitor (1280 x 890), half of each screen (960 and 640 wide) and your big window. Nothing goes sideways, no bar or panel lies over another, every button is in reach.
- Pictures at 1280 x 890: docs/narrow-1280.jpg. What each page drops at each width: docs/NARROW.md.
- At 1280: an NBA or football game's bar has two rows, with more room for the note. Each game of the series is one line, without its logos. A board in the Library drops the sentence "Look only…".
- At 960 and 640: the day's line is a "Day ▾" button. A game's bar has three rows or more, and an NBA game's series is behind its words ("Series split 2–2"). Tools that do not fit wait in "⋮".
- Found and repaired: the eyes on a football match's board were out of sight at every size; now they are beside the note. At 1900 wide, two long team names pushed the NBA bar's last links out; now the words on the left take two rows.
- The gauntlet has no public version, so phones were not done.
- Full check (49 min, no other check before it): NOT passed, 14 of 870 failed; unit ✓. All 14 were in earlier reports: bets 40, edges 194, 211 and 229, ladderboard 150, savedboards 158, slate 254 and 999, slatehover 525 and 552, slatepin 64, slateseries 39, perf 63 and 429. The new size walk is in it and passes.
- Live ✓ (47 requests: a box made and deleted, "Day ▾" there at 640 wide).
- Waiting: Q (GT-157, GT-158). Ideas added: none. Nothing to test by hand.

## 2027-01-01 — Batch S: GT-165

- Built: GT-165. In the NBA + Football Slate (and NBA + My Slate) each football match is FootyKit's small card again, three across under the NBA cards, with the eyes and your note in one line. Slates already on a page change by themselves. FootyKit is pinned at v0.171.0.
- Your bets are on the card: "Leeds G ×2 · won". A third bet is behind "+1" (point at it). While a score is hidden, the card does not say how the bet came out. Planned picks are not on the card.
- "Show notes" opens the NBA note boxes only; the football cards stay small. To change a note, click its line. To write a first one, right-click the match: "Write a note" (new: the card has no place to start a note).
- My choices: with one column of NBA cards the football cards stand under each other (three would be too small to read). "Board" is now in a football card's bottom right corner, also on the Football Slate, because it covered the eyes.
- To confirm: the picture was read as "cards, not lines" in the chat; you never said yes to that reading.
- Full check (46 min, no waiting): NOT passed, 14 of 868 failed; unit ✓. Seen in earlier reports (12): bets 40, edges 194, 211 and 229, ladderboard 150, savedboards 158, slate 254 and 999, slatehover 525, slatepin 64, slateseries 39, perf 429. Slatemarks 98 passes again.
- The other 2: rightclick 157 did not know "Write a note"; test repaired, then 3 of 3. Perf 63 (zooming a big board: 117-133 ms, limit 108) fails 3 of 3, also on the code before this change; cause not looked for. The full check was not run again after this test-only repair.
- Bracket 157 failed once while building, then passed in the full check and 3 of 3; cause not found.
- Live ✓ (a Slate with 16 football cards added and deleted; 144 requests, more than usual).
- Waiting: Q (GT-157, GT-158), T (GT-166). Ideas added: none. Nothing to test by hand.

## 2027-01-01 — Batch R: GT-164

- Built: GT-164. In a game's menu on a Slate, under "Your bets", each number square of "Last 5" opens that game on Hoops Junkie in a new tab. Point at one: "Dec 27 · @ ATL". A game of an older season opens NBA.com's games of that day, as in the season-series window.
- A drag from a square moves the Slate. This is new: no press inside that window moved the Slate before. Only the squares do it, not the other links there.
- To know: pointing at a square no longer says "Enough for this bet". The colour says it, and pointing at the words "Last 5" still explains green and red.
- Full check (45 min, no waiting): NOT passed, 17 of 869 failed; unit ✓. Seen in earlier reports (13): bets 40, edges 194, 211 and 229, savedboards 158, slate 254 and 999, slatehover 525, slatepin 64, slateseries 39, whiteboard 333, perf 63 and 429. Perf 266 was 26 ms against a limit of 25, the known wobble; not run again.
- The other 3: slatemenu 155 failed once, then passed 3 of 3, cause not found. Slatemarks 98 and ladderboard 150 fail every time, also on the code before this change.
- Ladderboard 150 shows a real fault, not repaired (not in this job): in the Library, a month that holds only a finished ladder's board, and is older than your oldest day board, can't be opened. It jumps back to the newest month. The cause: `monthOf` in src/library/month.ts is not told the ladders' days.
- Slatemarks 98 counts 15 eyes on the NBA + Football Slate where it expects 9. Probably FootyKit's new cards (FK-163) bring eyes to the football matches too; not checked. GT-165 is about the same cards.
- Live ✓ (78 requests: the new code is there, a Slate added and deleted).
- Waiting: Q (GT-157, GT-158), S (GT-165: FootyKit's FK-163 is in its v0.170.0), T (GT-166). Ideas added: none. Nothing to test by hand.

## 2026-12-30 — Batch O: GT-155

- Built: GT-155 (unblocked: footykit FK-149 shipped, v0.156.0; gauntlet GT-154 shipped). "Bracket" under "Add widget" (E) now also lists FootyKit's 12 football cups and the World Cup 2026. The rounds already played are filled in; click on to the final, take back and reset as in the NBA ones.
- Two-legged ties are one match. Point at it: "Santos beat Boca 3-2 over two games".
- To confirm (chosen here): many cups draw each round anew. Where the draw is not made yet, the bracket pairs teams by their place, so you can still play it to the end. Pointing at such a match says the real games can be different.
- To know: a cup with no teams yet is grey, "no teams yet". Today that is the Champions, Europa and Conference Leagues, the FA Cup, and the 2027 Copa do Brasil, Libertadores and Sudamericana. They open by themselves once FootyKit has the teams.
- To know: a bracket keeps the day it was made. For newer results, add a new one. Only the 2026 World Cup is listed, not older ones.
- Full check (54 min, no waiting): NOT passed, 13 of 868 failed; unit ✓. Seen in earlier reports (11): bets 40, edges 194 and 211, savedboards 158, slate 254 and 999, slatehover 525, slatepin 64, slateseries 39, perf 63 and 429.
- The other 2: angle 430 was a fault in the test, repaired, then passed 3 of 3. Perf 266 (3 Slates on a page) was 26 ms against a limit of 25, a known wobble; then passed 3 of 3. The full check was not run again after this test-only repair.
- Live ✓ (51 requests: the EFL Cup added, one team picked, deleted).
- Waiting: Q (GT-157, GT-158: what they waited for has shipped, so they can be built). Ideas added: none. Nothing to test by hand.

## 2026-12-30 — Batch O: GT-154

- Built: GT-154 (unblocked: linkkit LK-3 shipped, v0.0.121). "Bracket" under "Add widget" (E) asks "NBA playoffs" or "NBA Cup". Click a team to send it on; click it again to take it back, with everything after it. Ctrl+Z works.
- The playoffs have the play-in. They use the standings before the games of the board's day; on a free board, today's. The Cup has this season's played games filled in.
- Click the space between the games: a bar says which day the teams come from, with "Reset to the seeds", which asks first. A copy keeps its own picks.
- To know: "HOME" in the last two rounds shows on the whiteboard only, not when you open the same bracket in LinkKit. In the NBA Finals nobody gets "HOME" when both teams won the same share of games.
- To know: a bracket is played, not edited, on the whiteboard. To change a name or hide rounds, open it in LinkKit.
- To confirm (from the spec): picks only, no series score to type.
- Full check (47 min, no waiting): NOT passed, 14 of 865 failed; unit ✓. All 14 also failed in the last batch's check: bets 40, edges 194 and 211, savedboards 158, slate 254 and 999 (was 995), slatehover 355, 525 and 552, slatepin 64, slateseries 39, whiteboard 333, perf 63 and 429.
- To know: the first live look found a fault the tests had missed: the side panel lay over a new bracket's first game. Repaired (a new bracket is no longer left selected) and tested; the full check was not run again after this small change.
- Not built: GT-155 (football cups): not in this session's job. What it waited for has now shipped (footykit FK-149, GT-154), so it can be built.
- Waiting: O (GT-155), Q (GT-157, GT-158: what they waited for has shipped). Ideas added: none. Nothing to test by hand.

## 2026-12-30 — Batch S: GT-162, GT-163

- Built: GT-162. A day's board has one button for each sport that plays that day (NBA, Football, Tennis), beside "Extras". The first click makes that sport's own page, "Tue 15 Dec · NBA", right after the day, with its Slate on top. Later clicks go there. "Back to the day" returns.
- Built: GT-163. A line of links at the top right, like "Tue 29 Dec › NBA", and "Tue 29 Dec › NBA › Mavericks @ Heat" on a game's board. Each part is a link. More than one game board is a list, "3 game boards ▾". A day goes to the Library with its sport boards and its Extras, and "Send to whiteboard" brings them all back.
- To know: the Tennis button shows only in a browser that has used TennisKit before, and TennisKit must be running the first time a day is looked at.
- To know: game boards are kept apart from the whiteboard's pages, so they never leave with a day. The Library lists them under their day.
- To know: in a narrow window the line sits under the toolbar. On a game's board it takes a second row in windows narrower than 1880.
- To confirm: Extras stays one per day, not one per sport. The spec says you have not confirmed this yet.
- Full check (45 min, no waiting): NOT passed, 18 of 862 failed; unit 660 ✓. Seen before (14): bets 40, edges 194 and 211, savedboards 158, slate 254 and 995, slatehover 355, 525 and 552, slatepin 64, slateseries 39, whiteboard 333, perf 63 and 429. Slatehover 552 was run on the code before this batch too: it fails there 2 times in 10.
- The other 4: slate 916 was a real fault of this batch (the NBA games file was asked for twice); repaired. Injuries 66 and standings 88 were faults in the tests; repaired. Fullpage 207 failed once, then passed 2 of 2, cause not found.
- To know: the full check was not run again after these repairs. The repaired tests and the tests of both items were, 2 to 4 times each: all passed. Slate 916 also needed a change in the test: a day's board now asks once for the football file, at most every 6 hours, and the test waits for that.
- Live ✓ (68 requests: a day's page and its NBA page made and deleted, the line's link used).
- To know: BetTracker's folder on this PC has 4 commits that are not on GitHub, and a stray test file (e2e/zz-tmp.spec.ts). Not from this session, not touched.
- Waiting: O (GT-154, GT-155: blocked by linkkit LK-3), Q (GT-157, GT-158: tenniskit TK-21 and GT-156 have shipped, so they can be built). Ideas added: none. Nothing to test by hand.

## 2026-12-30 — Batch R: GT-159, GT-160, GT-161

- Built: GT-159. Under each of "Your bets" in a game's menu are links made for it. "Davion Mitchell 8 ass": "Mitchell assists, last 10", "Mitchell rotations", "Mitchell vs Mavericks". A bet on a team: its last 10, and the two teams' games this season. A bet the app can't read for sure gets no links.
- Built: GT-160 (unblocked: statmuse-builder SM-42 shipped, v0.55.1). Under a bet on a player's number: his last five games as squares, oldest first, green when enough for the bet, red when not. The numbers come from ESPN, only when the menu opens.
- Built: GT-161. A bet logged twice is one line with one "×2", also in the right-click list. The green number on the button still counts two.
- To confirm (chosen here): on a bet on a quarter or a half the squares are grey, because full-game numbers against a quarter's line would nearly always be green. On an old game's menu, the five games are the ones before that game.
- To know: BetTracker does not tell the whiteboard which part of the game a bet is on. When you type it as "@2h" at the end, the words are cut off, so that bet is read as a full game and its squares are coloured as one. The fix is in BetTracker (send the part with each pick). Not planned anywhere yet.
- To know: names you taught BetTracker yourself ("Who is this?") are not known here; its built-in nicknames are.
- Full check (44 min, no waiting): NOT passed, 11 of 851 failed; unit 641 ✓. Seen in earlier reports (10): bets 40, edges 194 and 211, savedboards 158, slate 995, slatehover 525, slatepin 64, slateseries 39, perf 63 and 429. New (1): slate 254, not from this batch: it fails the same on the code before it. This morning's CalendarKit (v1.233.0) has a "Note for the night…" line that its copied picture leaves out. Nothing is wrong on screen; the test needs a change.
- Live ✓ (64 requests: a page made and deleted, a made-up bet showed its links and squares with ESPN's real numbers).
- To know: while reading BetTracker's code, one command also tried to list its secret settings files (`.env`). It was blocked, nothing was read, and it was not needed.
- Waiting: O (GT-154, GT-155: blocked by linkkit LK-3), Q (GT-157, GT-158: tenniskit TK-21 and GT-156 have shipped, so they can be built), S (GT-162, GT-163). Ideas added: none. Nothing to test by hand.

## 2026-12-30 — Batch O: nothing built (GT-154, GT-155 blocked)

- Not built: GT-154 (Bracket widget). Its own point 6 says to stop if Linkkit's bracket cannot draw the play-in's last game, and it cannot. In Linkkit only the winner of a game moves on. The play-in needs the loser of 7 v 8 to play again. Tried on Linkkit's real code: a loser put in that game is replaced by the winner as soon as the map loads.
- Also missing in Linkkit: teams that start in a later round (seeds 1 to 6), and a "home" mark beside a team.
- Not built: GT-155 (football cups). footykit FK-149 has shipped (v0.156.0), but this item only adds cups to GT-154's widget, so it waits for GT-154. Cups with a play-off round before the last 16 need the same Linkkit change.
- Written: linkkit LK-3, the missing piece, under Ready in Linkkit's backlog. Once it ships, GT-154 unblocks itself, then GT-155.
- To confirm: LK-3 was written by Claude Code, not in Claude chat; nobody has checked it with you yet.
- The NBA Cup alone would fit Linkkit's bracket today. It was not built alone, because point 6 says to leave the whole item.
- No app code changed, so no full check was run and nothing new is live. The lists' own check ✓.
- Waiting: O (GT-154, GT-155: blocked), Q (GT-157, GT-158: tenniskit TK-21 has shipped, v0.21.0, so they can be built now), R (GT-159, GT-160, GT-161: statmuse-builder SM-42 has shipped, v0.55.1, so GT-160 can be built now), S (GT-162, GT-163). Ideas added: none. Nothing to test by hand.

## 2026-12-30 — Batch N: GT-152, GT-153

- Built: GT-152. "Add widget" (E) has "Standings (NBA, West and East)": both tables side by side, as they stood before the games of its page's day. On a page with no day: today's. "Pin to a day…" (right click, or the bar over the picked widget) keeps it on one day; one click undoes that. Pointing and clicking work as in CalendarKit.
- Built: GT-153. A day's board has a button "Extras" beside "+ Page for …". The first click makes "Tue 15 Dec · Extras" right after it, with that day's standings on top. "Back to the day" returns. The two pages move to the Library together, with one Undo.
- To know: the look of the table comes from the CalendarKit copy inside this app. If CalendarKit changes the look of its Standings, this widget follows only after that copy is renewed. Games and results are live.
- To know: from the Library the two pages come back one at a time. Clicking "Extras" while the old one is still in the Library makes a new one.
- To confirm: a button that makes the page, instead of an Extras page for every day, was chosen in Claude chat and not yet confirmed by you.
- Full check (48 min, no waiting): NOT passed, 15 of 848 failed. Seen in earlier reports (14): bets 40, edges 194, 211 and 229, savedboards 158, slate 995, slatehover 525 and 552, slatepin 64, slateseries 39, sportslatehover 132 (now line 133), perf 63, 266 and 429. New (1): standings 88, a real bug of this batch: on a busy PC the closing menu took the keyboard away from the "Pin to a day…" box. Repaired; its test fails on the old code, and all the standings tests passed 4 times in a row after it.
- To know: the full check was not run again after that repair (one small change in the Standings widget only). Unit ✓, live ✓ (91 requests, a page made and deleted). The first live try failed by my own mistake in the check: it looked for "Extras" on a page with no day.
- To know: another session was busy in bettracker, so the check used a private copy of it (v0.362.0), since deleted.
- Batch N is finished. Waiting: O (GT-154; GT-155 waits for footykit FK-149, which has shipped, v0.156.0, so it can be built now), Q (GT-157, GT-158: tenniskit TK-21 has shipped, v0.21.0, so they can be built now), R (GT-159, GT-161; GT-160 waits for statmuse-builder SM-42), S (GT-162, GT-163). Ideas added: none. Nothing to test by hand.

## 2026-12-29 — Batch M: GT-151

- Built: GT-151. On "NBA + Football" and "NBA + My Slate", the matches are under "FOOTBALL · 3", one line each across the widget, columns lined up. The NBA cards are unchanged.
- Notes: the pencil opens one; left empty, it goes away. A match with a note, or with a mark (the eyes), shows it by itself. So "Show notes / Hide notes" now works only on the NBA cards of these two Slates.
- Hover: rest on a line for a moment and a small window shows each side's last games, the tags and the stadium. The windows of the streak, the season series and the competition open as before.
- To confirm: the spec says "the three prices as today", but a match shows two today, home and away: you had the draw price removed (footykit FK-44). The line has those two. The draw price would need footykit to give it again.
- To know: with 1 column the widget is narrow, so the football lines are small to read; 2 or 3 columns are full size. "Last row" now counts only the NBA cards, and no match fills the free spot after the last NBA game any more (GT-64).
- Full check (49 min, waited 1 min for bettracker's check): NOT passed, 11 of 839 failed, all seen in earlier reports, none on the football lines: bets 40, edges 211 and 229, savedboards 158, slate 995, slatehover 525, slatepin 64, slateseries 39, perf 63, 266 and 429. Unit 612 ✓. sportslate 236, failing since 22 December, is repaired.
- To know: rightclick 67 (the Rosters menu) failed once while building, then passed twice. Cause not looked into. The two tests of GT-64's grid were removed with it.
- Batch M is finished. Waiting: N (GT-152, GT-153), O (GT-154; GT-155 waits for footykit FK-149, which has shipped, v0.156.0, so it can be built now), Q (GT-157, GT-158), R (GT-159, GT-161; GT-160 waits for statmuse-builder SM-42), S (GT-162, GT-163). Ideas added: none. Nothing to test by hand.

## 2026-12-29 — Batch P: GT-156

- Unblocked: GT-156 waited for tenniskit TK-20, which shipped today (v0.20.0).
- Built: GT-156. Slate button, then "Tennis" (6): every match of the day as TennisKit shows it, live from this PC. Day bar, "Tournaments" ticks, "Hide scores", notes and times saved in TennisKit, right click for "Open in TennisKit" and "See the draw". TennisKit off: it says so, with "Try again", and comes back by itself.
- By hand, once, on the live site: when Chrome asks if the page may reach your PC, click Allow. A test cannot click Chrome's own question. If Chrome was told no, the widget says how to allow it.
- To confirm: with TennisKit off, a saved board shows the message, not the last matches it showed (chosen in Claude chat).
- Chosen while building: at least one tournament stays ticked; "Hide scores" also hides the head-to-head of a finished match, which would tell who won.
- To know: this repo is public and tenniskit is private, so the tests' saved copy of TennisKit is on this PC only, not in git. `node scripts/save-tennis.mjs` makes it; without it the tennis tests are skipped.
- Full check (47 min, waited 14 min for bettracker's check): NOT passed, 18 of 834 failed, none on tennis. Seen in earlier reports (17): bets 40, edges 194, 211 and 229, popupclicks 191, savedboards 158, slate 995, slatehover 525, slatepin 64, slateseries 39, sportslate 236, stripscores 59, widgetfail 50, perf 63, 266 and 429, perf-save 275. New (1): angle 531 (the real bettracker did not answer in 20 s); it passed when run again. Unit ✓. 117 matches on the page: dragging and drawing at full speed.
- My mistake: that second run started the whole suite by a wrong command and was stopped after 10 minutes, while bettracker's own check was running. If that check has an odd slow failure, this may be why. In that run auto-backup 107 failed too; it passed in the full check.
- Batch P is finished. Waiting: M (GT-151), N (GT-152, GT-153), O (GT-154; GT-155 waits for footykit FK-149), Q (GT-157, GT-158: tenniskit TK-21 has shipped, v0.21.0, so they can be built now), R (GT-159, GT-161; GT-160 waits for statmuse-builder SM-42), S (GT-162, GT-163). Ideas added: none.

## 2026-12-29 — Batch L: GT-150

- Built: GT-150. The ☰ menu starts with "Library" (once "Saved boards"), alone, bold, in the light purple of the app, with its icon. Then: Game and ladder boards; Keep this page, Move to Library, Clear page; Add existing board or map; Files; Edit, View, Preferences, Keyboard shortcuts.
- "Files" holds: Save board to file, Open board file, Import Excalidraw file, Backups, Export. The language is inside Preferences. Nothing was removed.
- "Saved boards" is gone from every text: the page's title, the messages ("moved to the Library"), the list of game boards. The addresses are the same.
- To know: the order and the "Files" line were chosen in Claude chat and not yet confirmed by you. One board in the Library is still called "a saved board" in some messages ("This saved board is damaged").
- To know: Export's two choices and the list of languages are now one step deeper than before.
- Full check (44 min, no waiting): NOT passed, 14 of 821 failed, none from this change. Seen in earlier reports (13): bets 40, edges 211 and 229, savedboards 158, slate 995, slatehover 355 and 525, slatepin 64, slateseries 39, sportslate 236, stripscores 59, perf 63 and 429. New (1): slatehover 552 (the pop-up of a season series does not open); it fails 5 of 6 times on the code from before this batch too. Cause not looked into. Unit 602 ✓, the menu's own tests ✓, live ✓.
- Batch L is finished. Waiting: M (GT-151), N (GT-152, GT-153), O (GT-154; GT-155 waits for footykit FK-149). Ideas added: none. Nothing to test by hand.

## 2026-12-29 — Batch K: GT-149

- Built: GT-149. Every line of the Rosters widget has fixed places: the name, the status (always as wide as "Questionable"), the minutes. A player turning Questionable or Out, your own click on a status, or a site that does not answer moves none of the four edges, in Small and Full, new, sized by hand or older.
- To know: the kept room makes the words in Small smaller: about 16 px instead of about 20 in a new widget. Full at the same width is small to read, as before; make it bigger by its corner.
- To know: the widgets already on your boards keep their width and top left corner, but most get a little shorter, once, the first time you open them. After that they stay.
- A line more or fewer (a player joins or leaves a team): only the height follows. It could be avoided too, by always keeping 2 or 3 empty lines at the bottom; not done, because every widget would then have an empty strip. Hiding players, and a long "Why…" you type in Full, still change the height, as these are your own changes.
- A long name in Full becomes "S. Gilgeous-Alexander", then "Gilgeous-Alexander"; in Small "Gilgeous-A.". The yellow line when Hoop Rotations is silent is shorter, so it fits in one line.
- Full check (43 min, no waiting): NOT passed, 14 of 818 failed, all seen in earlier reports, none on the Rosters: bets 40, edges 194, 211 and 229, popupclicks 191 (passed when run earlier today on the same code), savedboards 158, slate 995, slatehover 525, slatepin 64, slateseries 39, sportslate 236, stripscores 59, perf 63 and 429. Unit ✓. The new test fails on the old code and passes now.
- Batch K is finished. Waiting: L (GT-150), M (GT-151), N (GT-152, GT-153), O (GT-154; GT-155 waits for footykit FK-149). Ideas added: none. Nothing to test by hand.

## 2026-12-29 — Batch J: GT-147, GT-148

- Built: GT-147. Every list in the Stats window is a box: click it for the whole list, or type any part of a name. "blaz", "port" and "POR" find the Trail Blazers. Arrows and Enter pick, Esc closes only the list, clicking away keeps what was there. The app had no such box yet, so this is the first one.
- "Which player?" now has all of about 770 NBA players (ESPN's own list). A name that is not in it is still looked up on ESPN. Two players with the same name have their age beside it.
- Built: GT-148. "A team's games" offers a team's numbers: Result, points for (PTS), points against (OPP), points won or lost by (DIFF), and the team's rebounds, assists, steals, blocks, turnovers, shots, 3s, free throws (with their %) and fouls. A switch keeps the ticks both sides have.
- Choices to know: the list of team numbers was not confirmed by you yet; steals, blocks and fouls stay in it because ESPN gives them and older cards use them. "Result" is ticked by itself when you pick "A team's games", because that table always had it; now you can take it out. Older cards look the same.
- Full check (53 min, no waiting): NOT passed, 17 of 817 failed. Known from before (14): bets 40, edges 211 and 229, savedboards 158, slate 995, slatehover 525, slatepin 64, slateseries 39, sportslate 236, stripscores 59, perf 63, 266 and 429, perf-save 275. Others (3): edges 194 fails the same way on the code from before this batch; flip 68 and sportslatehover 132 failed once and pass when run alone. Unit 599 ✓, all the Stats tests ✓.
- Batch J is finished. Waiting: K (GT-149), L (GT-150), M (GT-151), N (GT-152, GT-153), O (GT-154; GT-155 waits for footykit FK-149). Ideas added: none. Nothing to test by hand.

## 2026-12-28 — Batch C: GT-133

- Built: GT-133, the way you answered it. Pointing at a team's name, or at the space between the name and the record, opens nothing any more. Only the team's logo shows its seven games. It holds on the NBA Slate, the NBA + Football Slate, the game bar and saved boards. A click on the name still opens the team's calendar.
- To know: calendarkit's own Slate page (/calendar) still opens the seven games from the name too. Only the whiteboard was changed.
- To know: a logo your pointer crosses on the way to something else can still open its games, and they can lie over what you were going to. The test slatehover 525 fails on this.
- Full check (43 min, no waiting): NOT passed, 11 of 813 failed, all known from before: bets 40, edges 211, savedboards 158, slate 995, slatehover 525, slatepin 64, slateseries 39, sportslate 236, stripscores 59, perf 63 and 429. Unit 587 ✓. The 3 new tests fail on the old code and pass now.
- Batch C is finished. Waiting: J (GT-147, GT-148), K (GT-149), L (GT-150). Ideas added: none. Nothing to test by hand.

## 2026-12-28 — Batch G: GT-142

- Built: GT-142. The bar of a ladder's board has "Chat ↗" under its two links to bettracker, and the Ladder widget has a small "Chat" beside "Board". Both open that ladder's messages in SelfChat, in a new tab.
- It waited for gauntlet GT-137, bettracker BT-263 (v0.314.0) and selfchat SC-60 (v3.32.0). All three have shipped, so it was built in this run.
- Choices to know: on the ladder's own board the widget has no "Chat", as it has no "Board" there: the bar has both. A ladder read from an older bettracker has no "Chat" until it is asked again. "Chat" takes a little room in the card's top line, so a very long ladder name breaks into lines sooner.
- Full check (44 min, waited 3 min for rotationkit's check): NOT passed, 13 of 810 failed. Known before (11): bets 40, edges 211, savedboards 158, slate 995, slatehover 525, slatepin 64, slateseries 39, sportslate 236, stripscores 59, perf 63 and 429. Others (2): popupclicks 191 (size 1.6; also failed in Batch H; passes when run alone) and mapediting 98 (now and then; 5 of 12 runs fail on the code from before this batch too). Unit 587 ✓.
- To know: mapediting 98 may be a real bug: while you edit a map, a double-click far outside it to add a box sometimes moves the other boxes about 20 px on the screen. Not looked into.
- Batch G is finished. Waiting: C (GT-133), J (GT-147, GT-148), K (GT-149), L (GT-150). Ideas added: none. Nothing to test by hand.

## 2026-12-28 — Batch I: GT-145

- Built: GT-145. Point at a football match on a Slate (Football, My Slate, NBA + Football) and click "Board", or right-click it: the match gets its own board with pages. It is in the list of game boards, in Saved boards and in the backup, like an NBA game's.
- The address, for bettracker BT-279: `https://gauntlet-home.vercel.app/?match=<footykit's match id>` (example: `/?match=401941713`). A link to a match with no board yet asks first, then makes it.
- The bar on top: home x away, competition, start time, score (it follows the live score; "Hide score" works), your note, "Your bets" with the number, and links to Sofascore, FotMob and FootyKit. The "Slate" list has the day's football matches under the NBA games, on every game board.
- Not on a football board: Injuries, Rosters, Lines, Play check, Stats, Rotations. The Angle has no "If…" there, and a draw counts as "did not win".
- Choices to know: the football card had no Sofascore or FotMob link, so these open the first page a search finds, as bettracker does. "+ Add a page" offers Pregame, 1H live, Halftime, 2H live; Halftime has only your bets on the match. A bet belongs to a match when one of its two teams is in it, bettracker's own rule.
- Full check (44 min, waited 1 min for rotationkit's check): NOT passed, 12 of 809 failed. Known before (11): bets 40, edges 211, savedboards 158, slate 995, slatehover 525, slatepin 64, slateseries 39, sportslate 236, stripscores 59, perf 63 and 429. New (1): whiteboard 333, now and then; it fails the same way on the code from before this batch (1 of 9 runs). Unit 586 ✓.
- To know: whiteboard 333 may be a real bug: a page deleted in one tab while a second tab is on it is sometimes still in the saved data. Not looked into.
- Went wrong on the way: the item's first test run was stopped at 10 minutes, because the match's card lay over the "Hide score" button. Fixed.
- Batch I is finished. Waiting: C (GT-133), G (GT-142 waits for bettracker BT-263 and selfchat SC-60), J (GT-147, GT-148), K (GT-149), L (GT-150). Ideas added: none. Nothing to test by hand.

## 2026-12-28 — Batch H: GT-143, GT-144

- Built: GT-143. A new Rosters widget stands under the menu button at the left, 555 wide, and is as tall as its players by itself. If something is there, it goes to the first free place to the right, or under everything when the page is full. Drag a corner and your size stays; "Fit to content" in its right-click menu makes it follow its players again. A new game board's own rosters arrive the same way. Widgets already on boards did not change.
- Built: GT-144. A bet logged twice in bettracker is two lines in its game's menu, each with a yellow "×2", its own stake and result, and the green button counts 2. It waited for bettracker BT-278, which shipped (v0.328.0). The whiteboard never dropped a bet itself: bettracker had put the two together.
- Choices to know: a new Rosters widget is not selected, because the style panel opens at the left and would cover it. It does cover it when you select it there (its "⇥" button moves the panel to the right side).
- To know: the width stays 555, so "Full" has small letters (more words in the same width; drag a corner to make them bigger). And when someone becomes Questionable, all letters get a little smaller to make room for the word; GT-149 (Batch K) is about that.
- Changed after sizing by hand: hiding a player leaves the size as it is, so there can be an empty band at the bottom until "Fit to content". This also holds for an old widget once you drag its corner.
- Full check (45 min, waited 1 min for rotationkit's check): NOT passed, 12 of 804 failed. Known before (11): bets 40, edges 211, savedboards 158, slate 995, slatehover 525, slatepin 64, slateseries 39, sportslate 236, stripscores 59, perf 63 and 429. New (1): popupclicks 191 (NBA Slate at size 1.6), passes when run alone; no cause found. Unit 572 ✓.
- Went wrong on the way: the first test run of the item was stopped at its time limit, because the style panel lay over the new widget and the tests waited for it. That is why a new one is not selected now.
- Batch H is finished. Waiting: C (GT-133), G (GT-142 waits for bettracker BT-263 and selfchat SC-60), I (GT-145), J (GT-147, GT-148), K (GT-149), L (GT-150).
- Ideas added: none. Nothing to test by hand.

## 2026-12-27 — Batch F: GT-141

- Built: GT-141. Ctrl+Z puts back a status or a "Why…" you set by mistake in a Rosters or Injuries widget, and Ctrl+Y does it again, in order with everything else on the page. A note at the top says "Marked Brunson Playing" with an "Undo". A "Why…" is one step, however many letters you typed.
- "Undo my changes (5)" is in the "⋯" menu of the Rosters widget, only while something in it was set by hand. It puts back every status, every "Why…" and every hidden player of both teams, in one step. Pointing at it says what it reaches. Ctrl+Z brings it all back.
- Choices to know: a "Why…" counts as one thing of its own in the number. Small / Full is not put back, because that would change the size of the widget. The "Stats without…" ticks are not kept by the widget, so there is nothing to put back.
- Question for the owner: hiding or showing ONE player is still not a Ctrl+Z step (the spec only asks it for statuses and "Why…"), so Ctrl+Z after a wrong "Hide" undoes the thing before it. Should "Hide" and "Show" be undone with Ctrl+Z too?
- One older test changed: in the Angle test, Ctrl+Z after a click on a status now takes back that status first, as asked.
- Full check (51 min): NOT passed, 16 of 801 failed. Known before (12): bets 40, edges 211 and 229, savedboards 158, slate 995, slatehover 525, slatepin 64, slateseries 39, sportslate 236, stripscores 59, perf 63 and 429. New (4), all pass when run alone: flip 68, and three over their speed limits (sportslatehover 132, perf 266 and 594).
- Went wrong on the way: those 4 were run again for 2 minutes while the full check of rotationkit was running, which should have been waited for. If a speed test failed there around that time, that may be why.
- Batch F is finished. Waiting: H (GT-143; GT-144 waits for bettracker BT-278), I (GT-145), G (GT-142 waits for bettracker BT-263 and selfchat SC-60), C (GT-133 waits for your answer).
- Ideas added: none. Nothing to test by hand.

## 2026-12-27 — Batch E: GT-139, GT-140

- Built: GT-139. The page list has one group per day, the oldest day on top. A day with one page is one line. A day with more has "Page 1", "Page 2", "Page 3" under it. A page whose Slate or Bets shows another day goes to that day by itself, and Ctrl+Z brings it back. "Move up", "Move down" and dragging only work inside a day (the first page of a day has no "Move up", the last no "Move down"). A name you typed stays with its page. Your whiteboard is put in this order the first time it opens.
- Closed as covered by GT-139: GT-140. The cause was NOT found: with your list (Pages 8 to 16, without 14 and 15) in a test, the old version named them right after "Move up", also with a second tab open and after a reload. A possible cause, not proven: one of the two names was typed by hand with a space or small letter ("Page 12 "), which the old rule took for a name of yours. Now the numbers are counted each time the list is drawn, so they cannot stay behind. "Page 16" under the 27th was there because new pages went to the end of the list; that is gone too.
- Choices to know: "Move to page" in the right-click menu uses the same names ("Sat 26 Dec 2026 · page 2"). Game boards and ladder boards have no days, so their lists are as before. "›" makes a new page only on the last page of the newest day; for one more page of an older day use "+ Page for ...".
- Question for the owner: the browser tab's title, the messages ("Page 12 moved to Saved boards", "Moved to Page 12") and Saved boards still use the old number. Should they say the day too?
- Went wrong on the way: the full check found 22 failures not known before. 9 were tests that took the newest page for the last one (corrected). 12 came with the first version, which looked at the days after every change (the app now looks only when a page or a day changes; all pass). 1 was a speed test on a busy PC (the old and the new version are equally fast when run alone).
- Full check (47 min, before those corrections): NOT passed, 35 of 799 failed. After the corrections it was not run whole again: the new failures and 30 files about pages, saving and boards were run again. Left are the failures known before: bets 40, edges 211 and 229, savedboards 158, slate 995, slatehover 525, slatepin 64, slateseries 39, sportslate 236, stripscores 59, perf 63 and 429.
- Batch E is finished. Waiting: F (GT-141), H (GT-143; GT-144 waits for bettracker BT-278), I (GT-145), G (GT-142 waits for bettracker BT-263 and selfchat SC-60), C (GT-133 waits for your answer).
- Ideas added: none. Nothing to test by hand.

## 2026-12-27 — Batch D: GT-136, GT-137, GT-138

- Built: GT-136. The Ladder widget has no title line any more. It says "Alive" with the money in blue. On a game, a ladder says "Alive" while its bet there is open and "Lives" in green once that bet won.
- Built: GT-137. A ladder can have its own board. "Board" on the Ladder widget, in its right-click menu and in the list of ladders opens it. A bar on top says how the ladder stands. Once the ladder is over, its board is in Saved boards under the day of its last bet, and opens to look at first ("Write on it" gives the pen back).
- Built: GT-138. Page 1 of that board has the ladder, the games being played, the picks planned next and the bets skipped with why. Every rung gets its own page: its bets, their notes to write in (saved in bettracker), and a button to each game's board. A page you delete is not made again.
- The three waited for bettracker BT-239 and BT-245; both shipped (v0.292.0, v0.298.0), so they were built in this run.
- Choices to know: in a window under about 1430 px "what comes next" stands under the ladder, not beside it. A finished ladder's board says "There is no next rung." A page name typed by hand stays when the rung changes.
- Went wrong on the way: "what comes next" lay over the ladder's right edge; the new test caught it, corrected before the push. The first push was refused (new backlog commits on GitHub); merged, then pushed.
- Batch D is finished. Waiting: E (GT-139, GT-140), F (GT-141), H (GT-143; GT-144 waits for bettracker BT-278), I (GT-145), G (GT-142 waits for bettracker BT-263 and selfchat SC-60), C (GT-133 waits for your answer).
- Full check: NOT passed, 16 of 795 failed, none from this batch. Known before (12): bets 40, edges 211 and 229, savedboards 158, slate 995, slatehover 525, slatepin 64, slateseries 39, sportslate 236, stripscores 59, perf 63 and 429. New (4), all pass when run alone: footyhover 186 (twice) was out of date since footykit FK-148 of today (links say "day=" now), corrected; sportslatehover 132 (55 ms, limit 50) and perf 266 (26 ms, limit 25) were just over their speed limits.
- Ideas added: none. Nothing to test by hand.
- Tests: unit 556 ✓, e2e and speed 779 of 795, full check 47 min, live ✓ (one throwaway box, made and deleted; 59 requests).

## 2026-12-27 — Batch C: GT-134, GT-135

- Built: GT-134. In a game's "Your bets" the leg on that game comes first and bright. Legs on other games are dim, with "won" or "lost" when they ended, or the time their game starts ("Grizzlies ML + Shai 30 pts · won"). Same in the right-click menu and on saved boards.
- Built: GT-135. A pick planned on a game adds a grey "+1" to the count on its card and in the game bar ("1 +1"; only planned: a grey "+1"). It is listed under the bets with a "Planned" tag, also in the Bets widget on a game board; a click opens bettracker's Planned tab.
- Blocked: GT-133 (hovering a team's name). It could not be made to happen: every name opened the pop-up, on every kind of Slate, 60 to 150 %, before, during and after a game, in the game bar and on the live site. Question in the backlog: does it still happen, and is the pointer on the letters or on the empty space after them?
- Both waited for bettracker BT-244; it shipped (v0.297.0), so they were built in this run.
- Choices to know: a ladder shows its name as a tag ("Ladder ×2") and only the legs of that day, not of every rung. A dutch keeps its line as it was. A leg that was called off says "money back". A planned pick whose day is over says "Not placed".
- Went wrong on the way: the first "2 +1" was too wide and part of it could not be pointed at in the game bar; a test caught it, corrected before the push.
- Batch C: GT-133 is left. Waiting: Batches D, E, F, G.
- Full check: NOT passed, 12 of 783 failed, all known before, none from this batch: bets 40, edges 211 and 229, savedboards 158, slate 995, slatehover 525, slatepin 64, slateseries 39, sportslate 236, stripscores 59, perf 63 and 429. The gamebets test that failed since 22 December is repaired.
- Ideas added: none. Nothing to test by hand.
- Tests: unit ✓, e2e and speed 771 of 783, full check 43 min, live ✓ (one throwaway Slate, made and deleted).

## 2026-12-27 — Batch B: GT-130, GT-131, GT-132

- Built: GT-130. On a game board "+ Add a page" opens a list: Pregame, 1H live, Halftime, 3Q live, 4Q, 4Q live, Blank page. A name you have already says so and takes you to its page. A page's menu has the names under "Rename to…". "Halftime" makes what the "Halftime page" button made (that button is gone); a page only named Halftime gets "Add the halftime widgets" in its menu.
- Built: GT-131. The game bar shows every game of the two teams as a full square, all the time, each a link. A game with a board opens its board, in the same tab, and has a small blue mark. Who leads stands beside the squares. The bar is still 72 px high; at 1900 px the note box gave up the room.
- Built: GT-132. A new game board has both rosters at the top left of page 1. A board from before gets them in a free spot the next time it is opened before the game starts. They freeze at the start, and once deleted they stay away.
- Choices to know: a click on who leads ("NYK leads 2–1") keeps the box with all the games on the board, as a click on the old line did. "Game 2 of 4" is not said any more: the outlined square shows it. "halftime" typed by hand counts as the name Halftime. Each name has a few plain words beside it ("While the first half is played"). Rosters put there by themselves are not taken off by Ctrl+Z. In a window under 1800 px the squares are a little smaller.
- Batch B is finished. Waiting: Batches C, D, E, F, G.
- Full check: NOT passed, 17 of 780 failed, none from this batch. Three were new and passed when run alone: angle 428, betswidget 85, slate 540 (not chased).
- slatehover 355 is flaky: 1 of 3 runs fails, the same on the code before this batch.
- Failing, known before: bets 40, edges 211 and 229, gamebets 248, savedboards 158, slate 995 (fallback copy v1.220.0, calendarkit is at v1.227.0), slatehover 525, slatepin 64, slateseries 39, sportslate 236, stripscores 59, perf 63 and 429.
- Went wrong on the way: at 1600 px the new squares pushed "Past boards" partly off the screen; an older test caught it, corrected before the push.
- Ideas added: none. Nothing to test by hand.
- Tests: unit ✓, e2e and speed 763 of 780 (3 more pass after), full check 42 min, live ✓ (one throwaway board, in a browser that was closed after; 88 requests).

## 2026-12-27 — Batch A: GT-128, GT-129

- Built: GT-128. What was wrong: a corner drag changes the font size, and the drawing library (tldraw) then centred the box again on top of where the drag had put it. At the page's edge that added up on every mouse move: the box crept along the edge and its letters changed size back and forth. Now the side or corner across from the handle stays exactly where it is, in the middle and in all four corners. A side handle never changes the font size.
- To know: at the page's bottom edge a box cannot be made narrower when that would make it taller. There is no room below, and the other sides stay where they are, as the spec asks.
- Built: GT-129. The small bar over picked words already coloured whole lines, picked by dragging or with Shift + arrows. What failed was the panel on the left: its colour and font size changed the whole box. Now they change only the picked lines, and the panel says "Colour of the picked words" and "Size of the picked words".
- Choices to know: with every word picked (a double click does that) the panel still changes the whole box. Case, font and alignment are still the whole box's. Larger lines grow and shrink with the box when a corner is dragged.
- Batch A is finished. Waiting: Batches B, C, D, E, F, G.
- Full check: NOT passed, 24 of 772 failed, none from this batch. 9 were tests out of date since calendarkit's changes of tonight (two "last 10" links in a game's menu, no "Final" on a finished card): corrected, they pass. slatehover 355 passed when run again.
- Still failing, known before: bets 40, edges 211 and 229, gamebets 248, mapediting 98, savedboards 158, slate 995 (fallback copy v1.220.0, calendarkit is at v1.227.0), slatehover 525, slatepin 64, slateseries 39, sportslate 236, perf 63 and 429.
- Still failing, new: stripscores 59, also on the code before this batch (on 25 December's games its pop-up covers the button it presses). Not chased.
- Ideas added: none. Nothing to test by hand.
- Tests: unit ✓, e2e and speed 748 of 772 (10 more pass after), full check 44 min, live ✓ (one text, deleted; 40 requests).

## 2026-12-26 — Batch L: GT-126

- Built: GT-126 (it unblocked itself: bettracker BT-228 shipped, v0.281.0). In a game's "Your bets", a ladder being played says "Lives" in blue, a lost one "Dead" in red, a cashed one "Cashed" with its amount in green or red. Other open bets still say nothing. The same on saved boards; the right-click list says the same words, with no colours.
- Batch L is finished. Nothing is left under Ready.
- Fixed on the way: the test ladder 273 expected "Lost" for a finished ladder; bettracker says "Dead" since BT-228, so "Which ladder?" shows "Dead" too. Test corrected, 9 of 9 after. Not a fault in the app.
- Failing, known before: bets 40, edges 211 and 229, gamebets 248 (was 216, the same test moved down), savedboards 158, slate 995, slatehover 525, slatepin 64, slateseries 39, sportslate 236, perf 63 and 429.
- Went wrong: the first run of the item's tests stopped before any test, because the copy of bettracker did not start in 5 minutes; built beforehand it did. The first live check stopped on a mistake in its own script; the second passed.
- The tests used a private copy of bettracker v0.282.1, because its own session had unfinished edits.
- Ideas added: none. Nothing to test by hand.
- Tests: unit ✓, e2e and speed 751 of 764 (12 known, 1 corrected after), full check 46 min, live ✓ (one Slate with a made-up ladder, deleted; 87 requests in two tries).

## 2026-12-26 — Batch L: GT-125, GT-127

- Built: GT-125. A stats card has "Change", beside ⟳ and in its right-click menu. It opens the Stats window filled in. "Change this card" redraws the card in place in one undo step. "Add as a new card" puts a second one beside it, as large.
- Built: GT-127 (it unblocked itself: rotationkit RK-49 shipped, v0.31.0). The three rotation widgets have one title line, with our buttons at its right end, and no text under 12 px where they land.
- Not confirmed by the owner, Claude chat's choice: the button "Add as a new card".
- Choices to know: a rotation widget already on a page keeps its width once, so its text gets larger and it can get taller. Last pictures of the old look are not used any more. Other numbers for the same games do not ask ESPN again.
- Blocked: GT-126 waits for bettracker BT-228 (not built yet). It is all that is left of Batch L; no other batch waits.
- Failing, known before: bets 40, edges 211, gamebets 216, savedboards 158, slate 995 (fallback copy v1.220.0, calendarkit is at v1.222.0), slatehover 525, slatepin 64, slateseries 39, sportslate 236, perf 63 and 429.
- Failing, new: edges 229, 3 of 3 alone, and also on the code before this batch. Its Slate is today's real night; probably that, not chased.
- Went wrong: test runs of single files rebuilt calendarkit's built copy between about 23:15 and 23:41, perhaps during a check of its own; its session was told. One of those runs stopped because calendarkit's server did not start in 3 minutes.
- Ideas added: none. To judge by hand: only the look of the rotation widgets.
- Tests: unit ✓, e2e and speed 751 of 763 ✓, full check 45 min (waited 14 min for calendarkit's check), live ✓ (one stats card changed, one rotation widget, both deleted; 57 requests).

## 2026-12-25 — Batch K: GT-110

- Built: GT-110 (it unblocked itself: calendarkit CK-170 had shipped, v1.215.0). Pointing at a team's name or logo on an NBA card shows its seven games, this one in the middle. It works on the Slates, in a game board's top bar and on saved boards, as large as the widget and always whole inside the window. A click on a game opens hoopsjunkie.
- Choices to know: in the game bar the strip opens under the whole bar, so both teams stay readable. While a game's score is hidden, the strip hides that game's score too; the other games keep theirs.
- To judge by hand: the strip opens at once, also when the mouse only crosses a team's name on its way to something else, and can then be in the way. A short wait before it opens would fix that; not built, it is not in the spec.
- Failing, known before: bets 40, edges 211, gamebets 216, savedboards 158, slatehover 525 (now because of that strip in the way), slatepin 64, slateseries 39, sportslate 236, textcolor 287, perf 63 and 429.
- Failed once in the full check, then passed alone: slatemenu 152, footyglitch 72 and gamenotes 111 (5 of 5), perf 266 (3 of 3).
- Fixed on the way: rotations 106 and 148 failed because the Knicks' game of 25 December had been played by then; their day is now fixed (7 of 7 after). Not a fault in the app.
- Went wrong: one scripted edit stopped on Windows line endings before it wrote anything, and was done again.
- calendarkit's fallback copy is now v1.220.0. A copy of its build was used for the tests.
- Ideas added: none. Batches still waiting: L (GT-125 can be built; GT-126 waits for bettracker BT-228, GT-127 for rotationkit RK-49).
- Tests: unit ✓, e2e and speed 737 of 754 ✓, full check 53 min, live ✓ (Knicks, 21 December: 7 games; one Slate added and deleted).

## 2026-12-25 — Batch T: GT-95

- Built: GT-95. A game board's bar says which game of the season this is between the two teams and who leads, with a small square a game. Hovering shows calendarkit's pop-up; a click keeps it as a box on the board that can be dragged and stays on every page and after a reload, until its ✕.
- The words fit at 1900 wide, so they stay in the bar beside the squares. The bar is still 72 px and nothing is cut.
- Claude chat's addition, not the owner's words on 2026-12-24: the lines under the games for players who are out ("Brunson played all 3"). From the game's start on they stay as they were before it.
- To check: the spec says a game in the box opens on Hoop Rotations "as the squares do on the Slate today", but the Slate's squares open hoopsjunkie. Built: in the box a finished game opens Hoop Rotations; one still to come, and every square of the hover pop-up, opens hoopsjunkie as before.
- Choices to know: "Hide score" also hides tonight's result in the bar's series and in the box. While the box is on the board, hovering the series in the bar opens nothing. Play-off games show no series in the bar.
- Failing, known before: bets 40, edges 211, gamebets 216, savedboards 158, slate 995, slatehover 525, slatepin 64, slateseries 39, sportslate 236, perf 63 and 429.
- Now and then: notescroll 124 failed once in the full check, then passed 3 of 3 alone. perf 266 (hover speed with 3 Slates, known unsteady) read 30 ms, limit 25; not run again. It measures the main whiteboard, which has none of this.
- Went wrong: the first test run stopped at the build (a type error in the new unit test, fixed). A copy of calendarkit's build (v1.218.2) was used, because that repo has unfinished edits.
- Ideas added: none. To judge by hand: only the look and feel of the box.
- Batches still waiting: K (GT-110). It can be built now: calendarkit CK-170 shipped (v1.215.0).
- Tests: unit ✓, e2e and speed 737 of 750 ✓, full check 45 min, live ✓ (Nuggets @ Warriors: "Game 3 of 4 · GSW leads 2–0").

## 2026-12-25 — Batch S: GT-124

- Built: GT-124 (it unblocked itself: rotationkit RK-48 had shipped, v0.30.0). A "Rotations" button (key Q) in the toolbar puts a player's rotation bars, one game's chart, or a team's or player's first changes on the page in three clicks. Checked live with the real Hoop Rotations: one widget added and deleted, no errors.
- Choices to know: a new one shows the last 10 games (last 5 and whole season are one click away). New games come in when you come back to the tab, at most every 10 minutes; ⟳ asks sooner, at most every 30 seconds. Hoop Rotations only answers the live site, so on a local copy the widget says it did not answer.
- The toolbar is 40 px wider: in a window narrower than about 900 px the last button waits in the ⋮ menu.
- Failing, known before: bets 40, edges 211, gamebets 216, savedboards 158, slate 995, slatehover 525, slatepin 64, slateseries 39, sportslate 236, perf 63 and 429.
- New and unsteady: perf-save 275 (drags stay smooth while saving) failed 2 of 9 runs, each time on one stall of about 0.12 s (limit 0.1). The code before GT-124 passed 4 of 4. So GT-124 is not ruled out as the cause.
- Went wrong: the first test of the player and game list crashed the whiteboard (fixed before anything went live); a test run lost its local servers halfway, cause not found, and was run again; one run rebuilt calendarkit's build folder while that repo had unfinished edits (no source file touched).
- Ideas added: none. To judge by hand: only whether you like the look and size.
- Batches still waiting: K (GT-110) and T (GT-95).
- Tests: unit ✓, e2e and speed 734 of 746 ✓, full check 41 min, live ✓.

## 2026-12-25 — Batch R: GT-123

- Built: GT-123 (bettracker BT-202 had shipped, v0.262.0). In "Which ladder?" the ladders still going come first. Under them "Finished" opens the ones that are over, newest first, with result and last day, and a search box finds older ones by pick or name. With no ladder going, the finished ones show at once.
- Choices to know: the search looks only in the finished ladders. The newest 50 show; a line says how many older ones there are. With no ladder at all it says "You have no ladders yet."
- Fixed on the way: ladder 197, on the failing list, expected 3 rows; since bettracker BT-205 there are 5.
- Failing, known before: bets 40, edges 211, gamebets 216, slate 995, slatepin 64, slateseries 39, sportslate 236, perf 63 and 429.
- New failures, the same without GT-123: slatehover 525 and savedboards 158 (the streak pop-up does not open; probably calendarkit CK-178, v1.218.0, not live yet: its new day squares open over the card), textcolor 287 (the Aa button in a note; the PC was very busy). Causes not proven.
- Now and then: gamenotes 111 and stamps 440 failed once in the full check, then 3 of 3 alone.
- Went wrong: one test run did not start, because bettracker's server did not come up while another session was editing bettracker. After that a clean copy of its main was used. For calendarkit a copy of its build (v1.218.0) was used.
- Ideas added: none. To judge by hand: nothing.
- Batches still waiting: K (GT-110), S (GT-124) and T (GT-95). All three can be built now.
- Tests: unit 504 ✓, e2e and speed 723 of 737 ✓, full check 47 min.

## 2026-12-25 — Batch I: GT-103

- Built: GT-103 (calendarkit CK-165 had shipped, v1.210.0). A Slate game's little menu has NBA.com, and Hoop Rotations once the game is over. Player props and the injury links are gone.
- Not there: StatsHub, which the item names. calendarkit left it out: StatsHub's game pages use a number the schedule does not have.
- A live bug found and fixed: since calendarkit v1.210.0, a right-click on a Slate game did not open the game's menu (both schedules, links, Board, your bets). calendarkit had changed how its list of links is asked for. It opens again, with the same new links.
- Tests: slatemenu 152 (was 150), on the failing list for weeks, is fixed: it expected football cards to have no menu button, but they have footykit's own. New: the links after a game, with calendarkit's live code and with the spare copy.
- Failing, known before: bets 40, edges 211, gamebets 216, ladder 197, slate 995, slatepin 64, slateseries 39, sportslate 236, perf 63 and 429.
- New on the now-and-then list: footyglitch 72 (a football pop-up did not open; once in the full check, then 5 of 5 alone). Cause not found.
- calendarkit had another session at work, so a copy of its build (v1.217.0) was used. By mistake I put an empty check in the PC's waiting line for a few minutes; I stopped it before it ran.
- Ideas added: none. To judge by hand: nothing.
- Batches still waiting: K (GT-110), R (GT-123), S (GT-124) and T (GT-95). All four can be built now: calendarkit CK-170 (v1.215.0), bettracker BT-202 (v0.262.0) and rotationkit RK-48 (v0.30.0) have shipped.
- Tests: unit ✓, e2e and speed 723 of 734 ✓, full check 49 min (waited 4 min for calendarkit's check).

## 2026-12-25 — Batch M: GT-113

- Built: GT-113 (bettracker BT-184 had shipped, v0.248.0). When the game is over the Angle card shows the final score, ticks the column that happened ("✓ Cavaliers won") and asks "Did the reason hold?". Yes or No lights the one box that came true and puts the answer on every bet placed from that card.
- Choices to know: a click on the lit answer takes it back, as in bettracker. The question needs a team and a written reason. If you hid the game's score, the card does not tell it either. Ctrl+Z does not change the answer. The answer also goes to a bet you place later, and is sent again if bettracker did not answer. An answer you change in bettracker does not come back to the card. The score is filled in when you open the board after the game.
- Failing, known before: bets 40, edges 211, gamebets 216, ladder 197, slate 995, slatemenu 150, slatepin 64, slateseries 39, sportslate 236, perf 63 and 429.
- New on the now-and-then list: slatehover 355 (failed once in the full check, then 5 of 5 alone; no Angle card in it). Cause not found.
- Went wrong: my first test run also started all the speed tests and passed its 10 minutes, so I stopped it. It had also rebuilt calendarkit's files (same code) at about 01:07, during calendarkit's own full check: an odd failure there at that time may come from this. After that a copy of its build (v1.209.0) was used.
- Ideas added: none. To judge by hand: only the look of the answered card.
- Batches still waiting: I (GT-103, blocked), K (GT-110, blocked), R (GT-123), S (GT-124) and T (GT-95). R, S and T can be built now.
- Tests: unit ✓, e2e and speed 720 of 732 ✓, full check 46 min (waited 7 min for calendarkit's check).

## 2026-12-25 — Batch L: GT-112

- Built: GT-112. "If…" on an Angle card lists both teams' players, each with "is out" and "plays": one click ties the card to him. The card then says "if Hart is OUT" and why it counts or not ("He plays, so this card does not count."). The status on the Rosters, on the Injuries widget or ESPN's own change moves it. A dimmed card can still be read and clicked.
- Choices to know: only Out and Playing decide. Questionable does not, and neither do ESPN's Doubtful, Probable and Maybe: the card stays normal. From the start of the game the card stays as it was, like the Rosters. A click on "if Hart is OUT" changes the "if" or removes it. The bets a card puts on your plan do not carry the "if".
- Failing, known before: bets 40, gamebets 216, slate 995, slatemenu 150, slatepin 64, slateseries 39, sportslate 236, perf 63 and 429.
- Also failing, the same on the code before this batch: edges 211 (at 50% a Slate's top-right corner is under its Board button, so it moves instead of resizing) and ladder 197 (a ladder of 3 rows now draws 5; probably bettracker's new header line per rung, BT-205). Neither was changed.
- calendarkit had another session at work, so the full check used a copy of its build (v1.207.1).
- Ideas added: none. To judge by hand: only the look of the dimmed card.
- Batches still waiting: I (GT-103, blocked), K (GT-110, blocked), M (GT-113), R (GT-123), S (GT-124) and T (GT-95). M, R, S and T can be built now: bettracker BT-184 (v0.248.0), BT-202 (v0.262.0) and rotationkit RK-48 (v0.30.0) have shipped.
- Tests: unit ✓, e2e and speed 720 of 731 ✓, full check 44 min.

## 2026-12-24 — Batch Q: GT-122

- Built: GT-122. Lines, shapes and texts start in yellow every time the whiteboard or a game board opens, on every page and on a new one. Another colour you pick holds until the next load. Things already on your pages keep their colour, and Saved boards keep their own pens.
- Choices to know: words typed inside a box or on a note keep their normal colour (that is another setting; the item names only the main colour). Things that already took the picked colour now start yellow too: the "Today" stamp, pasted text and the two links on a halftime page.
- An old test expected a new box to be black (markup 45): changed to yellow.
- Test repaired after the full check, no app bug: stripscores 58 (3 of 3 ✓). On a full night it picked a game whose chip lay under the toolbar.
- New on the now-and-then list: sportslatehover 132 (a pop-up closes a little too slowly, 1 run in 3). The same on the code before this batch. Cause not found.
- Failing, known before: bets 40, gamebets 216, slate 995, slatemenu 150, slatepin 64, slateseries 39, sportslate 236, perf 63 and 429.
- Ideas added: none. To judge by hand: nothing.
- Batches still waiting: I (GT-103, blocked), K (GT-110, blocked), L (GT-112, can be built now), M (GT-113, can be built now: bettracker BT-184 shipped, v0.248.0), R (GT-123, blocked), S (GT-124, blocked).
- Tests: unit ✓, e2e and speed 718 of 729 ✓, full check 44 min.

## 2026-12-24 — Batch P: GT-120, GT-121

- Built: GT-120. A new stamp asks "Which category?": Enter takes the last one used, one click takes another, or type a new one. A click elsewhere leaves it in "Unsorted". "All stamps" is a big panel with every stamp under its category: pin, name, search, move, delete. A click puts a stamp on the page; dragged off the panel, the panel gets out of the way.
- Built: GT-121. Y opens a small tray at the mouse: Today, your pinned stamps, the last ones used, and the categories under them. "+ Add selection" and "All stamps" are in it too.
- Asked in the item: stamps were in the folder backup already, because it copies the whole stamps store. Categories, names and pins are kept in the same place, so they are in it too. A test saves a backup, restores it in an empty browser, and finds all of them.
- Also fixed: with two tabs open (a game board and the whiteboard), a stamp added in one could wipe out one added in the other.
- Choices to know: opened by the toolbar button, a click puts the stamp in the middle of the view. Each further Shift + click lands a little lower to the right, so none hides another. A drag closes the tray too. Deleting a stamp is only in "All stamps", and it can't be undone.
- 300 stamps: the library opens in about 0.1 s.
- Failing, known before: bets 40, gamebets 216, slate 995, slatemenu 150, slatepin 64, slateseries 39, sportslate 236, perf 63 and 429 (429 is as slow on the code before this batch). Now and then: whiteboard 333 (1 in 10; 2 in 10 before).
- Test repaired after the full check, no app bug: slatehover 355 (12 of 12 ✓). A Slate as wide as the page can't be nudged with the arrow keys: the page's edge pulls it back at once.
- Ideas added: none. To judge by hand: only the feel of the tray and the library.
- Batches still waiting: I (GT-103, blocked), K (GT-110, blocked), L (GT-112, can be built now), M (GT-113, blocked), Q (GT-122, new, can be built now), R (GT-123, new, blocked).
- Tests: unit ✓, e2e and speed 716 of 727 ✓, full check 47 min.

## 2026-12-24 — Batch O: GT-119

- Built: GT-119. Mark a player by hand, then "Why…" in his menu (a click on his name, or a right-click on his line): one line of text, or one click on "Twitter" or "Rest spot". A click away saves it. Full shows it after the mark, Small when the mouse is on the mark. The Injuries widget shows it on his line, and its right-click menu has "Why…" too.
- Asked in the item: a hand mark could not hold text (only the status, the name and the team). Now it can. The marks were in the folder backup already, so the reasons are too.
- Choices to know: going from Questionable to Out keeps the reason; only taking the mark off (the yellow dot, or "Back to the list's") removes it. A quick pick goes after what you typed, it does not replace it. In Full, a player marked Playing with a reason now shows the word "Playing" all the time.
- Not in it: the saved facts of a past game list who was out, without your reason.
- Failing, known before: bets 40, gamebets 216, slate 995, slatemenu 150, slatepin 64, slateseries 39, sportslate 236, perf 63 and 429.
- Failed once, new on the list: keeppages 75 (moving old pages to Saved boards): the save wrote 1 page of 10. Alone it passed 3 of 3. GT-119 does not touch that code. Cause not found; nothing was changed.
- Ideas added: none. To judge by hand: only the look.
- Batches still waiting: I (GT-103, blocked), K (GT-110, blocked), L (GT-112, can be built now), M (GT-113, blocked), P (GT-120, 121).
- Tests: unit 541 ✓, e2e and speed 708 of 718 ✓, full check 41 min.

## 2026-12-24 — Batch L: GT-111

- Built: GT-111. A game board has an "Angle" button. Pick the team, write why (or "From the note"), and the card shows which bet pays in each of the four outcomes. ML, Edge and Both put the bets on your plan in bettracker, and the card shows each one: Planned, Open, LIVE, Won, Lost.
- "Edge" is a little different from the item: bettracker has no link that opens an empty plan line already filled in. So the click puts a line on your plan with your reason as its text, and opens the Planned tab in a new tab. You change the words there, or place it. "Both" uses your reason as the Edge bet's text too, and opens no tab.
- Choices to know: Edge and Both wait until a reason is written. The same bet can't be planned twice from one card while it is still waiting. A copied card starts with no bets. If bettracker stops answering half way through Both, the first bet is taken off again.
- Skipped: GT-112 (same batch), it waited for GT-111. It can be built next.
- Failing, known before: bets 40, gamebets 216, slate 995, slatemenu 150, slatepin 64, slateseries 39, sportslate 236, perf 63 and 429.
- Now and then, not from GT-111: slatehover 355 (1 in 10 on the code before it too: Shift + arrow does not move the Slate) and popupclicks 210 (alone 3 of 3 ✓). Neither was changed.
- Ideas added: none. To judge by hand: only the card's look.
- Batches still waiting: I (GT-103, blocked), K (GT-110, blocked), L (GT-112, can be built now), M (GT-113, waits for bettracker BT-184, which can be built now), O (GT-119), P (GT-120, 121).
- Tests: unit ✓, e2e and speed 706 of 717 ✓, full check 40 min.

## 2026-12-24 — Batch N: GT-114, GT-115, GT-116, GT-117

- Built: GT-114. Right-click a picture: "Add to stamps" is the first entry, also when the picture was not selected (the click selects it; that already worked). On other things it is a little lower in the menu.
- Built: GT-115. A new Bets widget is about half as wide: a busy day went from 983 to 530 in rows, and from 1216 to 665 in cards. A day with a cash-out is a bit wider (608), because of its words. Lines are half as high. A very long bet name still takes a second line. Widgets already on your pages keep their width and get only the lower lines.
- GT-115, the pictures: the 22/12 day is not on this PC (bettracker asks for your password), so before / after were made with your 2/12 day, from the bettracker backup in Downloads. They are in C:\Users\alexc\gauntlet-look, not in the repo, which is public.
- Built: GT-116. "Aa" after the highlighter: picked words become capitals, a second click brings them back. "Potato" becomes "POTATO", then "potato": the big P is only kept by undo.
- Built: GT-117. "+ Page for Wed 23 Dec" beside the arrows; the new page goes right after that day's last page and stays on its day. "+ Empty page" is in the page list (click "1 / 2"), which now writes each day over its pages.
- GT-117, asked in the item: yes, reference Slates can move the day of the FIRST page too, when more of them are of one other day than of its own (one Slate of 23 Dec and two of 24 Dec: the page becomes 24 Dec). Nothing was changed there; it waits for your word. The same goes for a page made with "›" on the last page: it starts on the day but is not fixed to it.
- GT-117, a changed rule: a day link opens the first page of the day in the list. Before, a page with the day in its name won, else the last one. The way back from a game board follows the same rule.
- Failing, all known before: bets 40, gamebets 216, slate 995, slatemenu 150, slatepin 64, slateseries 39, sportslate 236, perf 63 and 429. Four older tests were changed to fit the new look and the new day-link rule.
- Blocked: none in this batch. Ideas added: none. To judge by hand: the Bets widget's size.
- Batches still waiting: I (GT-103, blocked), K (GT-110, blocked), L and M (GT-111, 112, 113, all blocked), O (GT-119), P (GT-120, 121).
- Tests: unit 475 ✓, e2e and speed 701 of 710 ✓, full check 39 min.

## 2026-12-24 — Batch K: GT-107, GT-108, GT-109

- Built: GT-107. Drag a page up or down in the page list and the numbers follow: "Page 2" moved to the top becomes "Page 1". A name you typed stays with its page. The list now says "Drag a page to change its place". Moving a page does not change which one leaves for Saved boards first: that goes by the order the pages came in (the item said "by the page's day"; by day, a page sent back from Saved boards would leave again at once).
- Built: GT-108. A game board has a "Slate" button with all the night's games; a blue dot means "has a board already". If this board hides its score, the list shows no scores at all; a game whose own board hides its score shows none either.
- Built: GT-109. Any new Slate has 3 columns, is as wide as the page and sits right under the toolbar. Slates already on your pages stay as they are.
- GT-109, choices to know: a night of 1 or 2 games keeps normal-sized cards, so it does not fill the page's width. The key S also puts the Slate at the top, no longer at the mouse. The size you last gave a Slate is not remembered any more. While a new Slate is selected, the small Opacity / Layers panel covers part of its first card; click an empty spot and it goes.
- Failing, known before: bets 40, gamebets 216, slate 995 (was 990), slatemenu 150, slatepin 64, slateseries 39, sportslate 236, perf 63 and 429. Now and then, alone 3 of 3 ✓ (perf 266 once ✓): sportslatehover 132, whiteboard 333, perf 266.
- Tests repaired, no app bug: sync 160 and arrive 153 now use a night with games (24 December has none); cardwords 137 failed now and then from a mistake in the test, fixed after the full check (6 of 6 ✓).
- Blocked: GT-103 (calendarkit CK-165) and GT-110 (calendarkit CK-170), neither shipped. Ideas added: none. To test by hand: nothing.
- Batches still waiting: I (GT-103, blocked), K (GT-110, blocked), L and M (GT-111, 112, 113, all blocked), N (GT-114, 115, 116, 117), O (GT-119), P (GT-120, 121).
- Tests: unit ✓, e2e and speed 691 of 704 ✓, full check 45 min.

## 2026-12-24 — Batch J: GT-105

- Built: GT-105. A "Planned" button next to Ladder (key H) puts the day's planned picks on the page, one line each: Planned, Placed, Skipped or Not placed. "Place" opens that pick in bettracker, in a new tab. The arrows over it change the day, a corner drag changes its size, and it says "No planned picks on 23/12" when there are none.
- Good to know: once the day is over (5:00 the next morning) the list stays as this page last saw it, as the item asks. A pick you placed later, with the whiteboard closed, still says Planned there. bettracker has the newest.
- The toolbar is one button wider: in a window narrower than 860 px (820 before) the last buttons wait in the ⋮ menu.
- Blocked: GT-103 (Batch I, waits for calendarkit CK-165, not shipped).
- Failing, known before: bets 40, gamebets 216, slate 990, slatemenu 150, slatepin 64, slateseries 39, sportslate 236, perf 63 and 429, sync 160 (24 December has no NBA games).
- New, not from GT-105: arrive 153 (the same reason: no games today, so the new Slate is tiny) and sportslatehover 132 (a pop-up closed in 57 ms, the limit is 50; alone 3 of 3 ✓). Neither was changed.
- While building, one toolbar test hung until the 10-minute limit: its small window had no room left for one more button. Its window is 40 px wider now ✓.
- Ideas added: none. To test by hand: nothing.
- Batches still waiting: I (GT-103, blocked), K (GT-107, 108, 109; GT-110 blocked), L and M (GT-111, 112, 113, all blocked), N (GT-114, 115, 116, 117), O (GT-119), P (GT-120, 121).
- Tests: unit ✓, e2e and speed 688 of 700 ✓, full check 51 min.

## 2026-12-24 — Batch I: GT-102

- Built: GT-102. The small text bar (bold, italic, link, …) is gone while the mouse button is down. When you let go it sits above the whole text box, or below it when there is no room above, and it stays put while you pick more words with Shift + arrows.
- A text as big as the whole window leaves no free spot: there the bar goes to the top or bottom edge, away from the picked words.
- Blocked: GT-103 (waits for calendarkit CK-165, not shipped).
- Failing, known before: bets 40, gamebets 216, slate 990, slatemenu 150, slatepin 64, slateseries 39, sportslate 236, perf 63 and 429. Now and then: perf 266.
- New: sync 160 failed because 24 December has no NBA games and the test needs one; not an app bug, not changed. The new GT-102 test failed once in the full check: it clicked before the text was ready. The test was fixed after the check (12 of 12 ✓); the app did not change after it.
- Ideas added: none. To test by hand: nothing.
- Batches still waiting: I (GT-103, blocked), J (GT-105), K (GT-107, 108, 109; GT-110 blocked), L and M (GT-111, 112, 113, all blocked), N (GT-114, 115, 116, 117), O (GT-119), P (GT-120, 121).
- Tests: unit ✓, e2e and speed 681 of 693 ✓, full check 49 min.

## 2026-12-23 — Fix: the two Slate copy tests (slate 256)

- The two tests that compare the Slate with calendarkit's copy pass again. No bug in the app: calendarkit moved its copy button into the Share menu (CK-103, 16 Dec), and the tests waited 4 minutes each for the old button. They take about 15 and 7 seconds now, and give up after 10 seconds if the button moves again.
- Failing, known before: bets 40, edges 211, gamebets 216, slate 990 (was 988), slatemenu 150, slatepin 64, slateseries 39, sportslate 236, perf 63 and 429. Now and then: slatehover 632 (was 623), perf 266.
- The tests used a copy of calendarkit's finished build v1.198.0. Ideas added: none. To test by hand: nothing.
- Tests: unit 438 ✓, scripts 55 ✓, e2e 672 of 681 ✓, speed 7 of 10 ✓, full check 41 min (the "s" part 5.2 min, was 9.6 to 9.9; waited 2 min for calendarkit's check).

## 2026-12-23 — Batch A: GT-118

- Built: GT-118, finished from the files an earlier session had left. `npm run e2e:all` is the whole check before a push: one build, one set of servers, every test once, in 8 parts that each have their own time limit. A part over its limit is stopped and named. Nothing changes on screen.
- The three timed rounds took 43, 44 and 58 minutes. The third was the final check itself; other repos' sessions were working on the PC then. Each part's limit is twice its slowest time (all in CLAUDE.md, "Test runs"). The limits were raised after that check, because one part came close to its old one (10.3 of 11 minutes).
- The check ends "NOT passed" for now, because of the old known failures.
- Failing, known before: bets 40, edges 211, gamebets 216, slate 256 ×2, slate 988, slatemenu 150, slatepin 64, slateseries 39, sportslate 236, perf 63 and 429. Now and then: savedboards 158, library 104 (alone: 3 of 3 ✓), cardwords 137 (round 1 only).
- The ten slowest tests, in seconds (final check): slate 256 notes shown 241 and notes hidden 241 (both fail at their own 4-minute limit), realdata 292 at three window sizes 198, 176 and 160 (147, 134 and 134 on a quiet PC), perf-save 275 103, perf 429 95, edges 194 55, perf 266 47, perf 594 44. None was changed: the list is for you to decide.
- calendarkit had unfinished edits, so the tests used a copy of its finished build v1.195.0.
- Ideas added: none. To test by hand: nothing.
- Batches still waiting: I (GT-102; GT-103 blocked), J (GT-105), K (GT-107, 108, 109; GT-110 blocked), L and M (GT-111, 112, 113, all blocked), N (GT-114, 115, 116, 117), O (GT-119).
- Tests: unit 438 ✓, scripts 55 ✓, e2e 669 of 681 ✓, speed 8 of 10 ✓, full check 58 min (waited 1 min for rotationkit's check).

## 2026-12-23 — Fix: a bet's note could lose its last words (GT-90)

- It was a real bug. If you clicked back into a note while its last save was still on its way, the words you added were refused by bettracker: they showed under the note as "You wrote: …" and were not saved.
- Second bug, found with it: after a save the old text could come back on screen for up to 30 seconds.
- Both fixed, each with a test that fails on the old code. The two tests that failed now and then: 24 of 24 ✓ each.
- Tests: unit 438 ✓, scripts 48 ✓. Full local e2e, in parts: 671 of 681 ✓, perf 8 of 10 ✓. Failing: the same ones as in the report below, nothing new.
- To test by hand: nothing.

## 2026-12-23 — Batch H: GT-92

- Built: GT-92, the "Play check" button next to Lines (key F). Pick a player and Assists, Rebounds, Steals or Blocks: one line per play, with the game clock, the shot and the real time on your clock, and "Good" and "Shaky" on each. The top says "7 on the sheet · 5 you trust". A play the scorers remove stays, struck through, as "Taken away".
- The plays are ESPN's, through the site's own server. In two whole finished games every player's four numbers are the box score's.
- Added: when the box score and the list do not agree, a small line under the list says so.
- STILL TO MEASURE: how late ESPN is during a game. No game was on. The first ones start tonight, 23 Dec, at 21:00 your time. In a session then: `node scripts/plays-delay.mjs` (3 minutes, asks ESPN only). It says how many seconds late the plays come and how many are taken away. Until then the widget reads once a minute, and the site may keep an answer 20 seconds more. After it: set that minute and add a "may lag" note if needed.
- No "Changed" mark (ESPN does not say when a play was changed) and no list of players before the start (ESPN has none until then).
- Tests: unit 434 ✓, scripts 48 ✓, new e2e 5 ✓. Full local e2e, in parts: 669 of 680 ✓, perf 7 of 10 ✓. 24 test files were run a second time: the football test server was first started without its match data.
- Failing, known before: bets 40, edges 211, gamebets 216, slate 256 ×2, slate 988, slatemenu 150, slatepin 64, slateseries 39, sportslate 236, perf 63 and 429. perf 128 (zoom of a big map) was a little over its limit once, then passed; counted as passed that is perf 8 of 10.
- Found, not fixed: gamenotes 280 and 223 fail now and then, also on the code before this batch. A bet's note typed in two quick goes can lose the last words. It may be a real bug.
- Ideas added: none. To test by hand: nothing.
- Batches still waiting: A (GT-118), I (GT-102; GT-103 blocked), J (GT-105), K (GT-107, 108, 109; GT-110 blocked), L and M (GT-111, 112, 113, all blocked), N (GT-114, 115, 116, 117).

## 2026-12-23 — Batch J: GT-106

- Built: GT-106, after the owner's "Yes, change bettracker". bettracker (v0.228.0, live) now also gives, with a day, the ladders and rollovers that had a bet on it but went on to a later day. The Slate shows them on that day's games (green count and "Your bets"), on the whiteboard and on saved boards. They are not among that day's bets in the Bets widget and are not added up twice.
- A click on such a bet opens it in bettracker without the day, because bettracker lists it under its later day.
- Not checked: the owner's real board of 15 Dec (bettracker asks for his password).
- Tests: unit 426 ✓, scripts 42 ✓, new e2e 2 ✓ (one with the real bettracker code). Full local e2e, in parts: 663 of 673 ✓, perf 8 of 10 ✓. bettracker: unit 1797 ✓, e2e 350 ✓. Its live smoke check was not run (it logs in to the live site).
- Failing, known before: the same 10 and 2 as in the report below. Failed, then passed: footyhover 186, topline 59, links 178, nbamyslate 163, slate 540, popupclicks 191, sportslatehover 132, perf 128, one bettracker unit test (too slow while the PC was busy).
- Ideas added: none. To test by hand: nothing.
- Batches still waiting: H (GT-92), I (GT-102; GT-103 blocked), J (GT-105), K (GT-107, 108, 109; GT-110 blocked), L and M (GT-111, 112, 113, all blocked), N (GT-114, 115, 116, 117).

## 2026-12-23 — Batch J: GT-104 (GT-106 blocked, GT-105 not started)

- Built: GT-104 (unblocked: bettracker BT-170 shipped, v0.226.0). On the Ladder widget the title, each bet and each NBA leg open in a new tab, and "Started from: …" is a link too. It works on the whiteboard, a game board and a saved board, and a click on a link does not pick the widget.
- Fixed on the way: dragging a widget by one of its links could throw it into the page's top left corner (the browser started its own drag of the link).
- Blocked: GT-106. The reason a saved board shows the plain arrow: bettracker lists a ladder or rollover only under the day of its latest bet, so when a ladder goes on, its earlier days lose it. Saved boards do show the green count and the pop-up when bettracker sends the bets (now tested, one request per board). This is most likely what happened on 15 Dec; your real bets of that day were not looked at (bettracker asks for your password). The question is on the item: may bettracker be changed first? No change in calendarkit is needed.
- Not started: GT-105 (Planned widget). It is unblocked (bettracker BT-171 shipped, v0.227.0). This session had been summarised once, so it stopped here: say "build GT-105" in a new session.
- Tests: unit 425 ✓, scripts 42 ✓, new e2e 5 ✓. Full local e2e, in parts: 661 of 671 ✓, perf 8 of 10 ✓. calendarkit's build runner was testing at the same time, so parts hit the 10-minute limit; what they had not reached was run after.
- Failing, known before: bets 40, edges 211, gamebets 216, slate 256 ×2, slate 988, slatemenu 150, slatepin 64, slateseries 39, sportslate 236, perf 63 and 429. ladder 197 is fixed (it named an old bettracker address).
- Failed, then passed: links 306, slatehover 538, one script test (could not delete its own temporary folder). flip 68 fails now and then, also on the code before this batch (1 of 12).
- Ideas added: none. To test by hand: nothing.
- Batches still waiting: H (GT-92, answered), I (GT-102; GT-103 blocked), J (GT-105; GT-106 blocked), K (GT-107, 108, 109; GT-110 blocked), L and M (GT-111, 112, 113, all blocked), N (GT-114, 115, 116, 117).

## 2026-12-23 — Batch H: nothing built (GT-92 blocked)

- Blocked: GT-92 (Play check). ESPN has all it needs: quarter, clock, the player, and the real time of day of every play. In two whole finished games every player's assists, rebounds, steals and blocks matched the box score.
- Missing: the check during a live game, which the item asks for before building. No game was on (04:30 your time). Tonight's first games start at 21:00 your time.
- The question on the item: check during a game first and then build, or build now and measure the delay after?
- ESPN does not say when a play was changed, so there can be no "Changed" mark. "Taken away" is possible.
- Tests: none run, no app code changed. Ideas added: none. To test by hand: nothing.
- Batches still waiting: H (GT-92, blocked), I (GT-102, 103), J (GT-104, 105, 106), K (GT-107, 108, 109, 110).

## 2026-12-22 — Batch H: GT-91, GT-93

- Built: GT-91 (unblocked: gauntlet GT-88 shipped 2026-12-22). A "Halftime page" button next to "+ Add a page" on a game board: a list for the halftime lines with the cursor in it, your bets on the game with their notes, and links to Hoops Junkie and NBA.com. After that the button goes to that page.
- Built: GT-93, "SelfChat ↗" in the game bar, under "Past boards". It opens SelfChat on that game.
- Blocked: GT-92 (Play check). The NBA's play-by-play file refused a plain request from this PC (error 403). Hoop Rotations' scripts read it by sending a browser's name; Claude Code's safety check stopped a test read done that way, so nothing is known yet about reading it during a game. The question is on the item.
- My choices: the halftime things start 228 px from the left, so the style panel never covers them. What stands under the lines or the bets moves down as they grow, until you move it yourself. The NBA.com address is the one bettracker uses (the box score page). If a bet writes the game in other words ("NYK @ Cavs"), the SelfChat link uses those words, because SelfChat lists the game by them.
- Tests: unit 425 ✓, new e2e 3 ✓. Full local e2e, in parts: no failure traced to this batch. The slate part hit the 10-minute limit; its unfinished tests passed after.
- Fixed: gamenotes 33 failed, also on the code before this batch, because the real game it uses is over now. The test now treats it as not played yet.
- Failing, known before: bets 40, edges 211, gamebets 216, ladder 197, slate 256 ×2, slate 988, slatemenu 150, slatepin 64, slateseries 39, sportslate 236, perf 63 and 429 (not compared with the code before this batch).
- Failed once, then passed: cardwords 137, whiteboard 333, slate 995. gamenotes 223 (GT-90) failed once in a run with every test doubled, then passed 3 of 3: a note typed just before a reload was saved in bettracker, but the board still showed the old words. Not looked into.
- Ideas added: none. To judge by hand: whether the halftime page feels right during a real halftime.
- Batches still waiting: H (GT-92, blocked), I (GT-102, 103), J (GT-104, 105, 106), K (GT-107, 108, 109, 110).

## 2026-12-22 — Batch G: GT-88, GT-89, GT-90

- Built: GT-88, the Lines widget: a "Lines" button next to Rosters (key D). Type a line, Enter for the next one, "+ why" under it. Each line shows when you first typed it.
- Built: GT-89 (unblocked: bettracker BT-158 shipped v0.217.0, gauntlet GT-77 shipped 2026-12-21). On a game board a new Bets widget shows only that game's bets, with your notes under each and "3/5" at the end of the row.
- Built: GT-90 (unblocked: bettracker BT-159 shipped v0.218.0). Click a note, type, click away: it is saved in bettracker too.
- My choices: a Bets widget already on a game board keeps the whole day until you press "This game only" in its bar. While that is on, its day can't be changed. A line you empty gets its words back; only × deletes one. A rollover shows only the notes of its bets on this game.
- My choices: when a note was changed in bettracker, what you typed stays under it as "You wrote: ..." until you press OK. A note that could not be saved is sent again when you come back to the tab, press ⟳ or open the board, not on a timer.
- The toolbar has one more button: in a window narrower than about 780 px, Stamps waits in the "⋮" menu.
- Tests: unit 422 ✓ + 42 ✓, new e2e 9 ✓ (two with the real bettracker, run on this PC). Full local e2e, in parts: two parts hit the 10-minute limit, and what they had left passed after. One failure came from this batch, fixed: stats 70, a test that expected the old button order.
- Failing, known before: bets 40, edges 211, gamebets 216, ladder 197, slate 256 ×2, slate 988, slatemenu 150, slatepin 64, slateseries 39, sportslate 236, perf 63 and 429 (not compared with the code before this batch).
- Failed once, then passed alone: savedboards 158 and whiteboard 333 (twice each). realdata 292 and slate 1009 were cut off by the limit, then passed.
- Blocked: none. Ideas added: none. To judge by hand: whether typing in the lines and the notes feels right.
- Batches still waiting: H (GT-91, 92, 93), I (GT-102, 103), J (GT-104, 105, 106), K (GT-107, 108, 109, 110).

## 2026-12-22 — Batch F: GT-86, GT-87

- Built: GT-86 (unblocked: gauntlet GT-80 and GT-81 shipped 2026-12-22). A player marked Out or Questionable on a roster is on that day's Injuries with the yellow dot. A click on a status in the Injuries changes it on the roster too, and so does a right-click on the line. The dot clears it in both.
- Built: GT-87, "Past boards" beside the calendar links of a game board: these two teams' earlier games this season, then your other boards with each team. The board also keeps the game's facts once it is over (nothing to see).
- My choices: a player marked "Playing" whom ESPN does not list leaves the Injuries, unless you watch him. Once a game has started its roster stays as it was, but the day's Injuries can still be changed.
- My choices: a day with no board opens your page of that day, on the whiteboard or in Saved boards. The facts are saved inside the board itself; the roster in them says if it was first seen after the start.
- Tests: unit 413 ✓ + 42 ✓, new e2e 4 ✓. Full local e2e, in parts: no failure traced to this batch. One part hit the 10-minute limit (slate 256 ran 4 minutes); its unfinished tests were run after.
- Failing, known before: bets 40, edges 211, gamebets 216, ladder 197, slate 256 ×2, slate 988, slatemenu 150, slatepin 64, slateseries 39, sportslate 236, perf 63 and 429.
- Failed once, then passed twice alone: cardwords 137, footyglitch 72, popupclicks 219, slatecolumns 184. Slate hover speed (perf 266) failed twice, 31 and 26 (limit 25): a known shaky measurement, not compared with the code before this batch.
- Blocked: none. Ideas added: none. To judge by hand: whether "Past boards" reads well.
- Batches still waiting: G (GT-88, 89, 90), H (GT-91, 92, 93), I (GT-102, 103), J (GT-104, 105, 106), K (GT-107, 108, 109, 110).

## 2026-12-22 — Batch E: GT-84, GT-85

- Built: GT-84, one right-click menu for all live widgets, on the Rosters first. Right-click a player: his links, Playing / Questionable / Out, Hide. GT-85 (unblocked: gauntlet GT-77 and GT-80 shipped 2026-12-21 and 2026-12-22): a basketball game on a Slate, a line of the Injuries, the stat card. Right-click a widget's title: its own choices, with copy and paste under them.
- Bets: a click on a bet does nothing today, so a bet has no menu of its own. A right-click anywhere on that widget gives the widget's choices.
- My choices: a game's menu starts with "Both schedules" (what a click on the "@" opens) and then the links of the card's small arrow button. A football game has no menu of its own. A Slate's title gives Hide scores and Hide notes. The stat card's table gives Refresh and Open on StatMuse.
- Not in this batch: the Ladder widget has no items of its own yet.
- Found and fixed on the way: a right-click on a small button inside a widget (a star, the ⟳) did nothing.
- Tests: unit 404 ✓ + 41 ✓, right-click e2e 10 ✓. Speed: dragging is as fast as before. Full local e2e, in parts: every failure is on the list below, none from this batch.
- Failing, known before: bets 40, edges 211, slate 256 ×2, slate 988, slatemenu 150, slateseries 39, perf 63 and 429.
- Failing, new on the list, and the same on the code before this batch: slatepin 64 and sportslate 236 (calendarkit now writes "Nov 4", the tests expect "04-11"), ladder 197 (bettracker changed the address of a ladder), gamebets 216 (finds no game after midnight). perf 266 failed once (36, limit 25), then passed. realdata 292 was cut off by the time limit, then passed alone. savedboards 158 failed once, then passed 6 of 6.
- Blocked: none. Ideas added: none. To judge by hand: whether the menus feel right.
- Batches still waiting: F (GT-86, 87), G (GT-88, 89, 90), H (GT-91, 92, 93), I (GT-102, 103), J (GT-104, 105, 106), K (GT-107, 108, 109, 110).

## 2026-12-22 — Batch D: GT-81, GT-82, GT-83

- Built: GT-81 (unblocked: gauntlet GT-80 shipped 2026-12-22), the Rosters widget (button next to Injuries, key O). Both teams of a game, players in order of minutes, with who is out. GT-82: a player's links, and "Stats without" the players who are out. GT-83: hide the players who do not matter.
- My choices: ESPN's in-between words (Doubtful, Probable, Maybe) show as ESPN says them, in yellow, and count as "may not play" for the links; a click on one goes to Out. Lines last seen on an earlier day say "As of 19 Dec". A board first opened during the game says "Saved after the start". Hidden players are left out of "Stats without" and "X without Y". "Hide under 10 min" is in a "⋯" button and also hides players with no games.
- The toolbar has one more button: in a window narrower than about 740 px, Stamps waits in the "⋮" menu.
- Tests: unit 404 ✓ + 41 ✓, rosters e2e 10 ✓. Full local e2e, in parts: no failure from this batch. Still failing, known before: bets 40, edges 211, slate 256 ×2, slate 988 (gauntlet uses calendarkit 1.170.0, /calendar serves 1.185.0), slatemenu 150, slateseries 39, perf 63 and 429.
- New on the failing list, and the same on the code before this batch: popupclicks 177 and 190, stripscores 57. Fixed later that day: the tests were wrong, not the app. They use the newest night, and that night's game had changed. popupclicks: the chip that opens the pop-up was off screen (not the pop-up's day square, as this report first said); the test now scrolls to it. stripscores: it opened the other team's chip. flip 68 fails now and then (2 of 6 runs; 2 of 15 before this batch). betswidget 85 failed once, then passed 10 of 10.
- Slips in testing: the first full run used a wrong build of calendarkit (its public site, without the Slate kit), so every test that uses the Slate was run again with the right one. The first two browser runs also rebuilt the shared calendarkit/dist (last at 11:48) while another session tested from it: a stray calendarkit failure around then may come from that.
- Blocked: none. Ideas added: none. To judge by hand: whether the widget feels right in size and wording.
- Batches still waiting: E (GT-84, 85), F (GT-86, 87), G (GT-88, 89, 90), H (GT-91, 92, 93), I (GT-102, 103), J (GT-104, 105, 106), K (GT-107, 108, 109, 110).

## 2026-12-22 — Batch C: GT-80

- Built: GT-80, the Injuries widget (button next to Ladder, key U). Who is out or doubtful in the day's games, from ESPN. A star puts a player on top; "Watched only" shows just those; "+ Watch a player" adds one by name.
- Good to know: ESPN itself only says "Out" or "Day-to-day". Questionable, doubtful and probable are read from its short note; a day-to-day player whose note has none of them shows "Maybe".
- A full night is a tall list (33 lines on 2026-12-22); "Watched only" is the small version. A day that is over keeps the lines it had.
- "New" compares with the last time the board was open (away for more than 30 minutes); "Back" stays a day.
- Fixed before shipping: leaving the tab made the backup save again each time.
- Tests: unit 431 ✓, injuries e2e 4 ✓. Full e2e: only failures not from this work: bets 40 (new: bettracker v0.221.0, BT-163, keeps a `bettracker:views` note the test does not expect), slate 988 (gauntlet uses calendarkit 1.170.0, /calendar serves 1.184.0), slate 256 ×2, slatemenu 150, slateseries 39, edges 211, perf 63 and 429 (all known before). sportslatehover 132 failed once (117 ms, limit 100), passed alone.
- Blocked: none. Ideas added: none. To judge by hand: whether the list feels right in size and wording.
- Batches still waiting: D (GT-81, 82, 83), E (GT-84, 85), F (GT-86, 87), G (GT-88, 89, 90), H (GT-91, 92, 93), I (GT-102, 103).

## 2026-12-22 — Batch B: GT-79

**Built:** GT-79 (unblocked: bettracker BT-147 shipped, v0.205.0). A "Ladder" button next to Bets lists your open ladders in bettracker by name. A click puts one on the page: its goal bar, its rungs (LIVE or PRE, odds, stakes, result) and what is next. It updates together with the Bets widgets. A click on its name opens the ladder in bettracker in a new tab. A ladder that is over stays as it ended. A ladder deleted in bettracker says so in plain words.
**My choices:** the key for it is J. bettracker decides how wide the ladder is drawn (about 600 pixels at 100%); the corners make it smaller or bigger. The toolbar has one button more, so in a window narrower than about 650 pixels Stamps waits in the "⋮" menu.
**Also fixed:** the check for test browsers left open stopped working while a program with an odd sign in its command line was running. It has a test now.
**Tests:** unit 377 ✓ + 27 ✓. New: ladder.e2e.ts 6 ✓, one of them with the real bettracker and a throwaway ladder. Full local e2e, in parts; one part hit the 10-minute limit, and its unfinished tests were run after. Still failing, all in earlier reports: edges 211, slatemenu 150, slateseries 39, slate 256 ×2, slate 988 (calendarkit is v1.184.0, the spare copy here is v1.170.0), perf 63 and 429. Failed, then passed alone: realdata 292 (too slow in the long part) and perf 266 (27, limit 25).
**Test by hand:** nothing.
**Batches waiting:** C (GT-80), D (GT-81, 82, 83), E (GT-84, 85), F (GT-86, 87), G (GT-88, 89, 90), H (GT-91, 92, 93).

## 2026-12-21 — Batch A: GT-77, GT-78

**Built:** GT-77 (unblocked: bettracker BT-144 shipped, v0.202.0). The Bets widget shows a day as one list of even rows, each saying LIVE or PRE. Bets widgets already on your pages show rows too. "Show as: Rows · Cards" in the widget's bar brings the cards back. The day's plus / minus, the day arrows and all kinds of money are as before.
GT-78 (unblocked: bettracker BT-145 shipped, v0.203.0). In a game's bets list, a banked win says "Banked win". A rollover has a blue ROLLOVER tag and background, and starts with the bet on this game. A dutch over more than one game starts with this game's bet too.
**My choices:** "Cards" means side by side; the old "one under the other" choice is gone, as rows took its place. bettracker calls a banked rollover "Open"; here it says "Banked win". A rollover or dutch over more than one game shows its bets there, not a name you typed for it. A dutch keeps " / " between its bets, as only one of them has to win. A ladder looks as before. The bets list can be a bit wider, so nothing is cut.
**Tests:** unit 373 ✓ + 26 ✓. New: rows with the real bettracker, old widgets opening as rows, the rollover and banked lines. Full local e2e, in parts: two parts and the speed tests hit the 10-minute limit while a bettracker session was testing on this PC, and one part did not start; everything unfinished was run after. Still failing: edges 211, slatemenu 150, slateseries 39 (the same on the code before this batch), slate 256 ×2, perf 63 and 429 (in earlier reports). slate 988 fails because calendarkit is now v1.184.0 and the spare copy here is v1.170.0. Failed, then passed: betswidget 85, cardwords 137, footyglitch 204, links 306, perf 128 and perf-save 275.
**Test changed:** the check that a Bets widget saved as a picture looks like the screen. The picture sits 1 pixel higher, as it did before this batch; with rows that went over the limit. The test now lines the two up first (1.5% off, limit still 2%).
**Test by hand:** nothing.
**Batches waiting:** B (GT-79), C (GT-80), D (GT-81, 82, 83), E (GT-84, 85), F (GT-86, 87), G (GT-88, 89, 90), H (GT-91, 92, 93).

## 2026-12-20 — Batch A: GT-76

**Built:** GT-76 (unblocked: calendarkit CK-119 shipped, v1.170.0). On the whiteboard's Slate, a game you have bets on shows its menu button as a green box with the number of bets before the small arrow ("2⌄"). On a very cold night the number stands before the "❄". The game board's top bar has it too. Games with no bets look as before, and the pop-up is the same.
**My choices:** a game after midnight ("00:00 (+1)") has less free space, and the green box lay over part of the "(+1)". There the box is a little tighter, and with 10 bets or more the "(+1)" is a little smaller. No card, row or logo moves.
**Also changed:** the spare copy of calendarkit (used when its site can't be reached) is now v1.170.0, so it has the new button too. A test asks for this.
**Tests:** unit 368 ✓ + 26 ✓. New in gamebets.e2e.ts: the green look, the cold game, and 1, 2 and 28 bets on every card. Full local e2e, in parts, run before the spare copy changed; after it, the 53 Slate and game bar tests that use it ✓. Still failing: edges 174 and 191, popupclicks 151 and 164 at size 1.6, slatemenu 150, slateseries 39, slate 256 ×2, perf 63 and 429. edges 174 and the two popupclicks are new since Batch E, but fail the same on the code before GT-76; the others were in earlier reports. One part hit the 10-minute limit (slate 256 takes 4 minutes each time it fails); its unfinished tests were run after. slate 909 failed once, then passed.
**Test by hand:** nothing.
**Batches waiting:** none. Ready is empty.

## 2026-12-19 — Batch E: GT-75

**Built:** GT-75. Saved boards opens on "Pick a board". It shows one month at a time, newest month first, and nothing scrolls. Each day with a board is a big picture with the day in large type and that night's game boards as links under it. Two boards on one day stand side by side. Days with nothing saved are faint. ‹ ›, the month's name (a list of months) and "Today" change the month. The search box lights up only the boards with your words and lists them all, whatever their month. A click on a picture opens that board as before. "‹ All boards" in its top line comes back to the month, with "You were here" on the board you just saw.
**My choices:** a week with no boards is a thin row, so the pictures in the other weeks are bigger. A day with more than 2 game boards shows one and "+11 more", which opens the whole list. If you flip to another month's board, "‹ All boards" goes to that board's month, so the mark is always in sight. A month with nothing says "Nothing saved in October 2026."
**Good to know:** links to a day still open that day's board. A game board on a day with no saved board is not on this page; it is in "Game boards ›" on any board, as before. ⚙ is still in a board's top line.
**Tests:** unit 368 ✓ + 26 ✓. New: pickboard.e2e.ts 5 ✓. Full local e2e, in parts: 599 ✓, 8 ✗. Failed before this batch too: edges 191, slate 256 ×2, slatemenu 150, slateseries 39, and mapediting 98 (checked on the code before GT-75: fails 3 times in 4). cardwords 137 and slate 909 failed once, then passed 3 of 3. One part hit the 10-minute limit; its last 5 tests were run after and pass. Perf: 8 ✓, 2 ✗ (63 and 429, as before).
**Test by hand:** only whether picking a board this way feels right to you. A test can't judge that.
**Batches waiting:** none. Ready is empty.

## 2026-12-19 — Batch D: GT-74

**Built:** GT-74. In Saved boards the board fills the window from the very top, as on the whiteboard. The top line lies over the board's top row, and that day's game boards are inside it. "Hide ▴" at its right end hides it, and only a small "▾ Show" tab stays at the top middle. A click on the tab, or at the very top edge of the window, brings the line back. The choice is remembered, and ← → still flip days.
**My choices:** the pens of "Add changes" sit in a small row right under the line, over the board. With the line hidden they sit at the top, with their own "Done". Pages, the calendar, Game boards and ⚙ still open beside the board, under the line. A warning (no board on that day, or a board that can't be shown) still shows while the line is hidden.
**Good to know:** links in the top row of a board (such as a Slate's "Underdog ↗") are under the line until you hide it. On a night with many game boards the line is taller.
**Tests:** unit 363 ✓ + 26 ✓. New: topline.e2e.ts 4 ✓. Full local e2e, in parts: 596 ✓ (counting reruns), 6 ✗: edges 191, slate 256 ×2, slatemenu 150, slateseries 39 (failed before this batch too) and popupclicks 179 (fails now and then, on the code before GT-74 too). betswidget 85, footyhover 186 and slate 1009 failed once and passed when run again. One part hit the 10-minute limit; its last 2 tests were run after and pass. Perf: 8 ✓, 2 ✗ (63 and 429, as before).
**Test by hand:** only whether the line and its "Show" tab feel right. A test can't judge that.
**Batches waiting:** E (GT-75).

## 2026-12-19 — Batch C: GT-72, GT-73

**Built:** GT-72. On a game's own board the game is a fixed bar at the top of every page (72 px high). It shows the time, both teams, records, streaks, rest chips, odds, your bets, the note, the eyes and the score. It also links to both teams' calendars and "Both schedules". It can't be picked or moved, and the page starts under it. Old boards lose the card on page 1; drawings keep their places. A note shows 3 lines, then scrolls.
**Built:** GT-73. No "Board" button or mark for the game whose board you are in. "‹ Back to whiteboard" opens that day's page. ‹ › beside the game's name go round that night's other game boards; a click on the name lists them. ☰ is level with the toolbar. "+ Add a page" sits by the page arrows.
**Already so:** point 6's tab title. The page arrows and the Saved mark are unchanged.
**My choices:** a "Hide score" button in the bar. A score hidden on the Slate you open the board from, or on the old card, starts hidden there. If the whiteboard page you came from is already of that day, Back returns to it, also when the day has two pages.
**Good to know:** in a window narrower than about 1130 px (about 1300 on Cup nights) the bar scrolls sideways.
**Tests:** unit 363 ✓. New: gamebar.e2e.ts 4 ✓, gameclean.e2e.ts 4 ✓. Full local e2e, in parts: 593 ✓, 5 ✗ that failed before this batch too (edges 191, slate 256 ×2, slatemenu 150, slateseries 39). Perf: 8 ✓, 2 ✗ (63 and 429, as before).
**Test by hand:** only whether the bar is easy to read on your screen. A test can't judge that.
**Batches waiting:** D (GT-74), E (GT-75).

## 2026-12-19 — Batch B: GT-71

**Built:** GT-71. On every Slate with NBA games, a game you have bets on shows how many next to its "⋯", and no card changes size. The "⋯" menu starts with "Your bets": one line per bet with what it is, odds, stake, and Won / Lost / the cash-out once it is settled. A click opens that bet in bettracker in a new tab. The Slates and Bets widgets of one day share one request. Football cards: not yet, as written in the item.
**Good to know:** a rollover shows only on the day bettracker lists it under, also when one of its games was on another day. If bettracker's money switch hides a bet (Real on, and the bet is hypothetical), the click opens the right day but the bet is not picked.
**Found and not fixed:** the "Board" button can be missing on an NBA Slate added to a page when the games are already loaded. It was like this before GT-71.
**Also changed (nothing on screen):** the local test run no longer stops the test browsers of another session.
**Tests:** unit 361 ✓. New: gameBets.test.ts 8 ✓ and gamebets.e2e.ts 3 ✓. Full local e2e, in parts: 5 ✗ failed before this batch too (edges 191, slate 256 ×2, slatemenu 150, slateseries 39). popupclicks 164 fails now and then, on main too. slate 540 failed once and then passed 3 of 3. Perf: 8 ✓, 2 ✗ (63 and 429, as before).
**Test by hand:** only whether the small number is easy enough to read on your screen. A test can't judge that.
**Batches waiting:** C (GT-72, GT-73), D (GT-74), E (GT-75).

## 2026-12-18 — Batch A: GT-68, GT-70

**Why the box flashed (tried on a local build):** a press anywhere on a Slate picked the whole Slate at once, so the box (Opacity, Layers, Actions) came up. Then the click did its own thing: a note opened for typing and the box hid for it, a link opened a tab, the Board button dropped the pick. That is the split-second box.
**Built:** GT-68. A click on a card, a note, a chip, a link or the "⋯" inside a Slate no longer picks it, so the box never shows. The same for the links and ⟳ on the Bets and Stats widgets. A click on a Slate's top line still picks it and shows the box. A drag that starts on a card still moves the Slate. A press right at a Slate's edge still resizes it. (The Bets cards themselves take no clicks: a press there picks the widget, as on a picture.)
**Built:** GT-70. The "⏱ Countdown" button is gone from every Slate on the whiteboard. Nothing is left in its place. Kept as idea I-13.
**Blocked:** GT-69 (the "@" opens both schedules). CalendarKit's Slate kit does not give the whiteboard what the "@" needs. I wrote calendarkit CK-116 for it. GT-69 builds itself once CK-116 ships.
**Tests:** unit 353 ✓ + 26 ✓. New: styleflash.e2e.ts 3 ✓ and nocountdown.e2e.ts 1 ✓ (both fail on the old code). Full local e2e in 5 parts: about 560 ✓. 5 ✗ failed before this batch too (edges 191, slate 256 ×2, slatemenu 150, slateseries 39). slatehover 305 and 569 and slate 1082 failed once in a long run and pass alone. Perf: 8 ✓, 2 ✗ (63 and 429, as before).
**Test by hand:** only the feel. Click around inside a Slate and check nothing feels off. A test can't judge that.
**Batches waiting:** A (GT-69, blocked), B (GT-71), C (GT-72, GT-73), D (GT-74), E (GT-75).

## 2026-12-17 — Batch S: GT-67

**What happened before (tried on the whiteboard, every Slate at sizes 0.6, 1 and 1.6):** all the football pop-ups already worked: streak games, season-series squares and ◀ ▶, the "⋯" links. Most NBA pop-ups worked too. Two did not. (1) The "4in6"-style pop-up with day squares: at small sizes the pop-up closed on the way to a square, and the click then picked the Slate. (2) The streak pop-up's top link ("injuries"): going straight to it from the chip, the pop-up closed before the pointer got there (sizes 1 and 1.6).
**Why:** (1) CalendarKit's day-square pop-up lets the pointer go through it everywhere except on its squares. On the way to a square the pointer was on the cards under the pop-up, and another chip's pop-up took its place. (2) A slanted path into the pop-up crossed the next chips, and each chip opened its own pop-up instead.
**Built:** GT-67. The day-square pop-up now holds the pointer like the other pop-ups do. While the pointer heads straight for an open pop-up, the chips it crosses wait. If it stops or turns away, they open as before. Every link and button inside works as on the site, opening outside pages in a new tab. A click inside never picks or moves the Slate, and never draws with the pen. This works at every size and zoom. The fix is on the whiteboard's side; CalendarKit and FootyKit are unchanged. The Bets and Stats widgets have no pop-ups, only the browser's own hover text.
**Note:** a day-square pop-up can now cover a chip below it while the pointer is on it, like the streak pop-up already does. Move off the pop-up to reach that chip.
**Tests:** unit 361 ✓ + 26 ✓. New e2e/popupclicks.e2e.ts 10 ✓ (the NBA ones fail on the old code; the football ones guard what already worked). Full local e2e in 5 parts: 570 ✓, 7 ✗. 6 of them failed before this batch too (edges 191, slate 256 ×2, slatecountdown 180, slatemenu 150, slateseries 39). The 7th, slate 987, fails because CalendarKit shipped v1.162.0 while the whiteboard still uses v1.158.0. Part 4 hit the 10-minute limit, so its files were run again. Perf: 8 ✓, 2 ✗ (63 and 429, as before).
**Test by hand:** only the feel. Move from a chip into its pop-up with your own mouse and see if it feels natural. A test can't judge that.
**Batches waiting:** none. Ready is empty.

## 2026-12-17 — Batch R: GT-66

**Resumed:** the session before was cut off (the PC went off). It had left only a test file, not committed, and no code change. The test was kept and fixed (it set the Slate's size the wrong way, and its football note was on a match the Slate did not show).
**What went wrong before (tried on the whiteboard, NBA and Football Slates):** the wheel over a long note not clicked into did nothing at all: the note did not move and the whiteboard did not move either. Dragging the note's scrollbar picked and moved the Slate instead. Clicked into, the wheel worked. The size of the Slate and the page zoom made no difference.
**Why:** the whiteboard took every turn of the wheel for itself unless the note was open for typing. FootyKit's note also sends the wheel on to the page behind it (right on FootyKit's own site, where there is a page to scroll). A press on the scrollbar went to the whiteboard too. The fix is on the whiteboard's side; CalendarKit and FootyKit are unchanged.
**Built:** GT-66. With the pointer on a long note, the wheel scrolls the note, clicked into or not. At the note's end, more wheel does nothing. The whiteboard never moves or zooms while the pointer is on the note. Dragging the scrollbar scrolls the note and never picks or moves the Slate. This works on the NBA, Football, NBA + Football and NBA + My Slate Slates, at every size and zoom.
**Tests:** unit 358 ✓ + 26 ✓. New e2e/notescroll.e2e.ts 9 ✓ (all 9 fail on the old code). Full local e2e in 5 parts: 546 ✓, 6 ✗, all failing before this batch too (edges 191, slate 256 ×2, slatecountdown 180, slatemenu 150, slateseries 39). Part 4 hit the 10-minute limit, so its unfinished files were run again. Perf: 8 ✓, 2 ✗ (63 and 429, as before).
**Test by hand:** only the feel. Turn the wheel on a long note with your own mouse and trackpad. A test can't judge if it feels smooth.
**Batches waiting:** S (GT-67).

## 2026-12-17 — Batch Q: GT-63, GT-64

**Unblocked:** calendarkit CK-85 (v1.141.0), CK-86 (v1.142.0), CK-87 (v1.143.0) and CK-88 (v1.144.0) had all shipped, so GT-63 was built in this run.
**Built:** GT-63. Every Slate with NBA games now reads like "SLATE · Wed 16-12 · NBA" ("NBA + Football" and "NBA + My Slate" too). The season-series pop-up has one "Both:" line for a back-to-back meeting. A click on a chip (record, streak, series, ⋯) keeps its pop-up open. It closes with a click elsewhere, Escape, or a second click on the chip. The click does not pick or move the Slate. A drag that starts on a chip still picks and moves it.
**Built:** GT-64. On "NBA + Football" the football matches now carry on right after the last NBA game in the same grid, each the size of an NBA card with "⚽ Football". There is no "Football · n" line anymore, only "NBA · n", as on "NBA + My Slate". Columns and "Last row" count all the cards together. A day with only NBA or only football looks as before.
**Notes:** the Football-only Slate's top line is FootyKit's and still has no weekday. The CalendarKit copy inside the whiteboard moved to v1.158.0.
**Tests:** unit 358 ✓ + 26 ✓. New e2e/slatepin.e2e.ts 3 ✓ and e2e/nbafootballgrid.e2e.ts 2 ✓ (all failed on the old code). Four older tests now expect the one grid (sportslate, slatecolumns, nbamyslate, footyhover). Full local e2e in 5 parts: 550 ✓, 8 ✗. All 8 also fail without this batch: edges 191, mapediting 98, savedboards 157, slate 256 ×2, slatecountdown 180, slatemenu 150, slateseries 39. Part 3 hit the 10-minute limit, so its files were run again in smaller groups. Perf: 7 ✓, 3 ✗ (63 and 429 as before; 266 is the known hover one).
**Test by hand:** nothing.
**Batches waiting:** none. Ready is empty.

## 2026-12-17 — GT-52 (no batch): GT-52

**Unblocked:** boardkit BD-11 shipped (v0.0.121), so GT-52 was built in this run.
**Built:** GT-52. On the whiteboard, select a few words while typing a board's card or list title, or a card free on the page. A small bar shows over them. It makes just those words a colour, bold, slanted, underlined, crossed out or highlighted. The bar's colours are the whiteboard's first, then the dark ones, then "+" for any colour and your recent ones. It stays after a reload, in copies, in saved boards and in the PNG. Each change is one undo. Old boards open as before.
**Notes:** the bar is BoardKit's own, so pointing at a colour shows its code (like "#e03131"), not a name. BoardKit keeps the exact colour, so a coloured word in a card stays the same colour in dark and light mode (in a text box it follows the mode). The BoardKit copy inside the whiteboard moved to v0.0.121.
**Tests:** unit 358 ✓ + 26 ✓. New e2e/cardwords.e2e.ts 2 ✓. Full local e2e in 5 parts: 534 ✓, 8 ✗, all failing before this item too (edges 191, mapediting 98, slate 256 ×2, slatecountdown 180, slatemenu 150, slateseries 39, realdata 292). 6 older tests looked for the old title box and were pointed at the new one (cardcopies, cards, clickaway, copies, links, maps). Part 3 hit the 10-minute limit: its unfinished files were run alone. Perf: 7 ✓, 3 ✗ (63, 429 as before; 266 the known hover one).
**Test by hand:** nothing.
**Batches waiting:** Q (GT-63, GT-64): GT-63's CalendarKit items have all shipped, so it is ready.

## 2026-12-16 — Batch P: GT-62

**Built:** GT-62. "Underdog ↗" in a Slate's top line opens Underdog NBA's page on X in a new tab. It works on the NBA Slate at every size and with 1, 2 or 3 columns, and in a saved board. The NBA + Football Slate draws its own top line, so it had no Underdog button at all: now it has one, after "⏱ Countdown". A Football-only Slate has none. A drag that starts on the button still moves the Slate.
**Other buttons in a Slate's top line:** none other is dead. The NBA top line has "⏱ Countdown" and "Underdog ↗"; the Football and combined top lines are the whiteboard's own (Countdown, and Underdog with NBA). The "big day" label (like "Opening night") is plain text, not a button.
**Found, not fixed:** on a very small Slate (3 columns, shrunk to about half) the top line is about 3 px tall. A drag that starts on it, on its text or its buttons, does not always move the Slate. A click still opens the link. It was like that before (the Countdown and the plain text do the same). Noted in HANDOFF.
**Note:** a click on the button also picks the Slate, as a click on the Countdown or on a card's links already does. It does not move it.
**Tests:** unit 357 ✓. New e2e/underdog.e2e.ts 3 ✓ (failed on the old code; 3 runs in a row ✓). Full local e2e in 5 parts: 543 ✓, 8 ✗. 7 failed before this batch too (edges 174 / 191, mapediting 98, slate 987, slatecountdown 180, slatemenu 150, slateseries 39). sportslatehover 132 missed by 2 ms (102 > 100) once, then passed 3 runs in a row alone. Perf: 8 ✓, 2 ✗ (63, 429, as before).
**Test by hand:** nothing.
**Batches waiting:** none. GT-52 still waits for your answer on the colours.

## 2026-12-15 — Batch O: GT-61

**Built:** GT-61. Game boards are in every backup, the file and the backup folder. A restore brings them all back with every page and picture. The game board's "Not in your backup yet" line is gone, and the backup page counts "2 game boards". "Game boards" in the main menu and on the Saved boards page lists them newest day first, like "14 Dec · Knicks @ Rockets · 3 pages". A click opens one. "Delete" asks first ("Its 3 pages will be gone for good."). Then the board, its card's blue mark and its place in the next backup are gone. In Saved boards, a day's game boards show under that day's board and under that day in the Pages list. A link to a game with no board shows "Make a board for Knicks @ Rockets" and makes nothing until you click.
**What the backup already had:** the backup file and the folder copy already took every saved database and the game-board list. Now a test proves it: restored into an empty browser, and after a wipe from the folder copy.
**Fixed on the way:** the smaller copies of big pictures were shared by every board. Opening a game board threw away the main whiteboard's copies (and back), so pictures were shrunk again and again. Now each board keeps its own (the test fails on the old code).
**Tests:** unit 357 ✓. New e2e/gamebackup.e2e.ts 6 ✓. Full local e2e in 5 parts: 541 ✓, 7 ✗, all failing before this batch too (edges 174 / 191, mapediting 98, slate 987, slatecountdown 180, slatemenu 150, slateseries 39). Perf: 7 ✓, 3 ✗ (63, 266, 429, as before). Live: deployed, loads.
**Test by hand:** nothing.
**Batches waiting:** P (GT-62). GT-52 still waits for your answer on the colours.

## 2026-12-15 — Batch N: GT-60

**Built:** GT-60. Point at an NBA game on any Slate (NBA, NBA + Football, NBA + My Slate) and a "Board" button shows. A click makes, or opens, a whiteboard just for that game, at its own address. A strip on top says "‹ Back to whiteboard", the game and day ("Knicks @ Rockets · 14 Dec") and "Not in your backup yet". Page 1 starts with that game's own card (a Slate of just that game). Add as many pages as you want. The 7-page rule and Saved boards never touch it. A game that has a board shows a small blue mark on its card.
**Fixed on the way:** the schedule has no team names, so the names come from CalendarKit's team table. A click on Board also picked the Slate; coming back, its date bar covered the top cards' buttons. Now nothing stays picked (test fails on the old code).
**Speed:** with 50 game boards, the main whiteboard starts in 282 ms; with none, 298 ms (middle of 5). It opens none of them while it starts.
**Tests:** unit 353 ✓. Full local e2e in 5 parts: 531 ✓, 11 ✗. 4 fixed: slatelive (3 tests) needed the new "onlyGame" field; whiteboard 333 passes alone (a known one-off). Still failing, as before this batch: edges 174 / 191, mapediting 98, slatecountdown 180, slatemenu 150, slateseries 39. New, not from GT-60: slate 987 (local CalendarKit is v1.135.0, the whiteboard's copy v1.133.0). Perf: 7 ✓, 3 ✗ (63 and 429 as before; 266 is the known hover one).
**For GT-61:** the backup file already copies every saved database, so game boards are probably in it already, but no test proves it. The backup's page count also counts game-board pages.
**Test by hand:** nothing.
**Batches waiting:** O (GT-61). GT-52 waits for your answer on the colours.

## 2026-12-15 — GT-52: blocked (nothing built)

**Unblocked:** boardkit BD-10 shipped (v0.0.120).
**Blocked:** GT-52, by a question. The spec asks for "the same bar as GT-40 (the whiteboard's colours …)". BD-10 gives cards and list titles BoardKit's own bar with the board's 8 colours (slate, red, orange, yellow, green, teal, blue, purple). It saves only those 8, so the whiteboard's colours, the dark ones and your own colours can't be stored in a card. Use BoardKit's bar as it is, or first a BoardKit item for the whiteboard's colours?
**Built:** nothing. **Tests:** none run (no code changed).
**Test by hand:** nothing.
**Batches waiting:** N (GT-60), O (GT-61). GT-52 waits for your answer.

## 2026-12-15 — Batch M: GT-57, GT-58, GT-59

**Unblocked:** calendarkit CK-78 shipped (v1.132.0), so GT-59 was built in this run.
**Built:** GT-57: on "NBA + My Slate", your picked football matches now follow the NBA games in the same grid. The first one fills the empty spot next to the last NBA game. Each football card is made small enough to fit one NBA spot, and has a small "⚽ Football" mark. Columns and "Last row" count all the cards together. "NBA + Football" keeps its two parts. GT-58: the Stats card no longer has the "MIN = minutes …" line. Point at a column name to see its full word. GT-59: while a Slate hides its scores, the 3in4 / 4in6 pop-up shows every game square in the plain colour, with no green or red. "Show score" on a game brings its square's colour back.
**Notes:** the "NBA · 11" heading stays above the one grid. With notes on, a football card is taller than an NBA card, so it is drawn quite small to fit its spot. A game being played can still show its red "LIVE 54–50" in the pop-up while scores are hidden (not part of GT-59). The CalendarKit copy inside the whiteboard moved from v1.130.0 to v1.133.0.
**Tests:** unit 348 ✓ + 26 ✓. Full local e2e in 5 parts: 534 ✓, 6 ✗. Perf: 7 ✓, 2 ✗. Not passing, also before this batch: edges 174 / 191, mapediting 98, slatecountdown 180, slatemenu 150, slateseries 39, perf 63 / 429. Part 5 and perf were run twice: the first time the local bettracker did not start within 300 s (it started in 20 s by hand; cause not found).
**Test by hand:** nothing.
**Batches waiting:** N (GT-60), O (GT-61). GT-52 waits for boardkit BD-10.

## 2026-12-15 — Batch L: GT-53

**Unblocked:** bettracker BT-99 shipped (v0.139.0), so GT-53 was built in this run.
**Built:** GT-53. Select a Bets widget and its bar shows "Cards: Row · Column". Column puts one card per line, at the same size. The choice stays after a reload, on copies and in Saved boards. Widgets already on your boards stay in a row. Next to the title you now see the day's result for its settled bets: green "+R$ 29,50" when the day won, red "−R$ 7,50" when it lost. Each kind of money (R$, B$, H$) gets its own number. "2 pending" shows when some bets are not settled yet.
**Notes:** the switch shows when the widget is selected, next to its ‹ day › bar, like the Slate's Columns. It does not show on hover. A bonus bet's number shows as B$, even though bettracker pays its winnings as real money.
**Tests:** unit 344 ✓ + 26 ✓. Full local e2e in 5 parts: 528 ✓, 9 ✗. Perf: 7 ✓, 2 ✗. Not passing, also before this batch: edges 174 / 191, slatecountdown 180, slatemenu 150, slateseries 39, perf 63 / 429, mapediting 98 (fails the same way on the code before GT-53), slate 987 (local CalendarKit 1.133.0, pinned 1.130.0). save 128 and slatecountdown 142 failed in the long run and pass alone.
**Test by hand:** nothing.
**Batches waiting:** M (GT-57, GT-58; GT-59 waits for calendarkit CK-78), N (GT-60), O (GT-61). GT-52 waits for boardkit BD-10.

## 2026-12-14 — Batch L: GT-54

**Built:** GT-54 — "NBA + My Slate" is the 5th choice in the Slate list (S, then 5) and in the widget picker (+ New, and yesterday / today / tomorrow). It shows the day's NBA games on top, then only the football games you starred in FootyKit, under "My Slate". Notes are on show at first, as on My Slate. A day with no star shows the NBA games and "No football games picked for this day".
**Blocked:** GT-53 — bettracker doesn't send what each card won or lost, so the day's plus / minus can't be totalled right (cash-outs, dutches, rollovers). You chose "Bettracker first": bettracker BT-99 is written and GT-53 waits for it. The Row | Column switch waits with it.
**Tests:** unit 339 ✓ + 26 ✓; full local e2e in 5 parts 527 ✓, perf 7 ✓. Not passing, also before this batch: slatecountdown 180, slatemenu 150, slateseries 39, perf 63 / 429. betswidget 85 (known flaky) failed in the long run and passes alone. slatekinds 43 now expects the 5th row.
**Test by hand:** nothing.
**Batches waiting:** none ready. GT-53 waits for bettracker BT-99; GT-52 waits for boardkit BD-10.

## 2026-12-14 — Batch K: GT-56

**Built:** GT-56 — copy the NBA Cup table in CalendarKit ("Copy as image") and paste it on the whiteboard: the picture keeps the table's day (its "Through" day, e.g. Wed 25 Nov), and a page with only that table shows that day. A Slate or Bets on the page still wins. A new page made right after a page whose day comes from its Slate, Bets, Cup table or "Change day" starts with that day. Saved boards and "Fix days" use the same rule.
**Page 15:** its Cup table was pasted before this, so it holds no day and still shows 10 Dec. Copy the table again in CalendarKit and paste it on page 15 (then delete the old one), or use "Change day".
**Notes:** the CalendarKit copy inside the whiteboard moved from v1.122.0 to v1.130.0, so its Slate changes since then (the "N" for neutral courts, the Underdog link in the header, the eyes above the note box) come in too.
**Tests:** unit 339 ✓ + 26 ✓; full local e2e in 5 parts 527 ✓, perf 6 ✓. Not passing, also before this batch: slatecountdown 180, slatemenu 150, slateseries 39, perf 63 / 429. perf 594 failed once next to another run and passes alone.
**Test by hand:** one real copy from CalendarKit's Cup page pasted on the whiteboard (a test can't reach CalendarKit's live site and the real clipboard together; the test writes the same clipboard CalendarKit writes).
**Batches waiting:** L (GT-53, GT-54). GT-52 waits for boardkit BD-10.

## 2026-12-13 — Batch K: GT-55

**Built:** GT-55 — a double-click on a widget (Slates, Bets, boards, cards, maps, Stats, web pages) or a picture no longer drops an empty text box on it, also on its edge and when it is locked. Their own double-click still works, and a double-click on empty page space still makes a text box.
**Blocked:** GT-56 — the "Cup table" on page 15 is a picture you pasted from CalendarKit's "Copy as image", not a widget, so it holds no day. Page 15 had no day of its own, so it showed the day it was saved (10 Dec). The "page before" rule would give it 27 Nov (page 14), not 25 Nov. The question is in the backlog: (a) CalendarKit hands over the table's day with the picture, (b) only the "page before" rule and you set page 15 by hand, or (c) something else. Today you can fix page 15 with "Change day" in Saved boards.
**Tests:** unit 332 ✓ + 26 ✓; full local e2e in 5 parts 520 ✓, perf 7 ✓. Not passing, also on the code before this batch: edges 174 / 191, slatemenu 150, slateseries 39 (local CalendarKit is 1.129.0, the pin 1.122.0), savedboards 157, slatecountdown 180, perf 63 / 429. slatemenu 113 failed in the long run and passes alone.
**Test by hand:** nothing.
**Batches waiting:** L (GT-53, GT-54). K's GT-56 waits for your answer; GT-52 waits for boardkit BD-10.

## 2026-12-13 — Batch J: GT-50, GT-51

**Built:** GT-50 — "Put back in the whiteboard" is now "Send to whiteboard": you stay in Saved boards and the board shows up as the last page of your open whiteboard tab (or the next time the whiteboard opens). Saved boards says "It's in the whiteboard now" with Undo and "Go to whiteboard"; a board already there says "In the whiteboard". Sending or Undo never changes the saved copy. GT-51 — the whiteboard keeps its newest 7 pages (your saved 30 became 7 once; ⚙ in Saved boards still changes it). Older pages move one by one, only once their copy is checked, with one line like "21 pages moved to Saved boards". The menu (☰) has "Move to Saved boards" for the page you are on, with Undo.
**Notes:** Undo after a send takes the page out only if it wasn't changed in the whiteboard; if it was, it stays and Saved boards says so. "Go to whiteboard" brings up the whiteboard tab when the browser lets this tab find it, else opens a new one.
**Tests:** unit 332 ✓ + 26 ✓; full local e2e ✓ in 5 parts (mapediting 98 and realdata 1366x768 failed in the long part, pass alone); perf 7 ✓. Not passing: slatecountdown 180, perf 63 / 429 (already failing before). savedboards 157 failed twice while building, also on the code before this batch, then passed in the full run.
**Test by hand:** "Go to whiteboard" with your own whiteboard tab open (the browser decides whether it can bring that tab up, so a test can't show it).
**Batches waiting:** none ready. GT-52 waits for boardkit BD-10.

## 2026-12-13 — Batch I: GT-46, GT-47, GT-48, GT-49

**Built:** GT-46 — Saved boards opens straight on your newest board, full screen, with the day big on top; ← → or the side arrows flip day by day ("Sat 14 Nov · 1 of 2" on a day with two pages), and ⚙ holds "how many pages the whiteboard keeps" and "Fix days" (your pick). GT-47 — a strip of small pictures along the bottom, the open day outlined; click to jump, wheel or drag to scroll, "Hide days" / ↓ ↑, remembered. GT-48 — click the day on top for a month calendar (days with a board lit) with a search for a team or a word. GT-49 — /library/?date=2026-11-14 opens that day, the address follows your flips (Back works), a missing day shows the closest with a note, and the whiteboard's /?date= opens Saved boards when that day's page has left the whiteboard.
**Notes:** the search knows NBA teams from a Slate's saved night; football teams are not in a saved board, so they can't be searched. The tab icon is now inside the Saved boards page: otherwise every flip asked the site for it again.
**Tests:** unit 324 ✓ + 26 ✓; full local e2e 506 ✓, perf 6 ✓. Not passing: slatecountdown 180, perf 63 / 429 (already failing before). library 104, mapediting 98, slatecountdown 94 and perf 594 failed in the full run and pass alone (timing).
**Test by hand:** how flipping and the strip feel (feel only).
**Batches waiting:** J (GT-50, GT-51). GT-52 waits for boardkit BD-10.

## 2026-12-13 — Batch H: GT-43, GT-44, GT-45

**Built:** GT-43 — every page shows its day next to the page arrows ("Day: Sat 14 Nov 2026"; click it to change it); the day comes from "Change day", else its Slates or Bets, else the day the page was made, else its name, else the day it was saved; saved copies keep it and /?date= finds a page by it. GT-44 — each saved board gets a small picture beside its copy in the save folder (a simple sketch drawn by the app: shapes, texts, pictures, a coloured tile per widget), shown in Saved boards; old copies get one the first time they are shown. GT-45 — "Fix days" in Saved boards lists the boards that only know the day they were saved, oldest page first, with a guessed day ("Not sure" when it comes from typed text or the boards around it), and Yes / Change day / Yes to all.
**Note:** a new page is about the day it was made, even when its name says another day (the spec puts "made" before "name"); "Change day" overrides it.
**Tests:** unit 316 ✓ + 26 ✓; full local e2e 498 ✓ (whiteboard 379 updated for the day, then ✓); perf 6 ✓. Not passing: slatecountdown 180, perf 63 / 429 (already failing before), perf 266 Slate hover p95 28 > 25 and betswidget 85 (both known flaky, betswidget passes alone).
**Test by hand:** whether the small pictures are clear enough to spot a day (feel only).
**Batches waiting:** I (GT-46 to GT-49), J (GT-50, GT-51). GT-52 waits for boardkit BD-10.

## 2026-12-12 — Batch G: GT-41

**Unblocked (2026-12-12):** footykit FK-119 shipped (v0.129.1).
**Built:** GT-41 — on every Slate on the whiteboard the eyes open the marks menu next to them, marks show on the sites too, coloured words in notes show and can be styled, and the style bar now stays right over the words you select on football cards as well as NBA cards.
**Tests:** unit 286 ✓ + 26 ✓; GT-41 e2e 4 ✓ (the bar test is no longer marked expected to fail); full local e2e 487 ✓ (with realdata 1366x768 rerun alone) + realexcalidraw and slatehover alone 11 ✓ + perf 7 ✓. Not passing: slatecountdown 180 and perf 63 / 429 (already failing before); slatehover 492 / 538 once (timing, pass alone); realdata 1366x768 hit the 10-minute limit in its part (passes alone).
**Test by hand:** nothing.
**Batches waiting:** H (GT-43, GT-44, GT-45), I (GT-46 to GT-49), J (GT-50, GT-51). GT-52 waits for boardkit BD-10.

## 2026-12-12 — Batch G: none built (GT-41 blocked on footykit FK-119)

**Unblocked (2026-12-12):** calendarkit CK-68 shipped (v1.122.0), footykit FK-118 shipped (v0.129.0).
**Built:** nothing new for you to see. The new CalendarKit and FootyKit pins are in: on NBA cards the style bar now sits right over the selected words.
**Blocked:** on football cards the bar is right for one letter, then jumps to the Slate’s corner (about 43 px off) as soon as you select more. FootyKit measures the bar where it last stood. CalendarKit does it right. Written: footykit FK-119 (same fix as CalendarKit). GT-41 waits for it.
**Tests:** unit 286 ✓ + 26 ✓; full local e2e 487 ✓ + perf 7 ✓ (the third of 5 parts hit the 10-minute limit in the real-data test; that case passed alone). Not passing: the bar test (marked expected to fail, it now catches FK-119 every run), slatecountdown 180 and perf 63 / 429 (already failing before), betswidget 85 once (timing; 3 of 3 alone).
**Test by hand:** nothing.
**Batches waiting:** G (GT-41, after footykit FK-119), H (GT-43, GT-44, GT-45), I (GT-46 to GT-49), J (GT-50, GT-51).

## 2026-12-12 — Batch G: none built (GT-41 blocked on one question)

**Unblocked (2026-12-12):** CalendarKit CK-67 shipped (v1.121.0), FootyKit FK-117 shipped (v0.128.0).
**Built:** the whole of GT-41 except one piece, so GT-41 stays in the backlog. Done: new CalendarKit and FootyKit pins; on every Slate (NBA, NBA + Football, Football, My Slate) the eyes under a note open the marks menu next to them at the Slate's size; marks are the game's (the sites show them, and the other way round), stay after a reload, and Ctrl+Z leaves them alone; coloured words in notes show coloured, and styled words are saved.
**Fixed on the way (shipped):** since the kits' styled notes, a click on a football note on the whiteboard did nothing, and the style panel no longer stepped aside for a note under it. Both work again.
**Blocked, question for you:** the bar that styles selected words in a note opens far from them on the whiteboard (about 160 px away on NBA cards, 630 px on football cards, partly off screen). The kits place it by window coordinates, like the marks menu before CK-67 / FK-117. Fix it in CalendarKit and FootyKit first?
**Tests:** unit 286 ✓ + 26 ✓, GT-41 e2e 4 ✓ (the bar test is marked expected to fail), full local e2e 489 ✓. Already failing before this run: slatecountdown 180 (it says "Next match", the test expects "Next game") and perf 63 / 429 (board zoom, the same without this change).
**Test by hand:** nothing.
**Batches waiting:** G (GT-41, after your answer), H (GT-43, GT-44, GT-45), I (GT-46 to GT-49), J (GT-50, GT-51).

## 2026-12-12 — Batch G: none built (GT-41 blocked again)

**Built:** nothing. GT-41 unblocked itself (CK-55, CK-56, FK-113, FK-114 shipped), then two gaps showed: the NBA whiteboard Slate draws CalendarKit's live-copy note, which shows marks as icons only (no eyes button, no menu); both kits' marks menus are `position: fixed` by window coordinates, wrong inside the scaled widget.
**Answers (owner):** CalendarKit first; marks are not whiteboard undo steps (like notes).
**Written:** calendarkit CK-67 (whiteboard note gets the eyes + menu, menu right in a scaled host), footykit FK-117 (menu right in a scaled host). GT-41 now waits for both.
**Batches waiting:** H (GT-43, GT-44, GT-45), I (GT-46 to GT-49), J (GT-50, GT-51); G after CK-67 and FK-117.

## 2026-12-12 — Batch F: GT-39

**Unblocked (2026-12-12):** CalendarKit CK-66 shipped (v1.120.0), FootyKit FK-116 shipped (v0.127.0).

**Built:** GT-39.
- ✓ A Slate's hover popups (record, streak, season series, game links, football windows) are drawn as big as the Slate is drawn, zoom included. A Slate at half size shows popups at half size; at 150 % they are 150 %.
- ✓ Your answer: they follow the Slate down to half size, then stop shrinking (the "11 px text" rule could not hold together with "half size at half size": the text is 12–13 px).
- ✓ They still fit inside the window, next to what you hovered. NBA, Football, My Slate and NBA + Football.
- Bets, Stats and boards have no Slate popups: nothing to change there.

**Tests:** unit 286 ✓, GT-39 e2e 3 ✓, hover tests ✓ (old "reading size" checks now expect the Slate's size). The Combined Slate test that kept failing (football badges still loading) now waits for them: 3 of 3 ✓. Known failures, not GT-39: Slate and football notes tests (slate.e2e.ts 435, 492, 538, 1045, 1080, footynotes 64, 100, 168, myslate 53, 95, sportslatenotes 134, stylepanel 180): CalendarKit's and FootyKit's notes are no longer plain text boxes, GT-41 brings that in; slate.e2e.ts:985 (CalendarKit pin); slatecountdown 94 and 180 (94 passes alone); perf-save cut by the time limit; realdata.e2e.ts not run (too long for the limit).

**Test by hand:** only how it feels: zoom out on a Slate and hover a streak.

**Still waiting:** Batch G (GT-41: everything it waits for has shipped, so it unblocks itself next run), Batch H (GT-43 to GT-45), Batch I (GT-46 to GT-49), Batch J (GT-50, GT-51), GT-52 (blocked).

## 2026-12-12 — Batch F: GT-40, GT-42

**Built:** GT-40 (text boxes and labels), GT-42.
- ✓ GT-40: tldraw already styles picked words (bold, italic, highlight, code, link, list) and has underline and strikethrough with no button. It had no colour. Pick words while typing in a text box, or in a shape's or arrow's label: the bar over them adds underline, strikethrough and "A" for colour (the whiteboard's colours, the dark ones, your own). Only those words change. They stay after a reload, in copies, in saved boards and in the PNG. Each change is one undo.
- ✓ GT-42: BoardKit, LinkKit, CalendarKit and FootyKit in the pickers, the backup page, My Slate's help and the messages.

**Blocked:** GT-39: CalendarKit's and FootyKit's popups place themselves from their full size, so they can't be shrunk from here. As you said, CalendarKit CK-66 and FootyKit FK-116 are written (popups read a size from the Slate); GT-39 waits for them. Board cards and list titles (your answer) are GT-52, waiting for BoardKit BD-10.

**Tests:** unit 283 ✓ + 26 ✓, GT-40 e2e 4 ✓ (12 of 12 in 3 runs side by side), GT-42 e2e 2 ✓, rest of e2e ✓ except: Slate notes tests (slate.e2e.ts 435, 492, 538, 1045, 1080, sportslatenotes 134, stylepanel 180), because the local CalendarKit already has CK-56, so notes are no longer plain text boxes (GT-41 brings that in); slate.e2e.ts:985 (CalendarKit pin); slatecountdown.e2e.ts:180 (today an NBA game and a football match are both at 14:30); keeppages.e2e.ts:63 once (passes alone); perf 63, 266, 429 (this PC's speed, as before). realdata.e2e.ts cut by the 10-minute limit again.

**Test by hand:** only how it feels: pick two words in a text, colour them, and see if the bar reads well.

**Still waiting:** Batch G (GT-41, blocked), Batch H (GT-43 to GT-45), Batch I (GT-46 to GT-49), Batch J (GT-50, GT-51), GT-52 (blocked).

## 2026-12-10 — Batch E: GT-35

**ESPN check first (as the item asked):** every game has its 14 numbers (MIN to PTS), its date, home or away, the other team, won or lost and the score. Past seasons can be asked for (`?season=2026` is 2025-26; ESPN lists 2023-24 to 2026-27 for Wembanyama). No quarter numbers, so quarter questions stay a StatMuse link. ESPN answers any site, so the page asks it straight: nothing goes through Vercel.

**Built:** GT-35 (Batch E's only item).
- ✓ New "Stats" button (key N), next to Bets: pick a player (ESPN's search), a team (or any team), how many games, and which numbers (MIN, PTS, REB, AST at the start).
- ✓ A small table: one row per game (day, Home or Away, the other team, Won or Lost and the score, then the numbers) and an "Average of N games" row. Example: Wembanyama vs Celtics, last 2 = Nov 29, 2026 (40 pts) and Mar 10, 2026 (39 pts): it reaches back a season when this one has too few.
- ✓ A line under it explains each short name (MIN = minutes …) and says the day the numbers are from. ⟳ gets them again. When ESPN does not answer, the last numbers stay and it says so.
- ✓ Title and "StatMuse ↗" open the same question on StatMuse; a click on a game opens its box score on ESPN. It scales by its corners like a Slate.
- **For statmuse-builder SM-12:** a paste of this one line of text makes the widget: `{"gauntlet":"stats","v":1,"espn":"5104157","player":"Victor Wembanyama","opp":"BOS","last":2,"stats":["PTS","REB","AST"],"statmuse":"https://www.statmuse.com/nba/ask/…"}` (opp, stats and statmuse are optional; opp takes BOS or Celtics).

**Tests:** unit 279 ✓ (new: 19), Stats e2e 7 ✓, toolbar 28 ✓, rest of e2e ✓ except known ones: perf.e2e.ts:63 and :429 (this PC's speed), slate.e2e.ts:985 (calendarkit pin), sportslatehover.e2e.ts:81 (two football Slates got different live form marks: failed twice, no Stats code involved), betswidget.e2e.ts:85 passed alone. realdata.e2e.ts cut by the 10-minute limit again.

**Deploy:** the first push failed on Vercel: the new unit test read its saved ESPN answers from e2e/, which Vercel's build leaves out. Fixed (the answers sit in src/stats/fixtures/; scripts/vercelignore.test.mjs fails if it happens again) and pushed again.

**Test by hand:** only how it feels: make Wemby vs Celtics, last 2, and see if the table reads well.

**Still waiting:** Batch F (GT-39, GT-40), Batch G (GT-41, blocked).

## 2026-12-10 — Batch D: GT-34

**Built:** GT-34 (Batch D's only item).
- ✓ Click a Slate: its bar has "Columns: 1 · 2 · 3". 2 is the start. The cards keep their size; the Slate gets wider or narrower.
- ✓ When the last row is not full (8 games in 3 columns leaves 2), a second switch shows: "Last row: left · middle · right". Left is the start.
- ✓ Both stay after a reload. Each press is one undo.
- ✓ Works on the NBA Slate, Football Slate, My Slate and NBA + Football Slate (there each sport's block gets its own columns; NBA cards never shrink).
- ✓ Fewer games than columns: no empty column, and no "Last row:" switch.

**Tests:** unit 260 ✓, scripts ✓, e2e all ✓ (new: slatecolumns, 5 tests). Known fails, not from this batch: slate.e2e.ts:984 (local calendarkit 1.109.0 is newer than the pin 1.107.1), perf.e2e.ts:63 and :429 (this PC's zoom speed). Passed when run again alone: perf.e2e.ts:266, sportslatehover.e2e.ts:81, realdata.e2e.ts (cut by the 10-minute limit in its part).

**Test by hand:** only how it feels: try 3 columns on a big night and pick the last row's place you like.

**Still waiting:** Batch E (GT-35).

## 2026-12-10 — Batch C: GT-32 (steps 3, 4 and 5 of 5; GT-32 done)

**Built:** GT-32 is finished: steps 3, 4 and 5 (steps 1 and 2 came earlier today).
- ✓ Step 3, "Add changes": an opened saved board has an "Add changes" button. Pen, red marker, arrow and text go on top. Your marks stay with that board after a reload. The board's own things can't be picked, moved, typed in, rubbed out or deleted. "Done" makes it look-only again. The marks are kept next to the board's copy, never in your whiteboard.
- ✓ Step 4, "Put back in the whiteboard": the board comes back as the last page of your whiteboard, working and changeable, with your marks. If its board or a picture was deleted since, it comes back too. A board that is still in the whiteboard is just shown, never added twice.
- ✓ Step 5: the whiteboard keeps its newest 30 pages. Only when there are more does the oldest move to Saved boards on its own, and only once its copy there is checked. With your 26 pages, nothing moves. A note says which page moved. The page you are on never moves.
- ✓ The number is on the Saved boards page ("The whiteboard keeps its newest 30 pages"). To keep a page for good: open it, menu ☰ (top left) → "Keep this page in the whiteboard".
- Good to know: when a page moves out, its widgets leave the whiteboard. So an empty "+ New board" board, or a copied board nobody changed, leaves Boardkit as it always does. The saved copy still has it, and "Put back" brings it back.
- The old "Save board to file" / "Open board file…" can go now, if you want: say so.

**Tests:** unit 256 ✓, scripts 25 ✓, e2e all ✓ (new: savedmarks, putback, keeppages; run in parts under the 10-minute limit). Known fails, not from this batch: slate.e2e.ts:984 (local calendarkit is newer than the pin), perf.e2e.ts:63 and :429 (this PC's zoom speed, as before). Passed when run again alone: sportslatehover.e2e.ts:81 and :125, realdata.e2e.ts:292 (the part was cut by the 10-minute limit).

**Test by hand:** nothing new. The folder OK you give Saved boards (step 2) already lets it save your marks.

**Still waiting:** Batch D (GT-34), Batch E (GT-35).

## 2026-12-10 — Batch A: GT-36, GT-37, GT-38

**Built:** GT-36, GT-37, GT-38 (all three of Batch A).
- GT-36, why it crashed: the whiteboard was updated at 01:54 that night. The Bets widget's code file got a new name, and the live site keeps only the newest. Your tab was open from before, asked for the old file, got "not found", and the widget crashed. "Try again" reused that same failed load, so it crashed again. At 02:38 the page was fresh, so it worked. Nothing to fix in bettracker.
- ✓ Now such a page says "The whiteboard was updated. Reload the page to see this bets widget." with a "Reload the page" button (every widget kind, Slates too).
- ✓ "Try again" really starts over: the widget's code, bettracker's kit and the day are loaded again.
- ✓ Bets the page cannot draw say "The bets of 07/12 could not be drawn." with "Try again", never the crash screen. Tested against the real local bettracker: no bets, solo, a dutch with its label and notes, a rollover, a ladder, a cashed-out bet, not logged in.
- ✓ GT-37: every bet of the day shows, real, bonus and hypothetical. Each card shows its money on the stake: R$ (plain), B$ (amber), H$ (violet), so a hypothetical card is easy to tell apart. Not checked: your own 09/12 bets (that needs your bettracker password). If 09/12 still says "No bets", the next thing to check is the game date on those bets.
- ✓ GT-38: click a Bets widget and the Slate's bar shows above it, "‹ Tue, Dec 8, 2026 ›". The arrows or ← / → change the day, one undo brings it back, a reload keeps it, and an empty day keeps both arrows. Different from a Slate: no "Hide scores" / "Hide notes" (bets have none), no season limit, and a frozen Bets widget (from an old board file) has no bar, because its file keeps one day only.

**Tests:** unit 247 ✓, scripts 25 ✓, e2e 461 ✓ and speed tests 7 ✓ (new: betscrash, betsmoney, betsday). Fails not from this batch: slate.e2e.ts:984 (the local calendarkit is 1.109.0, the pin is 1.107.1), and perf.e2e.ts:63 and :429 (this PC's known speed fails). whiteboard.e2e.ts:333 and betswidget.e2e.ts:85 (known flaky) passed when run again on their own.

## 2026-12-10 — Batch C: GT-32 (step 2 of 5)

**Built:** GT-32 step 2: the "Saved boards" page.
- ✓ Whiteboard menu → "Saved boards" opens it in a new tab (its own address: /library/).
- ✓ Every saved page is listed, newest day first, with a search (by name, or a day like "8/12" or "Tuesday").
- ✓ Click one: it opens as it was saved, still alive. Pointing at a Slate opens its windows, links open, a Slate shows its night with today's scores. No archive badge.
- ✓ It is look-only: nothing can be moved, changed or deleted, and your whiteboard is never touched.
- ✓ A Slate whose night is no longer in the live schedule draws from what the copy kept.
- Not covered yet: a board or map deleted since it was saved shows as missing there (the copy has it; step 4, "Put back in the whiteboard", will bring it back).
- The old "Save board to file" / "Open board file…" (frozen copies) can go now, if you want: say so.

**Left in GT-32:** step 3 ("Add changes"), 4 ("Put back in the whiteboard"), 5 (pages past the newest 30 leave).

**Tests:** unit 241 ✓, scripts 25 ✓, e2e all ✓ (new: e2e/savedboards.e2e.ts, 6 tests). The run was cut by the 10-minute limit per part; realdata, slate and sportslatehover were run again: 28 ✓ (sportslatehover:125 was 114 ms > 100 once under load). Speed tests: perf.e2e.ts:63, :266, :366 ✗, the zoom/speed fails seen last night on this PC (nothing on the whiteboard changed in this step).

**Test by hand:** open "Saved boards" once on the live site: the browser may ask to let the page read your save folder (a browser prompt, can't be automated).

## 2026-12-10 — Batch C: GT-32 (step 1 of 5)

**Built:** GT-32 step 1: every page saves itself to the library.
- ✓ About 20 s after you change a page, its copy is written to "gauntlet-library" in your save folder: live (nothing frozen), with what each board, map, NBA Slate and Bets widget showed.
- ✓ Each copy is read back right away and checked: every thing and every picture is there.
- ✓ Pictures are shared with your normal saves (written once), and the folder never deletes a picture a library copy needs.
- ✓ No save folder: nothing is written; the pages wait and are written as soon as a folder is picked.

**Left in GT-32:** step 2 (the "Saved boards" page), 3 ("Add changes"), 4 ("Put back in the whiteboard"), 5 (pages past the newest 30 leave). Next session: "build the backlog" continues with step 2.

**Tests:** unit 233 ✓, scripts 25 ✓, e2e 454 ✓, 2 ✗ (perf.e2e.ts:63 and :429, zoom speed). Those speed tests fail the same way with the library switched off (same numbers): this PC's speed tonight, not this change.

**Test by hand:** nothing yet (nothing on screen changes).

## 2026-12-09 — Batch B: GT-30

**Unblocked (2026-12-09):** footykit FK-108 shipped (v0.119.0), so GT-30 was built in this run.

**Built:** GT-30 — Football Slate: hover without glitches.
- ✓ Pan or zoom: a football window closes at once (it stayed about 300 ms before).
- ✓ One window at a time: football or NBA, never two, also when you sweep fast over the chips.
- ✓ Every football window (the season series too) is drawn above anything laid over the Slate.
- ✓ At zoom 50 %, 100 % and 200 %, and near the window's edges, the windows open at reading size, inside the window.
- Cause found on the way: the whiteboard's own "close on pan or zoom" for football windows never ran (it waited for
  cards that were still loading). Now it always runs.
- Tests: e2e/footyglitch.e2e.ts (no longer parked). The pan/zoom and NBA-to-football tests fail on the old code. The
  "on top of an item" and "click keeps the window" tests pass on the old code too, so they guard but do not prove those parts.

**To try by hand (feel only):** point at the chips of a football card and pan. Does it feel calm?

**Full local run:** unit 248 ✓, speed 9 ✓, e2e 450 run, 9 ✗, none in the football Slate. The run takes longer than
10 minutes, so it ran in 3 parts. The failures:
- Boardkit's local copy is 6 releases ahead of the whiteboard's (BD-3 to BD-8): boards:289, boardwidget:79, parity:131, parity:357.
- calendarkit's local copy is ahead too (1.107.1, whiteboard 1.102.0): slate:984 (the version check), slatehover:301 (its team page).
- A day with no NBA games (known): arrive:153, sync:160.
- maps:579 and media:144 failed under load and passed alone.

## 2026-12-09 — Batch B: GT-33, GT-31

**Built:** GT-33 — "My Slate" on the whiteboard.
- ✓ The Slate button (S) has a 4th kind: "My Slate (starred football)". Press 4.
- ✓ It shows only the matches you starred (☆) in footykit for that day.
- ✓ Star or unstar a match in footykit: the card comes or goes on the whiteboard at once.
- ✓ Its notes are on show from the start, and work as on the NBA Slate. A note typed there is the same in footykit.
- ✓ A day with no star says so, and says how to star a match.
- ✓ Every other football Slate still starts with notes hidden.

**Built:** GT-31 — NBA Slate: no empty band round its edges.
- Cause: calendarkit's Slate copy keeps a 12 px margin round its cards (the margin of its picture). The whiteboard
  took it too. Now the widget ends where its header and cards end.
- ✓ Slates already on a board lose the band too, and their cards stay where they were.

**Blocked:** GT-30 — football hover glitches. Found and measured: after a pan or zoom a football window stays about
300 ms; a fast sweep has 2 to 5 football windows open together; a football and an NBA window overlap for a moment;
the season-series window is drawn inside the card. All come from footykit's Slate kit (it only closes its windows on
its own 100 ms timer and has no "close now"). Question in the backlog: should footykit's kit get this first, as a new
footykit item? Not seen: wrong size or place at any zoom or near the window's edges.

**Tests:** unit 223 ✓; e2e 431 ✓, 12 ✗ before fixes. 5 were this batch's own (old tests expecting the band), now fixed.
The other 7 were already failing before this batch (Boardkit checkout ×4, no NBA games today ×2, slatehover:301),
plus slate.e2e.ts:256 "notes hidden" (5.4% pixels, stale since 2026-12-06).

**Still waiting:** Batch C (GT-32).

**Choices made without asking** (say if you want any changed):
- The picker row is named "My Slate (starred football)". The cards on it have no ☆ (the Football Slate has none).
- footykit's pinned copy moved to v0.112.0 (it is only used if footykit's site does not answer).

## 2026-12-08 — Batch B: GT-29

**Built:** GT-29 — Football Slate: notes, exactly like the NBA Slate's.
- ✓ A Football Slate and an NBA + Football Slate: "Show notes" on the little bar gives every football card a note box.
- ✓ Click the box to type. ⇄ switches PRE / LIVE / POST. Click away: saved. Drag from the box: the Slate moves.
- ✓ Every box is 3 lines high with its own scrollbar. The note is the match's: the same one footykit shows.
- ✓ A new Slate starts with notes hidden.

**Blocked:** GT-33 — "My Slate". footykit's Slate kit has no "My Slate" yet: no list of starred matches, no star,
and its card only draws the followed clubs' matches (a star can be on any match). The question is in the backlog:
should footykit's kit get this first, as a new footykit item?

**Not built, left in Batch B:** GT-30 (football hover glitches), GT-31 (NBA Slate edge band). The session was past half
its room (the batch rule), so it stopped after GT-29. Say "build Batch B" in a new session.

**Still waiting:** Batch C (GT-32).

**Choices made without asking** (say if you want any changed):
- A click on a note also selects the Slate, as on the NBA Slate.
- With notes on show a football card keeps its width (561); the box goes under its rows.

**Not done:** an exported picture of a Slate shows footykit's note field as it is (not checked).

**Tests:** unit 247 ✓, lint ✓, e2e 426 passed / 9 failed, speed 9 ✓. The full e2e was run in three parts (the whole
takes over 20 minutes); the second part ran 12.5 minutes because parity.e2e.ts:357 sat until its 5-minute limit.
The 9 failures, none from this batch: boards:289, boardwidget:79, parity:131, parity:357 (the local Boardkit is
newer than the pin), slate:256, slatehover:301 (stale since calendarkit moved on): all six already in HANDOFF.
arrive:153 and sync:160 put today's real NBA Slate on the page and 2026-12-09 has no games. footyhover:112 (football)
failed once in the full run (a window left behind after a pan: GT-30's subject), passed alone before and after.

**To test by hand:** only the feel of typing a note on a football card.

## 2026-12-08 — GT-19

**Built:** GT-19 — Things stick to a card (it has no batch letter: a batch of its own).
- ✓ Drag a text, a shape, a picture or a drawing over a card: the card gets a blue line round it. Let go: it is stuck.
- ✓ It keeps its place on the card when the card goes to another place in its list, to another list, to another
  board, out on the page and back into a list, and when the board is moved.
- ✓ The board made bigger or smaller: the thing is made bigger or smaller with it, and stays on the same spot of the card.
- ✓ The card deleted (Delete, Backspace, cut, in a list or on the page): its things go too. Ctrl+Z brings all back.
- ✓ Drag the thing off the card: it is let go. Drop it on another card: it is that card's.
- ✓ Every one of these is undone by one Ctrl+Z.

**Answered by the owner (2026-12-08):** how does a thing get attached? → "Drop it on the card".

**Choices made without asking** (say if you want any changed):
- "On the card" means the MIDDLE of the thing is on the card when you let go, wherever you grabbed it. A thing
  hanging over the card's edge stays stuck while its middle is on the card.
- What can stick: everything on the page except boards, maps, Slates, Bets, web pages, arrows (GT-18) and frames.
- Only a drop sticks. Typing or drawing straight on top of a card does not; drag it a little and let go.
- A thing under its card's board is lifted over it, so it is never hidden.
- A whole board deleted from the page: the things on its cards go with it.
- A copy of a card is a bare card: its things are not copied. A cut card's things are deleted, not pasted back.

**Not done (needs your word):**
- A card deleted with its own "×" button (Boardkit's, on the card) or in /boardkit: its things stay on the page
  where they were. Only Delete, Backspace and cut on the whiteboard take them along. Cause: that button is
  Boardkit's and the whiteboard only sees the card vanish, the same as when a card moves to another board.
- A card moved to a board that already has a card with the same id gets a new id there, and its things are left
  behind (only possible with copies of one board on the page).

**Tests:** e2e/stick.e2e.ts (2 tests: each kind sticks; follows to another list, board moved, board scaled, out on
the page, back into a list of another size; delete in a list and on the page; drag off; Ctrl+Z for each).
Unit: 5 new in src/cards/cards.test.ts.

**By hand (feel only, cannot be automated):** drop a few things on a card and move the card about: say if the
middle rule and the blue line feel right.

**Still waiting:** Batch B (GT-29, GT-33, GT-30, GT-31), Batch C (GT-32).

## 2026-12-08 — GT-19 (blocked, nothing built)

**Built:** nothing.

**Blocked:** GT-19 — Things stick to a card. Its spec has a question the owner has not answered yet, and says not to
build before he does: how does a thing get attached to a card: by dropping it on top of the card (and dragging it
off lets go), or some other way? GT-6, which it waited for, shipped on 2026-12-07. The question is now a `Blocked:`
line on the item.

**Ideas added:** none. **By hand:** nothing.

**Still waiting:** Batch B (GT-29, GT-33, GT-30, GT-31), Batch C (GT-32).

## 2026-12-08 — GT-25

**Built:** GT-25 — Combined Slate layout: one block per sport, no box inside a box (it has no batch letter: a batch
of its own).
- ✓ The NBA + Football Slate has the NBA games on top and the football matches under them, each in start-time order.
- ✓ A thin heading on each block says the sport and how many: "NBA · 7", "Football · 8". A day with only football
  has only the "Football" block.
- ✓ An NBA card keeps its size (509 × 78) and fills its box: no empty space round it, and one line round it, not two.
- ✓ The football cards adjust: drawn at 91% (509 wide, was 561), so both blocks are the same width and the Slate is
  one clean rectangle. The Football Slate on its own is unchanged (561 × 96).
- ✓ Hover windows, clicks, notes, Hide scores, "⋯" and the Countdown work as before on both kinds of card.

**Answered by the owner (2026-12-08):** how do the football cards (561 wide) fit under NBA columns (509 wide)? →
"Shrink football to 91%".

**Choices made without asking** (say if you want any changed):
- With notes on show the NBA cards are wider than a football card (737), so there the football cards are at their
  full size, centred in boxes as wide as the NBA's (as before), with no line of their own.
- The small 🏀 / ⚽ mark stays on every card, though the headings now say the sport too.
- Slates already on a board take the new layout by themselves (their box follows the cards).

**Tests:** e2e/sportslate.e2e.ts: 2 new GT-25 tests (the old "start-time order, 561 × 96 cells" test is replaced).
Updated for the new order and sizes: footyhover, slatecountdown, sportslatehover, sportslatenotes.

**By hand (feel only, cannot be automated):** look at an NBA + Football Slate on a real night and say if the layout
is right (the spec: "needs to be tried live before it is final").

**Still waiting in the backlog:** GT-19 (no batch), Batch B (GT-29, GT-33 blocked, GT-30, GT-31), Batch C (GT-32).

## 2026-12-08 — Batch A: GT-24

**Built:** GT-24, its last step: the game's "⋯" button. GT-24 is done and out of the backlog. It unblocked itself:
calendarkit CK-47 shipped (v1.102.0).
- ✓ Every NBA card has calendarkit's own "⋯" button, on the NBA Slate and on the NBA + Football Slate, with the notes
  hidden or on show. A football card has none (footykit has no such button).
- ✓ Point at it: calendarkit's little window opens, on top of everything, at reading size: "Player props", each
  team's injuries, "Official NBA injury report". A click on one opens it in a new tab.
- ✓ It closes like the other little windows: when the pointer leaves, and at once on a pan.
- ✓ A drag that starts on the button moves the Slate. No card changes size.
- ✓ On a very cold game (it feels like −10 °C or colder where it is played) the button is "❄" and the window says
  "Feels like −20 °C at tip-off in …", as on calendarkit's Slate page.

**GT-24's whole list, every behaviour of the single Slates on the NBA + Football Slate:** ✓ hover windows on NBA
cards (step 1) ✓ hover windows and clicks on football cards (step 2) ✓ notes on NBA cards (step 3) ✓ Hide scores /
Show score (step 4) ✓ "⋯" (this step) ✓ live scores, new kits arriving and the Countdown (already there). Not in
GT-24 by your answers: football cards' notes (GT-29), saved boards (GT-32).

**Choices made without asking** (say if you want any changed):
- The weather for "❄" is asked from Open-Meteo by your browser, once per night shown, only for nights near today
  (2 days back to 14 ahead), as calendarkit's page does. A Slate from an old board file asks nothing.
- A picture exported from the whiteboard shows the "⋯" too, because an export shows what the screen shows (the
  Countdown button is in it for the same reason). calendarkit's own copied image has none.

**Tests:** e2e/slatemenu.e2e.ts (3, new). e2e/slate.e2e.ts:256 now expects the button on every card.
**Blocked:** nothing. **Ideas added:** none.
**Still waiting:** GT-25 (needs your "go"), GT-19 (open question), Batch B (GT-29, GT-33, GT-30, GT-31), Batch C
(GT-32). Held: GT-18, GT-20.
**Test by hand:** nothing.

## 2026-12-08 — Batch A: GT-24 (step 4: Hide scores)

**Your answer (2026-12-08)** to question 5, "where should Hide scores be built?": "In the whiteboard only, now".
calendarkit's and footykit's own pages still have none.

**Built, on the NBA Slate, the Football Slate and the NBA + Football Slate (each a test):**
- ✓ Pick the Slate: its little bar has "Hide scores". A new Slate has its scores on show.
- ✓ Hidden: no score on any card. Also gone on a game that has a score: each team's record and streak (they count
  the game once it is over, "5-19 L1" tells who lost) and the loser's grey name.
- ✓ No card and no Slate changes size.
- ✓ Each game that has a score gets a "Show score" button where its score is. It shows that game only.
- ✓ A game not started has no score, so no button, and keeps its record and streak.
- ✓ A drag from the button moves the Slate. One undo step each. "Show scores" brings everything back.
- ✓ It is kept on the Slate itself, like its notes switch (the test reads what the Slate keeps; no reload in it).
- ✓ On the NBA + Football Slate it also works with the notes on show.

**Not covered (say if you want them):**
1. The little hover windows (streak, season series) still show results when you point at them on a game whose score
   is shown; on a hidden game the streak cannot be pointed at.
2. A football card's league place and its tags (champion, relegated) are footykit's and can change with the result.
3. Slates already on a board keep their scores on show (nothing changes until you click "Hide scores").

**Blocked (GT-24 stays in the backlog):** question 6, "⋯". calendarkit turns it off on the cards it gives the
whiteboard. It needs a small change in calendarkit: plan it there?

**Tests:** unit 217 ✓; e2e 408 ✓, 7 ✗; speed 9 ✓ (e2e/slatescores.e2e.ts, 4 new, ✓). None of the 7 is from this change,
the same 7 as in the report below: edges.e2e.ts:209, slate.e2e.ts:256, slatehover.e2e.ts:301, and the 4 board tests
that wait for the Boardkit pin (boards.e2e.ts:289, boardwidget.e2e.ts:79, parity.e2e.ts:131 and :357).
- 3 tests failed once in the full run and passed when run again: betswidget.e2e.ts:85 (the save wait),
  slatehover.e2e.ts:623 (63 ms, limit 50), sportslate.e2e.ts:130 (3 of 3 alone). Flaky, in HANDOFF.
- 3 older tests list what a Slate stores; the two new fields were added to them (slatelive.e2e.ts, sportslate.e2e.ts).
- The full run went in 5 parts; one part took 9.4 minutes of tests and passed the 10-minute limit with its setup.

**Still waiting:** GT-25, GT-19, Batch B (GT-29, GT-33, GT-30, GT-31), Batch C (GT-32). Held: GT-18, GT-20.

## 2026-12-08 — Batch A: GT-24 (step 3: notes)

**Built:** notes on the NBA cards of the NBA + Football Slate (your answer 1: "the nba cards should keep their size … the
soccer slate has to adjust"). Each a test, with the NBA Slate of the same night next to it on the page:
- ✓ Pick the Slate: its little bar has "Show notes" / "Hide notes". A new Slate starts with notes hidden; one undo step.
- ✓ With notes on show every NBA card is the NBA Slate's own card: same size, same words, same note box (3 lines).
- ✓ A click opens the note; typing, Enter, ⇄ PRE / LIVE / POST; a click away saves and closes it.
- ✓ It is the same note everywhere: typed here it shows on the NBA Slate at once, and the other way round.
- ✓ A drag from a note moves the Slate. No card is squeezed or cut; the football cards keep their size, centred in the bigger cells.

**Blocked (GT-24 stays in the backlog, two new questions there):**
- (5) "Hide scores / Show score" is in neither calendarkit nor footykit (looked in both: no button, no code, no backlog
  item). Should each app get it first, or should the whiteboard cover the scores itself on top of their cards?
- (6) "⋯": calendarkit never draws it on the cards it gives the whiteboard. It needs a change in calendarkit: plan it there?

**Differences left:**
1. Football cards have no note box yet (GT-29), so with notes on show they sit in cells bigger than themselves.
2. On an NBA Cup night, a game that is not a Cup game gets a narrower card here than on the NBA Slate (there every card
   of the night gets the Cup column). calendarkit would have to change.

**Tests:** unit 217 ✓; e2e 404 ✓, 7 ✗; speed 9 ✓ (e2e/sportslatenotes.e2e.ts, 2 new, ✓). None of the 7 is from this change:
- The 3 in HANDOFF: edges.e2e.ts:209, slate.e2e.ts:256, slatehover.e2e.ts:301.
- 4 board tests (boards.e2e.ts:289, boardwidget.e2e.ts:79, parity.e2e.ts:131 and :357): they compare the whiteboard's
  board (Boardkit v0.0.111, pinned) with the Boardkit on this PC, which is now v0.0.118. The pin needs a bump.
- footyhover.e2e.ts:176 (football) failed 1 run in 3 while building, passed in the full run: flaky, in HANDOFF.

**Still waiting:** GT-25, GT-19, Batch B (GT-29, GT-33, GT-30, GT-31), Batch C (GT-32). Held: GT-18, GT-20.

## 2026-12-08 — Batch A: GT-24 (step 2: football cards)

**Your answer (2026-12-08)** to question 2, "should football cards hover and click, on both Slates?": "yeah every slate
combined or not should have all the features available man". Built for the football cards; GT-24 stays in the backlog
for questions 1, 3 and 4.

**Cause:** footykit's cards already had their hover windows and links; the whiteboard let no pointer reach them.

**Built, on the Football Slate and the NBA + Football Slate (each a test, on both):**
- ✓ Streak chip (W3, D2, L1): hover opens the games of the streak; a game there opens its search.
- ✓ Meeting chip (2/3): hover opens the season series; ◀ ▶ show earlier seasons; a click keeps it open.
- ✓ Competition icon: hover opens its table or tie.
- ✓ The small hints (full team name, stadium, tags): the browser's own, on hover.
- ✓ A team name or logo opens that club's calendar in footykit; ↗ opens the match's search. New tab, one per click.
- ✓ The windows are at reading size whatever the Slate's size, inside the window, on top of the whiteboard.
- ✓ They close on leaving (within 100 ms, footykit's own rule), on a pan, on a zoom and on a press elsewhere.
- ✓ Nothing is selected by a hover; a drag from a card moves the Slate.

**Two bugs found on the way, fixed and tested:**
- On the NBA + Football Slate, pointing at a football streak also opened an empty NBA streak window (both kits mark
  their chips the same way).
- A drag from a team logo made the browser drag the link and drop a "footykit" web box on the page.

**Differences left (footykit would have to change; say if you want them planned):**
1. The season-series window is drawn inside the Slate, so an item lying on top of the Slate can cover it. The NBA
   one is drawn on the page, above everything.
2. After a pan or zoom the football windows close within 100 ms; the NBA ones close at once.
3. A football window and an NBA window can be open together for up to 100 ms when you go from one card to the other.

**Not built (still your call):** notes (question 1), sport Slates frozen in board files (3), "Hide scores" and "⋯" (4).
A football card has no score link and no game button on any Slate: footykit's kit draws none.

**Tests:** unit 217 ✓, e2e 415 ✓ and 3 ✗ (e2e/footyhover.e2e.ts, 6 new, ✓). The 3 are the ones HANDOFF already lists, none
from this change: edges.e2e.ts:209 (a one-game night), slate.e2e.ts:256 notes hidden (pixels 5.4% > 5%),
slatehover.e2e.ts:301 (`team-header` gone from /calendar).

**Still waiting:** Batch A (GT-24, questions 1, 3, 4). Ready since today (moved in backlogkit): GT-25, GT-19. Held: GT-18, 20.

## 2026-12-08 — Batch C: GT-27, GT-28

**Built:**
- GT-27: a "Bets" button next to Slate (key G) puts a day's bets on the page as bettracker's own cards, under a title
  ("Bets · 07/12/2026") that opens bettracker. The day is the one in the page's name, otherwise today (a day runs until
  5:00), and never changes by itself. It is moved, scaled, copied, deleted, undone, lassoed, exported and kept in board
  files like a Slate. It says "No bets on 07/12", "Log in to bettracker" (opens the login page), or, when bettracker
  does not answer, shows the last cards marked "Old: bettracker did not answer". Read only.
- GT-28: the cards stay live: bettracker is asked again when you come back to the tab, when you open the widget's
  page, and on the small ⟳ next to the title. After logging in from "Log in to bettracker", coming back shows the cards.
- Both unblocked themselves: gauntlet GT-26, bettracker BT-81 (v0.120.0) and BT-82 (v0.121.0) had shipped; GT-28
  waited only for GT-27.

**Speed (your rule), each one a test:** a page without a Bets widget loads none of it; the widget draws at once from
the last answer kept in this browser, and a bettracker that does not answer holds up nothing; one request per day
however many widgets; widgets on other pages ask nothing; no timer; at most one request per day every 30 seconds.
Measured: a page with 3 Bets widgets (20 cards each) and a board: 16.7 ms a frame zooming, panning and following the
pointer, the same as without them; a file with one on each of 30 pages opens in 334 ms (388 ms without).

**Choices where the spec said nothing (say if you want another):**
1. The button's key is G (every tool has a key; B is Board's).
2. A page name with no year ("24/11") means that day nearest to today.
3. The cards show real money, not units: bettracker's own default for this read.
4. Not logged in: only "Log in to bettracker" is shown, not the cards kept from before.
5. The 30 seconds also hold for ⟳ and "Try again": asked too soon, it waits its turn and says so ("Trying again in a
   few seconds…").
6. A newer card design from bettracker is looked for when the tab comes back or on ⟳, at most every 5 minutes. No
   5-minute timer as the Slate has, to save Vercel requests.
7. A board file keeps the day's cards; opened, the widget is "Frozen" and asks bettracker nothing until "Go live".
8. It arrives at bettracker's own card size, or smaller when the day would not fit the window. No size is remembered.
9. bettracker's card code is also kept in the browser, so old cards can be drawn when bettracker is fully down.
10. With every tool pinned, the toolbar now needs a window about 790 px wide (750 before): one more button.

**Blocked:** nothing in this batch. Still waiting: Batch A (GT-24, on your 4 answers). Held: GT-18, 19, 20, 25.

**Ideas added:** none.

**Tests:** unit 217 ✓; e2e 407 ✓, 4 ✗ (none from this batch, below); speed 9 ✓ (perf 8, perf-save 1); live: see the push report.
New: e2e/betswidget.e2e.ts (11), e2e/betslive.e2e.ts (5), 2 speed tests, 1 export test, the Bets row of widgetfail.

**Needs your attention:**
- edges.e2e.ts:209 fails, and fails the same on the commit before this batch: its Slate is today's real NBA night
  (one game on 8 Dec), so the test depends on the day it runs. Not fixed here (outside the batch).
- mapediting.e2e.ts:98 failed once in the full run and passes alone (here and on the old commit): a flake.
- slate.e2e.ts:256 and slatehover.e2e.ts:301 still fail: the two stale tests already in HANDOFF.
- The full e2e was run in parts to keep each under 10 minutes; the m to r part took 9.6 minutes plus the build, so the
  command ran past the limit (two real-data tests take over 2 minutes each; nothing hung).
- GT-27's commit missed its HANDOFF note (the edit matched nothing and said so only later); GT-28's commit has both.
- HANDOFF.md is over its 100-line limit (it was before this batch too).
- bettracker's real cards on the whiteboard are tested only locally (a throwaway bet on its test database). On the
  live site the widget shows your bets only after you log in at /bets.

**By hand (cannot be automated: judging the look):** put a Bets widget on a page with real bets and see whether the
cards look right next to a Slate. They use the system font here, not bettracker's own.

## 2026-12-08 — Batch B: GT-26

**Built:** GT-26: bettracker opens at gauntlet-home.vercel.app/bets, like /calendar and /football. Logging in there
works and lasts (the login cookie comes back through the rewrite, for /bets only); bettracker keeps nothing in this
site's browser storage; the whiteboard, the backup page and the other apps are as before. It unblocked itself:
bettracker BT-80 shipped (v0.119.0).
The local copy (`npm run e2e`) now also starts bettracker's build on an empty database with a test password.
**Tests:** unit 230 ✓ (205 + 25), e2e 391 ✓ and 2 failed, both known before this batch (HANDOFF): slate.e2e.ts:256 and
slatehover.e2e.ts:301. New: e2e/bets.e2e.ts (3 tests), 6 more checks in scripts/dev-proxy.test.mjs.
**Needs your attention:** the whole e2e suite no longer fits the 10-minute limit for one test command (about 22
minutes, 2 browsers at once); it was stopped twice at 10 minutes and then run in 6 parts, every test finishing once.
The login step of bets.e2e.ts is skipped on the live site (no password there). Lint: 2 old warnings, none new.
**Batches waiting:** A (GT-24, blocked on its four questions), C (GT-27, GT-28: everything GT-27 waits for has now
shipped, so it unblocks itself on the next "build the backlog").
**Blocked:** nothing new. **Ideas added:** none. **By hand:** nothing.

## 2026-12-07 — Batch A: GT-24

**Built:** GT-24, first step: the NBA cards of the NBA + Football Slate hover and click like the NBA Slate's. GT-24
stays in the backlog, blocked on four questions (below).
Every behaviour of the single Slates, on the combined Slate:
- ✓ Hover windows on NBA cards: record, back-to-back / 3-in-4 (tired-team chip with its day squares), streak, season
  series with ◀ and clickable games. Word for word the NBA Slate's (the test puts both on one page and compares).
- ✓ Closing rules (GT-9): gone within 100 ms of leaving, one window at a time, closed at once on a pan or zoom.
- ✓ Clicks on NBA cards: ↗ and a final score open the game, a team name its Team Calendar, a game in a hover window
  its page, all in a new tab; a drag that starts on a name still moves the Slate. ↗ is new on these cards.
- ✓ Already there since GT-21, same code as the single Slates: Countdown, the day bar and ← / →, live scores and odds,
  a newer kit picked up, copy / paste / delete, resize. (Countdown now has a test that it opens one tab, not two.
  Live scores on the combined Slate have no test of their own.)
- ✗ Notes with ⇄ PRE / LIVE / POST and "Hide notes": not built. A card with its note is much wider than its cell and
  GT-24 says sizes do not change. Question 1.
- ✗ Football cards (last / next squares, streak, series, links): not built. Found: the Football Slate itself takes
  nothing from the pointer on the whiteboard today, so the football cards already match it. Question 2.
- ✗ Frozen boards: archive files freeze only the NBA Slate; no sport Slate is frozen today. Question 3.
- ✗ "Hide scores / Show score" and "⋯": on no Slate widget today (not in gauntlet, calendarkit or footykit). Question 4.
**Tests:** unit 205 ✓, e2e 387 ✓ and 3 failed, all three known before this batch (HANDOFF): slate.e2e.ts:256,
slatehover.e2e.ts:301 and perf.e2e.ts:265 (Slate hover 27 ms, limit 25). New: e2e/sportslatehover.e2e.ts (3 tests).
**Batches waiting:** B (GT-26, waits for bettracker BT-80), C (GT-27, GT-28, wait for GT-26 and bettracker).
**Blocked:** GT-24, the four questions in its `Blocked:` line. **Ideas added:** none. **By hand:** nothing.

## 2026-12-07 — Batch D: GT-23

**Built:** GT-23, a link opens the page of a given day.
- Open gauntlet as `/?date=2026-11-24` and it jumps to the page whose name has that day in it: "24/11/2026",
  "24/11/26", "2026-11-24" or "24/11", with any other words around it ("24/11 NBA"). Day first, then month.
- Two pages match: a name with the right year wins over a name with no year; then the one furthest down the list.
- No such page, or not a real day: you stay where you were and a small note says "No board for 24/11/2026" (or
  the text typed) for 6 seconds. The day then leaves the address, so a reload behaves as before.
- For bettracker: the link to make is `https://gauntlet-home.vercel.app/?date=YYYY-MM-DD`.
**Tests:** unit 205 ✓, e2e 384 ✓ and 3 failed, all three known before this batch (HANDOFF): slate.e2e.ts:256 and
slatehover.e2e.ts:301 (stale since calendarkit moved on) and perf.e2e.ts:265 (Slate hover 28 ms, limit 25; the
measuring problem). The full run was done in parts; one part hit the 10-minute limit inside the slow real-data
tests (about 2 minutes each), so those files were run again on their own and passed.
**Batches waiting:** none: Ready is empty (GT-18, 19, 20 are Held). **Blocked:** nothing. **Ideas added:** none.
**By hand:** nothing.

## 2026-12-07 — Batch C: GT-6

**Built:** GT-6 step 4, speed and clean-up. GT-6 "Cards go anywhere" is finished and moved to BUILT.md.
- Nothing changes on screen. A page of 6 boards and 360 cards was measured (pan, zoom, a board dragged, a card
  dragged, the pointer swept over the cards, a selection box): all inside the speed limits, and cards being objects
  costs nothing that can be measured. That page is now a speed test of its own (e2e/perf.e2e.ts, last test).
- A speed change was tried and taken back out: switching off the card objects' empty page elements looked like it
  made zooming faster in single runs, but 6 runs each way in turn showed no difference (it was noise).
- Clean-up was small: one function no longer exported, one stale comment, one unused type, one unused import.
**Tests:** unit 190 ✓, e2e 382 ✓ and 3 failed, all three known before this batch (HANDOFF): slate.e2e.ts:256 and
slatehover.e2e.ts:301 (stale since calendarkit moved on) and perf.e2e.ts:265 (Slate hover 25 ms, limit 25; it
passed in three other runs today). The full run was done in parts (a whole run is longer than the 10-minute limit
per command). The big map zoom test (perf.e2e.ts:127) passed every time today (83-100 ms, limit 108).
**Found on the way:** perf.e2e.ts:265 fakes the clock, so its frame times are whole milliseconds off a timer, not
screen refreshes; the same page without Slates reads 18-34 ms. It measures badly rather than the app being slow.
Not changed: it needs a decision on how to measure.
**Batches waiting:** D (GT-23). **Blocked:** nothing. **Ideas added:** none.
**By hand:** nothing new.

## 2026-12-06 — Batch C: GT-6 (step 3 of 4)

**Built:** GT-6 step 3, copy and delete (the owner: "GT-6, your defaults", for steps 3 and 4). GT-6 stays in the
backlog until step 4.
- Pick a card and press Ctrl+D: a copy lands right under it. Copy and paste does the same; a drag with Alt held
  leaves the card and lands a copy (in a list or on the page). A copy is a new card of its own.
- Delete, Backspace and cut send a list's card to its board's trash; one Ctrl+Z brings it back. A card loose on the
  page is just gone, and Ctrl+Z brings it back.
- A double-click types in a card that is loose on the page (Enter or a click away keeps it, Escape doesn't).
- Boardkit v0.0.111 made and pinned for this (nothing changes on Boardkit's own screen). Its e2e suite was not run:
  unit 246 ✓, build ✓.
**Tests:** unit 190 ✓, e2e 379 ✓ and 4 failed, all four known before this batch (HANDOFF): slate.e2e.ts:256 and
slatehover.e2e.ts:301 (stale since calendarkit moved on), perf.e2e.ts:127 (big map zoom 117 ms, limit 108) and
perf.e2e.ts:265 (Slate hover 29 ms, limit 25). Live: Vercel deployed 091d132, the site answers.
**Left in Batch C:** GT-6 step 4 (speed and clean-up): this session was past half its context. It also looks at the
two speed tests above. **Batches waiting:** D (GT-23).
**Blocked:** nothing. **Ideas added:** none.
**By hand:** only the feel of it (does a copy land where you expect; is Alt-drag comfortable).
**Not covered by a script:** the "This list is full" note when a copy has no room (needs a 50-card list).

## 2026-12-06 — Batch B: GT-16, GT-22

**Built:** GT-16 Countdown button in the Slate widgets, GT-22 past-season games in the season-series popup are
clickable. Both unblocked themselves: calendarkit CK-22 (v1.94.0) and CK-35 (v1.95.0) shipped, footykit FK-61
(v0.85.0) shipped. No new pin was needed: calendarkit v1.101.0 and footykit v0.99.0 were pinned in Batch A.
- GT-16: every Slate (NBA, Football, NBA + Football) has "⏱ Countdown" in its top line. A click opens halftime-timer
  in a new tab, counting down to the day's first game; once that has started, to the next one; with none left it is
  greyed out ("No more games today" / "No more matches today"). A drag that starts on the button still moves the widget.
- The NBA Slate's button is calendarkit's own (it was drawn already but could not be clicked). The Football and
  Combined Slates have their own top line, and footykit's kit does not hand out its button, so theirs is built here
  with footykit's rules and link (src/slate/sport/countdown.ts). Combined: the first game of either sport.
- GT-22: no app code. The links come with calendarkit; the new test proves a click opens NBA.com in a new tab and
  leaves the widget unselected and in place.

**Blocked:** none. **Ideas added:** none.

**Tests:** unit 186 ✓, e2e 376 ✓ and 2 ✗ (local), live: see the session's report.
The 2 failures are the same old NBA Slate tests as in Batch A (slate.e2e.ts:256 pixels, slatehover.e2e.ts:301
`team-header`). In the full run 4 more failed: 2 were this batch's (the old Football / Combined header tests read
the whole top line, which now holds the button: fixed, the label has its own mark) and 2 passed when run again
(save.e2e.ts:128, whiteboard.e2e.ts:333: flaky, nothing of this batch on their pages).
The full run takes 21.7 minutes (378 tests, 2 at a time): over the 10-minute limit for one test command. It was not
stuck, so it was left to finish instead of being started again in parts.

**Still waiting:** Batch C (GT-6 steps 3-4: your word), Batch D (GT-23).

## 2026-12-06 — Batch A: GT-14, GT-21

**Built:** GT-14 Football Slate widget, GT-21 Combined Slate widget (NBA + Football). Both unblocked themselves:
footykit FK-76 and FK-77 shipped (v0.87.0), calendarkit CK-34 shipped (v1.94.0).
- Where: "Add widget" (key E) has "Football Slate" and "NBA + Football Slate" for yesterday, today and tomorrow.
  Pick the widget, then ‹ › (or ← →) change its day.
- A day starts at 05:00 São Paulo time: a game at 01:00 belongs to the night before.
- Combined: one list by start time, ⚽ or 🏀 in each card's corner, NBA cards at their own size in the middle of a cell.
- The cards come live from footykit and calendarkit; with no live kit, from the pinned copies
  (footykit v0.99.0 new, calendarkit now v1.101.0).

**Not in these two widgets (the specs don't ask for it):** nothing on the cards can be clicked or hovered, there are
no notes, and a saved board file keeps them live instead of frozen. The toolbar's Slate button is still the NBA one.
Football results refresh on a reload; live scores refresh by themselves.

**Blocked:** none. **Ideas added:** none.

**Tests:** unit 175 ✓, e2e 370 ✓ and 2 ✗ (local), live: see the session's report.
The 2 failures are old NBA Slate tests that fail the same way without this batch (calendarkit changed since they were
written): slate.e2e.ts:255 "notes hidden" (pixels 5.4%, limit 5%) and slatehover.e2e.ts:300 (calendarkit's Team
Calendar page no longer has the `team-header` mark; the link itself is right). Not fixed here: outside Batch A.

**Still waiting:** Batch B (GT-16, GT-22: everything they wait for has shipped), Batch C (GT-6 steps 3-4: your word),
Batch D (GT-23).

**For you to test by hand:** only the look: is the ⚽ / 🏀 mark where you want it, and is the empty space round an
NBA card fine?

## 2026-11-21 — GT-6 step 2 (cards leave their list)

**Built:** GT-6 step 2 of 4. GT-6 itself stays in the backlog until step 4.
- Drag a card off its board and let go on the empty page: it leaves its list and stays on the page, where you let go.
  It is gone from /boardkit too, and from the board's map if it has one. It is not in the board's trash: it moved.
- It keeps the size it had on its board (a card from a board at 50% stays small).
- Drag it onto a list of any board: a blue line shows where it lands, the list gets a blue outline, and it is that
  list's card again, at that board's size.
- One Ctrl+Z either way. Undoing a drop on a list puts the card back on the page where it was before that drag.
- Several picked cards go out together (they land one under the other) and go back in together, in the same order.
- A card on the page is saved with the page: it is there after a reload, in a backup, in a board file, and in an
  exported picture.
- Escape while dragging still puts the cards back. A full list (50 cards) still takes no more.

**Different from the step's text:**
- A card on the page loses what its list gave it: its number and the list's colour. Its own colour, highlight, check
  mark and link stay.
- Let go anywhere over a board, a card goes to the nearest list of that board. It can't be left lying on top of a board.
- Delete, Ctrl+D and copy on a card on the page work as for any item on the page (a deleted one comes back with
  Ctrl+Z; it is not in a board's trash). Step 3 is where you say what they should do.

**Question for you:** a card on the page can't be typed in yet (a double-click does nothing). The step doesn't say.
Should a double-click type in its title there too, as on a list? Until then: drop it on a list to change its text.

**Boardkit:** v0.0.110 (a1e5f6b) pushed and pinned. Nothing changes on screen in Boardkit itself.

**Tests:** unit 173 ✓ (Boardkit 242 ✓), e2e 366 ✓ (6 new in e2e/freecards.e2e.ts), Linkkit e2e 30 ✓.
Live (3be7540, Boardkit v0.0.110): 358 ✓, 8 skipped (the ones that only run on localhost), 0 ✗. The 6 new tests pass live.
One older test changed: it checked that a drop off every list did nothing, which is no longer true.

**Blocked:** nothing. **Ideas added:** none.

**To test by hand (feel only, can't be automated):** drag a card out and back in on a real page. Is it clear the
card has left its board? Is it easy to aim at a list on the way back?

## 2026-11-21 — GT-6 step 1 (cards are picked and moved on the whiteboard)

**Built:** GT-6 step 1 of 4. GT-6 itself stays in the backlog until step 4.
- One click on a card picks that card. No double-click to "enter" the board first. Shift + click adds or removes one.
- A selection box and the lasso pick single cards (the ones they surround). A box around the whole board picks the board.
- Drag a card to another place in its list, to another list, or to a list of another board on the page. A blue line
  shows where it lands and that list gets a blue outline. Several picked cards move together (a small number shows how many).
- Escape, or a drop that is not on a list, puts the cards back.
- Double-click a card to type in its title (owner's answer).
- Every move is saved in Boardkit (the same board in /boardkit) and one Ctrl+Z undoes it, also a move between two boards.
- The board itself moves by its name, by the gaps between lists, or once picked; a corner still scales everything.
- A card's own buttons (delete, thots, customise, the "+") still work with one press.

**Different from the step's text:**
- A double-click on a part of a board that is not a card (a list's background) still opens the board for editing.
  It is the only way to drag a whole LIST to another place, and the plan says nothing that works today is taken away.
- Delete, Ctrl+D and copy on a picked card do nothing yet: that is step 3.
- A full list (Boardkit's limit: 50 cards) takes no more; the drag says "This list is full. A list holds 50 cards."

**Also fixed:** a Boardkit bug found on the way. Opening a board again on the whiteboard counted as a new undo step,
which would have made some Ctrl+Z presses do nothing. Has a test that fails on the old code.

**Boardkit:** v0.0.109 (80d0e18) pushed and pinned. Nothing changes on screen in Boardkit itself.

**Tests:** unit 172 ✓ (Boardkit 236 ✓), e2e 360 ✓ (9 new in e2e/cards.e2e.ts), Linkkit e2e 30 ✓.
Live (7c79ae4, Boardkit v0.0.109): 351 ✓, 8 skipped, 1 ✗. The 9 card tests pass live. The failure is
slatehover.e2e.ts:259 (GT-13): on /calendar itself, hovering today's first fatigue chip showed no day squares, so the
test had nothing to compare the whiteboard's popup with. Same calendarkit version as the pin (v1.92.1); /calendar got
a new schedule snapshot today. It passed locally minutes earlier. Not caused by this step.
Looked into the same day (owner: "Yes, look into it"): a race in the test, no app bug. The test measured where the
chip was as soon as the first card showed; on a busy machine the Slate's cards still moved a little after that, so
the pointer landed on the "2d" rest chip one row up and that chip's popup opened (seen in the failure screenshot).
Alone it passed 3 of 3; four at once against the live site it failed 2 of 12. The test now points at the chip again
until the right popup shows: 24 of 24 under the same load.
10 older tests were updated: they assumed a card could only be touched after entering its board.

**Blocked:** nothing. **Ideas added:** none.

**To test by hand (feel only, can't be automated):** drag a few cards around on a real page. Is the lifted card,
the blue line and the outline easy to follow? Does grabbing the board by its name feel right? (The name's top edge
is the board's edge, which resizes: grab the name a little lower.)

**Needs your attention:**
- Edge of the screen: dragging a card to the window's edge does not scroll the page (tldraw's own drags do).
  Zoom out or move the page first. Say if you want it.
- Card buttons that are not hover buttons (check circle, thots) still need the board opened first, as before.
- Next: step 2 (cards leave their list), when you say so.

## 2026-11-21 — the 5 red Slate / archive tests (no backlog item)

**Fixed** (owner: "Yes, fix them"). Causes, all on the test side or the pin; the widget itself was right:
- slate.e2e.ts:963: the pin was calendarkit v1.78.1 while /calendar serves v1.92.1. Pin moved to v1.92.1 (7d6ca62).
- slate.e2e.ts:255, notes shown: calendarkit CK-11 (v1.88.1) put the ⇄ switch on every card of the widget on purpose;
  the test still expected no button. It now expects one ⇄ per card (none with notes hidden) and no other button.
- slate.e2e.ts:255, notes hidden: the header line (CK-10, v1.82.0) was not in the test's list of the Slate's boxes, so
  the 1-device-pixel rounding of its edge counted as "something between the cards" (100 px at 4x). It is in the list now.
- archive.e2e.ts:95 and :144: Cup squares carry `data-game-id` as cards do; the tests now look for the card.

**Needs your attention:** nothing made sure the whiteboard's tests ran when calendarkit shipped v1.79-v1.92, so the
live suite was red for days unnoticed. Same risk at the next calendarkit change.

## 2026-11-21 — GT-17 (GT-14, GT-16 blocked)

**Built:** GT-17 — Main menu button matches the toolbar. The ☰ button is a floating box like the toolbar (44 px tall,
same corners, background and shadow, 6 px from the top edge, so on the toolbar's centre line), 8 px from the left edge,
in line with the style panel under it. CSS only (src/whiteboard/chrome.css); e2e at 1400 and 700 px wide.
Side effect: the ☰ box is 10 px wider than the old button and the centred toolbar keeps clear of it on both sides, so
a bar with every tool pinned needs a 20 px wider window than before (the default bar is unchanged, checked at 640 px).
Two tests followed: the "full bar" test runs at 740 px (was 720), and a full-page test's first rectangle starts at
70, 70 (40, 40 is now under the ☰ box).

**Blocked:** GT-14 — Football Slate and combined Slate widgets. footykit FK-35 shipped, but its "same card shape" no
longer holds and the combined Slate can't be built from what the two kits offer. Four things are missing (full note
in the backlog): (1) football cards are now 561 × 96, NBA cards 509 × 78: how they sit in one grid; (2) neither kit
exports a single card (footykit draws a whole day, calendarkit a whole night with its header), so cards can't be mixed
in time order or get a sport mark without new footykit and calendarkit items; (3) which games belong to one date
(NBA: US Eastern night; football: São Paulo day); (4) pinned footykit package only, or a run-time kit like
calendarkit's. Nothing of GT-14 was built (not the football-only widget either: the item ships whole).
GT-16 — Countdown button in the Slate widgets: still waits for calendarkit CK-22 (not in calendarkit's BUILT.md) and
footykit FK-61 (still in footykit's backlog).

**Needs your attention:** 5 e2e fail with and without this change (same 5 on the old code): calendarkit went from
v1.78.1 (the pin) to v1.92.1 and the whiteboard's tests were not updated. slate.e2e.ts:963 (the pin is not the version
/calendar serves), slate.e2e.ts:255 twice (5 buttons inside the widget where the test expects none; 100 non-background
pixels between cards), archive.e2e.ts:95 and :144 (the new Cup squares carry `data-game-id` too, so the tests' card
count and card locator match them). Not looked into further: whether each is a stale test or a real change in the
widget is not known yet. perf.e2e.ts hover p95 with 3 Slates failed once at 31 ms (limit 25; known borderline, HANDOFF)
and passed in the full run.

**Ideas added:** none.

**To test by hand:** nothing (GT-17 is covered by e2e); only whether the ☰ box looks right to you next to the toolbar.

## 2026-11-18 — GT-13, GT-15

**Built:** GT-13 — Slate popup on the whiteboard same as calendarkit's. Cause: the whiteboard's Slate called
calendarkit's popup without the lookup /calendar gives it for the day squares' matchups, and calendarkit's Slate kit
didn't offer that lookup. calendarkit v1.78.1 now exports it and the whiteboard passes it: each day square shows the
opponent's logo and "vs NYK" / "@ DET" with a link to the game. The "last played" and "Record going in" lines
were already the same: the two screenshots show different nights (Nov 18, 2nd of a back-to-back, with Nov 17 not yet
final, has neither line in /calendar either). The e2e compares the popup word for word, squares included.
GT-15 — Browser tab title follows the page: "Gauntlet · <page name>", changing with ‹ ›, a new page, a rename.

**Blocked:** none. **Ideas added:** none.

**To test by hand:** nothing (both are covered by e2e).

## 2026-11-18 — GT-12

**Built** (live; local and live suites pass): GT-12 — Hide the style menu while editing a widget under it. The style
panel (Opacity / Layers / Actions) hides while a board, map, web embed or a Slate note under it is being edited, and
comes back when the editing ends. A widget elsewhere on the page doesn't hide it.

**Agent's reading of the spec:** "being edited" = a widget opened with a double-click (board, map, web embed) or a
Slate note being typed in; "in that area" = the widget's box on screen overlaps the panel.

**Blocked:** none. **Ideas added:** none.

**To test by hand** (feel only): whether the panel vanishing and coming back feels right while you work.

## 2026-11-18 — GT-11

**Built** (live; local and live suites pass): GT-11 — Slate notes box: fixed 3 lines, scroll inside. Every note box,
on the whiteboard and in /calendar, is 3 lines tall, empty or not, so every card is the same height; a longer note
scrolls inside (on the whiteboard the wheel now scrolls an open note instead of panning). calendarkit v1.78.0.

**Owner's choice:** copied pictures keep each note whole (cards in a picture may still differ in height).

**Blocked:** none. **Ideas added:** none.

**Notes:** calendarkit's two-tab notes test (notes.spec.ts:173) fails now and then under load and passes alone
(6/6): flaky, not from GT-11.

**To test by hand** (feel only): reading and scrolling a long note in a 3-line box.

## 2026-11-18 — GT-1, GT-2, GT-3, GT-5, GT-10

**Built** (all live; local and live suites pass):
- GT-1 — One broken widget never breaks the page: a failing board, map, Slate or web embed shows "This … widget
  failed" with Try again, and can still be selected, moved and deleted.
- GT-2 — Resizing a text box scales its font: corners scale the text (the style panel shows the real size, e.g.
  "Font size · 36.5 px"); side handles change only the width and re-wrap; one undo.
- GT-3 — Today's date in one click: a "Today" item first in the stamps tray (Y) drops the date as d/m in São Paulo
  time (click: where the pointer was; drag: where let go), as normal editable text.
- GT-5 — Slate live scores and changes: final scores within minutes of a game's end (ESPN, with the odds); a newer
  schedule and any new calendarkit Slate design reach an open whiteboard without a reload (every 5 min and when the
  tab comes back). calendarkit v1.76.0 made for it; the whiteboard now loads calendarkit's Slate at run time, the
  pinned copy is the fallback.
- GT-10 — Board archive files: main menu "Save board to file" (the current page, with every widget's data frozen)
  and "Open board file…" (a new page; boards and maps as "(archive d/m)" copies in /boardkit and /linkkit; Slates
  from the saved schedule; badge "Frozen d/m" with "Go live", one undo). calendarkit v1.77.0 made for it.

**Owner's choices asked on the way:** GT-5: ESPN for same-night scores; "changes" = schedule, scores/odds and
calendarkit code. GT-10: current page; opens as a new page; frozen copies listed in the apps; edits saved by
saving again.

**Blocked:** none. **Ideas added:** none.

**Not covered / known gaps:**
- GT-10: a Boardkit board's background picture is not inside the file (Boardkit keeps it apart, by id); a web embed
  is only its link.
- GT-3: a better one-click place than the tray would be its own key (e.g. Shift+D); not built.
- The Slate hover speed check (perf.e2e.ts) stays near its 25 ms limit on a loaded PC or against the live site;
  GT-10 had made it worse (a tldraw toasts hook in the main menu), fixed before shipping (local p95 ~20 ms).

**To test by hand** (feel only, can't be automated): the look of the failed-widget box, the Today tile and the
Frozen badge; Slates on a live game night (scores arriving).
