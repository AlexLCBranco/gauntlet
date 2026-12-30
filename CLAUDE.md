# Gauntlet — context for Claude

## Testing policy

Automate every check that can be automated: unit, integration, and end-to-end
with Playwright, using throwaway data the test creates and deletes itself. Never hand the owner a manual checklist for something a
script can do. Manual steps only for what truly can't be automated (browser
permission prompts like folder pickers, and judging feel/usability). Keep
those to the minimum, say why each one can't be automated, and give one short
step at a time.

**Vercel requests are a budget** (owner, 2026-11-24: the free plan's 1M CDN
requests a month are shared by all his projects, and going over pauses them
all; a full live Playwright run costs thousands of requests). Every page,
file, API call and prefetch on the live site counts; local runs cost nothing.
- The full Playwright suite runs locally (against a local production build),
  never against the live site unless the owner asks for it.
- Commands: `npm run e2e:all` is the full check before a push (see "Test runs").
  `npm run e2e` is the local run of some tests (scripts/local-e2e.mjs builds and
  serves a local copy; `npm run e2e -- e2e/x.e2e.ts` for some files).
  `npm run e2e:live` is the only command that reaches the live site: only when
  the owner asks. playwright.config.ts has no default site and refuses any
  site not on this PC without it (scripts/e2e-site.mjs).
- After a push the live site gets only a small smoke check (it loads, the
  version, one throwaway create + delete): tens of requests.
- Check the live `/version.json` at most every 30 s and stop once it shows the
  new version; don't browse the live site when a local run shows the same.

Tests and scripts run headless and close every browser window and process
they open, even on failure. After any run, no test window may be left open
on the owner's PC.

## Test runs (owner, 2026-10-20)

Same policy as above (automate everything); this is how often to run what.

- While working on an item: only that area's tests + unit tests.
- Before pushing: the full check ONCE (below). After deploying: the live run once.
- **The full check is one command (GT-118):** `npm run e2e:all`, in the background, once per batch, on a clean tree
  (commit first). Never run the whole suite another way or cut it into parts by hand. It waits for its turn on this PC by
  itself (scripts/full-check.mjs), makes one build, starts the servers once, then runs the unit tests, the e2e files in
  six fixed parts and the speed tests last (scripts/e2e-all.mjs). It takes the place of wrapping each command by hand and
  of the 10-minute limit, for the full check only: every other test command keeps the 10 minutes.
- Each part has its own limit, twice its slowest time (`PARTS` in scripts/e2e-parts.mjs; change both together). A part
  over it is stopped and named. Never start it again without finding out why.
- The report's test line ends with the minutes from the command's last lines ("full check 43 min").
- The parts' times, in minutes, three rounds on 2026-12-23 → limit. Rounds 1 and 2 on a quiet PC; in round 3 other
  repos' sessions were working at the same time (almost every test took longer), so a normal check is about 44 min:
  unit 0.4, 0.4, 0.8 → 2; e2e a-c 5.1, 5.0, 6.8 → 14; d-h 4.5, 4.6, 7.0 → 14; i-o 5.0, 5.3, 10.3 → 21;
  p-r 9.5, 9.5, 13.2 → 27; s 9.7, 9.6, 9.9 → 20; t-z 2.6, 2.6, 2.8 → 6; speed 5.7, 5.8, 5.9 → 12.
  The whole check: 43, 44, 58. The whole command stops at 135 (`--limit` in package.json).
- Three runs in a row only when deliberately checking whether one test is flaky.
- Linkkit's suite only when a change touches Boardkit, Linkkit, or the link
  between them.
- Flaky test with no app cause found within ~30 minutes: mark it skipped with
  a one-line reason in HANDOFF and move on. A test that catches a real app bug
  is never skipped.
- Reports: results in one line (e.g. "unit 88 ✓, e2e 94 ✓, live ✓"); details
  only for failures.

## Feature backlog, built list and ideas (owner's standing workflow, updated 2026-11-15)

Three lists, never mixed:
- `FEATURE_BACKLOG.md`: planned work only. Nothing built is ever in it. It is the only list of planned work:
  "next", "queued" or "plan" sections in other docs are history, not the plan.
- `BUILT.md`: shipped work only, newest first.
- `IDEAS.md`: ideas the owner mentioned that are not planned (maybe later, maybe never). Never built from directly.

The owner's messages. Always read the lists from `main` on GitHub, never from your local checkout or branch
(Claude Code sessions run on a branch made at session start, so `git pull` there does NOT bring in backlog
items added later): run `git fetch origin main`, then read with `git show origin/main:FEATURE_BACKLOG.md`
(same for `BUILT.md` and `IDEAS.md`). Before building, merge `origin/main` into your branch.
- "build what's planned" / "build the backlog": build only the items under Ready in `FEATURE_BACKLOG.md` on
  `origin/main`. If there are none, say "Backlog is empty" and stop. Never build from `IDEAS.md`, `PLAN.md` or
  any other doc, and never fill gaps in a spec with your own defaults: ask.
- "what's planned" / "what's in the backlog": read `FEATURE_BACKLOG.md` only. List each item as
  `GT-n — title — one plain sentence on what changes in the app`. Build nothing.
- "what's built" / "what shipped" (maybe "since <date>" or "last N"): read `BUILT.md` only and list it.
- "ideas" / "what ideas": read `IDEAS.md` only and list it as `I-n — idea`.
- "next batch" / "build the backlog": the top batch only, then stop (see "Batches"). "build Batch X": that batch
  only. "next": the top item only. "build GT-n": that item only.
- "promote I-n": cut it from `IDEAS.md` and add it at the bottom of Ready in `FEATURE_BACKLOG.md` with the next free
  GT ID and a `From I-n` line. Build it only if the owner also asks for that.

Before building, list the IDs and titles you are about to build, in plain words.

When an item ships: in the same commit/PR as the code, cut it from `FEATURE_BACKLOG.md` and add it at the top of
`BUILT.md` under that day's `## <YYYY-MM-DD>` heading (one heading per day, newest first) as
`- GT-n — title`, then at most one plain sentence on what the owner sees. An item is never in both files. IDs are
never reused. Work shipped without a backlog item (a direct request, a fix) gets the same line without the ID:
`- title`. Housekeeping the owner can't see (handoff notes, pins, test-only or CI fixes, docs) goes under a
`### Internal` subheading at the bottom of that day, not in the main list. The same format is used in every one of
the owner's repos, so backlogkit can merge them into one `ALL_BUILT.md`.
Follow this file's other rules (branches, tests, version bump) as usual.

When the owner mentions something that isn't to be built now (an aside, "later", "someday", "maybe"), add it at the
bottom of `IDEAS.md` as `- I-n — the idea in plain words (YYYY-MM-DD)` and say so in the report. Never put an idea
in the backlog yourself.

If an item is unclear or blocked, don't guess: leave it in `FEATURE_BACKLOG.md` with a `Blocked:` note saying what's
missing, and continue with the next one. Don't add, rewrite or reorder backlog items yourself; only remove shipped
ones, add `Blocked:` notes and turn them into `**Unblocked**` lines (see "backlogkit formats"). End with a short report: built / blocked / ideas added / what the owner must test by
hand (only what couldn't be automated). Also save that report at the top of `REPORTS.md` (newest first: date, item IDs, the report text) in the same commit, so the owner's Claude chat can read it without a paste. A pasted prompt overrides this section.

Guard: `scripts/check-lists.mjs` runs with the checks (before `npm test`) and fails if an ID is both planned and built, an
ID repeats, or package.json's version has no `BUILT.md` entry. Fix the lists, never the check.

`ALL_BUILT.md` (every repo's built list) and `ALL_BACKLOG.md` (every repo's planned items) live in backlogkit
(https://github.com/AlexLCBranco/backlogkit), built daily by its `all-built` workflow from every repo on GitHub.

## Batches: one session builds one batch (owner's rule, 2026-12-05; same text in every repo)

Why: a session that builds many items fills its context, gets summarised, forgets its own earlier decisions and
costs the owner far more usage. Short sessions are cheaper and make fewer mistakes.
- "build the backlog" / "next batch": build the top batch only, then stop. "build Batch X": that batch only.
  "next": the top item only. "build <ID>": that item only.
- Every item under Ready in `FEATURE_BACKLOG.md` has a `**Batch:** <letter>` line right under its `**In short:**`
  line. Batches are chosen in Claude chat when the spec is written (2 to 4 items that touch the same part of the
  app). The items of a batch sit together in the file, in build order. Never change a batch letter or move an item
  between batches. An item with no `**Batch:**` line is a batch of its own. Items outside Ready have no batch.
- "The top batch" is the batch of the first item under Ready that is not blocked. One session builds one batch and
  nothing else. When the batch is closed out, stop, even if the owner's first message said "build the backlog" and
  even if there is room left. The report names the batches still waiting.
- Blocked items in the batch are skipped as usual (or unblock themselves, where this file has that rule) and stay
  in the backlog with their batch letter.
- The build runner's sessions (rule of 2026-12-28; the message says "The build runner started this session"): the IDs
  the message names are the whole job. Items of the same batch with a `Blocked:` line are left out on purpose; they are
  not a difference. Nobody will answer a question, so never end on one: a question for the owner goes in that item's
  `Blocked:` line. If a named ID is not under Ready on `main`, or is still blocked, leave it, build the other named ones,
  and list what was left and why at the end of the report. Build nothing only when none of the named items can be built.
- The chain message (backlogkit BL-86; it starts with "Build these batches one after another"): the chat that gets it is
  a foreman and builds nothing itself. For each batch the message names, in that order, it starts one fresh sub-agent
  (never a fork: a clean memory is the point), tells it which batch and IDs to build by this file's rules, and waits
  until it is done, touching nothing in the folder meanwhile. The sub-agent is that batch's one session: its own full
  check, one push, its report in `REPORTS.md`. It must not end its turn before the check has ended and the push is done:
  it starts the check in the background, writing to a log, and looks at that log in one waiting command.
  Items the message calls stuck are left out on purpose; they are not a difference. The foreman keeps only the ten
  lines of each report and never answers a `Blocked:` question. It checks on `origin/main` that the batch really was
  pushed, and stops the chain at the first batch that was stopped, failed its check or built nothing. It also writes
  the chain's two lines, at the top of `REPORTS.md` (make the file if there is none), each a heading with nothing under
  it, committed and pushed at once and alone. backlogkit reads them (BL-87), so keep them exact; an item with no batch
  is named by its ID:
  before the first batch `## <YYYY-MM-DD> — Chain started: Batch A, Batch Q, BD-9`, and at the end
  `## <YYYY-MM-DD> — Chain ended: built all 3` or
  `## <YYYY-MM-DD> — Chain ended: built A, Q · stopped at BD-9: <why, in one sentence>` ("built none" when none was).
- Never work through an auto-compact. If the session's context is past about half, or it has been summarised once,
  finish the item in hand, close out what is finished, stop, and say which items of the batch are left.
- One item at a time: finish an item and commit it (code, version bump, lists) before touching the next. Never
  leave edits of the next item in the tree while testing or pushing the one before.
- After editing a list file (`FEATURE_BACKLOG.md`, `BUILT.md`, `IDEAS.md`, `REPORTS.md`), check with `git diff --stat`
  that it really changed before you commit: an edit can fail silently (it has, on Windows line endings).
- Tests while building an item: only that item's own tests. The repo's full check (everything this file asks for
  before a push) runs once per batch, on a clean tree, before the push.
- Never start a test command in watch mode. Give every test command a time limit of 10 minutes; if it is still
  running then, stop it, find out why, and say so in the report.
- Only one full check runs on the PC at a time (backlogkit BL-76). At closeout, run each command of the full check as
  `node scripts/full-check.mjs "<command>"`, in the background: it first waits for another repo's check to end. The
  10 minutes count from its "Running now" line, and it stops the command itself then. Tests while building an item do
  not go through it. If it waited, the report says so ("waited 12 min for calendarkit's check"). The script is the same
  in every repo: change it in backlogkit only.
- Closeout, once per batch: full check, one push, one live version check if the repo has a live site (inside the
  Vercel budget, where this file has one), the lists and the report as this file asks, then a report to the owner
  of at most ten lines.
- Where the repo has a `REPORTS.md`, the report's heading there names the batch:
  `## <YYYY-MM-DD> — Batch A: <the IDs built>` (backlogkit reads it).

## backlogkit formats (owner's rule, 2026-11-19; same text in every repo)

backlogkit (the owner's site that shows every repo's lists) reads these lines; keep them exact.
- Specs: every item in `FEATURE_BACKLOG.md` has, as the first line under its `### ID — title` heading,
  `**In short:** <one plain sentence: what the owner will see change, no code words>`. If nothing visible changes,
  say so ("Nothing changes on screen: ...").
- Blocked: a `Blocked:` line means the item can't be built yet. "build the backlog", "next batch" and "next" skip
  blocked items (they stay where they are) until they are unblocked. There are two kinds (rule of 2026-11-24):
  - It waits only for other items: write it with no question, naming each item's repo and ID, like
    `Blocked: waits for footykit FK-76, calendarkit CK-34`. It unblocks itself: on "build the backlog", "next batch",
    "next" or "build <ID>", look each one up in that repo's `BUILT.md` on GitHub's `main`. When all have shipped,
    replace the line with `**Unblocked (YYYY-MM-DD):** footykit FK-76 shipped (v0.87.0)` (every item, with its
    version) and build the item in that same run; say so in the report. Otherwise it stays blocked.
  - It asks the owner something: write the question with a "?". It waits on the owner, even when every item named in
    it has shipped. An answer replaces the line with `**Answered (YYYY-MM-DD):** <the question> → <the answer>`; from
    then on the item is built normally.
  Every item an item needs first must be written by ID in its `Blocked:` line, also when the line is mainly a question
  to the owner: backlogkit's Stuck section and Build order page only see the IDs written there, and say when they
  have shipped.
- Ideas: every idea in `IDEAS.md` ends with one reason tag saying why it isn't planned: `[why: waiting]` waits on
  something (a data source, a key or account, another feature, an outside event; the idea's text says which),
  `[why: decision]` needs the owner to decide something, `[why: too-big]` needs splitting first, `[why: later]` not
  important yet, `[why: never]` probably never. Tag only from what the owner said; if he gave no reason, leave the tag
  off (backlogkit shows it under "No reason yet"). The owner can also set it from backlogkit.

## A 5-year-old must understand it (owner's rule, 2026-11-20; same text in every repo)

Everything the app shows must be easy for a 5-year-old to understand in one read: rules, labels, statuses, buttons,
help, empty states and errors. Short sentences, everyday words, no jargon or abbreviations left unexplained, one idea
per line, and a worked example with real data where it helps. If the owner has to look something up outside the app,
or ask what something on screen means, the feature is not done. Applies to every feature.

## Deploying (backlogkit BL-74, 2026-12-22)

Vercel allows 100 deployments a day for all the owner's projects together, so its automatic deployments are off for `main`
(`vercel.json`). The `deploy` workflow (`scripts/deploy.mjs`) starts one per push through a Deploy Hook (secret
`VERCEL_DEPLOY_HOOK`), unless the push only changed list files (`FEATURE_BACKLOG.md`, `BUILT.md`, `IDEAS.md`, `REPORTS.md`).
- A push of only list files puts nothing live, so there is no new deployment or commit to wait for after it.
- A red `deploy` check means that push is not live. By hand: GitHub → Actions → deploy → Run workflow.
- Never write `[skip ci]` in a commit that changes the app: it skips the `deploy` workflow too.
- A workflow that pushes to `main` itself (`GITHUB_TOKEN`) starts no other workflow: it must run `scripts/deploy.mjs`.
