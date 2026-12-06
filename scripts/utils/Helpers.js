/* Small pure helpers shared by every system. No state lives here. */
(function (TG) {
  'use strict';

  const Helpers = {
    clamp(value, min, max) { return Math.max(min, Math.min(max, value)); },

    rand(min, max) { return min + Math.random() * (max - min); },

    randInt(min, max) { return Math.floor(Helpers.rand(min, max + 1)); },

    /** Shorthand for document.getElementById. */
    $(id) { return document.getElementById(id); },

    /** Axis-aligned bounding box overlap test. */
    rectsOverlap(a, b) {
      return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    },

    /** "1:04" */
    formatTime(seconds) {
      const m = Math.floor(seconds / 60);
      const s = Math.floor(seconds % 60).toString().padStart(2, '0');
      return `${m}:${s}`;
    },

    /** Deterministic pseudo-random in [0,1) used for scenery, so hills never shimmer. */
    hash(n) {
      const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return s - Math.floor(s);
    },
  };

  TG.Helpers = Helpers;
})(window.TG = window.TG || {});
