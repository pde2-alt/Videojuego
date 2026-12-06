/* A driven belt on the deck: it drags the train with it (or against it). */
(function (TG) {
  'use strict';

  const { Helpers } = TG;

  class Conveyor {
    constructor({ x, y = 470, w = 260, dir = -1, speed = 2.2 }) {
      this.x = x;
      this.y = y;
      this.w = w;
      this.dir = dir;       // -1 pushes back towards the start, 1 pushes forward
      this.speed = speed;   // px per frame
      this.phase = 0;
    }

    get right() { return this.x + this.w; }

    /** True when the train's centre is over the belt. */
    under(player) {
      const cx = player.x + player.w / 2;
      return cx > this.x && cx < this.right;
    }

    update() {
      this.phase = (this.phase + this.speed * this.dir) % 26;
    }
  }

  TG.Conveyor = Conveyor;
})(window.TG = window.TG || {});
