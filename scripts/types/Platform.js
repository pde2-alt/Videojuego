/* Solid terrain: deck segments, concrete blocks, steel girders and stepping pillars. */
(function (TG) {
  'use strict';

  class Platform {
    constructor({ x, y, w, h, kind = 'ground' }) {
      this.x = x;
      this.y = y;
      this.w = w;
      this.h = h;
      this.kind = kind;          // 'ground' | 'block' | 'girder' | 'pillar'
    }

    get isGround() { return this.kind === 'ground'; }

    get isGirder() { return this.kind === 'girder'; }

    get right() { return this.x + this.w; }

    get bottom() { return this.y + this.h; }

    static ground(x, w, groundY) { return new Platform({ x, y: groundY, w, h: 70, kind: 'ground' }); }

    static block(x, w, h, groundY) { return new Platform({ x, y: groundY - h, w, h, kind: 'block' }); }

    static girder(x, y, w, kind = 'girder') { return new Platform({ x, y, w, h: 18, kind }); }

    static pillar(x, w, h, groundY) { return new Platform({ x, y: groundY - h, w, h, kind: 'pillar' }); }
  }

  TG.Platform = Platform;
})(window.TG = window.TG || {});
