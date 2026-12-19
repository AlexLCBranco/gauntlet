GT-75 BUILT (2026-12-19): src/library/page/PickBoard.tsx is what /library/ opens on ("?month=2026-11"; months in src/library/month.ts, shared with Calendar.tsx). fromAddress (flip.ts) gives null with no ?date / ?open (or a file that is gone) = pick a board. main.tsx: `all` ("‹ All boards") goes to the month of the board shown, `seen` marks it; changing month replaces the address. SavedBoard's chunk (tldraw) loads right after the month shows; its CSS resets fonts and h1, so .lib-all sets its own. A week with no board is a 34px row. Marks are written before leaving (`leave`). Tests open a board with openNewest (e2e/savedDays.ts). e2e/pickboard.e2e.ts.
GT-74 BUILT (2026-12-19): SavedBoard.tsx: .lib-stage fills the window; .lib-top (absolute, z-index 10; the stage is 0) holds the line (.lib-bar, DayGames inside), the notes and the pens. Hidden = data-line="hidden", kept in gauntlet:library:line (src/library/page/line.ts); the bar stays mounted (Send's Undo). --lib-line-h (ResizeObserver) puts the side panels under the line. e2e/topline.e2e.ts.
GT-73 BUILT (2026-12-19): BoardButtons skips CURRENT_GAME. Back = backAddress: /?date=<day>&from=game; dayLink.ts openDayLink with from=game stays on the tab's page when it is of that day and is silent on a miss. GameBar.tsx GameName: ‹ › (stepGame, round and round) and the night's list (portal, .gs-bar-night). PageArrows addPage + "+ Add a page" (game boards only). ☰ was level only once GT-72 dropped the toolbar's doubled offset. e2e/gameclean.e2e.ts.
GT-72 BUILT (2026-12-19): src/games/GameBar.tsx (the bar, --gs-bar-h 72px in games.css; the whiteboard's top starts under it) + GameBarCard.tsx (lazy; calendarkit's SlateCopy of the one game, laid out wide by CSS only; same hooks as SlateWidget: useSlateHover, ScoreCovers (now takes `show`), CardBetCounts, useNoteScroll). hover.tsx/popupAim.ts accept .gs-game-bar beside .tl-shape. oldCard.ts drops GT-60's onlyGame card on every open. Hidden score: gauntlet:game-boards[id].hideScore (carried from the Slate that opens it, or from the old card). The toolbar is position:fixed inside tldraw's contain:strict, so its top counts from the whiteboard, not the window. e2e/gamebar.e2e.ts.
GT-71 BUILT (2026-12-19): src/bets/gameBets.ts (pure) matches a day's cards to games from their `game` text ("A @ B · C @ D"), by a copy of bettracker's team names (its boxScore.ts). src/slate/CardBets.tsx: useGameBets (betsData's shared day), CardBetCounts (puts data-gs-bets on the kit's "⋯" buttons, gameBets.css draws the number; MutationObserver only on days with bets), GameBetLines (useGameLinksPopup's `extra`, moved on top by CSS order). betsData: askForSlate reads with PLAIN_READER, so a Slate never loads the betkit; askForWidget skips its first request when a Slate just asked. Links: /bets?day=&sel=<card key>. A rollover is only on the day its card is on in bettracker. e2e/gamebets.e2e.ts. GT-72's header must keep the "⋯" inside a root given to CardBetCounts. scripts/leftovers.mjs killLeftovers: finished runs only. BETTRACKER_DIR = a private clone when another session works in bettracker (a shared folder's builds clash).
NEW TABS (2026-12-19, owner: "nothing here is clickable"): found in his own Chrome: every `window.open` is refused (null, also from a bare button with user activation; it was his AdBlock extension: paused on the site, the tabs open), a link's click is not. src/links/newTab.ts installNewTabs (main.tsx) makes window.open(url, "_blank", "noopener") click a link, so tldraw and the kits are covered too. e2e/newtab.e2e.ts refuses window.open as his Chrome does. GT-70 BUILT (2026-12-18): calendarkit pin 45b3c02 (v1.166.0; CK-114 took its Countdown out of the kit). Gone: sport/countdown.ts (+test), CountdownButton and starters in SportSlateWidget, .gs-sport-countdown (Underdog's pill is now .gs-sport-underdog), .ck-slate-countdown-link rule, calendarkit.ts countdownName, e2e/slatecountdown.e2e.ts. e2e/nocountdown.e2e.ts. GT-69 BUILT (2026-12-18) without CK-116: src/slate/matchupAt.ts finds the "@" (home row's .ck-slate-at) and writes the matchup address itself; hover.tsx opens it, holdPick holds the pick; e2e/matchupat.e2e.ts. CK-116 is no longer needed.
GT-68 FIX (2026-12-18, owner: clicks inside do nothing): holdPick CONTENT is now only what a click is for (a[href], button, HOVER_CHIPS, notes), so a plain part of a card picks the Slate on the press again; click slop 4 px (tldraw's own drag distance) there and for hover.tsx's pins (was 2: a 3 px slip lost the pop-up); tldraw's onLongPress (500 ms) is skipped while a pick is held (it started a move of nothing, so the drag died). GT-68 BUILT (2026-12-18): src/widgets/holdPick.ts holdWidgetPicks (Whiteboard onMount): a plain press (select tool, no modifier, widget not already picked) on a widget's CONTENT (Slates: .ck-slate-card, .fk-card, .gs-board-button, a[href], button; Bets/Stats: a[href], button; their cards take no pointer events, a press there is tldraw's pick) holds the selection (beforeChange on instance_page_state) until it moves > 2 px (pickForDrag); a click selectNone()s on release. Took over GT-63's chip hold in hover.tsx (pin click logic stays). Cause of the flash: tldraw picks on press; a note click then hid the panel (hideForEditing), a link/Board click dropped or kept it. e2e/styleflash.e2e.ts watches every frame (rAF + MutationObserver).
GT-67 BUILT (2026-12-17): pop-ups' insides clickable on the whiteboard. Cause (probed, e2e at 0.6/1/1.6): football's were all fine; NBA: (1) calendarkit's day-strip tip ("4in6", .ck-tooltip-days) lets the pointer through all but its squares, so on the way to a square the pointer hovered chips under it and their tip replaced it (0.6); dateBar.css now gives that tip pointer-events (a plain tip still lets it through); (2) a diagonal trip into the streak pop-up's top link crossed the next chips (1, 1.6). src/slate/popupAim.ts installPopupAim (one set of window capture listeners, from useSlateHover + useFootyPopups): a trip starts on the last chip pointed at (or the pop-up) while an AIMED pop-up is open and lasts while each pointermove gets closer to it; mouseover/mouseout onto chips crossed are stopImmediatePropagation'd, then told (synthetic mouseout+mouseover) when the pointer turns away or rests AIM_MS 120. Bets/Stats: no pop-ups (native titles only). e2e/popupclicks.e2e.ts.
# HANDOFF

Read PROJECT.md first (the plan + DECISIONS), then this file. Update this file after every step.
Hard limit: 100 lines (PROJECT.md section 7). Finished work goes to docs/HISTORY.md.

## Current state (2026-12-07)

- PLAN = FEATURE_BACKLOG.md on origin/main. GT-1, 2, 3, 5, 10, 11, 12, 13, 15, 17 DONE
  (2026-11-17; GT-5 Slate kit at run time, src/slate/kit.ts; GT-10 archive
  files, src/archive/; DECISIONS). GT-14, GT-21 DONE 2026-12-06 (Football and Combined Slates: src/slate/sport/, shape `sport-slate`, prop `sports`; footykit's kit at run time, footyKit.ts; e2e/sportslate.e2e.ts). The Slate button (S) asks which kind and each kind remembers its size (SlateKinds.tsx, slateMemory.ts; e2e/slatekinds.e2e.ts). GT-16 DONE 2026-12-06 (⏱ Countdown in every Slate: NBA's is calendarkit's own, the sport Slates' is sport/countdown.ts + linkPress.ts; e2e/slatecountdown.e2e.ts). GT-22 DONE 2026-12-06 (past-season squares are links: calendarkit's, no code here; e2e/slateseries.e2e.ts). Not in the sport Slates yet: hover popups, links, notes, archive bundle (an archived one stays live). Phase 3 done; phase 4 = GT-6 DONE 2026-12-07 (4 steps, docs/GT-6-PLAN.md; GT-18, 19, 20 Held): steps 1-2 2026-11-21 (cards are objects, src/cards/; a card off every list: FreeCardShape.tsx, freeDrop.ts; DECISIONS 2026-11-21). step 3 2026-12-06 (copy and delete: src/cards/copyDelete.ts, Alt-drag in cardPointer.ts, typing in a card on the page; e2e/cardcopies.e2e.ts; DECISIONS 2026-12-06); step 4 2026-12-07 (speed measured, nothing slower, no app change: perf.e2e.ts last test, 6 boards / 360 cards; DECISIONS 2026-12-07). GT-23 DONE 2026-12-07 (a day in the address, `/?date=2026-11-24`, opens the page named with that day: src/pages/dayLink.ts, DayLinkNote.tsx, called right after rememberPage; e2e/daylink.e2e.ts). Ready is empty.
- Pinned: Boardkit v0.0.111 (`a082d40`), Linkkit v0.0.119 (`f41cbe8`),
  calendarkit v1.102.0 (`600b40d`; the fallback since GT-5), footykit v0.99.0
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

- Feel of the map fixes (dim, label, far dot, a board's Map/Both views).
- Phase 3 hand test (feel only): a map placed, scaled, edited; the switch.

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

- Linkkit's tree layout lets long card names overlap (not changed). Since 2026-12-08 (full run for GT-25) four Boardkit tests fail: boards.e2e.ts:289, boardwidget.e2e.ts:79, parity.e2e.ts:131 and :357; the local Boardkit checkout is at v0.0.118 (pin: v0.0.111) and its board changed (list buttons, number text); not chased, GT-25 touches only src/slate/sport.
- edges.e2e.ts:209 fails since 2026-12-08, also on c633fe5 (before Batch C): its Slate is today's real night, a one-game night that day, and the press at (390, 50) no longer drags it. A test tied to the day's schedule; not chased (outside Batch C). mapediting.e2e.ts:98 fails most runs since 2026-12-19, also alone and on the code before GT-75 (3 of 4: "Left x" 360 px off, or 19); not chased.
- Flaky, not chased: betswidget.e2e.ts:85 (save wait: "stored 5 records, store has 4"), slatehover.e2e.ts:623 (press elsewhere 63 ms > 50), sportslate.e2e.ts:130 (reads the props before the first sizing): each failed once in the full run 2026-12-08, pass alone. footyhover.e2e.ts:176 (football) 1 run in 3 since 2026-12-08: the opened footykit tab has no `on` in its address (read after footykit's own page loaded). fullpage.e2e.ts:192 (zoom a wheel tick off); save.e2e.ts:128, whiteboard.e2e.ts:333 (failed once in the full run 2026-12-06, pass alone). The full e2e run takes ~22 min. Stale since calendarkit moved on (fail without Batch A too, 2026-12-06): slate.e2e.ts:255 notes hidden (pixels 5.4% > 5%), slatehover.e2e.ts:300 (`team-header` gone from /calendar).
- Flaky, not chased (each failed once in the full run 2026-12-19, then passed on repeat): widgetfail.e2e.ts:43 bets (types before the text box is ready: "ped here"), perf.e2e.ts:684 (counts the requests before the last one is sent).
- edges.e2e.ts:191 fails since GT-60 or so (also on 21c6bf6, before Batch A): at 50% the Board button sits over a Slate's top-right corner and a press there moves the Slate instead of resizing it. Not chased (2026-12-18).
- A tiny Slate (3 columns, resized to 0.6) has a header line about 3 px tall at its very top edge: a drag that starts on it (its text, "⏱ Countdown" or "Underdog ↗") does not always move the Slate. Found 2026-12-16 (GT-62); not chased, underdog.e2e.ts checks drags only at readable sizes.
- Toolbar buttons keep the keyboard focus after a click (tldraw then
  ignores keys: no nudge/Delete until the page is clicked). Fixed for the
  Slate (DECISIONS Part 4) and stamps-tray placing (GT-3); Board, Map still have it.
- perf.e2e.ts:265 hover p95 with 3 Slates: 22-29 ms (limit 25), fails now and then (25 on 2026-12-07; 22 run alone). The test fakes the clock, so its frames are whole ms off a timer, not screen refreshes: the same page WITHOUT Slates reads 21-34. A measuring problem, no app cause found.
- Zoom of a big map is near its limit: 150 boxes, zoom p95 67-117 ms per
  run (limit 108; the board's is ~50); the test now judges the median of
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
- CI (GitHub Actions, gauntlet and Boardkit): lint, unit tests, build on
  every push. The e2e stays local.
- Vercel Authentication is off for previews; turn back on with
  `vercel project protection enable gauntlet-home --sso`.

## Next step: the plan is FEATURE_BACKLOG.md on origin/main.
