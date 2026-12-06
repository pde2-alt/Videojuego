/* Turn-based battle model: two combatants, a telegraphed intent and status effects. */
(function (TG) {
  'use strict';

  class Battle {
    constructor({ enemy, type, name, emoji, hp, maxHp, atkMin, atkMax, xp, partner = null, isBoss = false, bonusStamina = 0 }) {
      this.enemy = enemy || null;     // the car on the road (null for the boss)
      this.type = type;
      this.name = name;
      this.emoji = emoji;
      this.hp = hp;
      this.maxHp = maxHp;
      this.atkMin = atkMin;
      this.atkMax = atkMax;
      this.xp = xp;
      this.partner = partner;         // second sedan of a convoy fight
      this.isBoss = isBoss;
      this.phase = 1;
      this.busy = false;
      this.bonusStam = bonusStamina;
      this.intent = null;
      this.eStatus = { burn: 0, stun: 0, shield: 0 };
      this.pStatus = { oil: 0 };
    }

    get isAlive() { return this.hp > 0; }

    get hpPercent() { return TG.Helpers.clamp((this.hp / this.maxHp) * 100, 0, 100); }

    damage(amount) { this.hp = TG.Helpers.clamp(this.hp - amount, 0, this.maxHp); }
  }

  TG.Battle = Battle;
})(window.TG = window.TG || {});
