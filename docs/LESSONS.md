# Lessons

What went wrong or surprised us, so it doesn't happen twice. Newest at the bottom.
See also `docs/SHARED-LESSONS.md` in stuartokin.github.io.

1. **Shell heredocs can trip the sandbox's safety check.** Writing several files with `cat <<EOF`
   in one command was refused as "could not be checked". Write files with the file tool instead.
   (16 Nov 2026)
2. **Emoji and `::first-letter` don't mix.** Hiding a button's text with `font-size:0` and showing
   only the first letter left the pause button blank on phones. Use a separate `<span class="lbl">`
   and hide that. (16 Nov 2026)
3. **The AI must not hold git credentials.** The checkout uses `persist-credentials: false`, and the
   workflow commits after the rule check. Whatever the AI did with git, the workflow does a soft
   reset to the starting commit before committing. (design, 16 Nov 2026)
4. **`git add -A -- . ':!ignored-dir'` fails if the excluded folder is git-ignored.** Git treats
   naming an ignored path as an error, so the first AI run (16 Nov 2026) passed every check and was
   then lost at the commit step. Use plain `git add -A` and let `.gitignore` do the work. The
   workflow now also uploads the AI's work as a download if publishing fails. Test the publish step
   locally, not just the AI and check steps. (16 Nov 2026)
5. **Recorded clips need a per-game autopilot.** One generic key pattern made Snake circle on the spot,
   and Block Drop lost at once because Space hard-drops. `tools/clips.js` keeps per-game key plans, hold
   times and a no-fire list, and retakes when a game ends mid-clip. (16 Nov 2026)
6. **"pac" matched "space".** Substring search needs word-start matching first. Commercial game names
   were later removed from search altogether (Stuart). (16 Nov 2026)
7. **Wide games looked squashed in tall tiles.** Planet Guardian and Meteor Storm are landscape; `cover`
   cropped them to a blown-up middle third. They get `.wide` (`contain`), and the rig checks it.
   `.pic.wide` first lost to the more specific `.tile img.pic`. (16 Nov 2026)
8. **A huge carousel card needs a swipe rule.** On QHD and 4K a normal drag snapped back to the same
   card. Any clear swipe (40 px or more) now moves at least one card. (16 Nov 2026)
9. **Timing flakes on the CI runner hold back a whole AI run.** Run 4 (27 Nov) passed 1,723 checks and
   was held back by two false failures: a key pressed before a 4K game's first frame (swallowed by the
   intro's "key already held" guard), and Chrome aborting a preview-video download. Wait for a state
   change instead of a fixed pause, and only ignore the exact harmless error (`ERR_ABORTED` on video),
   not all failed requests. (27 Nov 2026)
10. **Inputs typed into "Run workflow" must accept what a person would type.** The game box wanted the
    id (`guardian`); Stuart typed the name twice and both runs failed with a developer error. Match
    names case-insensitively and fail with a plain list of choices. (27 Nov 2026)
11. **Pushing to `main` while an AI run is going blocks its merge.** Run 5 passed everything, then its pull
    request was "not mergeable" because two human pushes meanwhile had also changed `data/changes.json`
    and `version.json`. The publish step now rebuilds the run onto the latest `main`
    (`tools/evolve/onto-main.mjs`). Still best to avoid pushing during a run (Actions tab shows it). (27 Nov 2026)
12. **A redraw loses the keyboard/controller focus.** The controller panel re-renders itself the first time it
    sees a pad; that replaced the button the yellow box was on, so the box vanished. Any panel that rebuilds its
    HTML must put the focus back on the same control (by its data attribute). (11 Dec 2026)
13. **A page without `box-sizing:border-box` overflows phones.** `play.html` had its own small stylesheet and a
    `width:calc(100vw - 24px)` panel with padding came out 404 px wide on a 390 px phone. (11 Dec 2026)
14. **Controllers can be added without touching the games.** Same-origin frames can be sent key presses
    (`new win.KeyboardEvent(...)` dispatched inside the frame), so a wrapper page gives every game, including
    the AI's future ones, controller support for free. (11 Dec 2026)
15. **A fixed number in a test broke every new game.** The "lots of games" check expected the carousel to read
    "1 / 51" (11 real games + 40 pretend ones). Each attempt at run 6 added a 12th game, got "1 / 52", and was held
    back four Sundays running (27 Nov – 13 Dec) though the AI's work was fine. Tests must count what is there,
    never hard-code how many games exist. Read the failing check's name before blaming the AI. (14 Dec 2026)
16. **A held-back run leaves its pull request open, and that blocks the next attempt's.** GitHub allows one open
    pull request per branch, and every attempt at a run uses the same branch (`ai/run-006`). When run 6 finally
    passed (15 Dec) it couldn't open its own, fell back to pushing straight to `main`, and its log entry has no
    pull request link. The workflow now closes a leftover pull request on the branch first. (15 Dec 2026)
17. **The live site is at horizonqltd.com, not github.io.** `stuartokin.github.io/RetroArcade/` redirects there, so
    the rig's `--url` with the github.io address crashes in the hosted checks (the test page and the arcade end up
    on different sites). Use `--url=https://horizonqltd.com/RetroArcade/`. (15 Dec 2026)
18. **A Claude cloud session can't push tags** (the git proxy refuses with 403), so the backup-tag rule can't be
    followed from one. Name the last good commit in the CHANGELOG and the reply instead, or push the tag from
    a local machine. Other repos push a `backup/<date>-<what>` branch instead (shared lesson
    61), if the session is allowed to push other branches. (15 Dec 2026, added to 21 Dec)
19. **A 3D card exactly side-on to its parent never gets clicks.** The carousel turned a ring holding the cards; with
    12 games two cards sat at 90° and 270° on it, and although they faced the player at the front, their buttons
    were dead (Road Hopper, Planet Guardian). Turning the ring by a hair more doesn't help: the angle that matters
    is card to ring. Turn each card itself. "It doesn't start" can mean the way in is broken, not the game: test by
    really pressing the button, in both views, for every game. (21 Dec 2026)
20. **GitHub needs a moment after a push before it can merge.** It works out "mergeable" in the background, so a merge
    asked for straight away can be refused although nothing is wrong (run 7). Wait for the answer, and retry. (21 Dec 2026)
21. **The notes said a workflow fix was in; it wasn't.** The 15 Dec commit changed only the docs. After a wrap-up, check
    the commit contains the file the notes talk about (`git show --stat`). (21 Dec 2026)
