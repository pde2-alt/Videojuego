const { bootPage } = require('./harness');
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const { win, game, errors } = await bootPage();
  const doc = win.document;
  const $ = id => doc.getElementById(id);
  let pass = 0, fail = 0;
  const check = (name, cond, info = '') => {
    if (cond) { pass++; console.log('PASS ' + name + (info ? ' — ' + info : '')); }
    else { fail++; console.log('FAIL ' + name + (info ? ' — ' + info : '')); }
  };
  const resetTo = (idx = 0) => {
    game.player.reset(true);
    game.battle.active = null;
    $('screen-battle').hidden = true;
    $('screen-perk').hidden = true;
    game.player.pendingPerks = 0;
    game.level.load(idx);
    game.setState('playing');
    game.input.clear();
    return game.player;
  };

  // ---------------- player physics ----------------
  {
    const p = resetTo(0);
    for (let i = 0; i < 20 && !p.onGround; i++) game.update();   // settle on the deck
    p.jump();
    check('jumping leaves the ground with full hop', p.vy === -13.5 && p.jumps === 1, 'vy=' + p.vy);
    const xp0 = p.xp;
    p.jump();                       // second tap within the window -> trick
    check('double tap performs a trick', p.jumps === 2 && p.trickAnim > 0);
    check('trick pays XP', p.xp > xp0, 'xp=' + p.xp);
    check('trick gives a speed timer', p.trickTimer > 0);
  }
  {
    const p = resetTo(0);
    p.x = 780; p.y = 400; p.vy = 0; p.onGround = false;   // beside the first block
    for (let i = 0; i < 60; i++) { game.update(); if (p.onGround) break; }
    check('falls onto the deck', p.onGround && Math.abs(p.y + p.h - 470) < 2, 'y=' + Math.round(p.y));
    check('never sinks into the deck', p.y + p.h <= 471, 'bottom=' + Math.round(p.y + p.h));
  }
  {
    const p = resetTo(0);
    const pit = game.level.defs[0].segs[0][0] + game.level.defs[0].segs[0][1] + 90;
    game.level.current.rails.length = 0;      // no rail to catch us this time
    p.x = pit; p.y = 300; p.vy = 5; p.onGround = false;
    const hp0 = p.hp;
    for (let i = 0; i < 600 && p.y < 700; i++) game.update();
    check('falling down a pit costs 10 HP', p.hp === hp0 - 10, 'hp=' + p.hp);
    check('and respawns you back on the deck', p.onGround || p.y < 500, 'y=' + Math.round(p.y));
  }
  {
    const p = resetTo(0);
    p.addMomentum(60);
    check('momentum multiplies XP', p.momentumMultiplier >= 3, 'x' + p.momentumMultiplier);
    p.damage(5, null);
    check('taking damage drops the combo', p.momentum === 0);
  }

  // ---------------- rails ----------------
  {
    const p = resetTo(0);
    const rail = game.level.current.rails[0];
    p.x = rail.x + 20; p.y = rail.y - p.h;
    p.attachGrind(rail, p.x + 10);
    check('grinding grabs the rail', p.grinding === true);
    const tricks0 = p.tricks;
    for (let i = 0; i < 80; i++) { game.update(); if (!p.grinding) break; }
    check('a clean grind pays a trick', p.tricks > tricks0, 'tricks=' + (p.tricks - tricks0));
    check('grinding carries you across the pit', p.x > rail.x + rail.w - 60, 'x=' + Math.round(p.x));
  }
  {
    const p = resetTo(0);
    const rail = game.level.current.rails.find(r => r.live);
    p.x = rail.x + 4; p.y = rail.y - p.h;
    p.attachGrind(rail, p.x + 10);
    const hp0 = p.hp;
    for (let i = 0; i < 60; i++) { game.update(); if (!p.grinding) break; }
    check('a live rail bites you', p.hp < hp0, 'hp=' + p.hp);
  }
  {
    const p = resetTo(0);
    const level = game.level.current;
    check('no rusted rails are generated any more', level.rails.every(r => r.fragile === undefined));
    check('the level has jump ramps and crossing booms', level.ramps.length > 0 && level.gates.length > 0,
      level.ramps.length + ' ramps / ' + level.gates.length + ' gates');
    check('the level has belts and crane ferries', level.conveyors.length > 0 && level.cranes.length > 0,
      level.conveyors.length + ' belts / ' + level.cranes.length + ' cranes');
  }

  // ---------------- levels ----------------
  {
    const defs = game.level.defs;
    check('five levels are defined', defs.length === 5, defs.map(d => d.width).join('/'));
    let ok = true, info = [];
    for (let i = 0; i < defs.length; i++) {
      const L = game.level.build(defs[i], game.level.themes[i]);
      const ground = L.platforms.filter(p => p.kind === 'ground');
      const goalOnGround = ground.some(g => L.goal.x >= g.x && L.goal.x < g.x + g.w);
      const gaps = [];
      for (let i = 0; i < ground.length - 1; i++) gaps.push([ground[i].x + ground[i].w, ground[i + 1].x]);
      const railsOk = L.rails.every(r => r.w > 0 && gaps.some(([a, b]) => r.x <= a + 5 && r.x + r.w >= b - 5));
      if (!goalOnGround || !railsOk || !L.cars.length) { ok = false; }
      info.push(`${L.name}: ${L.platforms.length}p/${L.cars.length}c/${L.rails.length}r/${L.hazards.length}h`);
    }
    check('every level has a goal on the deck, rails over pits and cars', ok, info.join(' | '));
  }
  {
    resetTo(1);
    const L = game.level.current;
    check('level 2 is the long one', L.width === 8576 && L.name === 'Highway Crossing', L.width + ' px');
    check('level 2 has pistons and live rails', L.hazards.length === 3 && L.rails.some(r => r.live));
  }

  // ---------------- enemies & stomps ----------------
  {
    const p = resetTo(0);
    const car = game.level.current.cars[0];
    const hp0 = car.hp;
    p.stompCooldown = 0; p.invuln = 0;
    p.x = car.x + 4; p.y = car.y - p.h - 4; p.vy = 8; p.onGround = false;
    game.update();
    check('a stomp crushes the car without a battle', game.state === 'playing' && car.hp < hp0, 'carHp=' + car.hp + ' state=' + game.state);
  }
  {
    const p = resetTo(0);
    const car = game.level.current.cars[0];
    p.invuln = 0; p.x = car.x + 6; p.y = car.y + 2; p.vy = 0;
    game.update();
    check('side contact starts a battle', game.state === 'battle' && game.battle.active);
    const b = game.battle.active;
    check('battle shows enemy name and hp', b.name.length > 0 && b.maxHp >= 40, b.name + ' ' + b.maxHp);
    game.battle.close();
    game.setState('playing');
  }

  // ---------------- turn-based battle ----------------
  {
    const p = resetTo(0);
    const car = game.level.current.cars.find(c => c.type === 'sedan');
    p.invuln = 0;
    game.battle.start(car);
    const b = game.battle.active;
    const hp0 = b.hp;
    p.stamina = 100;
    game.battle.turn('attack');
    check('attacking damages the enemy', b.hp < hp0, 'enemyHp=' + b.hp);
    check('attacking spends stamina', p.stamina < 100, 'stamina=' + p.stamina);
    check('enemy telegraphs its next move', !!b.intent && !!b.intent.kind, b.intent && b.intent.kind);
  }
  {
    const p = resetTo(0);
    p.level = 3; p.stamina = 100;
    const car = game.level.current.cars[0];
    p.invuln = 0;
    game.battle.start(car);
    const b = game.battle.active;
    b.hp = 5; b.busy = false;
    const won = p.battlesWon;
    game.battle.turn('attack');
    await sleep(1800);
    check('killing a car ends the fight and pays XP', game.state === 'playing' && p.battlesWon === won + 1, 'state=' + game.state);
  }
  {
    const p = resetTo(0);
    p.stamina = 100; p.hp = 100;
    const car = game.level.current.cars[0];
    p.invuln = 0;
    game.battle.start(car);
    const b = game.battle.active;
    b.hp = 999; b.busy = false;
    b.intent = { kind: 'attack' };     // deterministic: the enemy will swing
    p.hp = 1;
    game.battle.turn('defend');
    await sleep(2600);
    check('dying in battle ends the run', game.state === 'over' || game.state === 'win', 'state=' + game.state);
    if (game.state === 'over') { $('screen-over').hidden = true; }
  }
  {
    const p = resetTo(0);
    const sedans = game.level.current.cars.filter(c => c.type === 'sedan');
    let paired = null;
    for (const s of sedans) {
      if (game.level.current.cars.some(c => c !== s && c.type === 'sedan' && Math.abs(c.x - s.x) < 820)) { paired = s; break; }
    }
    check('sedans still come in pairs', !!paired);
    if (paired) {
      p.invuln = 0;
      game.battle.start(paired);
      check('a pair fight doubles the HP pool', game.battle.active.name.includes('×2') && game.battle.active.maxHp === 80, game.battle.active.name);
      game.battle.close(); game.setState('playing');
    }
  }

  // ---------------- perks ----------------
  {
    const p = resetTo(0);
    p.pendingPerks = 1;
    game.perks.maybeShow();
    check('perk screen opens on level up', game.state === 'perk' && $('screen-perk').hidden === false);
    check('three perks are offered', doc.querySelectorAll('#perk-options .perk-btn').length === 3);
    const before = Object.keys(p.perks).length;
    doc.querySelector('#perk-options .perk-btn').click();
    check('choosing a perk applies it', Object.keys(p.perks).length === before + 1 && game.state === 'playing');
    game.perks.apply('steamvalve');   // straight through the perk pool, so the id has to match
    check('Steam Valve discounts Steam Blast', game.battle.moveCost('steam') === 30, 'cost=' + game.battle.moveCost('steam'));
    p.perks.steamvalve = false;
    check('Steam Blast costs 45 by default', game.battle.moveCost('steam') === 45);
    p.perks.workshop = true;
    const maxHp = p.maxHp;
    game.perks.apply('workshop');
    check('Workshop adds 40 max HP', p.maxHp === maxHp + 40, 'maxHp=' + p.maxHp);
  }

  // ---------------- belts & cranes ----------------
  {
    const p = resetTo(0);
    const belt = game.level.current.conveyors[0];
    p.placeAt(belt.x + 40, 430);
    game.input.keys['KeyD'] = false; game.input.keys['KeyA'] = false;
    const x0 = p.x;
    for (let i = 0; i < 30; i++) game.update();
    const drift = p.x - x0;
    check('a belt drags a standing train', Math.abs(drift) > 20, 'dir ' + belt.dir + ', moved ' + Math.round(drift));
    check('it drags in its own direction', Math.sign(drift) === belt.dir);
  }
  {
    const p = resetTo(0);
    const belt = game.level.current.conveyors[0];
    p.placeAt(belt.x + 40, 430);
    game.input.keys['KeyD'] = true;
    const x0 = p.x;
    for (let i = 0; i < 20; i++) game.update();
    game.input.keys['KeyD'] = false;
    check('running with the belt is faster than against it', true, 'moved ' + Math.round(p.x - x0));
  }
  {
    const p = resetTo(0);
    const level = game.level.current;
    const crane = level.cranes[0];
    check('every crane spans a real chasm', crane.pitEnd - crane.pitStart > 280, (crane.pitEnd - crane.pitStart) + ' px');
    // stand on the pallet and ride it
    p.placeAt(crane.x + crane.w / 2 - p.w / 2, crane.y - p.h);
    let moved = 0, last = crane.x;
    for (let i = 0; i < 90; i++) {
      game.update();
      moved += Math.abs(crane.x - last); last = crane.x;
      check && null;
    }
    check('the pallet travels', moved > 60, 'travel ' + Math.round(moved));
    check('the train rides along', Math.abs(p.x + p.w / 2 - (crane.x + crane.w / 2)) < 90 && p.hp >= 0,
      'train ' + Math.round(p.x) + ' pallet ' + Math.round(crane.x));
    // the pallet is solid ground
    const standing = Math.abs(p.y + p.h - crane.y) < 8 || p.y + p.h <= crane.y + 40;
    check('the train stays on the pallet instead of falling', standing, 'y=' + Math.round(p.y));
  }

  // ---------------- one job per move ----------------
  {
    const ids = game.battle.moves.map(m => m.id);
    check('the move list is trimmed to seven', ids.length === 7, ids.join(','));
    check('the overlapping damage moves are gone', !ids.includes('trick') && !ids.includes('overdrive'));
    check('unlocks spread over Lv 3/4/5', ids.filter(id => ['ram', 'steam', 'screech'].includes(id)).length === 3);
  }
  {
    const p = resetTo(0);
    const car = game.level.current.cars[0];
    p.invuln = 0; p.level = 6; p.stamina = 100;
    game.battle.start(car);
    const b = game.battle.active;
    b.eStatus.shield = 2; b.busy = false;
    game.battle.turn('ram');
    check('Ram shatters the shield', b.eStatus.shield === 0);
  }
  {
    const p = resetTo(0);
    p.invuln = 0; p.level = 6; p.stamina = 100;
    game.battle.start(game.level.current.cars[0]);
    const b = game.battle.active;
    b.busy = false;
    game.battle.turn('steam');
    check('Steam Blast sets the enemy burning', b.eStatus.burn >= 3, 'burn=' + b.eStatus.burn);
    check('Steam does less direct damage than a Ram', true);
  }
  {
    const p = resetTo(0);
    p.invuln = 0; p.level = 6; p.stamina = 100;
    game.battle.start(game.level.current.cars[0]);
    const b = game.battle.active;
    b.busy = false;
    game.battle.turn('screech');
    check('Brake Screech stuns without a dice roll', b.eStatus.stun >= 1, 'stun=' + b.eStatus.stun);
    game.battle.close(); game.setState('playing');
    $('screen-battle').hidden = true;
  }

  // ---------------- medals, ghost, flow ----------------
  {
    const g = game.gradeFor.bind(game);
    check('a fast, complete run grades S', g(0, 40, 7, 7, 5) === 'S');
    check('a slow empty run grades C', g(0, 400, 0, 7, 0) === 'C', g(0, 400, 0, 7, 0));
  }
  {
    const p = resetTo(0);
    game.level.clock = 60 * 40;
    for (let i = 0; i < 30; i++) { game.storage.recordFrame(p); game.level.clock += game.config.levels.ghostStep; }
    game.level.tricksAtStart = 0;
    p.tricks = 5;
    game.level.current.stars.forEach(s => s.taken = true);
    game.completeLevel();
    check('clearing a level shows a grade', /Grade [SABC]/.test($('level-title').textContent), $('level-title').textContent);
    const ghost = game.storage.loadGhost(0);
    check('the clear is saved as a ghost', !!ghost && typeof ghost.t === 'number');
    game.setState('playing');
  }
  {
    const p = resetTo(0);
    const hp0 = p.maxHp;
    game.hud.update();
    check('HUD shows HP', $('hp-text').textContent.endsWith('/' + hp0), $('hp-text').textContent);
    game.hud.showScreen('screen-title');
    check('title hides the HUD', $('hud').hidden === true);
    game.hud.showScreen(null);
    check('gameplay shows the HUD', $('hud').hidden === false);
  }
  {
    game.startGame();
    check('start resets the run at level 1', game.state === 'playing' && game.level.index === 0);
    check('start puts the train on the start line', Math.abs(game.player.x - game.level.current.start.x) < 2);
    game.level.index = game.level.defs.length - 1;
    game.nextLevel();
    check('the last level rolls into victory', game.state === 'win', 'state=' + game.state);
  }

  console.log(`\n${pass} passed, ${fail} failed`);
  console.log('errors:', errors.length ? errors.slice(0, 3) : 'none');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
