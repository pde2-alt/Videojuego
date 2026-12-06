window.bot = {
  assist() {
    const g = window.TG.game;
    const p = g.player;
    const L = g.level.current;
    const keys = g.input.keys;
    p.invuln = 999;
    keys['KeyD'] = true; keys['ArrowRight'] = false; keys['KeyS'] = false; keys['ArrowDown'] = false;
    if (p.grinding) return;

    // crane ferries: wait for the pallet at our lip, ride it, step off at the far side
    const cranes = L.cranes || [];
    const wideGap = c => c.pitEnd - c.pitStart > 280;   // jumpable gaps: ignore the ferry
    const onPallet = cranes.find(c => wideGap(c) && c.carries(p));
    if (onPallet) { keys['KeyD'] = onPallet.atFarSide; return; }
    const craneAhead = cranes.find(c => wideGap(c) && p.x + p.w < c.pitStart + 20 && p.x + p.w > c.pitStart - 240);
    if (craneAhead) { keys['KeyD'] = craneAhead.x < craneAhead.leftX + 26; return; }
    const bottom = p.y + p.h;
    const support = (x, y) => L.platforms.some(pl => pl.kind !== 'crane' && x >= pl.x && x <= pl.x + pl.w && Math.abs(pl.y - y) < 24);
    const cur = L.platforms.find(pl => p.x + p.w / 2 >= pl.x && p.x + p.w / 2 <= pl.x + pl.w && Math.abs(pl.y - bottom) < 6);
    if (p.onGround && cur) {
      if (cur.h <= 18) return;                                  // girder: walk off, drop to the deck
      const block = L.platforms.find(pl => pl.h >= 30 && pl.y + pl.h === 470 && pl.y < bottom - 10 && pl.x - (p.x + p.w) < 44 && pl.x + pl.w > p.x + p.w);
      if (block) { p.jump(); return; }
      const car = L.cars.find(c => !c.defeated && c.x - (p.x + p.w) < 56 && c.x + c.w > p.x + p.w && Math.abs(c.y - bottom) < 40);
      if (car) return;                                          // walk into it, let the fight start
      const edge = cur.x + cur.w - (p.x + p.w);
      if (edge < 14 && !support(p.x + p.w + 22, bottom)) { p.jump(); return; }
    }
    if (!p.onGround && p.vy > 0 && p.jumps < 2) {
      const proj = p.x + p.w + 46;
      const floorBelow = L.platforms.some(pl => pl.x < proj && pl.x + pl.w > proj && pl.y >= bottom - 4 && pl.y < bottom + 280);
      if (!floorBelow) p.jump();
    }
  },
};
