/* Stars (XP) and coal (healing item) scattered along the road. */
(function (TG) {
  'use strict';

  class Collectible {
    constructor({ x, y, kind = 'star' }) {
      this.x = x;
      this.y = y;
      this.kind = kind;          // 'star' | 'coal'
      this.taken = false;
    }

    /** Distance-based pickup check against the player's centre. */
    reaches(player) {
      if (this.taken) return false;
      const dx = Math.abs(player.x + player.w / 2 - this.x);
      const dy = Math.abs(player.y + player.h / 2 - this.y);
      return dx < 34 && dy < 40;
    }
  }

  TG.Collectible = Collectible;
})(window.TG = window.TG || {});
