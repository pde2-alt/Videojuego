/* A level-crossing boom: a timing puzzle that blocks the deck on a cycle. */
(function (TG) {
  'use strict';

  const { Helpers } = TG;

  class Gate {
    constructor({ x, y = 470, w = 44, h = 200, open = 118, closed = 78, offset = 0 }) {
      this.x = x;
      this.y = y;              // deck height
      this.w = w;
      this.h = h;              // how far the boom reaches above the deck
      this.openFrames = open;
      this.closedFrames = closed;
      this.phase = offset;     // lets two booms run out of step
      this.openness = 1;       // 1 = fully up (passable), 0 = down (solid)
    }

    get cycle() { return this.openFrames + this.closedFrames; }

    /** Frame inside the current open/close cycle. */
    get tick() { return ((this.phase % this.cycle) + this.cycle) % this.cycle; }

    get closed() { return this.tick >= this.openFrames; }

    /** The lights flash for the last moments before the boom drops. */
    get warning() { return !this.closed && this.openFrames - this.tick <= 26; }

    get right() { return this.x + this.w; }

    update() {
      this.phase++;
      const target = this.closed ? 0 : 1;
      this.openness += (target - this.openness) * 0.22;
      if (Math.abs(target - this.openness) < 0.02) this.openness = target;
    }

    /** The solid body of the boom, once it is low enough to stop a train. */
    blocks(player) {
      if (this.openness > 0.6) return false;
      return player.x + player.w > this.x && player.x < this.right;
    }

    /** Which side is closer: -1 = push left, 1 = push right. */
    exitSide(player) {
      const fromLeft = player.x + player.w - this.x;
      const fromRight = this.right - player.x;
      return fromLeft <= fromRight ? -1 : 1;
    }

    static drawHeight(gate) {
      return Helpers.clamp(gate.openness, 0, 1) * gate.h;
    }
  }

  TG.Gate = Gate;
})(window.TG = window.TG || {});
