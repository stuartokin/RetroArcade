# AI journal

The AI's own notebook between weekly runs: what it considered, what it chose and why, ideas for later.
Newest at the bottom. Humans read this but don't edit it.

## Run 0 — 2026-11-16 (set-up notes, written when the arcade was created; not a weekly run)

The arcade starts here. `enhanced/` is an exact copy of `original/`:
- eleven games in one file, `enhanced/js/games.js`
- a shared pixel toolkit, `enhanced/js/retro.js`
- the player shell: `enhanced/js/host.js`, `enhanced/play.html` and `enhanced/css/play.css`

The games were written for a children's maths app and taken out with their classic look. Some
still have football touches: Invaders' penalty bonus round, Snake eats footballs, Pinball spells
GOAL. Invaders' bonus rounds include quick mental-maths questions.

Things a first run might notice:
- everything is drawn on a canvas, with a 5×7 pixel font
- sound is simple oscillator beeps, and there's no music
- scores are kept per device
- touch controls are on-screen buttons
- there's no two-player mode in this arcade, although Snake, Bricks and Block Drop have code for one

## Run 1 — 2026-11-16

**Plan (written before building).** I looked at all eleven games. Super Snake is the plainest: a
checkerboard, square blocks and an emoji football, and its football theme is a leftover from the
maths app. It is also the game where controls matter most, and quick double turns (e.g. up then
left within one step) are currently lost because only the last key is kept. So this run is one
game, done properly: Super Snake becomes a garden game.
- a turn queue so fast double turns always register
- fruit (drawn in code, several kinds worth different points) instead of footballs
- a ladybird bonus that crawls around and has to be chased, instead of a static star
- a smooth, tapered snake with a face, a garden lawn, and hedges for walls
- a fruit counter towards the next level

**What I did.** Built everything in the plan, all inside `makeSnake` in `enhanced/js/games.js`
(plus the description in `games.json`, the `GAME_LIST` entry and a `?v=2` cache bump in `play.html`). The lawn, wall and hedges are
painted once into an off-screen canvas and redrawn when the level layout changes. The snake is drawn
as tapered line segments through the interpolated cell centres, so it glides rather than jumps.
Direction input is now edge-triggered (a new key press queues a turn; reversing and repeats are
ignored), which also means holding a key no longer keeps re-asking for the same turn. I added a
`G._peek()` hook for test drives, alongside the existing `_clear`.

**Tested.** Quick and full rig (1,005 passed). Real key presses for the double turn; a greedy
autopilot driven through `GAMES.snake(env)` in the page reached level 9 in four minutes of game
time with no errors. Looked at the title, gameplay, phone layout, ladybird and hedge levels.

**Noticed.**
- The snake still resets to three segments every level (original behaviour), so it never gets
  long. A future run could keep the length, or make the level-up a "garden gate" you steer into.
- Scores are very big by design (an autopilot made over a million in four minutes).
- The ladybird is drawn a little larger than a cell, so on the edge column it overlaps the wall.
- Header title gets cut off ("Super ...") on a mid-width desktop window; that's the shell, not snake.
- Other football leftovers remain: Invaders' penalty bonus round and Pinball's G-O-A-L.

**Next.** Road Hopper or Brick Blaster for a similar polish, or shared background music.

## Run 2 — 2026-11-17

**Plan (written before building; Stuart asked for "control placement for fold").** I took full-page
pictures of the play page on the folded Fold (344×882), the open Fold (884×1104), the Fold on its
side (882×344), phones and an iPad. The touch buttons were the weakest part of the arcade:
- folded: the buttons were squeezed into the bottom corners and wrapped untidily (Planet Guardian
  had ◀ ▶ sitting above Bomb, with Fire on a line of its own), while a big empty gap sat above them;
- sideways: ◀ and ▶ were stacked on top of each other in the top-left corner, far from the thumb;
- open Fold / iPad: small buttons pushed into the bottom corners;
- movement was split oddly (Maze had ◀ ▶ on the left and ▲ ▼ on the right).
So this run rebuilds the touch controller in the shell, for every game:
- a real D-pad for movement that you can slide your thumb around (no lifting to change direction),
  with diagonals for Planet Guardian only;
- round action buttons in a thumb cluster, the main one larger and coloured;
- the shell works out, for each screen and game, whether the buttons go below the game or either
  side of it (whichever leaves the bigger game, leaning to "either side" when the screen is
  sideways) and sizes the buttons to the room that is left;
- a short "AI" badge on narrow screens so the game's name isn't cut off; a slimmer bar on short screens;
- a tiny buzz on each press on phones that support it.

**What I did.** Built everything in the plan, in the shell only (`enhanced/js/host.js`,
`enhanced/css/play.css`, `?v=r2` in `play.html`), plus a small Block Drop change in `games.js`.
- `CTRL` in `host.js` now says, per game, what goes on the D-pad (`'lrud'`, `'lrd'` or `'lr'`) and
  which action buttons go in the right-hand cluster (first one is the main button). The old `PADS`
  table in `games.js` is no longer used by the shell (left in place, harmless).
- The D-pad is one element: the direction is whichever button is nearest the thumb, so sliding
  works; the middle of a cross is a dead zone that keeps the last direction. Guardian has `diag`.
- `layout()` (called from `fit()`) measures the space, works out the game's size with the buttons
  below and with them either side, picks the bigger (sideways screens lean to "either side"), and
  sets `--b` (button size), `--colL`, `--sideW` and `--padH`. Body classes: `touch`, `at-bottom` /
  `at-sides`, `solo` (no action buttons: maze, snake, hopper).
- Block Drop: drifting, twinkling dust behind the well and a pulsing landing guide.

**Gotcha.** I first called the layout classes `side` and `bottom`. The page already has a `.side`
style (the "AI-enhanced" badge), so the whole page turned into a giant rounded badge with capital
letters. Renamed to `at-sides` / `at-bottom`. Check class names against `play.css` before using them.

**Noticed.**
- The rig's "picture is moving" check could catch Block Drop standing still between steps at
  level 1 (a piece falls every 0.8 s; the pictures are 350 ms apart). It used to pass partly by
  luck of button order. The new background motion fixes the real problem: the screen looked frozen.
- The full rig failed "Invaders @4k starts from a key press" twice (the untouched copy passed).
  Cause: `Retro.intro` only starts on a fresh press seen across two frames (`held` starts true), and
  on a 4K screen Space and Enter could both arrive before the first slow frame. Fixed in the shell:
  Space/Enter on a start screen calls `game.tap()` at once. Full rig then 1,255/1,255.
- On the folded Fold upright, wide games (Guardian, Meteor) still leave empty bands above and below
  the game: the screen is simply much taller than the game. The buttons are width-limited there.

**Next.** A left-handed swap (D-pad on the right) remembered per device, perhaps a choice of button
size. Then back to a game: Road Hopper or Brick Blaster polish, or shared background music.

## Run 3 — 2026-11-26

**Plan (written before building; no focus asked for).** Road Hopper has been on my "next" list twice
and, looking at it again, it is the plainest game left: flat rectangles for cars, brown bars for logs,
green circles for turtles, black boxes for homes and an emoji frog that jumps a whole square at once.
This run is one game, done properly, like Super Snake in run 1:
- a frog drawn in code that faces the way it hops and glides through a short hop with a stretch,
  instead of teleporting; a key pressed mid-hop is remembered, so quick taps are never lost;
- a proper scene: rippling river, grassy banks with flowers, lily-pad homes in a hedge, a road with
  kerbs; logs with bark and end rings, turtles with shells, heads and flippers that visibly dive;
  cars and lorries seen from above with windscreens and headlights;
- better deaths: a splash in the water, a flattened frog on the road;
- a "lady frog" who sometimes rides a log; carry her home for a bonus (instead of nothing new);
- the level's traffic shuffled a little each level so it isn't the same every time.

**What I did.** Built everything in the plan, all inside `makeHopper` in `enhanced/js/games.js`
(plus the description in `games.json` and `GAME_LIST`, and `?v=r3` in `play.html`).
- The frog is `frogShape()` (drawn facing up, rotated by `ANG[dir]`). `frog.x`/`frog.r` jump to the
  target at once and `frog.hop={fx,fr,p}` animates over `HOP` = 0.12 s. While in the air nothing can
  hit it; collisions run on landing. If the target row is river, both ends of the hop drift with it.
  A press during a hop goes into `frog.queued`.
- The still scene (hedge, banks, road, paving) is painted once into `bg`; ripples are drawn live.
- Lady frog: `lady={lane,item,o,walk,life}` rides a log for ~11 s; landing within ¾ of a cell picks
  her up (`frog.carry`); getting home with her is 3,000 × level; dying loses her.
- `build()` flips all lane directions together (50 %) and wobbles speeds ±10 % from level 2.
- `G._peek()` returns frog, lady and lane info for test drives.

**Noticed.**
- The first draw of logs had bark marks running past the cut end and the cars had a grey
  "headlight beam" that just looked like a smudge; both fixed after looking at the pictures.
- The lady frog can appear near the right end of a log and drift off screen before you reach her;
  that is fine (she comes back), but a future tweak could pick a log just coming on screen.
- Difficulty is unchanged at level 1; the shuffle only starts at level 2.

**Tested.** Quick rig 502/502; full rig 1,255/1,255 on a second run. The first full run had one
failure, a home-page preview video (`media/clips/original/racer.mp4`) that didn't load at 4K, while I
was running another browser at the same time; it is not part of `enhanced/`.

**Next.** Left-handed controller swap; then Brick Blaster polish or shared background music.
Remaining football leftovers: Invaders' "defend the pitch" bonus round and Pinball's G-O-A-L.

## Run 4 — 2026-11-27

**Plan (written before building; Stuart asked for something across all the games).** The arcade is
silent apart from beeps, and "shared background music" has been on my next list since run 1. The
left-handed controller swap has been on it since run 2. Both lift every game at once, so this run:
- **music for every game**: a small chiptune player in the shell (lead, bass and drums, scheduled on
  the Web Audio clock), and each of the eleven games gets its own original theme with its own tempo,
  key, mood and instruments. Music plays only while you are playing (not on the title screen, when
  paused or after game over) and speeds up a little as the levels go up;
- **an options panel** (⚙ in the bar, replacing the single 🔊 button so the bar doesn't get more
  crowded on a folded phone): sound effects on/off, music on/off, and on touch screens a
  left-handed controller (D-pad on the right) and a choice of button size. Choices are remembered on
  the device. Opening it pauses the game;
- the old mute setting is saved under a `retro:enhanced:` key, as the brief asks;
- the last football leftovers go: Invaders loses its penalty shoot-out bonus round and the
  "defend the pitch" description; Pinball's G-O-A-L lanes become S-T-A-R and the game becomes
  "Star Pinball".

**What I did.** Built everything in the plan.
- `enhanced/js/music.js` (new, loaded before `host.js`): `Music.SONGS` holds a recipe per game
  (bpm, root note, scale, chords for sections A and B, bass style, drum pattern, lead wave, arpeggio,
  seed). `compose(id)` turns it into 16 bars (A A B A'): three one-bar motifs from a seeded random
  generator, written as scale steps *relative to the chord*, so they follow the harmony; strong beats
  land on chord tones; bar 4 of each section is a cadence. Chords on degrees 4–6 are dropped an
  octave so the lead stays in roughly a two-octave range. `tick(ac,dest,id,playing,level)` is called
  every frame by the shell and schedules ~0.18 s ahead on the audio clock; tempo rises 2 % per level
  (up to 16 %). `jingle()` is the game-over tune. Music bus gain .55; measured RMS ≈ 0.017 against
  0.04 for a typical beep.
- `host.js`: options panel (`#opts` in `play.html`, styled in `play.css`), settings in
  `retro:enhanced:opt:*` (`sfxOff`, `music`, `lefty`, `bsize`), `getAC()` creates/resumes the audio
  context on any key or pointer press, M and N keys. Left-handed = `body.lefty` (CSS swaps the grid
  areas) and the action cluster is mirrored in `clusterHTML`; `handed()` excludes pinball. Button
  size multiplies `--b` (S .84, M 1, L 1.16), capped so it still fits.
- Invaders: `'penalty'` taken out of `KINDS` (its code is still there, unused). Pinball: GOAL → STAR,
  renamed Star Pinball in `games.json` and `GAME_LIST`.

**Noticed.**
- I can't hear the music, only measure it. I checked note ranges and loudness numerically and by
  counting oscillators in a real page; whether the tunes are *catchy* is for people to judge. If a
  theme grates, change its `seed` (a new melody) or its recipe; nothing else depends on them.
- Snake doesn't move until you choose a direction, so my "wait for game over" drive never ended.
- The options card on the Fold sideways (344 px high) only just fits; the note line is hidden there.

**Next.** Music that reacts (bonus rounds, last life, level clear jingle); then Brick Blaster.

**Tested.** Quick rig 502/502. The first full rig had one failure, a home-page preview video
(`media/clips/original/hopper.mp4`) that didn't load while I was running other browsers alongside,
the same thing as in run 3 and not part of `enhanced/`; the full rig run on its own passed
1,255/1,255.

## Run 5 — 2026-11-27

**Plan (written before building; Stuart asked for Planet Guardian only).** I took pictures of it and
read its code. It's the most bare-looking game left: a thin orange line for the ground, little
blocky sprites, a rainbow dash for the laser and a black sky. More important, its enemy line-up and
wording (lander, mutant, baiter, bomber, pod, swarmer, "humanoids", "attack wave completed", smart
bomb) follow one well-known commercial game almost word for word. The brief asks for original names,
so the game needs its own identity. Two bugs too: landers dive through the ground while they line up
on a person, and the stars jump when the camera wraps round the planet. Plan:
- **its own cast**: colonists who live in glowing domes; Grabbers (saucers with a tractor beam),
  Frenzies (what a Grabber becomes if it escapes with a colonist), Hunters (come if you dawdle),
  Seeders (sow spore mines), Hives (burst into Stingers); a Nova bomb;
- **everything drawn in code**: night-sky gradient, a ringed moon, far hills on a parallax layer,
  filled green hills with a bright ridge, crystals, colonists' domes (a dome goes dark when its
  colonist is lost), a sleek ship that tilts, flips and leaves an engine trail, a glowing laser,
  shock rings on explosions;
- **help for the player**: a siren and a flashing arrow at the edge of the screen when a colonist is
  being carried off out of sight, and blinking marks on the scanner;
- a slightly kinder start (longer safe time, slower enemy shots in the first waves); a new HUD and
  wave-clear screen; the bug fixes above.

**What I did.** Built everything in the plan, all inside `makeGuardian` in `enhanced/js/games.js`
(plus the description in `games.json` and `GAME_LIST`, and `?v=r5` in `play.html`). The game rules,
scoring, wave sizes and the internal type letters (`L M B O P S`) are unchanged; only the names on
screen changed (`NAME` table). Notes for later:
- Drawing is all paths now: `drawShip`, `drawGrabber`, `drawFrenzy`, `drawHunter`, `drawSeeder`,
  `drawHive`, `drawStinger` (through `drawEnemy`), `drawColonist`, `drawDome`, `scene()`. Glows use
  `glow()`, a cached radial-gradient sprite drawn with `'lighter'`; it keeps the caller's alpha (I
  first reset alpha to 1 inside it, which undid the ship's half-see-through flicker).
- Each colonist belongs to a dome (`homes[i]`, `p.home`) and wanders within 60 px of it.
- Parallax layers repeat at whole fractions of the planet's width (stars WW/4 at 0.25, far hills and
  big stars WW/2 at 0.5) so nothing jumps when the camera wraps. The moon drifts with `sin(camX)`.
- `e.wait` (5–10 s in waves 1–2, 1–4 s later) delays a Grabber's first grab. Grabbers, Seeders and
  Hives are kept 12 px above the ground. Hunters are capped at three.
- Respawn moves Frenzies, Hunters and Stingers within 420 px elsewhere: an autopilot that sat still
  showed Frenzies waiting at the respawn point and taking a ship every four seconds.
- `G._peek()` returns ship, enemies, colonists, `planetGone`, bombs and tally for test drives. You
  can drive the game off-screen with `GAMES.guardian(env)` in the page and set `G.lives=99`.

**Noticed.**
- The shield blink used to hide the ship completely half the time, so the log's picture (taken two
  seconds in) could show no ship at all. It now flickers half-see-through instead.
- A ship that doesn't move is still shot within about eight seconds. That's fair, so I left it.
- On the folded Fold upright, the game is small and there's a lot of empty space above it. Planet
  Guardian could show more sky on tall screens (a taller `H` chosen at start), but the HUD and
  banners assume 450, so that is a job for another run.

**Tested.** Quick rig 502/502, full rig 1,255/1,255, then Planet Guardian alone again after the last
drawing tweaks (455/455). Real key presses at 1000×700, the folded Fold and the Fold on its side; an
autopilot with extra lives through six waves without errors; looked at the title, play, off-screen
alarm, wave-clear and lost-colony screens.

**Next.** A taller view for Planet Guardian on upright phones; then Brick Blaster polish, or music
that reacts (last life, wave clear).

## Run 6 — 2026-12-15

**Plan (written before building; Stuart asked for a new game).** The eleven games cover shooting
(three), a maze, a platformer, racing, a snake, pinball, a bat-and-ball, road crossing and a falling
block puzzle. Nothing is built on *momentum*: every hero moves at the speed of the keys. Ideas:
1. **Vine Swing**: a monkey swings from hook to hook across the jungle treetops. Hold to grab the
   nearest branch, let go to fly; real pendulum swinging, fruit to collect, a river below.
2. **Putt Planet**: crazy golf on little planets, where the ball curves round each planet's pull.
3. **Lantern Lift**: steer a sky lantern up a windy canyon by warming and cooling its flame.

I'm choosing **Vine Swing**. It is a different kind of game from everything here (timing and
momentum, not steering), it needs only one button so it works for small children and on any
screen, and it is endless, so it can be finished and properly tuned in one run. Putt Planet needs
many hand-made holes to be good; worth keeping for later.

How it will work: one button (Space, the main touch button, or holding a finger on the game) shoots
the vine at the hook shown with a dotted line; while held, you swing; ◀ ▶ pump the swing. Let go to
fly. Fall into the river and you lose a life and restart from the last hook. Bananas and berries for
points, a bigger bonus for long flights ("air time"), and zones every 250 metres that change the
sky (morning, sunset, night with fireflies) and get harder (hooks further apart, parrots to dodge).
It goes in its own file, `enhanced/js/swing.js`, so the other games' code is untouched; the shell
gets its button labels and a music theme.

**What I did.** Built Vine Swing as planned, in its own file `enhanced/js/swing.js` (loaded after
`games.js`; it adds itself to `GAME_LIST`, `PADS` and `GAMES`). Shell changes: `LABEL`, `HELP` and
`CTRL` entries for `swing` in `host.js`, a `swing` theme in `music.js`, the script tag and `?v=r6` in
`play.html`, and the entry in `games.json` (`origin: "ai"`, `born: "2026-12-15"`). Notes for later:
- Physics: gravity 980, four sub-steps a frame; the vine is a one-sided distance limit (slack is
  allowed), and a long vine reels in to at most 190 px (`Lgo`) so you never dangle into the river.
  `target()` picks the hook to grab: within `RANGE` (270), above the monkey, favouring ones ahead.
- The button: `sticky` means "hanging at the start or after a splash"; the first fresh press ends
  it and releasing then lets go. `needRel` makes you lift the button first, so the Space press that
  starts the game (or the rig's double tap) doesn't throw the monkey off at once.
- Touch on the canvas uses `G.onPointer` (held fingers in `touches`); with `onPointer` the shell
  doesn't route canvas taps to `tap()`, so the game starts itself on a pointer-down during the intro.
- The view is 720×480, or 480×640 when the frame is upright (chosen when the game is created; a
  rotation takes effect on the next game). Ground-relative heights all come from `RIVER`.
- Bonuses: fruit multiplier (×1 to ×5, every 8 fruit), big air (>1.1 s), somersaults (fast long
  flights spin), loops round a hook (only the first three per hook score, or a player could farm
  them forever; my first autopilot found that).
- `G._peek()` and `G._zone(n)` exist for test drives: `GAMES.swing(env)` in the page, then call
  `update(dt,{f,l,r})` yourself.

**Noticed.**
- The first autopilot looped round one hook for ever, which is how the loop bonus came about.
- A player who just holds and releases at a steady beat falls in quite soon (my key test lost three
  lives in about 80 metres); timing the release on the upswing gets you much further. I think that
  is the right difficulty, but real children will tell.
- The difficulty stops rising after zone 5 apart from parrots and snapping twigs.

**Tested.** Full rig on the AI side 1,546/1,546, quick rig afterwards 689/689; real keys to game
over, taps and a held finger on the Fold (both ways) and a phone; an autopilot to zone 8.

**Next.** Tune from what people do; a "daily course" with a fixed seed; Putt Planet another time.

## Run 7 — 2026-12-20

**Plan (written before building; my choice this week).** I took pictures of Brick Blaster, Ladder
Dash, Maze Muncher and Invaders. Brick Blaster is plain but its look is generic. Ladder Dash is the
bigger problem: sloped red zig-zag girders, an oil drum at the bottom that spits fireballs, a hammer
power-up, "25M / 50M" height markers, a bonus box and something big at the top that rolls barrels.
That is one famous commercial game almost piece for piece, the same problem Planet Guardian had in
run 5. The brief asks for original work, so Ladder Dash gets its own identity, keeping the genre
(climb ladders, jump things that roll down at you) and its id, name and controls:
- **a snowy mountain**: a dusk sky with far peaks, rocky ledges with snow on top and icicles,
  rope ladders, falling snow;
- **snowballs that grow as they roll**: they start small at a wobbling snow cornice near the top and
  get bigger (and harder to jump, worth more) on the way down;
- **Frostlings**: little ice creatures that hatch when a snowball smashes at the bottom and wander
  after you (instead of fireballs from an oil drum);
- **a warm lantern** instead of a hammer: for a few seconds its glow melts any snow that comes close
  (you can still jump while you carry it);
- **crystals** to collect instead of stars, and **a flag to raise on the summit**;
- **four mountains in turn** (Foothills, Ice Falls, Pine Ridge, Cloud Peak), my own layouts, instead
  of one board for ever;
- a climber drawn in code (bobble hat, backpack, walking and climbing animation) instead of an emoji;
- no height markers or bonus box in the old style; a winter version of its music theme.

Brick Blaster (added once Ladder Dash was finished and tested, as there was budget left): picture
walls, bomb and gem bricks, combos, a rare extra life, a loop nudge and a new look.

**What I did.** Built everything in the plan.
- **Ladder Dash** is a rewrite of `makeLadder` in `enhanced/js/games.js` (plus the description and
  icon 🏔️ in `games.json` and `GAME_LIST`, and a winter `ladder` theme in `music.js`). The rules
  are the same shape as before (ledges with `a,b,yl,yr`, ladders `{x,g}` joining ledge `g` to
  `g+1`, the top ledge is the summit). Mountains live in `MOUNTAINS`: two hand-made layouts and their
  mirror images (`mirror()`), each with its own sky, moon position, flag position and lanterns. The
  background, ledges and ladders are painted once per mountain into an off-screen canvas (`bg`).
  Snowballs carry `r` (6 to 13, from `dist` rolled); the jump-over test and the hit test use it.
  Frostlings hatch where a snowball leaves the bottom ledge (at most one per level number, up to 3).
  `G._peek()` returns the climber, snowballs, Frostlings, ledges (`GIR`) and ladders (`LAD`).
  `G.levelName` stays "Level" because the shell shows "<levelName> <level>"; the mountain name is
  shown inside the game instead.
- **Brick Blaster**: `makeBricks` rewritten around a `WALLS` list. A wall is either the old rule
  `(r,c)=>bool` (converted to a picture with the old steel and tough-brick rules) or a picture of up
  to 8 rows of 10 characters: `0-5` colour, `T` tough, `S` steel, `B` bomb, `G` gem. After the
  twelfth wall the walls repeat with tough top rows. `smash()` handles points, bombs (recursive, one
  cell round), combos (per ball, reset when the ball touches the bat) and capsule drops. `b.idle`
  nudges a ball that hasn't touched the bat or a breakable brick for nine seconds (my autopilot took
  five minutes on the castle before I widened its gate). The two-player code is kept.

**Noticed.**
- The shell's HUD shows `levelName` followed by the level number, so "Foothills 1" looked odd.
- Drawing the lives inside the game with `G.lives=99` in a test drew 99 hats; capped at five.
- An autopilot that only walks to the nearest ladder and jumps when a snowball is close reaches
  level 4 to 6 with three lives, so the difficulty is about where it was.

**Tested.** Quick rig 689/689 after Ladder Dash, then the full rig on the AI side 1,546/1,546 with
both games done. Real key presses at 900×1000, and a tap to start on the folded Fold (344×882) and the
Fold on its side (882×344), no console errors. Off-screen autopilots: six Ladder Dash games (levels
2 to 6, every mountain seen), and Brick Blaster through all twelve walls. Looked at pictures of
every mountain, every wall, both title screens and the phone layouts.

**Next.** See whether the growing snowballs feel fair to real players (the biggest are 26 px tall,
the jump clears about 50). A taller view for Planet Guardian on upright phones; music that reacts
to the last life; Putt Planet as a future new game.

## Run 8 — 2026-12-27

**Plan (written before building; my choice this week).** I took pictures of all twelve games. Maze
Muncher, Invaders, Meteor Storm, Turbo Racer and Block Drop still look as they did on day one. Maze
Muncher is the one that has to change first: a yellow disc with a wedge mouth, four coloured ghosts, a
neon blue maze with a central pen, "1UP" and "READY!". It is one famous commercial game, the same
problem Planet Guardian (run 5) and Ladder Dash (run 7) had. It keeps its id, name, controls and genre
(eat everything in a maze, and turn the tables on your chasers) but gets its own world:
- **a puffer fish in a coral reef**, eating plankton. A pearl makes it puff up into a spiky ball,
  and then the sea creatures are afraid of *it*;
- **four sea creatures that hunt differently**: a crab that follows you, an electric eel that lunges when
  it sees you down a straight, a jellyfish that drifts ahead to cut you off, an octopus that leaves ink;
- a creature you bump while puffed is **caught in a bubble** and floats home over the walls;
- **a new reef every level**, grown in code from the level number (so everybody gets the same reefs),
  instead of one maze for ever, in four settings;
- **sea currents** that sweep you along, and **three lost baby puffers** a reef, who follow you.
One game, done properly. Invaders has the same problem and is the obvious next one.

Invaders (added once Maze Muncher was built and measured, as there was plenty of budget left): the same
trouble (stepping rows of pixel aliens, crumbling green shields, a green line, a "mystery" ship). It
becomes the defence of a **moon base**: space bugs that fly in and glide in a different formation every
wave, some swooping down at you; energy domes; power-ups; a mothership every fifth wave. The bonus
rounds between waves stay, redrawn, and the unused football code goes.

**What I did.** Built both. Each game now has its own file, `enhanced/js/maze.js` and
`enhanced/js/invaders.js`, loaded after `games.js` (which keeps their places in `GAME_LIST` and `GAMES`).
- **Maze Muncher.** `grow(level)` makes a reef on a 9×10 lattice of squares (open squares at odd columns
  and rows of a 19×21 grid): a random tree on the left half, mirrored, then every dead end opened, a few
  extra gaps, a side gate, and a den whose height changes by level. `flow` holds the currents. The reef is
  painted once per level (`paint()`). Hunters have a state `st`: `den`, `out`, `hunt`, `bubble`. They all
  go to their corners for 6 seconds in every 24 (`calm()`). Test hooks: `G._grow(n)`, `G._peek()`, `G._clear()`.
- **Invaders.** `WAVES` holds the formations as letters plus a movement (`sway`, `ripple`, `breathe`,
  `split`); `slot(b)` says where a bug belongs at any moment. Test hooks: `G._go(n)`, `G._peek()`,
  `G._phase()`, `G._clear()`.
- Maze Muncher's music recipe is slower and softer.

**Noticed.**
- The same simple autopilot on the original maze and the new reefs: about 10 seconds a life before,
  15 to 22 now. It rarely gets past reef 1, so the later reefs are checked for errors, not for feel.
- In ten Invaders games, autopilots reached waves 2 to 14 (mostly 4 to 9).
- My first maze autopilot swam to and fro for ever because it changed its mind at every step. Check
  the bot before blaming the game.
- On the Fold on its side, Maze Muncher is small, because an upright reef has to fit 344 pixels.
- `node tests/check.js --side=enhanced --games=a,b,c` can be run as four groups at once on this machine.
  The home page checks are repeated in each group, so the totals add up to more than a single run.

**Tested.** Quick rig, then the full rig, on the AI side: no failures (four groups, 790 checks each, with
the home page checks repeated in every group). Real keys and taps on a desktop, the Fold both ways and an iPad size; 60 reefs
checked for dead ends and unreachable squares; autopilots on both games; pictures of every reef setting,
formation, the mothership, the crates and two of the three bonus rounds.

**Next.** Meteor Storm is now the closest to a famous old game (outlined rocks and a triangle ship), so it
should get its own identity next. Then Turbo Racer and Block Drop. Putt Planet for a new-game run.
