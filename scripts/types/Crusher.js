/* Piston hazard: hangs, waits, then slams the deck. */
(function (TG) {
  'use strict';

  class Crusher {
    constructor({ x, y, w, h, min, max, speed = 1.6, wait = 20 }) {
      this.x = x;
      this.y = y;
      this.w = w;
      this.h = h;
      this.min = min;            // highest resting point
      this.max = max;            // deck contact point
      this.speed = speed;
      this.dir = 1;
      this.wait = wait;
    }

    /** @returns {boolean} true on the frame it hits the deck */
    update() {
      if (this.wait > 0) {
        this.wait--;
        return false;
      }
      // drops fast, lifts slowly: a long safe window and a sudden slam
      this.y += (this.dir > 0 ? this.speed * 1.8 : this.speed) * this.dir;
      if (this.y >= this.max) {
        this.y = this.max;
        this.dir = -1;
        this.wait = 26;          // rest on the deck
        return true;
      }
      if (this.y <= this.min) {
        this.y = this.min;
        this.dir = 1;
        this.wait = 46;          // hang, then drop
      }
      return false;
    }

    /** Hitbox with the 12px bite of the teeth. */
    get hitbox() { return { x: this.x, y: this.y, w: this.w, h: this.h + 12 }; }
  }

  TG.Crusher = Crusher;
})(window.TG = window.TG || {});
