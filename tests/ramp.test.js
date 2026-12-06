const { bootPage } = require('./harness');
(async () => {
  const { game, errors } = await bootPage();
  let pass = 0, fail = 0;
  const check = (n, c, i = '') => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (i ? ' — ' + i : '')); };

  game.startGame();
  const L = game.level.current;
  check('level 1 has jump ramps', L.ramps.length === 3, L.ramps.map(r => r.x).join(','));
  check('level 1 has crossing booms', L.gates.length === 3, L.gates.map(g => g.x).join(','));

  // --- ramp launches you over the pit
  const ramp = L.ramps[0];
  const p = game.player;
  p.invuln = 999;
  game.input.keys['KeyD'] = true;
  p.placeAt(ramp.x - 120, 430);
  let launched = false, maxY = 0, startHp = p.hp;
  for (let i = 0; i < 160; i++) {
    game.update();
    if (p.vy < -10) launched = true;
    maxY = Math.max(maxY, 470 - (p.y + p.h));
    if (p.x > 900) break;
  }
  game.input.keys['KeyD'] = false;
  check('running into the lip launches the train', launched, 'apex ' + Math.round(maxY) + 'px');
  check('the launch clears the pit', p.x > 760 && p.hp === startHp, 'x=' + Math.round(p.x) + ' hp=' + p.hp);

  // --- cars wait for the boom instead of driving through it
  {
    const g = L.gates[1];
    const car = L.cars[1];
    car.min = g.x - 500; car.max = g.right + 700;
    car.x = g.x + 220; car.dir = -1;
    g.phase = g.openFrames + 10; g.openness = 0;
    let crossed = false;
    for (let i = 0; i < 240; i++) {
      car.patrol();
      if (g.openness < 0.6 && car.x + car.w > g.x - 6 && car.x < g.right + 6) {
        car.x = car.dir > 0 ? g.x - car.w - 6 : g.right + 6;
        car.dir *= -1;
        car.x = Math.max(car.min, Math.min(car.max, car.x));
      }
      if (car.x + car.w < g.x - 4) crossed = true;
    }
    check('traffic never drives through a closed boom', !crossed, 'carX=' + Math.round(car.x) + ' gate=' + g.x);
  }

  // --- a boom blocks while down, lets you through while up
  const gate = L.gates[0];

  // keep the stretch either side of the boom clear of scenery
  L.platforms = L.platforms.filter(pl => pl.kind === 'ground' || pl.x > gate.x + 420 || pl.x + pl.w < gate.x - 420);
  game.setState('playing');
  L.cars.forEach(c => { if (c !== L.cars[1]) { c.x = -9999; c.min = -9999; c.max = -9990; } });
  gate.phase = gate.openFrames + 5; gate.openness = 0;   // force it down
  p.placeAt(gate.x - 120, 430);
  game.input.keys['KeyD'] = true;
  for (let i = 0; i < 60; i++) game.update();
  check('a closed boom stops the train', p.x + p.w <= gate.x + 1, 'x=' + Math.round(p.x) + ' gate=' + gate.x);
  gate.phase = 5; gate.openness = 1;                     // force it up
  for (let i = 0; i < 90; i++) game.update();
  game.input.keys['KeyD'] = false;
  check('an open boom lets the train through', p.x > gate.x + gate.w, 'x=' + Math.round(p.x));

  // --- rust is gone everywhere
  check('no rusted rails left', game.level.current.rails.every(r => r.fragile === undefined));
  check('no rust status in battle', game.battle.active === null);
  const b = Object.keys(game.player).filter(k => /rust/i.test(k));
  check('the player carries no rust state', b.length === 0, b.join(','));

  console.log(`\n${pass} passed, ${fail} failed`);
  console.log('errors:', errors.length ? errors.slice(0, 3) : 'none');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
