/* An overhead crane ferrying a pallet across a pit: wait for it, step on, ride, step off. */
(function (TG) {
  'use strict';

  const { Platform } = TG;

  class Crane extends Platform {
    /**
     * @param {{pits:{x:number,w:number}, w?:number, speed?:number, phase?:number}} spec
     */
    constructor({ pits, w = 110, speed = 1.6, phase = 0 }) {
      super({ x: 0, y: 470, w, h: 14, kind: 'crane' });
      this.pitStart = pits.x;
      this.pitEnd = pits.x + pits.w;
      this.leftX = Math.round(this.pitStart - w + 34);   // overlaps the near deck
      this.rightX = Math.round(this.pitEnd - 34);        // overlaps the far deck
      this.span = this.rightX - this.leftX;
      this.speed = speed;
      this.phase = phase;
      this.t = phase;
      this.gantryY = 176;
      this.y = 470;
      // start where the swing says we are, so the first frame is not a teleport
      const start = (Math.sin(this.t) + 1) / 2;
      this.x = this.leftX + this.span * start;
      this.lastX = this.x;
    }

    /** True once the pallet is at the far edge — the moment to step off. */
    get atFarSide() { return this.x > this.leftX + this.span * 0.82; }

    update() {
      this.lastX = this.x;
      this.t += this.speed * 0.016;
      const t = (Math.sin(this.t) + 1) / 2;             // 0..1 eased by the sine
      this.x = this.leftX + this.span * t;
    }

    /** Horizontal distance moved this frame. */
    get deltaX() { return this.x - this.lastX; }

    /** Is the train standing on the pallet? (centre-based: a 4 px brush is not a ride) */
    carries(player) {
      if (!player.onGround) return false;
      const feet = player.y + player.h;
      if (Math.abs(feet - this.y) > 6) return false;
      const cx = player.x + player.w / 2;
      return cx > this.x + 8 && cx < this.x + this.w - 8;
    }
  }

  TG.Crane = Crane;
})(window.TG = window.TG || {});
