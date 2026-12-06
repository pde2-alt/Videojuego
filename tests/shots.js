const { bootPage } = require('./harness');
const fs = require('fs');
const path = require('path');
const { createCanvas, Image } = require('@napi-rs/canvas');

const OUT = require('path').join(__dirname, '..', 'docs');
const W = 960, H = 540;
const canvas = createCanvas(W, H);

(async () => {
  const { win, game, ev } = await bootPage({ realCanvas: canvas });
  ev('TG.game.loop = function(){};');
  game.startGame();

  const ev2 = c => win.eval(c);
  const P = () => game.player;
  const L = () => game.level.current;

  function setup(idx, x) {
    game.player.reset(true);
    game.level.index = idx; game.level.load(idx);
    game.setState('playing'); game.hud.showScreen(null);
    const p = game.player;
    p.invuln = 999; p.hp = p.maxHp; p.x = x; p.y = 400; p.vy = 0; p.momentum = 0; p.trickTimer = 0;
  }
  function frames(n, key = 'KeyD') {
    game.input.keys[key] = true;
    for (let i = 0; i < n; i++) { game.update(); game.renderer.draw(); }
    game.input.keys[key] = false;
  }
  function shoot(name) {
    game.renderer.draw();
    const out = path.join(OUT, name);
    fs.writeFileSync(out, canvas.toBuffer('image/png'));
    console.log('wrote', path.basename(out));
  }

  // 1 — grinding a rail with sparks
  setup(0, 520);
  ev2("const r = TG.game.level.current.rails[0]; const p = TG.game.player; p.x = r.x + 40; p.y = r.y - p.h; p.momentum = 78; p.attachGrind(r, p.x + 24);");
  frames(8);
  ev2("TG.game.effects.sparks(18, TG.game.player.x + 36, TG.game.player.y + 40, 1); TG.game.level.camera.x = TG.game.player.x - 430;");
  shoot('shot-grind.png');

  // 2 — jump ramp on the run-up to the first gap
  setup(0, 1460);
  {
    const ramp = game.level.current.ramps[0];
    game.player.placeAt(ramp.x - 96, 430);
    game.level.camera.x = ramp.x - 250;
    for (let i = 0; i < 6; i++) { game.update(); game.renderer.draw(); }
    game.level.camera.x = ramp.x - 250;
  }
  shoot('shot-ramp.png');

  // 3 — a level crossing, arms down, traffic queued
  setup(0, 1460);
  {
    const gate = game.level.current.gates[0];
    gate.phase = gate.openFrames + 20; gate.openness = 0;
    const car = game.level.current.cars[1];
    car.min = gate.x - 300; car.max = gate.right + 220; car.x = gate.x + 130; car.dir = 1;
    game.player.placeAt(gate.x - 150, 430);
    game.level.camera.x = gate.x - 430;
    game.renderer.draw();
  }
  shoot('shot-crossing.png');

  // 4 — the crane ferry over the wide chasm
  setup(0, 0);
  {
    const L = game.level.current;
    const crane = L.cranes[0];
    L.cars.forEach(c => { c.defeated = true; });
    crane.t = 0.55;                     // park the swing near mid-span
    crane.update();
    game.player.placeAt(crane.x + crane.w / 2 - game.player.w / 2, crane.y - game.player.h);
    game.level.camera.x = crane.pitStart - 340;
    game.renderer.draw();
  }
  shoot('shot-crane.png');

  // 5 — a driven belt on the deck
  setup(0, 0);
  {
    const L = game.level.current;
    const belt = L.conveyors[1] || L.conveyors[0];
    game.player.placeAt(belt.x - 40, 430);
    for (let i = 0; i < 10; i++) game.update();
    game.level.camera.x = belt.x - 300;
  }
  shoot('shot-belt.png');

  // 6 — outskirts: girders, stars and a car on an open deck
  setup(0, 0);
  {
    const L = game.level.current;
    const block = L.platforms.filter(pl => pl.kind === 'block')[1];
    const x = block.x - 300;
    game.player.placeAt(x, 430);
    for (let i = 0; i < 14; i++) { game.update(); }
    game.level.camera.x = x - 300;
  }
  shoot('shot-outskirts.png');

  // 7 — highway: live rail over a wide pit, crusher on the skyline
  setup(1, 0);
  {
    const L = game.level.current;
    const rail = L.rails.find(r => r.live) || L.rails[0];
    const x = rail.x - 320;
    game.player.placeAt(x, 430);
    for (let i = 0; i < 14; i++) { game.update(); }
    game.level.camera.x = x - 260;
  }
  shoot('shot-highway.png');

  // 8 — boneyard: scrap heaps, perches and a live rail
  setup(2, 0);
  {
    const L = game.level.current;
    L.cars.forEach(c => { c.defeated = true; });
    const block = L.platforms.filter(pl => pl.kind === 'block')[1];
    game.player.placeAt(block.x - 280, 430);
    for (let i = 0; i < 12; i++) game.update();
    game.level.camera.x = block.x - 420;
  }
  shoot('shot-boneyard.png');

  // 9 — freight terminal: belts, cranes and traffic at night
  setup(3, 0);
  {
    const L = game.level.current;
    const belt = L.conveyors[0];
    game.player.placeAt(belt.x - 120, 430);
    for (let i = 0; i < 12; i++) game.update();
    game.level.camera.x = belt.x - 320;
  }
  shoot('shot-terminal.png');

  // 10 — factory: the crusher gauntlet and the boss gate
  setup(4, 0);   // the factory is the last chapter
  {
    const L = game.level.current;
    const hazard = L.hazards[0];
    hazard.y = hazard.max; hazard.wait = 20;
    const x = hazard.x - 260;
    game.player.placeAt(x, 430);
    for (let i = 0; i < 14; i++) { game.update(); }
    game.level.camera.x = x - 280;
  }
  shoot('shot-factory.png');

  // ---- 2x2 preview sheet ----
  const tileW = 720, tileH = 405, gapX = 26, gapY = 52;
  const sheet = createCanvas(gapX * 3 + tileW * 2, 20 + (tileH + gapY) * 5);
  const s = sheet.getContext('2d');
  s.fillStyle = '#0b1120'; s.fillRect(0, 0, sheet.width, sheet.height);
  const tiles = [
    ['shot-grind.png', 'Grind rails · momentum ×4'],
    ['shot-ramp.png', 'Jump ramps · launch the gaps'],
    ['shot-crossing.png', 'Level crossings · time the dash'],
    ['shot-crane.png', 'Crane ferry · ride the chasm'],
    ['shot-belt.png', 'Drive belts · push with or against'],
    ['shot-outskirts.png', 'Outskirts Rails · stomp & trick'],
    ['shot-highway.png', 'Highway Crossing · live rails'],
    ['shot-boneyard.png', 'Boneyard Rails · scrap heaps & perches'],
    ['shot-terminal.png', 'Freight Terminal · night yard'],
    ['shot-factory.png', 'Car Factory · crushers & the boss'],
  ];
  tiles.forEach(([file, label], i) => {
    const img = new Image();
    img.src = fs.readFileSync(path.join(OUT, file));
    const col = i % 2, row = (i / 2) | 0;
    const x = gapX / 2 + col * (tileW + gapX), y = 14 + row * (tileH + gapY);
    s.drawImage(img, x, y, tileW, tileH);
    s.fillStyle = '#f8fafc'; s.font = 'bold 18px sans-serif';
    s.fillText(label, x + 4, y + tileH + 26);
  });
  fs.writeFileSync(path.join(OUT, 'preview.jpg'), sheet.toBuffer('image/jpeg', 90));
  console.log('wrote preview.jpg');
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
