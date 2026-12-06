/* Level-up perks: offer three, apply the chosen one. */
(function (TG) {
  'use strict';

  const { $ } = TG.Helpers;

  class PerkController {
    constructor(game, perks) {
      this.game = game;
      this.pool = perks;
    }

    apply(id) {
      const player = this.game.player;
      player.perks[id] = true;
      if (id === 'workshop') { player.maxHp += 40; player.hp = player.maxHp; }
      if (id === 'heavy') player.atk += 8;
      const perk = this.pool.find(p => p.id === id);
      this.game.dialogue.toast(`⭐ ${perk ? perk.name : id} unlocked!`, 2400);
      this.game.hud.update();
    }

    /** Shows the perk screen while the player has unspent perks. */
    maybeShow() {
      const game = this.game;
      const player = game.player;
      if (player.pendingPerks <= 0 || game.state !== 'playing') return;

      const available = this.pool.filter(p => !player.perks[p.id]);
      if (!available.length) { player.pendingPerks = 0; return; }

      game.setState('perk');
      const wrap = $('perk-options');
      wrap.innerHTML = '';
      const choices = available.sort(() => Math.random() - 0.5).slice(0, Math.min(3, available.length));

      for (const perk of choices) {
        const button = document.createElement('button');
        button.className = 'btn perk-btn';
        button.innerHTML = `<strong>${perk.name}</strong><span>${perk.desc}</span>`;
        button.addEventListener('click', () => {
          this.apply(perk.id);
          player.pendingPerks--;
          $('screen-perk').hidden = true;
          game.setState('playing');
          game.hud.showScreen(null);
          game.hud.update();
          if (player.pendingPerks > 0) this.maybeShow();
        });
        wrap.appendChild(button);
      }
      game.hud.showScreen('screen-perk');
    }
  }

  TG.PerkController = PerkController;
})(window.TG = window.TG || {});
