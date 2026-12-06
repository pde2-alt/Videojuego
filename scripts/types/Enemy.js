/* A road vehicle: patrols a stretch of deck and starts a battle on contact. */
(function (TG) {
  'use strict';

  const { Character } = TG;

  /** @typedef {{name:string, emoji:string, hp:number, atkMin:number, atkMax:number, xp:number, color:string}} EnemyType */

  class Enemy extends Character {
    /**
     * @param {EnemyType} type stats loaded from data/enemies.json
     * @param {{x:number,y:number,w:number,h:number,min:number,max:number,speed:number}} spot patrol box
     */
    constructor(type, spot) {
      super({ hp: type.hp, atk: type.atkMin, name: type.name });
      this.type = type.key;
      this.typeName = type.name;
      this.stats = type;
      this.emoji = type.emoji;
      this.color = type.color;
      this.x = spot.x;
      this.y = spot.y;
      this.w = spot.w;
      this.h = spot.h;
      this.min = spot.min;
      this.max = spot.max;
      this.speed = spot.speed;
      this.dir = 1;
      this.stun = 0;
      this.defeated = false;
      this.passed = false;
    }

    /** Moves along its stretch of road (stunned cars sit still). */
    patrol() {
      if (this.defeated) return;
      if (this.stun > 0) {
        this.stun--;
        return;
      }
      this.x += this.speed * this.dir;
      if (this.x < this.min) { this.x = this.min; this.dir = 1; }
      if (this.x > this.max) { this.x = this.max; this.dir = -1; }
    }

    /** Boss fights reuse the same battle model but never patrol. */
    static boss(type) {
      const enemy = new Enemy(type, { x: 0, y: 0, w: 0, h: 0, min: 0, max: 0, speed: 0 });
      enemy.defeated = true;
      return enemy;
    }
  }

  TG.Enemy = Enemy;
})(window.TG = window.TG || {});
