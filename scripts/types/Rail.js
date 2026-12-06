/* A grind rail bridging a pit. Live rails bite, steel rails just carry you. */
(function (TG) {
  'use strict';

  const { Helpers } = TG;

  class Rail {
    constructor({ x, y, w, y2, live = false }) {
      this.x = x;
      this.y = y;
      this.w = w;
      this.y2 = y2;              // optional slope end point
      this.live = live;
    }

    /** Height of the rail at world x (rails can slope). */
    yAt(x) {
      const t = Helpers.clamp((x - this.x) / this.w, 0, 1);
      return this.y + ((this.y2 === undefined ? this.y : this.y2) - this.y) * t;
    }

    get right() { return this.x + this.w; }
  }

  TG.Rail = Rail;
})(window.TG = window.TG || {});
