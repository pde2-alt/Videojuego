/* Builds levels from data/levels.json and keeps the world moving. */
(function (TG) {
  'use strict';

  const { Helpers, Platform, Rail, Crusher, Collectible, Enemy, Ramp, Gate, Conveyor, Crane } = TG;
  const { clamp, rand, rectsOverlap } = Helpers;

  class LevelController {
    constructor(game, data) {
      this.game = game;
      this.defs = data.levels;
      this.themes = data.themes;
      this.enemyTypes = data.enemies.types;
      this.index = 0;
      this.current = null;
      this.camera = { x: 0 };
      this.clock = 0;
    }

    get width() { return this.current ? this.current.width : 960; }

    get platforms() { return this.current ? this.current.platforms : []; }

    get rails() { return this.current ? this.current.rails : []; }

    get cars() { return this.current ? this.current.cars : []; }

    get hazards() { return this.current ? this.current.hazards : []; }

    // ------------------------------------------------------------ level data
    /**
     * Turns a declarative level definition into real geometry. Everything is derived
     * from the ground segments so the layout can never contradict itself.
     */
    build(definition, theme) {
      const groundY = this.game.physics.groundY;
      const segs = definition.segs;
      const platforms = segs.map(([x, w]) => Platform.ground(x, w, groundY));

      // pits between segments (+ a stepping pillar in the wide ones, unless a crane ferries it)
      const pits = [];
      const cranePits = new Set((definition.cranes || []).map(c => c.pit));
      for (let i = 0; i < segs.length - 1; i++) {
        const x = segs[i][0] + segs[i][1];
        const w = segs[i + 1][0] - x;
        pits.push({ x, w });
        if (w > (definition.stepGap || 225) && !cranePits.has(i)) {
          platforms.push(Platform.pillar(Math.round(x + w / 2 - 52), 104, 64, groundY));
        }
      }

      // blocks: parked near the entry of their segment, so there is always run-up and landing room
      const blocks = [];
      (definition.blocks || []).forEach(([bx, bw, bh], i) => {
        const seg = segs.find(([sx, sw]) => bx >= sx && bx + bw <= sx + sw) || segs[i % segs.length];
        const si = segs.indexOf(seg);
        const [sx, sw] = seg;
        if (sw < bw + 150) return;
        blocks.push(Platform.block(Math.round(sx + 80 + (si % 3) * 24), bw, bh, groundY));
      });

      // cars: one per segment that asks for one, patrolling its widest block-free stretch
      const CAR_BOX = { sedan: [56, 34], suv: [64, 38], truck: [72, 42] };
      const cars = [];
      (definition.cars || []).forEach((type, segIndex) => {
        if (!type) return;
        const seg = segs[segIndex];
        if (!seg) return;
        const [sx, sw] = seg;
        const segEnd = sx + sw;
        let lo = sx + 40, hi = segEnd - 50;
        for (const b of blocks) {
          if (b.right < lo || b.x > hi) continue;
          const left = [lo, Math.min(hi, b.x - 30)];
          const right = [Math.max(lo, b.right + 30), hi];
          const pick = (right[1] - right[0] > left[1] - left[0]) ? right : left;
          lo = pick[0];
          hi = pick[1];
        }
        if (hi - lo < 100) return;
        const [w, h] = CAR_BOX[type] || CAR_BOX.sedan;
        const mid = Math.round(lo + (hi - lo) / 2);
        const stats = { ...this.enemyTypes[type], key: type };
        cars.push(new Enemy(stats, {
          x: clamp(mid, lo, hi - w), y: 430, w, h, min: lo, max: hi - w,
          speed: 1.5 + (segIndex % 4) * 0.18,
        }));
      });

      // crushers: stall them at the far end of a segment
      const hazards = [];
      for (const segIndex of definition.crushers || []) {
        const seg = segs[segIndex];
        if (!seg) continue;
        const [sx, sw] = seg;
        const segEnd = sx + sw;
        for (let x = segEnd - 105; x >= sx + 70; x -= 24) {
          if (x + 64 > segEnd - 40) continue;
          if (blocks.some(b => x < b.right + 26 && x + 64 > b.x - 26)) continue;
          hazards.push(new Crusher({
            x: Math.round(x), y: 232, w: 64, h: 120, min: 232, max: 350,
            speed: 1.6 + (hazards.length % 3) * 0.25, wait: 20 + hazards.length * 23,
          }));
          break;
        }
      }

      // girders: set down after the block of their segment, with deck to land on either side
      const placed = [];
      const clearsBlocks = r => blocks.every(b =>
        (r.x + r.w < b.x - 40 || r.x > b.right + 40) || r.y <= b.y - 58);
      const fits = r => clearsBlocks(r) &&
        placed.every(o => (r.x + r.w < o.x - 8 || r.x > o.x + o.w + 8) || Math.abs(r.y - o.y) >= 48);
      const settle = candidate => {
        if (!candidate) return null;
        for (const dy of [0, -62, 62, -118, 118]) {
          const shifted = { ...candidate, y: candidate.y + dy };
          if (shifted.y < 252 || shifted.y > 410) continue;
          if (!fits(shifted)) continue;
          placed.push(shifted);
          return shifted;
        }
        return null;
      };
      const placeGirder = ([x, y, w]) => {
        const seg = segs.find(([sx, sw]) => x + w / 2 >= sx && x + w / 2 <= sx + sw);
        if (!seg) return null;
        const [sx, sw] = seg;
        if (sw < 240) return null;
        const inSeg = blocks.filter(b => b.right > sx && b.x < sx + sw);
        // an entry strip, then the block, then a landing strip long enough to step off and drift
        let lo = sx + 110;
        for (const b of inSeg) {
          if (b.x < lo + w + 40 && b.right > lo - 40) lo = Math.max(lo, b.right + 110);
        }
        const hi = sx + sw - 120;
        if (hi - lo < 110) return null;
        const width = Math.min(w, hi - lo);
        return { x: Math.round(clamp(x, lo, hi - width)), y, w: width, h: 18 };
      };
      const clearOfPistons = g => !hazards.some(hz => g.x < hz.x + hz.w + 30 && g.x + g.w > hz.x - 30);
      const toGirders = list => list.map(placeGirder).filter(Boolean).filter(clearOfPistons).map(settle).filter(Boolean);
      const ledges = toGirders(definition.ledges || []);
      const perches = toGirders(definition.perches || []);

      // every stretch of deck earns a way up: fill segments left without a girder
      segs.forEach(([sx, sw], i) => {
        if (sw < 400) return;
        if (placed.some(g => g.x + g.w > sx && g.x < sx + sw)) return;
        const b = blocks.find(bl => bl.x >= sx && bl.right <= sx + sw);
        const lo = Math.max(sx + 110, b ? b.right + 110 : 0);
        const hi = sx + sw - 120;
        const w = Math.min(140, hi - lo);
        if (w < 110) return;
        const g = { x: Math.round(lo + (hi - lo - w) / 2), y: 344 + (i % 3) * 10, w, h: 18 };
        if (blocks.some(bl => g.x < bl.right && g.x + g.w > bl.x)) return;
        if (!clearOfPistons(g)) return;
        const done = settle(g);
        if (done) ledges.push(done);
      });

      for (const b of blocks) platforms.push(b);
      for (const g of ledges) platforms.push(Platform.girder(g.x, g.y, g.w, g.y < 330 ? 'perch' : 'girder'));
      for (const g of perches) platforms.push(Platform.girder(g.x, g.y, g.w, 'perch'));

      // rails grow out of the pit they bridge, so they always start and end on ground
      const rails = (definition.rails || []).map(r => {
        const pit = pits[r.pit];
        if (!pit) return null;
        return new Rail({ x: pit.x - 45, y: r.y, w: pit.w + 90, live: !!r.live });
      }).filter(Boolean);

      // jump ramps, crossing booms and belts are placed explicitly in the JSON
      const ramps = (definition.ramps || []).map(r => new Ramp(r));
      const gates = (definition.gates || []).map(g => new Gate(g));
      const conveyors = (definition.conveyors || []).map(c => new Conveyor(c));

      // cranes ride over a pit, so the pallet reaches both lips
      const cranes = (definition.cranes || []).map(spec => {
        const pit = pits[spec.pit];
        if (!pit) return null;
        return new Crane({ ...spec, pits: pit });
      }).filter(Boolean);
      for (const crane of cranes) platforms.push(crane);   // the pallet is solid ground

      // stars sit above whatever is worth climbing to
      const stars = [];
      const dropStar = (x, y) => stars.push(new Collectible({ x: Math.round(x), y: Math.round(y), kind: 'star' }));
      for (const g of ledges) dropStar(g.x + g.w / 2, g.y - 38);
      for (const g of perches) dropStar(g.x + g.w / 2, g.y - 34);
      for (const b of blocks) if (b.h >= 90) dropStar(b.x + b.w / 2, b.y - 36);
      rails.forEach((r, i) => { if (i % 2 === 1) dropStar(r.x + r.w / 2, r.y - 36); });

      // one coal per stretch of deck, never inside an obstacle
      const coals = [];
      for (const [sx, sw] of segs) {
        let cx = sx + 70;
        for (const b of blocks) if (cx + 24 > b.x - 20 && cx < b.right + 20) cx = b.right + 44;
        if (cx < sx + sw - 40) coals.push(new Collectible({ x: Math.round(cx), y: groundY - 24, kind: 'coal' }));
      }

      return {
        name: definition.name,
        width: definition.width,
        theme,
        objective: definition.objective,
        intro: definition.intro,
        outro: definition.outro,
        sky: definition.sky,
        ground: definition.ground,
        groundTop: definition.groundTop,
        start: definition.start,
        platforms, rails, cars, stars, coals, hazards, ramps, gates, conveyors, cranes,
        goal: { ...definition.goal },
      };
    }

    // ------------------------------------------------------------ lifecycle
    load(index) {
      this.index = index;
      this.current = this.build(this.defs[index], this.themes[index]);
      this.camera.x = 0;
      this.clock = 0;

      const player = this.game.player;
      const start = this.current.start;
      player.placeAt(start.x, start.y);
      player.stamina = player.maxStamina;
      player.coal = Math.max(player.coal, 1);

      this.game.effects.clear();
      this.game.storage.startGhostRecording();
      this.game.hud.update();
      if (this.current.intro) this.game.dialogue.toast('📻 ' + this.current.intro, 3400);
      return this.current;
    }

    // ------------------------------------------------------------ per frame
    /** Catch the train on a rail when it falls onto one. */
    tryCatchRail() {
      const player = this.game.player;
      if (player.grinding || player.vy < 0) return;
      const cx = player.x + player.w / 2;
      for (const rail of this.current.rails) {
        if (cx < rail.x - 8 || cx > rail.right + 8) continue;
        const railY = rail.yAt(clamp(cx, rail.x, rail.right));
        const prevBottom = player.y + player.h - player.vy;
        if (player.y + player.h >= railY - 6 && prevBottom <= railY + 12 && player.y + player.h < railY + 24) {
          player.attachGrind(rail, cx);
          break;
        }
      }
    }

    /** The belt the train is standing on, if any. */
    conveyorUnder(player) {
      for (const belt of this.current.conveyors || []) {
        if (belt.under(player)) return belt;
      }
      return null;
    }

    /** Cars, pistons, pickups, the goal column and the camera. */
    updateEntities() {
      const game = this.game;
      const player = game.player;
      const level = this.current;

      for (const car of level.cars) {
        car.patrol();
        if (car.defeated) continue;

        // traffic waits behind a closed crossing boom
        for (const gate of level.gates || []) {
          if (gate.openness > 0.6) continue;
          if (car.x + car.w <= gate.x - 6 || car.x >= gate.right + 6) continue;
          car.x = car.dir > 0 ? gate.x - car.w - 6 : gate.right + 6;
          car.dir *= -1;
          car.x = clamp(car.x, car.min, car.max);
        }

        // Jump-over bonus: car passes behind without battle
        if (!car.passed && car.x + car.w < player.x - 10 && player.y < car.y - 10) {
          car.passed = true;
          player.gainXp(15, 'Clean jump over car!');
        }

        // Detection: a stomp from above, otherwise a battle
        if (player.invuln <= 0 && rectsOverlap(player, car)) {
          const prevBottom = player.y + player.h - player.vy;
          const fromAbove = player.vy > 1.5 && prevBottom <= car.y + 14;
          if (fromAbove && player.stompCooldown <= 0 && !player.grinding) {
            player.stomp(car);
            return;
          }
          player.grinding = false;
          player.grindRail = null;
          game.battle.start(car);
          return;
        }
      }

      // crane ferries: the pallet moves and takes the train with it
      for (const crane of level.cranes || []) {
        const riding = crane.carries(player);
        crane.update();
        if (riding) {
          player.x += crane.deltaX;
          player.y = crane.y - player.h;
        }
      }
      for (const belt of level.conveyors || []) belt.update();

      // level-crossing booms: solid while down, and they shove you clear rather than trap you
      for (const gate of level.gates || []) {
        gate.update();
        if (!gate.blocks(player)) continue;
        player.x = gate.exitSide(player) < 0 ? gate.x - player.w - 0.5 : gate.right + 0.5;
        player.vx = 0;
        if (player.grinding) player.endGrind(true);
      }

      // jump ramps: hit the lip at a run and you are thrown over the gap
      for (const ramp of level.ramps || []) {
        if (ramp.cooldown > 0) { ramp.cooldown--; continue; }
        if (player.grinding || !player.onGround || !ramp.contains(player)) continue;
        if (!game.input.right || !ramp.atLip(player)) continue;
        player.launchFromRamp(ramp);
        ramp.hits++;
        return;
      }

      for (const hazard of level.hazards || []) {
        if (hazard.update()) game.effects.slam(hazard);
        if (player.invuln <= 0 && rectsOverlap(player, hazard.hitbox)) {
          player.vy = -9;
          game.effects.puff(player.x + player.w / 2, player.y + player.h);
          player.damage(14, '💥 Crusher! -14 HP');
          player.invuln = 90;
          return;
        }
      }

      for (const star of level.stars) {
        if (!star.reaches(player)) continue;
        star.taken = true;
        player.gainXp(20, '⭐ Star');
        game.audio.sfx.coin();
        game.effects.burst(star.x, star.y, '#facc15', 10);
      }

      for (const coal of level.coals) {
        if (!coal.reaches(player)) continue;
        coal.taken = true;
        player.coal++;
        game.audio.sfx.heal();
        game.dialogue.toast('🪨 +1 Coal (heal item)');
        game.hud.update();
        game.effects.burst(coal.x, coal.y, '#94a3b8', 8);
      }

      // the goal is a tall column: you cannot skip it by sailing overhead
      const goal = level.goal;
      if (rectsOverlap(player, goal) || (player.x + player.w > goal.x && player.x < goal.x + goal.w)) {
        if (goal.interlude) game.endInterlude();
        else if (goal.boss) game.battle.startBoss();
        else game.completeLevel();
        return;
      }

      this.followCamera();
      game.effects.smoke(player);
    }

    followCamera() {
      const player = this.game.player;
      const target = clamp(player.x + player.w / 2 - this.game.width / 2, 0, this.current.width - this.game.width);
      this.camera.x += (target - this.camera.x) * 0.12;
    }

    /** Level width used by the pause/render HUD. */
    get progress() {
      const player = this.game.player;
      return clamp((player.x + player.w) / this.current.width, 0, 1);
    }

    /** Random helper kept here so the renderer and the level agree on pit layout. */
    static randomIn(rect) { return { x: rect.x + rand(0, rect.w), y: rect.y }; }
  }

  TG.LevelController = LevelController;
})(window.TG = window.TG || {});
