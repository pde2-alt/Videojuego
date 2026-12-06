/* The angry train: platforming physics, grinding, momentum, XP and perks. */
(function (TG) {
  'use strict';

  const { Character, Helpers } = TG;
  const { clamp, randInt } = Helpers;

  class Player extends Character {
    constructor(game, config) {
      super({ hp: config.startHp, atk: config.startAtk, name: 'Angry Train' });
      this.game = game;
      this.config = config;
      this.w = 72;
      this.h = 40;
      this.reset();
    }

    /** Back to a fresh run (full) or just before a level (partial). */
    reset(full = true) {
      const cfg = this.config;
      this.hp = cfg.startHp;
      this.maxHp = cfg.startMaxHp;
      this.atk = cfg.startAtk;
      this.speed = cfg.startSpeed;
      this.level = 1;
      this.xp = 0;
      this.xpNeed = Player.xpNeedFor(1);
      this.coal = cfg.startCoal;
      this.score = 0;
      this.tricks = 0;
      this.battlesWon = 0;
      this.stamina = 100;
      this.maxStamina = 100;
      this.momentum = 0;
      this.momentumTimer = 0;
      this.combo = 0;
      this.railChain = 0;
      this.lastRail = null;
      this.railChainAt = -1e9;
      this.frontBroken = false;
      this.rearBroken = false;
      this.perks = {};
      this.pendingPerks = 0;
      if (full) this.placeAt(60, 400);
    }

    /** Position + physics counters, used when a level starts. */
    placeAt(x, y) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.onGround = false;
      this.jumps = 0;
      this.facing = 1;
      this.invuln = 0;
      this.trickAnim = 0;
      this.trickTimer = 0;
      this.rampTimer = 0;
      this.rampCooldown = 0;
      this.defending = false;
      this.grinding = false;
      this.grindRail = null;
      this.grindDir = 1;
      this.grindDist = 0;
      this.grindPaid = false;
      this.grindSpeed = this.config.grindSpeed;
      this.launchTimer = 0;
      this.launchVx = 0;
      this.railLife = 0;
      this.liveDist = 0;
      this.stompCooldown = 0;
      this.lastSafe = { x, y };
    }

    static xpNeedFor(level) { return 100 + (level - 1) * 60; }

    get wagons() { return clamp(Math.ceil(this.hp / (this.maxHp / 3)), 0, 3); }

    get momentumMultiplier() { return clamp(1 + Math.floor(this.momentum / 20), 1, 5); }

    // ---------------------------------------------------------------- jumping
    jump() {
      const now = performance.now();
      const isDouble = (now - (this.lastJumpTap || -1e9)) < this.config.doubleJumpWindowMs;
      this.lastJumpTap = now;
      const sfx = this.game.audio.sfx;

      if (this.grinding) { // kick off the rail
        this.endGrind(true);
        sfx.jump();
        return;
      }

      if (this.onGround) {
        this.vy = -13.5;
        this.onGround = false;
        this.jumps = 1;
        sfx.jump();
        this.game.effects.puff(this.x + this.w / 2, this.y + this.h);
      } else if (isDouble && this.jumps < 2) {
        this.performTrick();
      } else if (this.jumps < 2 && !this.onGround) {
        this.vy = -11;
        this.jumps = 2;
        sfx.jump();
      }
    }

    /** Mid-air flip: extra height, a speed boost and XP. */
    performTrick() {
      this.vy = -11;
      this.jumps = 2;
      this.trickAnim = 22;
      this.trickTimer = this.config.trickFrames;
      this.tricks++;
      this.gainXp(10, 'Trick!');
      this.game.audio.sfx.trick();
      this.game.dialogue.toast('🌀 Trick! +10 XP · Speed up!');
      this.game.effects.puff(this.x + this.w / 2, this.y + this.h);
    }

    /** Jump ramp: the lip throws the train forward and high. */
    launchFromRamp(ramp) {
      this.vy = -ramp.power;
      this.onGround = false;
      this.jumps = 0;                     // you still get your air moves back
      this.rampTimer = this.config.rampBoostFrames; // short forward boost over the gap
      this.rampCooldown = 12;
      this.gainXp(6, '🚀 Ramp launch! +6 XP');
      this.addMomentum(8);
      this.game.effects.sparks(10, this.x + this.w, this.y + this.h, 1);
      this.game.effects.puff(this.x + this.w / 2, this.y + this.h);
      this.game.audio.sfx.jump();
      this.game.shake = 4;
    }

    /** The dedicated TRICK button: flips in the air, kicks off a rail. */
    forceTrick() {
      if (this.grinding) { this.endGrind(true); return; }
      if (this.onGround) { this.jump(); return; }
      if (this.trickAnim > 0) return;
      this.vy = Math.min(this.vy, -9);
      this.performTrick();
    }

    // ---------------------------------------------------------------- physics
    updateRun(left, right, down) {
      const physics = this.game.physics;
      const boost = (this.trickTimer > 0 ? this.config.trickBoost : 1) * (this.rampTimer > 0 ? 1.3 : 1);
      const flow = 1 + (this.momentumMultiplier - 1) * 0.05;
      const speed = this.speed * boost * flow;

      let vx = 0;
      if (left) { vx = -speed; this.facing = -1; }
      if (right) { vx = speed; this.facing = 1; }
      // carry momentum off a rail
      if (this.launchTimer > 0 && Math.abs(this.launchVx) > Math.abs(vx)) {
        if (!(left && this.launchVx > 0) && !(right && this.launchVx < 0)) vx = this.launchVx;
        this.launchVx *= 0.93;
      }
      this.vx = vx;
      if (down && !this.onGround) this.vy += 1.2; // fast fall

      this.vy += physics.gravity;
      this.vy = clamp(this.vy, -physics.maxFallSpeed, physics.maxFallSpeed);
      this.x += this.vx;
      this.y += this.vy;

      // a driven belt drags you while you are standing on it
      if (this.onGround && !this.grinding) {
        const belt = this.game.level.conveyorUnder(this);
        if (belt) {
          this.x += belt.dir * belt.speed;
          this.beltDir = belt.dir;
        } else {
          this.beltDir = 0;
        }
      } else {
        this.beltDir = 0;
      }

      this.resolvePlatforms();

      if (this.onGround) this.lastSafe = { x: this.x, y: this.y - 2 };
      this.x = clamp(this.x, 0, this.game.level.width - this.w);
      if (this.y > this.game.height + 120) this.fallOffLevel();
    }

    /** Resolves each overlapping platform along its smallest penetration axis. */
    resolvePlatforms() {
      this.onGround = false;
      for (const p of this.game.level.platforms) {
        if (!Helpers.rectsOverlap(this, p)) continue;
        const prevBottom = this.y + this.h - this.vy;
        const penTop = (this.y + this.h) - p.y;      // feet sunk into the top
        const penBottom = (p.y + p.h) - this.y;      // head sunk into the bottom
        const penLeft = Math.min((this.x + this.w) - p.x, (p.x + p.w) - this.x);
        if (penTop <= penLeft && penTop <= penBottom && this.vy >= 0 && prevBottom <= p.y + 8) {
          this.y = p.y - this.h;
          this.vy = 0;
          this.onGround = true;
          this.jumps = 0;
        } else if (penBottom < penLeft && penBottom <= penTop) {
          this.y = p.y + p.h;
          this.vy = Math.max(this.vy, 0);
        } else {
          // brushing a wall: shove out the near side, never through the floor
          if ((this.x + this.w) - p.x < (p.x + p.w) - this.x) this.x = p.x - this.w;
          else this.x = p.x + p.w;
        }
      }
    }

    fallOffLevel() {
      const spawn = this.lastSafe || { x: Math.max(0, this.x - 100), y: 200 };
      this.x = spawn.x;
      this.y = spawn.y;
      this.vy = 0;
      this.vx = 0;
      this.launchTimer = 0;
      this.grinding = false;
      this.grindRail = null;
      this.onGround = false;
      this.jumps = 0;
      this.damage(10, 'You fell! -10 HP');
    }

    // ---------------------------------------------------------------- grinding
    attachGrind(rail, centerX) {
      this.grinding = true;
      this.grindRail = rail;
      this.liveDist = 0;
      this.grindDist = 0;
      this.grindPaid = false;

      // rail chaining: hop straight from one rail onto another
      const now = performance.now();
      if (this.lastRail && now - this.railChainAt < 2200) {
        this.railChain++;
        this.gainXp(8 * Math.min(this.railChain, 5));
        this.addMomentum(20, `RAIL LINK ×${this.railChain + 1}`);
      } else {
        this.railChain = 0;
        this.addMomentum(12);
      }
      this.lastRail = rail;
      this.railChainAt = now;
      this.grindDir = this.vx < 0 ? -1 : 1;
      this.grindDir = this.facing < 0 && !this.vx ? -1 : this.grindDir;
      this.vy = 0;
      this.vx = 0;
      this.jumps = 0;
      this.onGround = false;
      this.y = rail.yAt(clamp(centerX, rail.x, rail.x + rail.w)) - this.h;
      this.game.effects.sparks(10, centerX, this.y + this.h + 2, this.grindDir);
      this.game.audio.sfx.grind();
      this.game.hud.update();
    }

    endGrind(launch = true) {
      if (!this.grinding) return;
      const distance = this.grindDist || 0;
      this.grinding = false;
      this.grindRail = null;
      this.onGround = false;
      if (distance > 140 && !this.grindPaid) {
        this.grindPaid = true;
        this.tricks++;
        this.gainXp(8, '🌀 Clean grind! +8 XP');
        this.game.effects.burst(this.x + this.w / 2, this.y + this.h, '#fde047', 10);
      }
      if (launch) {
        this.vy = -7.4;
        this.launchTimer = 16;
        this.launchVx = this.grindSpeed * this.grindDir * 0.95;
        this.game.effects.sparks(8, this.x + this.w / 2, this.y + this.h, this.grindDir);
      }
      this.game.hud.update();
    }

    updateGrind(left, right) {
      const rail = this.grindRail;
      const centerX = this.x + this.w / 2;
      if (!rail || centerX < rail.x - 12 || centerX > rail.x + rail.w + 12) { this.endGrind(true); return; }

      if (left && !right) this.grindDir = -1;
      if (right && !left) this.grindDir = 1;

      const speed = this.grindSpeed * (this.trickTimer > 0 ? 1.2 : 1);

      // live rails: electrified stretches bite every 105px ridden
      if (rail.live) {
        this.liveDist += speed;
        if (this.liveDist >= 105) {
          this.liveDist -= 105;
          this.damage(6, '⚡ Electrified rail! -6 HP');
          this.game.effects.sparks(8, this.x + this.w / 2, this.y + this.h, this.grindDir);
          if (!this.grinding) return;
        }
      }

      this.x += speed * this.grindDir;
      this.grindDist += speed;
      this.facing = this.grindDir;
      const clamped = clamp(this.x + this.w / 2, rail.x, rail.x + rail.w);
      this.y = rail.yAt(clamped) - this.h;
      this.onGround = false;
      this.vy = 0;
      this.x = clamp(this.x, 0, this.game.level.width - this.w);

      this.game.effects.sparks(2 + (Math.random() < 0.25 ? 1 : 0), this.x + this.w / 2 - this.grindDir * 12, this.y + this.h + 2, this.grindDir);
      if (Math.random() < 0.03) this.game.audio.sfx.grind();

      // reached either end -> launch off
      if (this.x + this.w / 2 <= rail.x || this.x + this.w / 2 >= rail.x + rail.w) this.endGrind(true);
    }

    // ---------------------------------------------------------------- momentum
    addMomentum(amount, label) {
      const gain = amount * (this.perks.flow ? 1.5 : 1);
      this.momentum = clamp(this.momentum + gain, 0, 100);
      this.momentumTimer = 150;
      this.combo++;
      if (label) {
        const mult = this.momentumMultiplier;
        this.game.dialogue.toast(`${label}${mult > 1 ? '  ×' + mult : ''}`, 1300);
      }
    }

    spendMomentum() {
      this.momentum = 0;
      this.momentumTimer = 0;
      this.combo = 0;
      this.railChain = 0;
    }

    updateMomentum() {
      if (this.momentumTimer > 0) this.momentumTimer--;
      else if (this.momentum > 0) this.momentum = Math.max(0, this.momentum - (this.onGround ? 1.1 : 0.6));
      if (this.momentum <= 0) { this.combo = 0; this.railChain = 0; }
    }

    /** Frame counters that must tick every playing frame. */
    tickTimers() {
      if (this.trickTimer > 0) this.trickTimer--;
      if (this.trickAnim > 0) this.trickAnim--;
      if (this.invuln > 0) this.invuln--;
      if (this.launchTimer > 0) this.launchTimer--;
      if (this.stompCooldown > 0) this.stompCooldown--;
      if (this.rampTimer > 0) this.rampTimer--;
      if (this.rampCooldown > 0) this.rampCooldown--;
    }

    // ---------------------------------------------------------------- damage & xp
    damage(amount, reason) {
      if (this.invuln > 0 && this.game.state === 'playing') return;
      if (amount > 0) this.spendMomentum();
      this.hp = clamp(this.hp - amount, 0, this.maxHp);
      this.game.shake = 10;
      this.game.audio.sfx.hit();
      if (reason) this.game.dialogue.toast(reason);
      this.game.hud.update();
      if (this.hp <= 0) this.game.onPlayerDeath();
    }

    gainXp(amount, label) {
      const gained = Math.round(amount * this.momentumMultiplier);
      this.xp += gained;
      this.score += gained;
      if (label) this.game.dialogue.toast(`${label} +${gained} XP`);

      while (this.xp >= this.xpNeed) {
        this.xp -= this.xpNeed;
        this.level++;
        this.xpNeed = Player.xpNeedFor(this.level);
        this.maxHp += this.config.hpPerLevel;
        this.atk += this.config.atkPerLevel;
        this.speed += this.config.speedPerLevel;
        this.maxStamina += this.config.staminaPerLevel;
        this.stamina = this.maxStamina;
        this.hp = clamp(this.hp + this.config.healOnLevelUp, 0, this.maxHp);
        this.pendingPerks++;
        this.game.audio.sfx.levelup();
        this.game.dialogue.toast(`⭐ LEVEL UP! Lv ${this.level} — HP+20 ATK+5 Stamina+6`);
        this.game.effects.burst(this.x + this.w / 2, this.y, '#facc15', 18);
      }
      this.game.hud.update();
    }

    /** Stomp a car from above: no battle, just damage. */
    stomp(enemy) {
      const type = enemy.stats;
      const carHp = enemy.hp === undefined ? type.hp : enemy.hp;
      const dmg = Math.round(this.atk * 1.1 + randInt(0, 6));
      enemy.hp = Math.max(0, carHp - dmg);
      this.vy = -11.5;              // bounce
      this.jumps = 0;
      this.stompCooldown = 12;
      this.y = enemy.y - this.h - 2;
      this.game.shake = 7;
      this.game.audio.sfx.hit();
      this.game.effects.puff(this.x + this.w / 2, enemy.y);
      this.game.effects.burst(enemy.x + enemy.w / 2, enemy.y + 6, '#fbbf24', 10);
      this.addMomentum(18);

      if (enemy.hp <= 0) {
        enemy.defeated = true;
        this.gainXp(type.xp, '💥 Car crushed!');
        this.game.effects.burst(enemy.x + enemy.w / 2, enemy.y, type.color, 22);
        this.game.dialogue.toast('💥 Crushed it! No fight needed.', 1500);
      } else {
        enemy.stun = 50;            // stunned briefly, stops patrolling
        this.gainXp(6);
        if (this.trickAnim > 0) this.game.dialogue.toast('🌀 Trick stomp! The car is softened up.');
      }
      this.game.hud.update();
    }
  }

  TG.Player = Player;
})(window.TG = window.TG || {});
