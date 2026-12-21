# Retro Arcade — knowledge base

## 1. What it is

A static site (GitHub Pages, `main`, repo root) with eleven original arcade games in two versions:

- **Original** (`original/`): frozen. The games as copied out of the ApolloMaths secret arcade on
  16 Nov 2026, with the Classic look:
  - the child's avatar head removed (`AVH()` is a stub)
  - no time limits, family rules or maths-app links
  - the football touches and Invaders' mental-maths bonus round kept (Stuart's choice)
- **AI-enhanced** (`enhanced/`): started identical. Changed only by the weekly AI run, which has free
  rein: it can polish, rework, modernise, rename or invent games (never retire one: Stuart, 27 Nov 2026).

The point is the record. Each run is logged, explained, photographed and archived, so anyone can see
what the AI did, when, and why, and play any past week's version.

## 2. Files

| Path | What |
|---|---|
| `index.html` + `assets/home.js` | The home app on one screen: top bar (ⓘ popover, Tiles/Carousel switch saved as `retro.view` and chosen before first paint, ⋮ menu) and the two views. Tiles are sized by `fitTiles()` (most columns × rows that fit on one screen; once tiles would drop under ~165 px they scroll inside the page instead, with as many ~250 px columns as fit, 2 on phones; the page itself never scrolls); the carousel is a CSS 3D ring (`place()`, `goTo()`; each card is turned itself, never the ring: LESSONS 19), with a dot per game up to 16 games and a "3 / 24" counter after that. Nothing needs changing as games are added (the rig checks the real games + 40 pretend ones). `window.ARCADE_HOME` is the test hook |
| windows (`#win-log`, `#win-how` in `index.html`) | App-style windows opened from ⋮; hash addresses `#log`, `#log/game=id`, `#log/run-N`, `#how`; Back/Escape/✕ close |
| search (in `home.js`) | `find()` scores the name (start, whole word, anywhere) then words in the description; never commercial names. `highlight(id)` glows the tile or turns the carousel |
| previews (in `home.js`) | `<video class=clip>` over each still; landscape games get `.wide` (shown whole, `contain`); an IntersectionObserver plays tiles on screen; the carousel plays its front card; none for reduced motion |
| `assets/evolution.js` | `RALog.show(game, run)`: draws the log inside its window (chips, runs newest first, before → after pictures, past-version links, PR and run log) |
| `evolution.html` | Redirect to `./#log` (keeps old links working) |
| `play.html` + `assets/play.js` | Holds one game in a frame (`play.html?p=original/play.html%3Fgame%3Dmaze`; only `original/`, `enhanced/` or `archive/run-N/` pages) and drives it with a game controller. The game's own "◀ Arcade" links are pointed at the frame's parent. SELECT or 🎮 opens the settings panel and pauses (P) the game; closing resumes it. `window.PLAY` is the test hook |
| `assets/pad.js`, `assets/pad.css` | `RetroPad`: reads the first connected controller; `drive(win)` holds the matching keys down in a game's frame (arrows, Space, B; P on START; Enter on the game-over card); `nav()` moves a yellow box over a page's buttons (A clicks, B = Escape); `panel()` is the settings (remap, invert, stick). Settings in `localStorage['retro.pad']` |
| hosted mode (in `home.js`, `play.js`) | When the parent page (ApolloMaths) has `window.RetroHost={allowAI,exit()}`: ◀ Back button, no off-site links, and with `allowAI:false` only the originals (no AI versions, no log) |
| `assets/common.js`, `assets/site.css` | Shared loader (games lists, log, version), next-run date, styles |
| `original/` | `play.html` (one page plays any game: `?game=id`), `js/host.js` (shell), `js/retro.js` (pixel toolkit), `js/games.js` (all 11 games), `css/play.css`, `games.json` |
| `enhanced/` | The AI's copy: same layout to begin with; the AI may restructure it |
| `archive/run-NNN/` | Playable snapshot of `enhanced/` after each run |
| `media/runs/NNN/<game>.jpg` | Pictures taken after each run (run 000 = the start) |
| `data/changes.json` | The log (one entry per run). Written by the workflow, never by hand |
| `ai/BRIEF.md` | The AI's standing brief (humans only) |
| `ai/JOURNAL.md` | The AI's notebook between runs |
| `ai/RUN-REPORT.json` | The latest run's report (AI writes it; the workflow copies it into the log) |
| `tools/evolve/` | `prepare.mjs` (run number + prompt), `guard.mjs` (rule check), `finalise.mjs` (log, archive, pictures, PR text), `narrate.mjs` (readable Actions log), `publish-pr.sh` (close leftover pull requests, merge with retries; tested by `tests/publish.sh`) |
| `tools/shots.js` | Pictures of games a couple of seconds into play |
| `tools/clips.js` | 6-second looping clips of each game played by an autopilot (ffmpeg) → `media/clips/<side>/<id>.mp4` + `data/clips.json`. Per-game key plans, hold times and no-fire list at the top; retries if the game ends during a take |
| `tests/check.js`, `tests/serve.js` | The test rig and a tiny static server |
| `.github/workflows/evolve.yml` | The weekly run · `tests.yml`: rig on every push to `main` |
| `automation.json` | Kill switch |
| `version.json` | Site version + latest AI run (shown in footers) |

## 3. The player shell (`host.js`)

- One page plays any game (`play.html?game=id`). It sets up the canvas and the controls:
  - keys: arrows/WASD, Space/Enter fire, B/X/Shift extra, P/Esc pause
  - on-screen pads on touch screens: below the game when upright, either side when sideways
  - swipe/drag where a game supports it
- Also handles sound (beep, noise, engine tone), pause, full screen, the game-over card and a top-5
  table per game. The table is in `localStorage`, under `retro:<side>:<id>:scores`.
- Contract (also in `ai/BRIEF.md`):
  - `window.ARCADE={ready,side,game,state()}`
  - starts on Space/Enter or a tap
  - never wider than the screen
- `HOME` (the back link) is worked out from the URL, so copies in `archive/` link back to the home page.
- Games are `GAMES[id](env)`, returning an object with:
  - `{W,H,score,lives,level,levelName,over,update(dt,inp),render(ctx)}`
  - optional `tap`, `swipe`, `pointer`, `onPointer`, `onKey`, `onPause`
  - `env` gives `beep`, `noise`, `engine`, `hi()`, `store`, `touch`

## 4. Game lists (`games.json`)

`{side,label,run?,games:[{id,name,icon,desc,play,origin:"classic"|"ai",born?}]}`. The home page and
the rig read these. Ids are permanent: the history is keyed on them.

## 5. The weekly run (`evolve.yml`)

- **When:**
  - Sundays at 05:17 UTC; the first Sunday of each month (day 1–7) is a **new-game run**, the others are "AI decides" (`prepare.mjs` decides from `EVENT`)
  - or by hand from the Actions tab, with inputs: focus (`ai-decides` / `one-game` / `all-games` /
    `new-game`), game (name or id, e.g. "Planet Guardian"; matched by `prepare.mjs`), a note to the AI, budget (USD, default 10) and max steps (default 150)
- **Steps:**
  1. **switch**: the kill switch.
  2. **prepare**: run number, and a prompt made of `ai/BRIEF.md` plus this run's task. If 4+ runs
     have passed since the last new game, the AI is nudged to consider one.
  3. **AI**: Claude Code, headless: `claude -p … --max-turns --max-budget-usd
     --dangerously-skip-permissions`, with model `vars.EVOLVE_MODEL` if set. The checkout has no git
     credentials, so the AI can't push. Its transcript is kept as a run artifact for 90 days.
  4. **guard**: only allowed paths changed; the report is valid and matches the games; nothing links
     outside `enhanced/`; under 20 MB.
  5. **tests**: the full rig.
  6. **finalise**:
     - stamps `enhanced/games.json` with the run number and `?v=rN` on assets
     - copies to `archive/run-NNN/` and takes pictures of the changed games
     - adds the log entry (with cost, steps, minutes and links) and updates `version.json`
  7. **publish**:
     - one squashed commit on `ai/run-NNN`; if `main` moved on during the run, `onto-main.mjs` rebuilds
       it on the latest `main` (run's files win; the log and `version.json` are merged)
     - closes any pull request a held-back attempt left open on the same branch (GitHub allows one per branch)
     - then a PR labelled 🤖 AI-maintained
     - adds the PR link to the entry, then auto-merges (`publish-pr.sh`: waits and retries for about 2½ minutes), then requests a Pages build
     - if PRs from Actions aren't allowed, it pushes straight to `main`
- **If the guard or tests fail:** the branch is pushed and a "⚠️ failed checks" PR is opened for
  Stuart. Nothing goes live and the log is not changed.
- **Publishing a held-back run by hand** (only if the failure was the rig's fault, not the AI's; done
  for run 4 on 27 Nov 2026): fix the rig on `main`, then on a fresh `main` checkout
  `git checkout origin/ai/run-NNN -- enhanced ai`, run `node tools/evolve/guard.mjs <main sha>` and
  `node tests/check.js`; then `RUN=N RUN3=NNN DATE=YYYY-MM-DD FOCUS=… RESULT_FILE=<result.json>
  ACTIONS_URL=<run url> node tools/evolve/finalise.mjs`, then `RUN=N node tools/evolve/finalise.mjs
  --pr=<PR url>`, commit and push to `main`. `result.json` is the last `"type":"result"` line of the
  transcript artifact; if that can't be downloaded, write one from the "🏁 … steps · $… · … min" line
  at the end of the AI step's log.
- **Cost:** API use only, capped by `--max-budget-usd`: $10 and 150 steps by default, $15 and 250 steps for
  a new-game run (scheduled or chosen by hand). Typed-in budget/steps override both; blank = default.
- **New-game runs:** the AI writes 2–3 one-line ideas, picks one, builds it and lists them in the report's
  `"ideas"` (shown in the log in a gold box). The rule check fails the run if no new game was added or the
  ideas are missing. No run may remove a game (rule check).
- **Needs:**
  - the `ANTHROPIC_API_KEY` secret
  - Actions permissions: read and write, plus "Allow GitHub Actions to create and approve pull
    requests" (preferred; otherwise it falls back to pushing to `main`)
  - Pages: deploy from `main` / root

## 6. Test rig (`tests/check.js`)

- **Devices:** laptop 1440×900, phone 390×844, Fold folded 344×882, open 884×1104, sideways 882×344,
  iPad 820×1180, Stuart's 1908×950, QHD and 4K.
- **Pages:** on every device, in both views:
  - the page never scrolls, and is never too wide
  - one tile or card per game; every tile fits on one screen (bigger than a phone) until there are too many, then they scroll; buttons aren't clipped
  - "home with N games": 40 pretend AI games injected on every device; tiles stay ≥140×120, the last can be scrolled to, nothing is wider than the screen, the carousel counter reads 1 / N (counted, never a fixed number) and moves on
  - the carousel turns by › and by drag, and every game's play buttons can be pressed when its card is at the front
  - the ⋮ menu opens the log and help windows; Escape and ✕ close them; ⓘ shows the description
  - links work, and there are no errors
- **Games:**
  - every game on laptop, phone and folded Fold
  - on the other devices, all enhanced games and a rotating quarter of the originals
- **Checks for each game:**
  - opens; `ARCADE.ready`; the game area is on screen and at least 15% of it
  - starts from a tap (with a wobble) or a key
  - played with keys and pads for ~2 s: the picture moves, isn't blank, no overflow, no errors
- **Controller** (laptop and phone; simulated pad, `navigator.getGamepads` replaced): stick → arrow held in
  the game and released, invert flips it, SELECT opens the panel and pauses, A + a new button remaps and is
  saved, B closes and resumes; home: play buttons go through `play.html`, the wheel and the D-pad turn the
  carousel, A plays the front game, ⋮ → Game controller; hosted with AI allowed and hidden. On the laptop
  every game on both sides starts with A and pauses / resumes with START inside `play.html`.
- **Results:** in `tests/out/last-run.txt`.

## 7. History

See `docs/CHANGELOG.md` (site) and `data/changes.json` / the evolution page (AI runs).
