/* A jump ramp: run up the lip and the train is thrown forward over a pit. */
(function (TG) {
  'use strict';

  const { Helpers } = TG;

  class Ramp {
    constructor({ x, y = 470, w = 96, h = 26, power = 17 }) {
      this.x = x;
      this.y = y;          // deck height at the foot of the ramp
      this.w = w;
      this.h = h;          // how high the lip stands above the deck
      this.power = power;  // launch strength (negative vy)
      this.cooldown = 0;
      this.hits = 0;
    }

    get right() { return this.x + this.w; }

    /** Deck surface height above the ground at world x (0 at the foot). */
    heightAt(x) {
      return Helpers.clamp((x - this.x) / this.w, 0, 1) * this.h;
    }

    /** True when the train's body is over the ramp. */
    contains(player) {
      return player.x + player.w > this.x && player.x < this.right;
    }

    /** True once the train reaches the launch lip. */
    atLip(player) {
      return player.x + player.w / 2 >= this.right - 18;
    }
  }

  TG.Ramp = Ramp;
})(window.TG = window.TG || {});
