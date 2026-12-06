/* DOM layer: the HUD bars, the overlay screens and their visibility. */
(function (TG) {
  'use strict';

  const { $, clamp } = TG.Helpers;

  // screen-battle is opened/closed by the battle system itself
  const SCREENS = ['screen-title', 'screen-how', 'screen-pause', 'screen-level', 'screen-over', 'screen-win', 'screen-perk'];

  class HudController {
    constructor(game) {
      this.game = game;
    }

    /** Refreshes every live stat readout. */
    update() {
      const player = this.game.player;
      const level = this.game.level.current;
      const index = this.game.level.index;

      $('hud-level').textContent = `Lv ${player.level}`;
      const wagons = player.wagons;
      $('hud-wagons').textContent = '🚂' + '🚃'.repeat(Math.max(0, wagons - 1)) + (wagons === 0 ? '💥' : '');

      $('hp-bar').style.width = clamp((player.hp / player.maxHp) * 100, 0, 100) + '%';
      $('hp-text').textContent = `${Math.ceil(player.hp)}/${player.maxHp}`;

      $('xp-bar').style.width = clamp((player.xp / player.xpNeed) * 100, 0, 100) + '%';
      $('xp-text').textContent = `${player.xp}/${player.xpNeed} XP`;

      $('hud-coal').textContent = `🪨 Coal x${player.coal}`;
      $('hud-score').textContent = `Score ${player.score}`;
      this.updateStamina();

      if (level) {
        $('hud-location').textContent = `Lv${index + 1} · ${level.name}`;
        $('hud-objective').textContent = level.objective;
      }
    }

    /** The GRIND badge only shows while the train is on a rail. */
    updateStamina() {
      const badge = $('grind-badge');
      if (badge) badge.hidden = !this.game.player.grinding;
    }

    /** Shows one overlay screen (or none, for pure gameplay). */
    showScreen(id) {
      for (const screen of SCREENS) {
        const element = $(screen);
        if (element) element.hidden = screen !== id;
      }
      // the battle and perk overlays sit on top of a visible HUD
      const hud = $('hud');
      if (hud) hud.hidden = id === 'screen-title' || id === 'screen-how';
    }

    setBestScore(score) {
      const element = $('best-score');
      if (element) element.textContent = score;
    }
  }

  TG.HudController = HudController;
})(window.TG = window.TG || {});
