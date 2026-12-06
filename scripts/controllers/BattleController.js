/* Turn-based battles: intents, stamina, statuses, the boss and its interlude. */
(function (TG) {
  'use strict';

  const { Helpers, Battle } = TG;
  const { $, clamp, randInt } = Helpers;

  const STAM_REGEN = 24;      // recovered at the end of every round
  const DEFEND_REGEN = 20;    // extra for bracing

  class BattleController {
    constructor(game, data) {
      this.game = game;
      this.moves = data.enemies.moves;
      this.intents = data.enemies.intents;
      this.enemyTypes = data.enemies.types;
      this.active = null;
    }

    // ------------------------------------------------------------- helpers
    get player() { return this.game.player; }

    stamMax() {
      return this.player.maxStamina + (this.active && this.active.bonusStam ? this.active.bonusStam : 0);
    }

    moveCost(id) {
      const move = this.moves.find(m => m.id === id);
      let cost = move ? move.cost : 0;
      if (id === 'steam' && this.player.perks.steamvalve) cost = 30;
      return cost;
    }

    /** Builds the action buttons once; they stay for the whole session. */
    buildActions() {
      const wrap = $('battle-actions');
      if (!wrap) return;
      wrap.innerHTML = '';
      for (const move of this.moves) {
        const button = document.createElement('button');
        button.className = 'btn' + (move.id === 'attack' ? ' primary' : '') + (move.id === 'flee' ? ' ghost' : '');
        button.dataset.action = move.id;

        const label = document.createElement('span');
        label.className = 'label';
        label.textContent = move.name;
        if (move.id === 'heal') {
          const count = document.createElement('span');
          count.id = 'battle-coal-count';
          count.className = 'coal-count';
          count.textContent = 'x3';
          label.appendChild(document.createTextNode(' '));
          label.appendChild(count);
        }
        const cost = document.createElement('span');
        cost.className = 'cost';
        cost.textContent = '⚡' + move.cost;

        button.appendChild(label);
        button.appendChild(cost);
        button.addEventListener('click', () => this.turn(move.id));
        wrap.appendChild(button);
      }
    }

    // -------------------------------------------------------------- start
    /** Side contact with a car. */
    start(car) {
      const player = this.player;
      player.grinding = false;
      player.grindRail = null;

      const type = this.enemyTypes[car.type];
      const wounded = car.hp !== undefined && car.hp < type.hp;
      // sedans travel in pairs: a second one boxes you in
      const partner = (car.type === 'sedan' && !wounded)
        ? this.game.level.current.cars.find(c => c !== car && !c.defeated && c.type === 'sedan' && Math.abs(c.x - car.x) < 820)
        : null;

      const maxHp = type.hp * (partner ? 2 : 1);
      this.active = new Battle({
        enemy: car,
        type: car.type,
        name: partner ? type.name + ' ×2' : type.name,
        emoji: type.emoji,
        hp: wounded ? Math.max(6, car.hp) : maxHp,
        maxHp,
        atkMin: type.atkMin + (partner ? 2 : 0),
        atkMax: type.atkMax + (partner ? 3 : 0),
        xp: type.xp * (partner ? 2 : 1),
        partner,
        bonusStamina: Math.round(player.momentum * 0.6),
      });

      this.openUI(wounded
        ? `⚔️ The wounded ${type.name} still blocks your path!`
        : partner
          ? '⚔️ Two sedans box you in — a convoy fight!'
          : `⚔️ ${type.name} blocks your path!`);
      if (wounded) this.game.dialogue.logBattle(`(You already crushed <strong>${type.hp - this.active.hp}</strong> HP out of it.)`);
      this.game.audio.sfx.hit();
    }

    startBoss() {
      const type = this.enemyTypes.boss;
      this.active = new Battle({
        type: 'boss',
        name: type.name,
        emoji: type.emoji,
        hp: type.hp,
        maxHp: type.hp,
        atkMin: type.atkMin,
        atkMax: type.atkMax,
        xp: type.xp,
        isBoss: true,
        bonusStamina: Math.round(this.player.momentum * 0.6),
      });
      this.openUI('🏭 FINAL BOSS — Destroy the Car Factory!');
      this.game.audio.sfx.hit();
    }

    openUI(subtitle) {
      const game = this.game;
      game.setState('battle');
      this.player.defending = false;
      this.player.stamina = this.stamMax();
      $('battle-sub').textContent = subtitle;
      $('battle-enemy-sprite').textContent = this.active.emoji;
      $('battle-enemy-name').textContent = this.active.name;
      game.dialogue.clearBattleLog();
      game.dialogue.logBattle(`<strong>${this.active.name}</strong> squares up. Read its next move and pick yours.`);
      if (this.active.bonusStam > 0) game.dialogue.logBattle(`💨 Momentum carries you in: <strong>+${this.active.bonusStam} ⚡</strong> this fight.`);
      $('screen-battle').hidden = false;
      this.pickIntent();
      this.refreshUI();
    }

    // ------------------------------------------------------------ interface
    refreshUI() {
      const battle = this.active;
      const player = this.player;
      if (!battle) return;

      $('battle-player-lv').textContent = `Lv ${player.level}`;
      $('battle-player-hp').style.width = clamp((player.hp / player.maxHp) * 100, 0, 100) + '%';
      $('battle-player-hp-text').textContent = `${Math.ceil(player.hp)}/${player.maxHp} HP`;
      $('battle-enemy-hp').style.width = battle.hpPercent + '%';
      $('battle-enemy-hp-text').textContent = `${Math.ceil(battle.hp)}/${battle.maxHp} HP`;
      $('battle-player-wagons').textContent = '🚃'.repeat(Math.max(0, player.wagons)) || '💥';
      $('battle-coal-count').textContent = `x${player.coal}`;

      const stamina = $('battle-stamina');
      const staminaMax = this.stamMax();
      if (stamina) {
        stamina.style.width = clamp((player.stamina / staminaMax) * 100, 0, 100) + '%';
        stamina.classList.toggle('low', player.stamina < 25);
      }
      const staminaText = $('battle-stamina-text');
      if (staminaText) staminaText.textContent = `⚡ ${Math.ceil(player.stamina)}/${staminaMax}`;

      const intent = $('battle-intent');
      if (intent) {
        intent.textContent = battle.intent ? `NEXT: ${this.intents[battle.intent.kind] || 'attack'}` : '';
        intent.classList.toggle('heavy', !!(battle.intent && (battle.intent.kind === 'heavy' || battle.intent.kind === 'wagon')));
      }
      const enemyStatus = $('battle-enemy-status');
      if (enemyStatus) enemyStatus.textContent = this.enemyStatusChips().join(' · ');
      const playerStatus = $('battle-player-status');
      if (playerStatus) playerStatus.textContent = this.playerStatusChips().join(' · ');

      document.querySelectorAll('#battle-actions .btn').forEach(button => {
        const id = button.dataset.action;
        const move = this.moves.find(m => m.id === id);
        const cost = this.moveCost(id);
        const locked = player.level < move.unlock;
        const costElement = button.querySelector('.cost');
        if (costElement) {
          costElement.textContent = locked ? `Lv ${move.unlock}` : `⚡${cost}`;
          costElement.classList.toggle('locked', locked);
        }
        button.classList.toggle('locked', locked);
        let blocked = battle.busy || locked || player.stamina < cost;
        if (id === 'heal' && (player.coal <= 0 || (player.hp >= player.maxHp && !player.frontBroken && !player.rearBroken))) blocked = true;
        if (id === 'flee' && (battle.isBoss || player.rearBroken)) blocked = true;
        button.disabled = blocked;
        button.classList.toggle('unaffordable', !blocked && player.stamina < cost);
      });
      this.game.hud.update();
    }

    enemyStatusChips() {
      const chips = [];
      const battle = this.active;
      if (!battle) return chips;
      if (battle.eStatus.burn > 0) chips.push(`🔥 burn ${battle.eStatus.burn}`);
      if (battle.eStatus.stun > 0) chips.push(`🔔 stunned ${battle.eStatus.stun}`);
      if (battle.eStatus.shield > 0) chips.push('🛡️ shielded');
      return chips;
    }

    playerStatusChips() {
      const chips = [];
      const battle = this.active;
      const player = this.player;
      if (battle) {
        if (battle.pStatus.oil > 0) chips.push(`🛢️ oily ${battle.pStatus.oil}`);
      }
      if (player.frontBroken) chips.push('🚃 front dented');
      if (player.rearBroken) chips.push('🚃 rear lost');
      return chips;
    }

    // ----------------------------------------------------------------- AI
    pickIntent() {
      const battle = this.active;
      if (!battle) return;
      const pool = ['attack', 'attack', 'attack'];
      if (battle.isBoss && battle.phase > 1) pool.push('heavy', 'heavy');
      else if (!battle.isBoss) pool.push('heavy');
      if (battle.type === 'truck' && battle.eStatus.shield <= 0) pool.push('guard');
      if (!battle.isBoss) pool.push('wagon');
      if (battle.pStatus.oil <= 0) pool.push('oil');
      battle.intent = { kind: pool[randInt(0, pool.length - 1)] };
    }

    finishEnemyTurn() {
      const battle = this.active;
      if (!battle) return;
      this.player.stamina = clamp(this.player.stamina + STAM_REGEN, 0, this.stamMax());
      this.pickIntent();
      battle.busy = false;
      this.refreshUI();
    }

    enemyTurn() {
      setTimeout(() => {
        const battle = this.active;
        const player = this.player;
        if (!battle) return;

        // burn ticks on the enemy before it acts
        if (battle.eStatus.burn > 0) {
          battle.hp = clamp(battle.hp - 6, 0, battle.maxHp);
          battle.eStatus.burn--;
          this.game.dialogue.logBattle(`🔥 ${battle.name} is burning — 6 damage.`);
          this.refreshUI();
          if (battle.hp <= 0) return this.win();
        }
        if (battle.eStatus.stun > 0) {
          battle.eStatus.stun--;
          this.game.dialogue.logBattle(`🔔 ${battle.name} is stunned and loses the turn.`);
          this.finishEnemyTurn();
          return;
        }

        const intent = battle.intent || { kind: 'attack' };
        let damage = randInt(battle.atkMin, battle.atkMax);
        const dialogue = this.game.dialogue;

        if (intent.kind === 'heavy') {
          damage = Math.round(damage * 1.7);
          dialogue.logBattle(`💥 ${battle.emoji} ${battle.name} revs up and slams you for <strong>${damage}</strong>!`);
        } else if (intent.kind === 'wagon') {
          damage = Math.round(damage * 0.9);
          dialogue.logBattle(`🚃 ${battle.name} rams your wagons for <strong>${damage}</strong>!`);
        } else if (intent.kind === 'oil') {
          battle.pStatus.oil = 3;
          dialogue.logBattle(`🛢️ ${battle.name} sprays oil — your next hits may slip (<strong>3 turns</strong>).`);
          this.flash('battle-player-sprite');
          this.refreshUI();
          this.finishEnemyTurn();
          return;
        } else if (intent.kind === 'guard') {
          battle.eStatus.shield = 2;
          dialogue.logBattle(`🛡️ ${battle.name} hunkers behind its shield — Ram would break that.`);
          this.refreshUI();
          this.finishEnemyTurn();
          return;
        } else {
          dialogue.logBattle(`${battle.emoji} ${battle.name} hits you for <strong>${damage}</strong>!`);
        }

        if (player.defending) {
          damage = Math.round(damage * 0.4);
          dialogue.logBattle(`🛡️ Braced! Damage reduced to <strong>${damage}</strong>.`);
        }
        player.defending = false;
        player.hp = clamp(player.hp - damage, 0, player.maxHp);
        this.game.shake = 8;
        this.game.audio.sfx.hit();
        this.flash('battle-player-sprite');

        if (intent.kind === 'wagon' && Math.random() < 0.55) this.breakWagon();
        this.refreshUI();
        if (player.hp <= 0) return this.lose();
        this.finishEnemyTurn();
      }, 650);
    }

    flash(elementId) {
      const element = $(elementId);
      if (!element) return;
      element.classList.add('hit');
      setTimeout(() => element.classList.remove('hit'), 320);
    }

    breakWagon() {
      const player = this.player;
      if (!player.frontBroken) {
        player.frontBroken = true;
        this.game.dialogue.logBattle('🚃 Your <strong>front wagon</strong> is torn off — attack down 25%.');
        return true;
      }
      if (!player.rearBroken) {
        player.rearBroken = true;
        this.game.dialogue.logBattle('🚃 Your <strong>last wagon</strong> is gone — you can no longer flee!');
        return true;
      }
      return false;
    }

    playerHit(damage, crit) {
      const battle = this.active;
      battle.hp = clamp(battle.hp - damage, 0, battle.maxHp);
      this.flash('battle-enemy-sprite');
      if (crit) this.game.audio.sfx.trick();
      else this.game.audio.sfx.hit();
      this.refreshUI();
    }

    baseAttack() {
      const battle = this.active;
      const player = this.player;
      let damage = player.atk + randInt(0, 8);
      if (player.frontBroken) damage = Math.round(damage * 0.75);
      return damage;
    }

    afterPlayerAction() {
      const battle = this.active;
      if (!battle) return;
      if (battle.hp <= 0) { setTimeout(() => this.win(), 500); return; }
      if (battle.isBoss && battle.phase === 1 && battle.hp <= battle.maxHp * 0.6) {
        setTimeout(() => this.startInterlude(), 700);
        return;
      }
      this.enemyTurn();
    }

    // ------------------------------------------------------------- a turn
    turn(action) {
      const battle = this.active;
      const player = this.player;
      const dialogue = this.game.dialogue;
      if (!battle || battle.busy) return;

      const cost = this.moveCost(action);
      const move = this.moves.find(m => m.id === action);
      if (player.level < move.unlock) {
        dialogue.logBattle(`🔒 ${move.name} unlocks at level ${move.unlock}.`);
        return;
      }
      if (player.stamina < cost) {
        dialogue.logBattle(`😤 Not enough stamina for that (${cost} needed).`);
        this.game.audio.beep(180, 0.1, 'square', 0.05);
        return;
      }
      player.stamina -= cost;
      battle.busy = true;
      this.refreshUI();

      // oil slick can make you miss
      if ((action === 'attack' || action === 'ram' || action === 'steam') && battle.pStatus.oil > 0) {
        battle.pStatus.oil--;
        if (Math.random() < 0.35) {
          dialogue.logBattle('🛢️ You slip on the oil — <strong>miss!</strong>');
          this.refreshUI();
          this.afterPlayerAction();
          return;
        }
      }

      if (action === 'attack') {
        const crit = Math.random() < 0.15;
        let damage = this.baseAttack();
        if (crit) damage = Math.round(damage * 1.5);
        if (battle.eStatus.shield > 0) damage = Math.round(damage * 0.6);
        this.playerHit(damage, crit);
        dialogue.logBattle(`⚔️ You smash ${battle.name} for <strong>${damage}</strong>${crit ? ' — CRITICAL!' : ''}${battle.eStatus.shield > 0 ? ' (shielded)' : ''}`);
        this.afterPlayerAction();

      } else if (action === 'ram') {
        const damage = Math.round(this.baseAttack() * 1.3);
        const broke = battle.eStatus.shield > 0;
        battle.eStatus.shield = 0;
        this.playerHit(damage, false);
        dialogue.logBattle(`🐂 Cowcatcher Ram for <strong>${damage}</strong>${broke ? ' — shield shattered!' : ''}`);
        if (Math.random() < 0.35) {
          battle.eStatus.stun = 1;
          dialogue.logBattle(`🔔 ${battle.name} is dazed and will lose its next turn.`);
        }
        this.afterPlayerAction();

      } else if (action === 'steam') {
        let damage = Math.round(this.baseAttack() * 0.7);
        if (battle.eStatus.shield > 0) damage = Math.round(damage * 0.6);
        const burnTurns = player.perks.steamvalve ? 4 : 3;
        battle.eStatus.burn = Math.max(battle.eStatus.burn, burnTurns);
        this.playerHit(damage, false);
        dialogue.logBattle(`💨 Steam Blast for <strong>${damage}</strong> — ${battle.name} is <strong>burning</strong> (${burnTurns} turns).`);
        this.afterPlayerAction();

      } else if (action === 'screech') {
        const damage = Math.round(this.baseAttack() * 0.5);
        battle.eStatus.stun = 1;
        this.playerHit(damage, false);
        dialogue.logBattle(`🔔 Brake Screech! ${battle.name} is stunned and loses its next turn (${damage} damage).`);
        this.afterPlayerAction();

      } else if (action === 'defend') {
        player.defending = true;
        const refund = player.perks.brakes ? 35 : DEFEND_REGEN;
        player.stamina = clamp(player.stamina + refund, 0, this.stamMax());
        dialogue.logBattle(`🛡️ You brace your wagons — next hit −60%, and you catch your breath (+${refund} ⚡).`);
        this.refreshUI();
        this.enemyTurn();

      } else if (action === 'heal') {
        if (player.coal <= 0) { battle.busy = false; this.refreshUI(); return; }
        player.coal--;
        const maxHeal = player.perks.coal ? 50 : 30;
        const healed = Math.min(maxHeal, player.maxHp - player.hp);
        player.hp += healed;
        let repaired = '';
        if (player.frontBroken) { player.frontBroken = false; repaired = ' Your front wagon is bolted back on.'; }
        else if (player.rearBroken) { player.rearBroken = false; repaired = ' Your last wagon is reattached.'; }
        dialogue.logBattle(`🪨 You burn coal and repair <strong>${healed} HP</strong>.${repaired}`);
        this.game.audio.sfx.heal();
        this.refreshUI();
        this.enemyTurn();

      } else if (action === 'flee') {
        if (battle.isBoss) {
          dialogue.logBattle('🏭 You cannot flee from the Factory Boss!');
          battle.busy = false;
          this.refreshUI();
          return;
        }
        if (player.rearBroken) {
          dialogue.logBattle('🚃 With your last wagon gone you cannot pull away!');
          battle.busy = false;
          this.refreshUI();
          return;
        }
        if (Math.random() < 0.6) {
          dialogue.logBattle('🏃 You rip free — and keep your speed!');
          if (battle.enemy) {
            const car = battle.enemy;
            player.x = player.x + player.w / 2 < car.x + car.w / 2
              ? Math.max(0, car.x - player.w - 14)
              : Math.min(this.game.level.current.width - player.w, car.x + car.w + 14);
            player.vy = -8;
            player.trickTimer = 90;   // parkour escape: boost out of there
            player.launchTimer = 18;
            player.launchVx = player.speed * 1.6;
          }
          this.close();
          player.invuln = 120;
          this.game.hud.update();
        } else {
          dialogue.logBattle('🏃 Flee failed! The car blocks you.');
          this.enemyTurn();
        }
      }
    }

    // ------------------------------------------------------------- endings
    win() {
      const battle = this.active;
      const player = this.player;
      if (!battle) return;
      player.battlesWon++;
      player.score += 50;
      this.game.dialogue.logBattle(`🏆 <strong>${battle.name} destroyed!</strong> +${battle.xp} XP`);
      this.game.audio.sfx.win();
      player.gainXp(battle.xp, 'Battle win');
      if (battle.enemy) battle.enemy.defeated = true;
      if (battle.partner) battle.partner.defeated = true;
      const wasBoss = battle.isBoss;
      setTimeout(() => {
        this.close();
        player.invuln = 120;
        if (wasBoss) this.game.victory();
        else {
          this.game.dialogue.toast('🏆 Victory! Keep going →');
          this.game.perks.maybeShow();
        }
      }, 1100);
      this.refreshUI();
    }

    lose() {
      this.game.dialogue.logBattle('💥 All wagons destroyed! You are derailled...');
      this.game.audio.sfx.lose();
      setTimeout(() => { this.close(); this.game.gameOver(); }, 1100);
    }

    close() {
      $('screen-battle').hidden = true;
      this.active = null;
      if (this.game.state === 'battle') this.game.setState('playing');
      this.game.hud.update();
    }

    // --------------------------------------------------- boss phase 2
    startInterlude() {
      const battle = this.active;
      if (!battle) return;
      this.game.enterInterlude(battle);
    }

    /** Called by the game once the production line has been smashed. */
    resumeBoss(boss) {
      const player = this.player;
      this.active = boss;
      battle_restore(boss);
      this.game.setState('battle');
      $('screen-battle').hidden = false;
      this.pickIntent();
      this.game.dialogue.logBattle('⚙️ You tear the production line apart! The boss <strong>overheats</strong> — phase 2 begins.');
      this.refreshUI();
      this.game.hud.update();
      return player;
    }
  }

  /** Phase 2 buffs the boss and re-arms the fight. */
  function battle_restore(battle) {
    battle.phase = 2;
    battle.atkMin = Math.round(battle.atkMin * 1.25);
    battle.atkMax = Math.round(battle.atkMax * 1.25);
    battle.busy = false;
    battle.eStatus.burn = 2;
  }

  TG.BattleController = BattleController;
})(window.TG = window.TG || {});
