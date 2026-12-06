const { bootPage } = require('./harness');
(async () => {
  const { game, errors } = await bootPage();
  let problems = 0;
  const bad = m => { problems++; console.log('  ✗ ' + m); };
  for (let li = 0; li < game.level.defs.length; li++) {
    game.level.load(li);
    const L = game.level.current;
    const def = game.level.defs[li];
    console.log(`\n${li + 1}. ${L.name} — ${L.width} px, theme ${L.theme ? 'ok' : 'MISSING'}`);
    console.log(`   platforms ${L.platforms.length} · rails ${L.rails.length} · cars ${L.cars.length} · hazards ${L.hazards.length} · ramps ${L.ramps.length} · gates ${L.gates.length} · belts ${L.conveyors.length} · cranes ${L.cranes.length} · stars ${L.stars.length} · coals ${L.coals.length}`);

    if (!L.theme) bad('no theme for index ' + li);

    // every pit must be crossable
    const ground = L.platforms.filter(p => p.kind === 'ground');
    for (let i = 0; i < ground.length - 1; i++) {
      const a = ground[i], b = ground[i + 1];
      const gap = b.x - (a.x + a.w);
      const rail = L.rails.find(r => r.x <= a.x + a.w + 5 && r.right >= b.x - 5);
      const crane = L.cranes.find(c => Math.abs(c.pitStart - (a.x + a.w)) < 10);
      const pillar = L.platforms.some(p => p.kind === 'pillar' && p.x > a.x + a.w - 10 && p.x + p.w < b.x + 10);
      const ok = rail || crane || pillar || gap <= 250;
      console.log(`   pit ${i}: ${gap} px — ${rail ? 'rail' : crane ? 'crane' : pillar ? 'pillar' : gap <= 250 ? 'jump' : 'NOTHING'}`);
      if (!ok) bad(`pit ${i} (${gap} px) has no crossing`);
    }

    // gates / belts / ramps must not sit inside a solid block
    const solids = L.platforms.filter(p => p.kind === 'block' || p.kind === 'pillar');
    for (const g of L.gates) if (solids.some(s => g.x < s.x + s.w + 6 && g.x + g.w > s.x - 6)) bad('gate inside a block at ' + Math.round(g.x));
    for (const b of L.conveyors) if (solids.some(s => b.x < s.x + s.w && b.right > s.x)) bad('belt overlaps a block at ' + Math.round(b.x));
    for (const r of L.ramps) if (solids.some(s => r.x < s.x + s.w && r.right > s.x)) bad('ramp overlaps a block at ' + Math.round(r.x));
    // gates must stand on the deck
    for (const g of L.gates) if (!ground.some(p => g.x >= p.x + 20 && g.x + g.w <= p.x + p.w - 20)) bad('gate not on a deck at ' + Math.round(g.x));
    // the goal must be on the last deck
    const last = ground[ground.length - 1];
    if (L.goal.x < last.x || L.goal.x > last.x + last.w) bad('goal off the last deck');
  }
  console.log('\nerrors:', errors.length ? errors.slice(0, 3) : 'none');
  console.log(problems ? problems + ' problems' : 'all levels valid');
  process.exit(problems ? 1 : 0);
})();
