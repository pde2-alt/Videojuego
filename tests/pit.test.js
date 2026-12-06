const { bootPage } = require('./harness');
const fs = require('fs');
(async () => {
  const { win, game, ev } = await bootPage();
  ev(fs.readFileSync(require('path').join(__dirname, 'bot.js'), 'utf8'));
  ev("TG.game.startGame();");
  let checks = 0, fails = 0;
  for (let li = 0; li < game.level.defs.length; li++) {
    const segs = game.level.defs[li].segs;
    console.log(`\n=== ${game.level.defs[li].name}`);
    for (let si = 0; si < segs.length - 1; si++) {
      const [sx, sw] = segs[si];
      const nextStart = segs[si + 1][0];
      game.level.load(li);
      game.setState('playing');
      const p = game.player;
      p.level = 6; p.maxHp = 400; p.hp = 400; p.atk = 40;
      game.level.current.cars.forEach(c => c.defeated = true);
      game.level.current.hazards.forEach(h => { h.x = -9999; });
      p.x = sx + 8; p.y = 430; p.vx = 0; p.vy = 0; p.jumps = 0; p.invuln = 999;
      let maxX = -1;
      for (let i = 0; i < 900; i++) {
        ev('bot.assist();'); game.update();
        if (game.state === 'perk') { ev("document.getElementById('screen-perk').hidden = true; TG.game.setState('playing'); TG.game.player.pendingPerks = 0;"); continue; }
        if (game.state !== 'playing') break;
        maxX = Math.max(maxX, p.x);
        if (p.x > nextStart + 70) break;
      }
      const ok = maxX > nextStart + 60;
      checks++; if (!ok) fails++;
      console.log(`  ${ok ? 'ok  ' : 'FAIL'} pit ${si}->${si + 1} gap ${nextStart - (sx + sw)} reached ${Math.round(maxX)} (need ${nextStart + 60}) state=${game.state}`);
      if (game.state === 'battle') { game.battle.close(); }
      game.setState('playing');
    }
  }
  console.log(`\n${checks - fails}/${checks} pits crossed`);
  process.exit(fails ? 1 : 0);
})();
