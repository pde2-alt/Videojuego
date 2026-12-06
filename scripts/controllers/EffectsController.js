/* Particles: sparks off rails, dust puffs, bursts and piston smoke. */
(function (TG) {
  'use strict';

  const { Helpers } = TG;
  const { rand, randInt, clamp } = Helpers;

  class EffectsController {
    constructor(game) {
      this.game = game;
      this.particles = [];
    }

    clear() { this.particles = []; }

    /** Sparks thrown backwards off a grind. */
    sparks(count, x, y, dir = 1) {
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: x + rand(-6, 6), y: y + rand(-3, 3),
          vx: -dir * rand(1.0, 6.2) + rand(-1.4, 1.4),
          vy: rand(-5.2, -0.6),
          life: randInt(12, 32), max: 32, r: 1.8, type: 'spark',
          color: Math.random() < 0.5 ? '#fffbe6' : (Math.random() < 0.65 ? '#fde047' : '#fb923c'),
        });
      }
    }

    /** Soft dust at the feet. */
    puff(x, y) {
      for (let i = 0; i < 6; i++) {
        this.particles.push({ x, y, vx: rand(-1, 1), vy: rand(-0.5, 0.5), life: 20, max: 20, r: rand(3, 7), color: 'rgba(226,232,240,.6)' });
      }
    }

    /** Celebratory colour burst. */
    burst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        this.particles.push({ x, y, vx: rand(-3, 3), vy: rand(-3, 1), life: 30, max: 30, r: rand(2, 5), color });
      }
    }

    /** Dust + shake when a piston hits the deck. */
    slam(hazard) {
      const game = this.game;
      if (Math.abs(hazard.x - game.player.x) >= 760) return;
      game.shake = Math.max(game.shake, 5);
      const gx = hazard.x + hazard.w / 2;
      const gy = hazard.y + hazard.h;
      for (let i = 0; i < 12; i++) {
        this.particles.push({
          x: gx + rand(-hazard.w / 2, hazard.w / 2), y: gy - rand(0, 6),
          vx: rand(-3.2, 3.2), vy: rand(-3.4, -0.4),
          life: randInt(14, 30), max: 30, r: rand(2, 4.5),
          color: 'rgba(203,213,225,.75)',
        });
      }
      game.audio.beep(72, 0.09, 'square', 0.05);
    }

    /** Locomotive smoke trails from the chimney. */
    smoke(player) {
      if (Math.random() >= 0.25) return;
      this.particles.push({
        x: player.x + 14, y: player.y + 4,
        vx: rand(-0.4, 0.4), vy: rand(-1.2, -0.4),
        life: 40, max: 40, r: rand(4, 9), color: 'rgba(226,232,240,.7)',
      });
    }

    update() {
      for (const p of this.particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
        if (p.type === 'spark') p.vy += 0.28;
      }
      this.particles = this.particles.filter(p => p.life > 0);
    }

  }

  TG.EffectsController = EffectsController;
})(window.TG = window.TG || {});
