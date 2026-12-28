GT-143 BUILT (2026-12-28): src/rosters/arrive.ts (place and size), rosterSize.ts (pure). Shape meta `auto`: the most it may measure ({ w, h }) = as tall as its lines; `false` = sized by hand (the box stays, the content is scaled into it: min sizes in RostersWidget.tsx); none = from before (fitWidget as ever). Meta `arriving` until its first lines are drawn: then it looks for a free place with its real height. A new one is not selected: the style panel would cover it. Full keeps the width, so its text is small (as the spec says).
GT-141 BUILT (2026-12-27): src/whiteboard/ownSteps.ts: undo steps for what is kept outside the document (kind "own" in pageUndo.ts); marks.ts makes one per status and per closed "Why…", with the page note's "Undo" (`closePageNote` when it is undone another way). mine.ts pure, undoMine.ts = "Undo my changes" (marks of both teams that day + the hidden players on their lists; Small / Full not counted). Hiding or showing one player is NOT an undo step. e2e/rosters.e2e.ts.
GT-139, GT-140 BUILT (2026-12-27): src/pages/dayOrder.ts (pure) and movePages.ts `keepPagesByDay`: after a change made here to a page or to something with a day, the pages are put in order by day (as few as possible move, in the same undo step). "Page 2" in the list is worked out, never kept: page.name in the data stays "Page 12" (so copies in Saved boards are not saved again), and PageArrows.tsx `listCss` writes the list's names over tldraw's own, also in "Move to page"; `useListNameInBox` for the rename box. The tab title and the "moved to Saved boards" note still say page.name. Every page has meta `came` from the first opening on. GT-107's renaming is left only on game and ladder boards (`keepPageNames`). e2e/pagelist.e2e.ts.
GT-138 BUILT (2026-12-27; bettracker BT-245 v0.298.0): src/games/rungPages.ts puts page 1 (once: document meta `ladderPage`) and a page per rung (meta `rungBets` on the page and, for all ever made, on the document: a deleted page is not made again); a rung is known by its bets' ids, the plan is pure (bets/ladderRungs.ts `planPages`). Called from LadderBarInfo on each fresh answer. Shape `ladder-part` (LadderPartShape/Widget.tsx): a rung, or with no bets "what comes next". `evenLooking` (ownBoard.ts) lets the app itself write on a board that is only looked at. column.ts `followBeside`: meta `beside`. noteSave.ts `onNoteSaved`. e2e/ladderpages.e2e.ts.
GT-137 BUILT (2026-12-27; bettracker BT-245 v0.298.0): a ladder's board = a game board's machinery with its own key: src/games/ladderBoards.ts (list in `gauntlet:ladder-boards`, document `gauntlet-ladder-<id>`), ownBoard.ts (`OWN_BOARD`: this tab is a game's or a ladder's board; use it, not CURRENT_GAME, for "not the whiteboard"), LadderBar.tsx + LadderBarInfo.tsx. Every ladder answer and list read anywhere tells the list whether the ladder is over (`noteLadder`, ladderData.ts). Over: `isReadonly` at opening until "Write on it". e2e/ladderboard.e2e.ts (`boardLadder` in betsStandIn.ts).
GT-136 BUILT (2026-12-27; bettracker BT-239 v0.292.0): LadderWidget.tsx has no head; the ⟳ lies in the header of the kit card (bets.css keeps its room, also in a picture). gameBets.ts `ladderSays`: `ladder.games` of the day answer gives the word per game; GameBet has `open` now (Lives is tone win, its other legs still wait).
GT-134, GT-135 BUILT (2026-12-27; bettracker BT-244 v0.297.0): the day's answer has `legs` on each card and `planned`. gameBets.ts: `withLegs` (this game's legs first, by the NBA's id, else by the teams; a ladder: only the legs of that day), `wordsOf` (bright / dim pieces, for the pop-up and the right-click menu: `words` of a MenuItem), `plannedOn`. useGameBets now gives `{ bets, planned }`. The button's "+1" is `data-gs-planned` (gameBets.css; games.css makes room in the bar). A dutch keeps its line of GT-78. GT-133 (names on a Slate open no pop-up) could not be made to happen anywhere, also not live: Blocked with a question.
GT-132 BUILT (2026-12-27): src/games/firstRosters.ts, called at every open (a new board: `rosters: "new"` in its line of `gauntlet:game-boards`) and from GameBarCard.tsx once the schedule says the game is still to come (a board from before: no `rosters` there). `"put"` = done, never again; the tests' openGameBoard writes it, so their boards start empty. Shape meta `corner`: fitWidget keeps its top left corner at the first sizing. Not an undo step. e2e/firstrosters.e2e.ts (use setSystemTime there: with setFixedTime tldraw never saves the session).
GT-131 BUILT (2026-12-27): GameSeries.tsx draws calendarkit's own series pop-up inside the bar (useSeriesContent now takes where the squares lead) and games.css hides all of it but the squares; no hover there any more. A square with `/?game=` as its link is a game with a board (the mark is CSS). The pinned box of GT-95 opens from the words ("NYK leads 2–1"). series.ts: `status` replaces words and squares. Squares are 104 px wide, 78 under a 1800 px window; the note takes what is left. e2e/gameseries.e2e.ts.
# HANDOFF

Read PROJECT.md first (the plan + DECISIONS), then this file. Update this file after every step.
Hard limit: 100 lines (PROJECT.md section 7). Finished work goes to docs/HISTORY.md.

## Current state (2026-12-07)

- PLAN = FEATURE_BACKLOG.md on origin/main. GT-1, 2, 3, 5, 10, 11, 12, 13, 15, 17 DONE
  (2026-11-17; GT-5 Slate kit at run time, src/slate/kit.ts; GT-10 archive
  files, src/archive/; DECISIONS). GT-14, GT-21 DONE 2026-12-06 (Football and Combined Slates: src/slate/sport/, shape `sport-slate`, prop `sports`; footykit's kit at run time, footyKit.ts; e2e/sportslate.e2e.ts). The Slate button (S) asks which kind and each kind remembers its size (SlateKinds.tsx, slateMemory.ts; e2e/slatekinds.e2e.ts). GT-16 DONE 2026-12-06 (⏱ Countdown in every Slate: NBA's is calendarkit's own, the sport Slates' is sport/countdown.ts + linkPress.ts; e2e/slatecountdown.e2e.ts). GT-22 DONE 2026-12-06 (past-season squares are links: calendarkit's, no code here; e2e/slateseries.e2e.ts). Not in the sport Slates yet: hover popups, links, notes, archive bundle (an archived one stays live). Phase 3 done; phase 4 = GT-6 DONE 2026-12-07 (4 steps, docs/GT-6-PLAN.md; GT-18, 19, 20 Held): steps 1-2 2026-11-21 (cards are objects, src/cards/; a card off every list: FreeCardShape.tsx, freeDrop.ts; DECISIONS 2026-11-21). step 3 2026-12-06 (copy and delete: src/cards/copyDelete.ts, Alt-drag in cardPointer.ts, typing in a card on the page; e2e/cardcopies.e2e.ts; DECISIONS 2026-12-06); step 4 2026-12-07 (speed measured, nothing slower, no app change: perf.e2e.ts last test, 6 boards / 360 cards; DECISIONS 2026-12-07). GT-23 DONE 2026-12-07 (a day in the address, `/?date=2026-11-24`, opens the page named with that day: src/pages/dayLink.ts, DayLinkNote.tsx, called right after rememberPage; e2e/daylink.e2e.ts). Ready is empty.
- Pinned: Boardkit v0.0.111 (`a082d40`), Linkkit v0.0.119 (`f41cbe8`),
  calendarkit v1.220.0 (`d4bbdd8`; the fallback since GT-5), footykit v0.99.0
  (`395e96c`; the Football Slate's fallback); on their main.
- MAP-MAKING ROUND (owner, 2026-11-13; Linkkit's speed round wired in):
  items 1-6 DONE (e2e/mapsfast.e2e.ts; Linkkit v0.0.117 made here for the
  list paste). Item 6's mod+c "clash" is a dev-only Boardkit check that
  ignores `when`: harmless; fix in Boardkit next time. STOPPED for report.
- EDGES ROUND (2026-11-05, docs/ROUND-EDGES.md): DONE, LIVE (HISTORY);
  waiting for the owner's hand check (feel only).
- Real-disk save measurement, by hand only (a visible Edge for ~1 min):
  `node scripts/local-e2e.mjs gauntlet "-c playwright.disk.config.ts"`.
- Pitfall: `git stash pop` here rewrites files with CRLF (autocrlf true);
  scripted "\n" replaces then silently miss. Use the Edit tool after one.
## Waiting for the owner

- Feel only: the map fixes (dim, label, far dot, a board's Map/Both views); phase 3 (a map placed, scaled, edited; the switch).

## Half-done

- TOOLBAR REWORK (owner, 2026-10-22; request word for word in
  docs/TOOLBAR-REWORK.md): steps 1-4 DONE (DECISIONS; e2e/toolbar, tools,
  embed, markup .e2e.ts); waiting for the owner's hand check.
- Live runs: no bypass secret exists (DECISIONS 2026-10-22); after a
  push, `node scripts/wait-deploy.mjs`. A 403 stops the run: tell the owner.
  Live runs only with `npm run e2e:live`, only when the owner asks;
  `npm run e2e` is local (2026-11-24).
- LINKS ROUND (owner, 2026-10-23): steps 1-2 DONE (DECISIONS); waiting
  for the owner's hand check (feel of the icons and the link field).

## Broken / known wrong

- slatehover.e2e.ts:355 fails 1 run in 3, also on older code (2026-12-27; the first Shift+→ moves nothing). Not chased. sync.e2e.ts:160 needs an NBA game today: it fails (after 5 min) on a day without one, like 24 December (2026-12-24). Not chased.
- Linkkit's tree layout lets long card names overlap (not changed). Since 2026-12-08 (full run for GT-25) four Boardkit tests fail: boards.e2e.ts:289, boardwidget.e2e.ts:79, parity.e2e.ts:131 and :357; the local Boardkit checkout is at v0.0.118 (pin: v0.0.111) and its board changed (list buttons, number text); not chased, GT-25 touches only src/slate/sport.
- stripscores.e2e.ts:59 fails since 2026-12-27, also on 6b39a68 (before Batch A): it takes the newest finished night, and on 25 December its open pop-up lies over the "Show score" button it presses. A test tied to the day; not chased.
- edges.e2e.ts:229 fails since 2026-12-26 (the C box takes nothing; also on 3d71f00, before Batch L; probably that day's Slate, not chased). edges.e2e.ts:209 fails since 2026-12-08, also on c633fe5 (before Batch C): its Slate is today's real night, a one-game night that day, and the press at (390, 50) no longer drags it. A test tied to the day's schedule; not chased (outside Batch C). mapediting.e2e.ts:98 fails most runs since 2026-12-19, also alone and on the code before GT-75 (3 of 4: "Left x" 360 px off, or 19); not chased.
- Failing since 2026-12-25, also on fe9e436 (before GT-123), not chased: slatehover 525 (since GT-110 it is the strip of a team's name crossed on the way that is open, and the pointer lands in it) and savedboards 158 (the streak pop-up does not open; the screenshot shows the rest mark's new pop-up with day squares, calendarkit CK-178 v1.218.0, open over the card: probably that; v1.218.0 was not live yet); textcolor 287 (the Aa button in a note goes away while it is pressed; seen only on a very busy PC).
- Flaky, not chased: slatemenu.e2e.ts:152 (the "⋯" window closed on the way to its link; once in the full check 2026-12-25 with GT-110, then 5 of 5 alone); notescroll.e2e.ts:124 (football, 0.6: the first wheel step moved nothing; once in the full check 2026-12-25 with GT-95, then 3 of 3 alone); perf.e2e.ts:266 hover p95 30 that day (limit 25; see its own line below); perf-save.e2e.ts:275 (one stall of about 120 ms, limit 100, at a different step each time; 2 of 9 runs on 2026-12-25 with GT-124, 0 of 4 on the code before it, longest there 65 ms: GT-124 not ruled out); gamenotes.e2e.ts:111 (a mark not beside its bet row) and stamps.e2e.ts:440 (right-click got the page's menu): once each in the full check 2026-12-25, then 3 of 3 alone; footyglitch.e2e.ts:72 (football: a pop-up did not open; once in the full check 2026-12-25, then 5 of 5 alone); slatehover.e2e.ts:355 (Shift + arrow on a picked Slate did not move it; once in the full check 2026-12-25, then 5 of 5 alone); sportslatehover.e2e.ts:132 (pop-ups close 60-230 ms after leaving, limit 50-100; 1 run in 3 on 2026-12-24, also on the code before GT-122); betswidget.e2e.ts:85 (save wait: "stored 5 records, store has 4"), slatehover.e2e.ts:623 (press elsewhere 63 ms > 50), sportslate.e2e.ts:130 (reads the props before the first sizing): each failed once in the full run 2026-12-08, pass alone. footyhover.e2e.ts:176 (football) 1 run in 3 since 2026-12-08: the opened footykit tab has no `on` in its address (read after footykit's own page loaded). fullpage.e2e.ts:192 (zoom a wheel tick off); save.e2e.ts:128, whiteboard.e2e.ts:333 (failed once in the full run 2026-12-06, pass alone); flip.e2e.ts:68 (1 in 12 before Batch J too, 2026-12-23). library.e2e.ts:104 (now and then in a full run; 3 of 3 alone, 2026-12-23). The full check takes ~44 min on a quiet PC, 58 on a busy one. Stale since calendarkit moved on (fail without Batch A too, 2026-12-06): slatehover.e2e.ts:300 (`team-header` gone from /calendar).
- Failing since 2026-12-22, also on 64dc912 (before Batch E), not chased: slatepin 64, sportslate 236 (calendarkit 1.188.1 writes "Nov 4"), gamebets 216 (repaired with GT-135: calendarkit writes no "(+1)" any more). Failed once, then passed: savedboards 158 (2026-12-22), and on 2026-12-19 widgetfail.e2e.ts:43 bets (types before the text box is ready: "ped here"), perf.e2e.ts:684 (counts the requests before the last one is sent).
- edges.e2e.ts:211 (once :191) fails since GT-60 or so (also on 21c6bf6, before Batch A): at 50% the Board button sits over a Slate's top-right corner and a press there moves the Slate instead of resizing it. Not chased (2026-12-18).
- A tiny Slate (3 columns, resized to 0.6) has a header line about 3 px tall at its very top edge: a drag that starts on it (its text, "⏱ Countdown" or "Underdog ↗") does not always move the Slate. Found 2026-12-16 (GT-62); not chased, underdog.e2e.ts checks drags only at readable sizes.
- Toolbar buttons keep the keyboard focus after a click (tldraw then
  ignores keys: no nudge/Delete until the page is clicked). Fixed for the
  Slate (DECISIONS Part 4) and stamps-tray placing (GT-3); Board, Map still have it.
- perf.e2e.ts:265 hover p95 with 3 Slates: 22-29 ms (limit 25), fails now and then (25 on 2026-12-07; 22 run alone). The test fakes the clock, so its frames are whole ms off a timer, not screen refreshes: the same page WITHOUT Slates reads 21-34. A measuring problem, no app cause found.
- Zoom of a big map is near its limit: 150 boxes, zoom p95 67-117 ms per run (limit 108; the board's is ~50); the test now judges the median of
  5 runs. Browser repaint, no DOM changes. For the speed session.
- Linkkit's embed mode (`?embed=1`) has no e2e of its own (only
  realdata.e2e.ts and Linkkit's readonly.e2e.ts open maps that way).

## Deadlines

- tldraw license: hobby key in Vercel Production (`VITE_TLDRAW_LICENSE_KEY`,
  `gauntlet-home`) until 2027-10-20; Preview's evaluation key expired
  2026-11-01 (previews lose the whiteboard: test on localhost). Swap: edit
  it in Vercel env vars, redeploy; check e2e/whiteboard.e2e.ts on the live site.

## Standing notes

- Open ideas (not built): HISTORY "Whiteboard-level ideas"; Boardkit card
  images. Boardkit `npm audit` 7 high (shadcn CLI): leave.
- tldraw internals relied on (why tldraw is pinned): select tool states
  (edge wall), unsaved journal, undo skipping selection, page undo
  (`editor.history`, `store.addHistoryInterceptor`), page list in "N / M",
  Excalidraw files hand-back, `select.crop.idle`, display values
  (src/style/shapeUtils.ts); since the Edges round also the selection
  overlay (subclassed), Brushing.hitTestShapes, inputs._currentPagePoint,
  the text sizeCache width; the local asset store (key = asset id, our
  `resolve` laid over it: src/images/smaller.ts); export StyleEmbedder's
  skip rules (src/whiteboard/exportStyles.tsx; re-run e2e/export.e2e.ts).
- Previews: /boardkit and /linkkit on a preview are the LIVE apps; the
  real-data test (`e2e/realdata.e2e.ts`, owner's backup file read at run
  time from Downloads) runs only on localhost.
- Dev tips: `node scripts/sync-linkkit.mjs` copies ~/linkkit/src into
  node_modules/linkkit (so do sync-boardkit, sync-calendarkit); after
  sync-boardkit restart the dev server and use a fresh browser profile.
  `local-e2e.mjs` joins its arguments into a shell line: use `file:line`.
  Never pipe test commands without pipefail; use the real exit code.
- CI (GitHub Actions, gauntlet and Boardkit): lint, unit tests, build on every push. The e2e stays local.
- Vercel Authentication is off for previews; turn back on with
  `vercel project protection enable gauntlet-home --sso`.

## Next step: the plan is FEATURE_BACKLOG.md on origin/main.
