/* The boss interlude: a short parkour sprint through the production line. */
(function (TG) {
  'use strict';

  const { Platform, Rail, Crusher, Ramp, Gate } = TG;

  /** Phase 2 of the boss fight happens on this handmade level. */
  function buildInterludeLevel(theme) {
    return {
      name: 'Production Line',
      width: 2100,
      theme,
      objective: 'Smash the production line →',
      intro: null,
      outro: '',
      start: { x: 60, y: 420 },
      platforms: [
        Platform.ground(0, 460, 470),
        Platform.ground(760, 380, 470),
        Platform.ground(1340, 760, 470),
      ],
      rails: [
        new Rail({ x: 460, y: 396, w: 300 }),
        new Rail({ x: 1140, y: 404, w: 200, live: true }),
      ],
      cars: [],
      ramps: [new Ramp({ x: 620, y: 470, w: 96, h: 26, power: 12 })],
      gates: [
        new Gate({ x: 1200, open: 100, closed: 80, offset: 0 }),
        new Gate({ x: 1600, open: 100, closed: 80, offset: 46 }),
      ],
      stars: [],
      coals: [],
      hazards: [
        new Crusher({ x: 830, y: 250, w: 52, h: 140, min: 250, max: 330, speed: 1.7, wait: 50 }),
        new Crusher({ x: 1010, y: 250, w: 52, h: 140, min: 250, max: 330, speed: 2.1, wait: 110 }),
        new Crusher({ x: 1460, y: 250, w: 52, h: 140, min: 250, max: 330, speed: 1.8, wait: 20 }),
        new Crusher({ x: 1720, y: 250, w: 52, h: 140, min: 250, max: 330, speed: 2.3, wait: 80 }),
      ],
      goal: { x: 1960, y: 400, w: 60, h: 70, interlude: true },
    };
  }

  TG.buildInterludeLevel = buildInterludeLevel;
})(window.TG = window.TG || {});
