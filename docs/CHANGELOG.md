# Changelog (the site and its machinery)

The AI's changes to the games are logged separately in `data/changes.json` (the evolution page).

## Publish fix — 21 Dec 2026 (no version change: the site is unchanged)

- **A finished AI run no longer gets stuck at the merge.** Run 7 passed every check, then GitHub refused the merge
  ("not mergeable"), most likely because the workflow asked about two seconds after its last push. The publish step now
  waits until GitHub has the latest commit and says it can merge, and tries again for about 2½ minutes
  (`tools/evolve/publish-pr.sh`). If it still can't, the run fails with a plain message and the pull request stays open.
- **Leftover pull requests really are closed now.** The 15 Dec entry below says `evolve.yml` does this, but that change
  never reached the workflow file; only the notes were committed.
- New check, `bash tests/publish.sh` (a few seconds, pretend GitHub), also run by the Tests workflow.
- Rig: the "home with lots of games" check waits for the tiles to be laid out before measuring them. On 21 Dec it
  measured too soon at 4K on GitHub's slower machine and failed `main` although the site was fine.
- Restore point: `f3bad40` (no backup tag: a Claude cloud session can't push tags).

## 1.4.1 — 21 Dec 2026

- **Road Hopper and Planet Guardian start from the carousel again** (reported by Stuart: Road Hopper wouldn't
  start, either version). The games were fine and worked from the tiles; in the carousel their play buttons took
  no clicks or taps, on any screen. It began when run 6 added a 12th game: the 4th and 10th cards then sat exactly
  side-on to the ring that held them, and the browser never sends clicks to such a card. Each card is now turned
  on its own instead; it looks the same (`place()` in `assets/home.js`).
- On the Fold held sideways, the carousel's AI buttons ran off the edge of the narrow cards; those cards now use the
  short button labels the small tiles already had.
- Rig: on every device, every game's play buttons must be pressable when its card is at the front of the carousel.

## Publish fix — 15 Dec 2026 (no version change: the site is unchanged)

- **Run 6 (Vine Swing) is live**, started by hand after the rig fix below. It passed every check but couldn't open
  its pull request: pull request 5 from a held-back attempt was still open on the same branch, so it published
  straight to `main` and its log entry has no pull request link. `evolve.yml` now closes a leftover pull request
  on the branch before opening a new one.
- The live site is at `https://horizonqltd.com/RetroArcade/` (github.io redirects there). The docs and the rig's
  `--url` example now say so; with the github.io address the rig stopped in the hosted checks. Live site checked
  with `--quick`: 1,014 passed.
- A red "Tests" run on 15 Dec (commit `7d3f22d`, branch `ai/run-006`) had no jobs: GitHub reacting to pull request 5
  closing when run 6 reached `main`. Nothing was tested or failed; the fix above stops it recurring.
- No backup tag for the workflow change: a Claude cloud session can't push tags. Restore point: `7d3f22d`.

## Rig fix — 14 Dec 2026 (no version change: the site is unchanged)

- **Run 6 had been held back four times (27 Nov, 29 Nov, 6 Dec, 13 Dec) by our test, not by the AI.** The
  "home with lots of games" check expected the carousel to read "1 / 51", a number fixed for 11 games; every
  run 6 added a game, so it read "1 / 52". The check now counts the real games plus the 40 pretend ones.
  Checked with `--quick` on `main` (1,036 passed) and on run 6's branch with 12 games (1,074 passed).

## 1.4.0 — 11 Dec 2026

- **Game controllers.** Every game now opens through `play.html?p=<side>/<page>`, a thin page that holds
  the game in a frame and turns a controller into the keys the game already knows (`assets/pad.js`):
  D-pad or stick to move, A fire/start, X spare fire, B second button, START pause, A on the game-over
  card plays again. SELECT (or the 🎮 button) opens the controller settings and pauses the game: choose
  which button does what, invert up/down and left/right, and which stick moves (left, right or both).
  Kept per device (`retro.pad`). The game pages in `original/` and `enhanced/` are unchanged.
- **Home page with a controller:** the D-pad moves a yellow box over the buttons, A chooses, B closes;
  in the carousel left/right (and LB/RB) turn it. ⋮ → 🎮 Game controller opens the same settings.
- **Mouse wheel turns the carousel**, one game per notch (Stuart).
- **Opened from ApolloMaths:** when the parent page lends `window.RetroHost` (`{allowAI, exit()}`), the home
  page shows ◀ Back, drops links that leave the site, and with `allowAI:false` shows only the original
  games (no AI versions, no log); `play.html` refuses an AI game by its address too.
- Rig: controller checks (laptop and phone), every game on both sides starts with A and pauses with
  START through `play.html`, the wheel, and the hosted page with AI allowed and hidden.

## 1.3.1 — 27 Nov 2026

- **Run 5 published** (Planet Guardian: its own cast, a living planet and a kidnap alarm). It passed every
  check, but its pull request couldn't merge because `main` moved on during the run (run 4's cost fix
  and 1.3.0 were pushed meanwhile, and both touched the log and `version.json`). Moved onto the latest
  `main` and re-tested with the full rig.
- **Publish step fixed for good:** if `main` has moved on by the time a run finishes, the workflow
  rebuilds the run on top of it (`tools/evolve/onto-main.mjs`): the run's files are kept, the log gets
  this run's entry added to main's, and `version.json` keeps main's version with the run's number.
- **No game is ever retired** (Stuart). The brief says so and the rule check rejects a run that
  removes a game; `retired_games` must be empty.

## 1.3.0 — 27 Nov 2026

- **A new game every month.** The scheduled run on the first Sunday of each month is told to create a
  new game; other Sundays the AI decides. By hand: focus `new-game`, as before.
- **More room for a new game:** new-game runs get 250 steps and $15 unless you type other numbers
  (blank budget/steps now mean "the default", 150 and $10 otherwise).
- **The pitch:** a new-game run starts with 2–3 one-line ideas and picks one; the log shows them
  ("The ideas it considered"). The rule check rejects a new-game run with no new game or no ideas.
- **Home page ready for many more games** (nothing retired): tiles keep filling one screen while they
  can, then scroll inside the page with as many columns as fit (7 on Stuart's 1908 window, 2 on a
  phone). The carousel swaps its dots for a "3 / 24" counter past 16 games. ⓘ panel says when the next
  run is a new game.
- Rig: "home with 51 games" checks on every device (40 pretend games).

## 1.2.3 — 27 Nov 2026

- **Run workflow → "game" box takes the game's name** ("Planet Guardian", any case, or a clear part such
  as "pinball") as well as its id. Two manual runs had stopped in seconds because "planet guardian"
  isn't the id (`guardian`). If nothing or more than one game matches, the run stops with a plain
  message listing the choices. The log entry records the id.

## 1.2.2 — 27 Nov 2026

- Rig fixes (test timing only; no change to what the games must do). Run 4 was held back by two false
  failures, neither in `enhanced/`:
  - **Original Invaders at 4K "didn't start from a key press".** The intro ignores a fire key that is
    already down on its first frame; on the slow CI machine the rig pressed before that frame. The rig
    now waits for the attract screen to draw, then allows up to 2 s for the game to act on the press.
  - **Home page "request failed: …/hopper.mp4".** Chrome cancels preview-video downloads part-way
    (`net::ERR_ABORTED`) when a video is paused or swapped. That is no longer counted as an error;
    any other failed request still is.
- **AI run 4 published by hand (Stuart's go-ahead, 27 Nov).** Its work (music for every game, an options
  panel with a left-handed controller) was untouched: rule check and full rig (1,725/1,725) re-run on it
  with the fixed rig, then `tools/evolve/finalise.mjs` did the usual log, archive, pictures and clips.
  Cost/steps/minutes in the log come from the run's own summary line ($1.53, 43 steps, 17 min).

## 1.2.1 — 16 Nov 2026

- Search no longer matches the names of commercial classics (Stuart: "a little too obvious"); names and
  descriptions only. The alias list and the AI's `inspired_by` field are gone, and the AI's brief now
  says not to mention commercial titles anywhere on the site.
- Wide games (Planet Guardian, 800×450) show whole at the top of their tile, card and log picture
  instead of a blown-up middle third.
- Rig: wide pictures are shown whole; search checks use our own game names only.

## 1.2.0 — 16 Nov 2026

- **Moving previews:** every game has a 6-second silent looping clip of it being played
  (`tools/clips.js`, an autopilot, about 15–85 KB each, `media/clips/<side>/<id>.mp4`, listed in
  `data/clips.json`).
  - **Tiles:** play while on screen.
  - **Carousel:** the front card plays.
  - **Reduced-motion setting:** gets stills.
  - **Evolution log:** shows the original playing next to each change's before and after pictures.
  - **Weekly run:** the workflow re-records clips of the games the AI changed (installs ffmpeg if missing).
- **Search in the title bar** (🔍 on phones):
  - matches names and descriptions
  - picking a result highlights the tile (the rest dim) or turns the carousel to it
- AI contract: the AI is told not to run `tools/clips.js`.
- Wording: "Retro arcade games" instead of "Eleven…", because more will come.

## 1.1.0 — 16 Nov 2026

- The home page is now a one-screen app (Stuart's request):
  - a slim top bar: logo, ⓘ (description, stats, byline), a two-icon **Tiles / Carousel** switch
    (remembered) and a ⋮ menu
  - **Evolution log** and **How it works** open as in-app windows from the ⋮ menu. They have their
    own addresses (`#log`, `#log/game=maze`, `#log/run-3`, `#how`); Back and Escape close them.
- **Tiles:**
  - sized to fill the whole screen on laptops, monitors, the open Fold and tablets, with no scrolling
  - each tile shows the game's latest picture
  - phones and sideways phones scroll in 2–3 columns with short button labels
- **Carousel:** a 3D ring of cards in CSS (no libraries), turned by drag, swipe, arrows, dots or keys.
- `evolution.html` now redirects to the log window; old `#game=` / `#run-` links still work.
- Rig: checks both views:
  - the page never scrolls
  - every tile fits on screen (bigger than a phone)
  - buttons aren't clipped
  - the carousel turns by button and drag
  - the windows open and close
- Fix (1.0.1, same day): the evolve workflow's publish step failed on `git add` of ignored folders
  (first AI run lost); it now also keeps the AI's work as a download if publishing fails.

## 1.0.0 — 16 Nov 2026

- First release:
  - eleven original games copied from the ApolloMaths arcade (Classic look, no avatars)
  - a standalone player shell
  - the AI-enhanced copy
  - home page, evolution log, test rig, weekly evolve workflow and kill switch
- Run 0, the starting line: pictures of every game in `media/runs/000/`.
