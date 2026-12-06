const { bootPage } = require('./harness');
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const { win, game, ev, errors } = await bootPage();
  ev(fs.readFileSync(require('path').join(__dirname, 'bot.js'), 'utf8'));
  ev('TG.game.startGame();');
  game.player.maxHp = 400; game.player.hp = 400; game.player.level = 6; game.player.atk = 40;

  const log = [];
  let lastLevel = -1, guard = 0, done = false;

  while (!done && guard++ < 400) {
    const state = game.state;
    if (state === 'playing') {
      if (game.interlude && !log.includes('  🏭 interlude: Production Line')) log.push('  🏭 interlude: ' + game.level.current.name);
      if (game.level.index !== lastLevel) {
        lastLevel = game.level.index;
        log.push('▶ ' + game.level.current.name + ' (Lv ' + game.player.level + ')');
      }
      for (let i = 0; i < 60; i++) {
        ev('bot.assist();');
        game.update();
        if (game.state !== 'playing') break;
      }
    } else if (state === 'perk') {
      win.document.querySelector('#perk-options .perk-btn').click();
      log.push('  ⭐ perk: ' + Object.keys(game.player.perks).join(','));
    } else if (state === 'battle') {
      const b = game.battle.active;
      const info = b ? (b.isBoss ? 'BOSS' : b.type) : '-';
      const intent = b && b.intent ? b.intent.kind : '-';
      game.player.stamina = 100;
      if (b) { b.busy = false; game.battle.turn(intent === 'heavy' || intent === 'wagon' ? 'defend' : 'attack'); }
      log.push('  ⚔ ' + info + ' [enemy: ' + intent + '] hp ' + Math.round(game.player.hp) + ' enemy ' + Math.round(b ? b.hp : 0));
      await sleep(900);
    } else if (state === 'level') {
      log.push('  ✅ ' + win.document.getElementById('level-title').textContent);
      win.document.getElementById('btn-next-level').click();
      await sleep(150);
    } else if (state === 'win') {
      log.push('🏆 VICTORY — ' + win.document.getElementById('win-stats').textContent);
      done = true;
    } else if (state === 'over') {
      log.push('💀 GAME OVER at ' + game.level.current.name + ' x=' + Math.round(game.player.x));
      done = true;
    } else {
      await sleep(50);
    }
  }

  console.log(log.join('\n'));
  console.log('\nfinal state:', game.state, '| levels cleared:', game.level.index);
  console.log('errors:', errors.length ? errors.slice(0, 3) : 'none');
  process.exit(game.state === 'win' ? 0 : 1);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
