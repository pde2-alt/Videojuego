/* Base class for anything with hit points: the train and every enemy. */
(function (TG) {
  'use strict';

  class Character {
    constructor({ hp = 100, atk = 10, name = 'Character' } = {}) {
      this.name = name;
      this.maxHp = hp;
      this.hp = hp;
      this.atk = atk;
    }

    get isAlive() { return this.hp > 0; }

    get hpRatio() { return this.maxHp > 0 ? TG.Helpers.clamp(this.hp / this.maxHp, 0, 1) : 0; }

    /** @returns {number} damage actually applied */
    takeDamage(amount) {
      const before = this.hp;
      this.hp = TG.Helpers.clamp(this.hp - amount, 0, this.maxHp);
      return before - this.hp;
    }

    heal(amount) {
      const before = this.hp;
      this.hp = TG.Helpers.clamp(this.hp + amount, 0, this.maxHp);
      return this.hp - before;
    }
  }

  TG.Character = Character;
})(window.TG = window.TG || {});
