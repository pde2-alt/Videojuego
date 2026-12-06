# ANGRY TRAIN — Road to the Car Factory

![ANGRY TRAIN preview](docs/preview.jpg)

Turn-based RPG + platformer for the browser. You are an angry train the world replaced with cars.
Grind the rails, stomp the traffic, fight the convoys, and tear the Car Factory down.

## Run
```bash
python3 -m http.server 8000 --bind 0.0.0.0
# open http://localhost:8000
```
No build step, no dependencies, no libraries — plain HTML5, CSS3 and ES2020 classes.
The page must be served over HTTP (the levels and the soundtrack are loaded from `/data` and `/resources`).

## Controls (per spec)
| Input | Action |
|---|---|
| `A` / `D` (or ←/→) | Move / steer a grind |
| `SPACE` / `W` / `↑` | Jump · kick off a rail mid-grind |
| `SPACE` ×2 in air | Parkour Trick (flip, +10 XP, speed boost) |
| `S` / `↓` | Fast fall |
| `ESC` | Pause / Menu |
| `M` | Music on / off |
| `ENTER` | Start / Next level |
| Touch buttons | Mobile: ◀ ▶ TRICK JUMP |

## Momentum ×1 – ×5
Chain tricks, rail links, stomps and clean jumps without getting hit and the meter fills.
Every 20 momentum is one multiplier step, shown as `×N` next to the bar.

- **Carried into battle:** you start each fight with `+round(momentum × 0.6)` bonus stamina — style buys you heavy moves.
- **Speed:** each step is +5% run speed.
- **XP:** every gain is multiplied by the multiplier.
- A hit wipes it, and it drains slowly when you stand around — keep moving.

## Stomp or fight
Touching a car from the side starts a turn-based battle. Landing on one from above **crushes it**:
`atk×1.1 + 1–6` damage, a bounce, and no fight at all if it dies. Survivors are left stunned
(they stop patrolling) and wounded — walk into one afterwards and the battle starts with its HP already gone.

## Grind rails ⚡
Fall onto a steel rail and the train locks in, sparks flying, at nearly double running speed.

- `A`/`D` flips direction, `SPACE` kicks off with a momentum-carrying hop.
- **Rail link:** hop straight from one rail onto another within ~2 s for `RAIL LINK ×N`, bonus XP and +20 momentum.
- **Live rails** — crackling blue stretches bite for 6 damage every 45 frames. Cross them fast.

## Jump ramps 🛫
Orange kickers stand on the run-up to the widest gaps. Hit the lip at a run and the train is thrown
into the air with a 1.3× forward boost for ~50 frames — enough to clear a 250 px pit in one arc.
You keep your air moves, so a ramp launch straight into a **trick** is the fastest line in the game.
Ramps pay +6 XP and +8 momentum, and they are always optional: the gap is crossable on foot too.

## Level crossings 🚧
Railway barriers time the run. Two posts, two striped arms, red lamps: while the arms are down the
deck is sealed and the train is bumped back, so you wait, then sprint the gap. The lamps blink red a
beat before the arms drop. **Traffic obeys them too** — cars stop behind a closed boom instead of
driving through, which is a handy window to stomp one. The arms run on different clocks, so
back-to-back crossings need you to read the second one while you clear the first.

## Drive belts ⚙️
Striped belts are set into the deck. Stand on one and it drags you at 2.2–2.6 px/frame — the yellow
chevrons above it show which way. Belts that run **against** you sit on the run-up to the widest gaps,
so you have to fight them for every pixel of a jump; belts that run **with** you are the fastest line in
the level, right up until one dumps you into a crossing boom. Running is 6.5 px/frame, so a bad belt
costs you a third of your speed.

## Crane ferries 🏗️
Five chasms (310–340 px) are too wide to jump and have no rail or stepping pillar. The only way across
is the **overhead crane**: a hazard-striped pallet on two cables, swinging from a gantry on a sine wave
(one crossing every ~3 s). Wait for it to reach your lip, step on — it carries you, you keep your feet
on the plate — and step off when it reaches the far side. Step off early and the chasm takes 10 HP and
sends you back to the last ledge.

## Crushers
Pistons hang from overhead guide rails and drop fast, rest on the deck for a beat, then lift slowly —
so there is a long safe window and a sudden slam. Walk or jump through while the plate is up; be under
it when it comes down and it is **14 damage** plus a knockback bounce, with dust, screen shake and a thud.
A red band on the deck under each one darkens as it drops. They guard the run-ups in *Highway Crossing*
and the approach to the Factory.

## Battle stamina ⚡
Platforming is free — **stamina is a turn-based battle resource**. It starts full every fight (plus momentum bonus) and is spent per move:

Seven moves, **one job each** — nothing is a bigger version of anything else:

| Battle move | Cost | Unlock | Its one job |
|---|---|---|---|
| ⚔️ Attack | 20 | start | cheap, reliable damage (15% crit) — the filler |
| 🛡️ Defend | 8 (refunds +20, 35 with *Air Brakes*) | start | halve the next hit **and** refill stamina — the engine |
| 🪨 Coal | 15 | start | the only healing, and it bolts a torn wagon back on |
| 🏃 Flee | 10 | start | leave the fight with a speed boost (needs your rear wagon) |
| 🐂 Ram | 35 | Lv 3 | shatters shields outright, 35% daze — the armour breaker |
| 💨 Steam Blast | 45 (30 with *Steam Valve*) | Lv 4 | low hit, heavy **burn** (6/turn) — the damage-over-time play |
| 🔔 Brake Screech | 30 | Lv 5 | guaranteed stun: the enemy loses its telegraphed turn — control |

You recover **24 at the end of every round**, so a cheap move is always available and the fight can never soft-lock.
Locked moves are dashed and greyed; unaffordable ones are dimmed with the cost shown. Level-ups add +6 max stamina.

### Telegraphed intents
Every enemy shows its **NEXT** move above the HP bar — `steady hit`, `heavy hit` (red, hits ~1.7×), `wagon strike`,
`oil slick`, `shield up` or `repair`. Read it, then answer: Defend against heavy hits,
Ram the turn a shield goes up, Steam Blast to keep burn ticking, Brake Screech to stun.

### Statuses
- **Oil** — 35% chance your next action slips away.
- **Burn** — 6 damage to the enemy before it acts, for 3 turns.
- **Shield** — blunts most hits by ~40% and slowly regenerates; a Ram shatters it outright (and has a 25% chance to daze the enemy for a turn).

### Wagons are body parts
Damage tears wagons off the train:
- **Front wagon gone** → your attack drops 25% until repaired (Coal or a level-up rebuilds it).
- **Rear wagon gone** → you cannot flee; the fight has to be finished.

### Enemies
Sedan (40 HP) · **Sedan ×2 convoy** (80 HP, hits harder, double XP) · SUV (60) · Truck (90, raises shields) ·
**Car Factory Boss** (220).

### Perks — 1 of 3 on every level-up
Steam Valve (Steam Blast 30 ⚡, burns a turn longer) · Air Brakes (Defend refunds 35) · Workshop (+40 max HP, full repair) ·
Heavy Metal (+8 ATK) · Flow State (momentum ×1.5) · Coal Reserve (heal 50).

## The boss is a hybrid fight
At 60% HP the Factory Boss tears the floor out and drops you into **the production line**: a short
parkour interlude — grind two rails, dodge four crushers, reach the exit — before it comes back
enraged (+25% attack, burning) for phase 2.

## Medals & ghost runs
Every clear is graded **S / A / B / C** from time (par 150 / 195 / 180 / 165 / 175 s), stars collected and tricks landed.
Your best grade and your fastest run are stored in `localStorage`; on the next attempt a translucent
**BEST** train replays your record so you can race yourself.

## Mechanics (per spec)
1. **Platforming** — run, jump, double-jump tricks and grind across broken ledges and 180–250 px pits while dodging traffic. Every segment stacks three heights: the deck, blocks you hop, and girders/perches you climb for stars.
2. **Detection** — side contact starts a battle, a stomp from above does not.
3. **Health = wagons** — 3 wagons = 100 HP; wagons detach visually and as components.
4. **RPG leveling** — battles, stars, tricks and stomps grant XP (×momentum). Level up: +20 Max HP, +5 ATK, +speed, +heal, +6 stamina, and a perk pick.
5. **Parkour tricks** — flips grant XP and a speed boost; movement is unlimited, stamina belongs to battles.

## Levels & story beats
Each level opens with a radio line and closes with an outro on the clear screen.

1. **Outskirts Rails** (6,882 px) — the tutorial climb: 5 blocks to hop, 5 girders and perches to climb, 4 rails to grind, 3 ramps, 3 crossings, 2 belts, 2 cranes, 7 cars, one piston. *"They scrapped you for sedans. The rails are yours — take them back."*
2. **Highway Crossing** (8,576 px) — the long one: 5 blocks, 8 girders and perches, 6 rails (one live), 7 cars, 3 pistons, 4 ramps, 4 crossings, 2 belts, 2 cranes and one 330 px chasm only a crane can cross. *"The highway never stops. Neither do you."*
3. **Boneyard Rails** (7,050 px) — the vertical chapter: the yard where they cut trains into scrap. 5 blocks, 5 ledges and 3 perches stacked high, 5 rails, 2 belts, 2 cranes, 2 pistons, a 320 px chasm. *"This is where they cut trains down to bolts. Climb out before the crane picks you."*
4. **Freight Terminal** (6,430 px) — the night yard before the factory, and the most traffic in the game: 5 blocks, 4 ledges and 3 perches, 4 rails (one live), 3 pistons, 3 crossings, 2 belts, 2 cranes, a 340 px chasm. *"Forty cars, one engine. The yard crew has been waiting for you all night."*
5. **Car Factory** (7,096 px) — 4 blocks, 5 girders and perches, 5 rails, 7 cars and 3 pistons, then the Factory Boss and its production-line interlude.

The decks were widened ~40% without touching the gap widths: obstacles now sit a median **200 px** apart
(166 px on the highway) instead of 115–172 px, so there is room to build speed, read a crossing and pick
a line instead of threading a corridor.
Falling into a pit costs 10 HP and respawns you on the last ledge you stood on — a mistake never becomes a death loop.
Fleeing a battle launches you back onto the road with a speed boost instead of resetting the level.

## Visual direction
Everything is drawn at runtime on a 960×540 canvas — no sprite sheets, no image files.

- **Five moods:** golden-hour outskirts, magenta sunset highway, rust-amber boneyard, floodlit blue night terminal, red-smog factory.
- **Layered parallax:** drifting clouds, far skyline with lit windows at night, sawtooth industrial silhouettes, horizon haze.
- **A real railway:** ballast, sleepers and twin steel rails on every platform, cliff lips at each gap, dark chasm below.
- **Vector sprites:** angry locomotive with boiler bands, cab window, spoked wheels, headlight beam and gritted teeth; wagons; sedans/SUVs/trucks with windshields, beams and danger tags; rail signals; orange jump ramps; striped crossing barriers with blinking lamps; driven belts; crane gantries; crushers on guide rails; factory boss with glowing windows, smoking chimneys, toothed door and hazard stripes.
- **Juice:** squash & stretch, exhaust smoke, grind sparks, live-rail arcs, hit shake, particle bursts, vignette, level banner.

## Architecture (OOP, no global spaghetti)

Every file is one `class` inside an IIFE over a single `window.TG` namespace; `app.js` is the only file that
touches the DOM at load time and it instantiates everything on `DOMContentLoaded`. No global functions,
no global state — the instances own their data and talk through their controller.

```
data/                     static content, editable without touching code
  config.json             physics, player tuning, battle costs, par times
  levels.json             the five levels: segments, blocks, girders, rails, ramps, crossings, belts, cranes, cars, crushers
  enemies.json            enemy types + battle moves + intent labels
  themes.json             five palettes (sky, ground, fog, accent)
  perks.json              the six level-up perks
resources/
  audio/railway-loop.wav  20 s looping soundtrack (generated, CC0)
scripts/
  utils/Helpers.js        maths + DOM helpers (clamp, rand, rectsOverlap, formatTime, hash)
  types/                  the model: Character → Player/Enemy, Battle, Platform → Crane, Rail, Ramp, Gate, Conveyor, Crusher, Collectible
  controllers/            one responsibility each
    AudioController       WebAudio SFX (jump, grind, coin, hit, level-up, win…)
    MusicController       the looping track, mute + persistence
    InputController       keyboard + touch → intents (jump, trick, pause, confirm, music)
    LevelController       builds a level from JSON, spawns entities, updates them, catches rails
    RenderController      all canvas drawing: parallax, platforms, rails, cars, train, boss, HUD-in-canvas
    BattleController      turn-based combat: moves, intents, statuses, phases, win/lose
    PerkController        level-up choices and their effects
    EffectsController     particles: sparks, smoke, dust, slams, screen shake
    DialogueController    toasts, intro/outro lines, battle log
    HudController         DOM HUD + overlay screens visibility
    StorageController     localStorage: best score, grades, ghost replays
    InterludeLevel        the boss's production-line phase-2 arena
  app.js                  class Game: state machine, main loop, flow between levels and screens
styles/                   base.css (variables, layout) · hud.css (HUD, bars, touch) · screens.css (overlays, battle)
index.html                markup only: canvas, HUD, the eight overlay screens, script tags in order
```

**Game states:** `title → playing → battle | perk | paused → level → next level … → win | over`.
`Game.update()` runs the physics and entity loop; `RenderController.draw()` only reads state — the model
never draws and the renderer never mutates gameplay.

## Verification
Everything was exercised headlessly (jsdom + `@napi-rs/canvas`, no browser needed).
The harness lives in `tests/` (jsdom + `@napi-rs/canvas`, dev-only — the game itself has no dependencies):

```bash
cd tests && npm install      # jsdom + canvas shim, once
node unit.test.js            # 61 checks: physics, pits, rails, stomp, battles, perks, medals, ghost, HUD, flow
node ramp.test.js            # 10 checks: ramp launches, crossing booms, traffic, rust removed
node pit.test.js             # the bot crosses all 38 pits of the five levels
node traverse.test.js        # the bot plays the campaign, the boss interlude and wins
node shots.js                # re-renders docs/*.png from RenderController
node ids.test.js             # every DOM id the JS touches exists, every script/CSS path resolves
```

Last run: **61/61 unit · 10/10 ramps & crossings · 38/38 pits · VICTORY** (5 chapters, ~36,000 px) (Outskirts → Highway → Factory → boss phase 2 → win).

## Assets & credits
- **Art:** procedural canvas vector sprites drawn at runtime — no external image files, no licenses.
- **Animations:** procedural (smoke, flips, sparks, parallax, crusher pistons).
- **Sound effects:** WebAudio oscillators generated at runtime — nothing to license or download.
- **Music:** `resources/audio/railway-loop.wav` — an original 20 s loop composed and rendered for this
  project with a small Python script (sine/square synthesis). Released **CC0 / public domain** by the author:
  use it freely. No third-party assets are bundled, so nothing needs attribution beyond this line.

## Files
- `index.html` — screens (title, how, pause, battle, perk picker, level clear, game over, victory), HUD, canvas
- `styles/` — `base.css`, `hud.css`, `screens.css`
- `scripts/` — `app.js` (the `Game` class) + `types/` + `controllers/` + `utils/`
- `data/` — levels, enemies, themes, perks, tuning as JSON
- `resources/audio/railway-loop.wav` — the soundtrack
- `docs/` — four frames captured from `RenderController.draw()`, `preview.jpg`, this GDD
- `tests/` — headless harness: unit checks, the 23-pit bot run, the full-playthrough bot, screenshots
