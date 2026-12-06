# ANGRY TRAIN — Road to the Car Factory
### Game design document (v2 — OOP refactor)

> Paste this into the shared Google Doc. Everything below matches the code in this repository.

---

## 1. One line

A train the world replaced with cars takes the rails back: grind, stump and fight your way through
five districts to tear down the Car Factory that scrapped you.

## 2. Genre and why it fits the brief

The brief recommends *narrative adventure*, *turn-based combat* or a *management sim*.
**ANGRY TRAIN is a narrative adventure with turn-based combat as its conflict system** — the two
recommended genres stacked, not a generic platformer:

| Brief | How the game delivers it |
|---|---|
| Narrative adventure | Five chained chapters with an intro radio line, an objective, an outro, a boss and an ending. The story advances only by clearing chapters, and the factory is a place you walk into, not a menu. |
| Turn-based combat | Side contact with a car opens a full turn-based battle: telegraphs, stamina, statuses, items, fleeing, a level curve and a boss with phases. |
| Movement | Platforming is the *travel and approach* layer between fights — it is how you pick your fights and build momentum before them. |

The hybrid is deliberate: platforming gives the adventure pace and spatial storytelling, the
turn-based layer gives it decisions. Neither is filler for the other.

## 3. Target and session

- **Platform:** desktop and mobile browsers. HTML5 canvas + DOM, ES2020 classes, no libraries.
- **Session:** one run = 5 chapters + boss, **~10–14 minutes** (well above the 3-minute minimum).
- **Fail state:** HP reaches 0 → Game Over screen with run stats, retry from the current chapter.
- **Win state:** the Factory Boss dies in phase 2 → Victory screen with final stats.

## 4. Core loop

```
run the rails → build momentum → stomp a car OR start a fight
      ↓                                   ↓
 collect stars / skip the fight      win → XP → level up → pick 1 of 3 perks
      ↓                                   ↓
 reach the goal → medal (S/A/B/C) → next chapter (with a ghost of your best run)
```

Every 15–30 seconds the player makes one of three decisions: *fight, stomp or dodge*; *hop the
girder for the star or stay low*; *spend stamina now or defend and bank it*.

## 5. Systems

### 5.1 Movement and momentum
Run, jump, double-tap trick (flip, +XP, speed boost), fast fall, grind rails.
Tricks, rail links, stomps and clean jumps fill a **momentum meter ×1–×5**: +5% speed per step,
XP multiplied by the step, and bonus battle stamina when a fight starts. A hit wipes it.

### 5.2 Rails
- Steel rails: near double speed, tricks pay XP, `SPACE` kicks off with a carry.
- **Live rails** (blue arcs): 6 damage every 45 frames — cross fast.
- **Rail link:** rail-to-rail within ~2 s → `RAIL LINK ×N`, bonus XP, +20 momentum.

### 5.2b Jump ramps
Orange kickers sit on the run-up to the widest gaps. Hitting the lip at a run throws the train into a
high arc with a 1.3× forward boost, enough to clear a 250 px pit in one flight; the player keeps their
air moves, so *ramp → trick* is the fastest route. Ramps give +6 XP and +8 momentum and are always
optional — the gap can also be crossed on foot.

### 5.2c Level crossings (timing puzzles)
Railway barriers: two posts, two striped arms and red lamps. While the arms are down the deck is sealed
and the train is bounced back, so the player must read the blink, wait and dash. Each crossing runs on
its own clock (open 100–130 frames, closed 70–85, staggered offsets), so back-to-back booms demand
timing rather than reflex. Cars honour the booms too and queue behind them — a free stomp window.

### 5.3 Hazards
Pistons drop on a cycle (fast fall, rest, slow lift) for 14 damage + knockback.
Falling into a pit costs 10 HP and returns you to the last ledge — never a death loop.

### 5.2d Drive belts
Belts are set into the deck and move the train at 2.2–2.6 px/frame while it stands on them (running is
6.5). Belts running against the player guard the run-ups to wide gaps — every pixel of the jump has to
be fought for — while belts running with the player are a risk/reward shortcut towards the next hazard.

### 5.2e Crane ferries
Five chasms (310–340 px) have no rail, no stepping pillar and no jump: the only crossing is a crane
pallet swinging on a sine wave between the two lips. The player boards at their own lip, is carried
across (the pallet is solid ground and moves the rider with it) and steps off at the far side. It is the
purest timing puzzle in the game: one pallet, one window per ~1.5 s, a fatal drop if you misjudge it.

### 5.3b Space between obstacles
The decks were stretched 1.4× while the gap widths stayed put: median distance between obstacles went
from 115–172 px to 166–204 px, density from ~5.2 to ~4.5 objects per 1,000 px. Longer run-ups mean you
can build speed for a ramp, see a crossing coming and choose a line, instead of threading a corridor.

### 5.4 Turn-based combat
- **Stamina** is a battle resource only: 100 at the start (+momentum bonus), +24 per round,
  Defend refunds extra. A cheap move is always affordable, so the fight cannot soft-lock.
- **Seven moves, one job each:** Attack 20 (cheap damage) · Defend 8 (halve the next hit + refill
  stamina) · Coal 15 (heal + repair a wagon) · Flee 10 (escape with a boost) · Ram 35 / Lv 3 (shatters
  shields, 35% daze) · Steam Blast 45 / Lv 4 (low hit + burn 6/turn) · Brake Screech 30 / Lv 5
  (guaranteed stun). No move duplicates another; Trick Strike and Overdrive were cut because they were
  only bigger Attacks.
- **Telegraphed intents:** every enemy shows its next move (steady, heavy, wagon strike, oil,
  shield, repair). Defend answers heavies, Ram answers shields, Brake Screech stuns.
- **Statuses:** oil (35% slip), burn (6/turn, 3 turns), shield (−40% damage).
- **Wagons are body parts:** lose the front wagon → −25% attack until repaired; lose the rear → cannot flee.
- **Enemies:** Sedan 40 · Sedan ×2 convoy 80 · SUV 60 · Truck 90 · Factory Boss 220.

### 5.5 Progression
XP from battles, stars, tricks and stomps (×momentum). Level up → +20 max HP, +5 ATK, +speed,
+6 stamina, full heal and **1 of 3 perks**: Steam Valve, Air Brakes, Workshop, Heavy Metal,
Flow State, Coal Reserve.

### 5.6 Boss
The Factory Boss is a hybrid encounter. At 60% HP it tears the floor out and drops the player into
**the production line**: four crushers, a ramp, two crossings, one exit. Reach the exit and phase 2 starts —
+25% attack and burning. Kills the "final exam" flatness of a plain stat check.

### 5.7 Medals and ghosts
Each clear grades S/A/B/C on time (par 75/95/120 s), stars and tricks. Best grade and fastest run
are saved; the next attempt replays your best run as a translucent **BEST** train.

## 6. Content

| # | Chapter | Width | Content |
|---|---|---|---|
| 1 | **Outskirts Rails** | 6,882 px | tutorial climb, 4 rails, 3 ramps, 3 crossings, 2 belts, 2 cranes, 7 cars, 1 piston |
| 2 | **Highway Crossing** | 8,576 px | 6 rails (1 live), 4 ramps, 4 crossings, 2 belts, 2 cranes, 7 cars, 3 pistons, a 330 px chasm |
| 3 | **Boneyard Rails** | 7,050 px | vertical chapter: 5 blocks, 5 ledges, 3 perches, 5 rails, 2 belts, 2 cranes, 2 pistons, a 320 px chasm |
| 4 | **Freight Terminal** | 6,430 px | the most traffic: 5 blocks, 4 ledges, 3 perches, 4 rails, 3 pistons, 3 crossings, 2 belts, 2 cranes, a 340 px chasm |
| 5 | **Car Factory** | 7,096 px | 5 rails, 3 ramps, 3 crossings, 2 belts, 2 cranes, 7 cars, 3 pistons, the boss + interlude |

Story beats: *"They scrapped you for sedans. The rails are yours — take them back."* →
*"The highway never stops. Neither do you."* → the factory falls.

## 7. Art and audio

- Everything is drawn at runtime on a 960×540 canvas: parallax skylines, five palettes
  (golden hour / magenta sunset / red-smog night), vector locomotive with wagons, cars with
  headlights and danger tags, crushers, the factory boss.
- Juice: squash and stretch, exhaust smoke, sparks, live-rail arcs, screen shake, particles, vignette.
- SFX: WebAudio oscillators (jump, grind, trick, coin, hit, level-up, win, lose).
- Music: one 20-second looping track, `resources/audio/railway-loop.wav`, generated for this project (CC0).

## 8. Technical architecture

OOP, one class per responsibility, no globals:

- `Game` (`scripts/app.js`) — state machine (`title → playing → battle | perk | paused → level → win | over`),
  main loop, chapter flow, medals.
- Types — `Character`, `Player`, `Enemy`, `Battle`, `Platform`→`Crane`, `Rail`, `Ramp`, `Gate`, `Conveyor`, `Crusher`, `Collectible`.
- Controllers — `Level`, `Render`, `Battle`, `Perk`, `Effects`, `Dialogue`, `Hud`, `Storage`,
  `Audio`, `Music`, `Input`.
- Data — all tuning and content in `/data/*.json`; assets in `/resources`; styles in `/styles`.

Separation: the model never draws, the renderer never mutates gameplay, controllers never touch
each other's state directly — they go through `Game`.

## 9. Scope and roadmap

Shipped: three chapters, hybrid boss, perks, medals, ghosts, music, touch controls.
Not shipped: additional districts, an upgrade shop between runs, controller support.
