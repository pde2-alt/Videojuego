/* Canvas renderer: sky, city, track, rails, train, pickups, overlays. */
(function (TG) {
  'use strict';

  class RenderController {
    constructor(game, config) {
      this.game = game;
      this.canvas = game.canvas;
      this.ctx = game.ctx;
      this.width = game.width;
      this.height = game.height;
      this.config = config;
    }

    get player() { return this.game.player; }

    get level() { return this.game.level.current; }

    get camera() { return this.game.level.camera; }

    get particles() { return this.game.effects.particles; }

    get themes() { return this.game.level.themes; }

    get ghost() { return this.game.storage.ghostBest; }

  hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

  rr(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    this.ctx.beginPath();
    this.ctx.moveTo(x + r, y);
    this.ctx.lineTo(x + w - r, y); this.ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    this.ctx.lineTo(x + w, y + h - r); this.ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    this.ctx.lineTo(x + r, y + h); this.ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    this.ctx.lineTo(x, y + r); this.ctx.quadraticCurveTo(x, y, x + r, y);
    this.ctx.closePath();
  }

  fillRR(x, y, w, h, r, fill) { this.rr(x, y, w, h, r); this.ctx.fillStyle = fill; this.ctx.fill(); }

  // --- sky & background -------------------------------------------------
  drawSky(th, t) {
    const g = this.ctx.createLinearGradient(0, 0, 0, 500);
    g.addColorStop(0, th.sky[0]); g.addColorStop(0.6, th.sky[1]); g.addColorStop(1, th.sky[2]);
    this.ctx.fillStyle = g; this.ctx.fillRect(0, 0, this.width, 500);

    if (th.stars) {
      for (let i = 0; i < 70; i++) {
        const x = (this.hash(i * 3.1) * this.width * 1.2 - this.camera.x * 0.02) % (this.width * 1.2);
        const y = this.hash(i * 7.7) * 260;
        const a = 0.25 + this.hash(i * 1.3) * 0.6 * (0.6 + 0.4 * Math.sin(t / 700 + i));
        this.ctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
        this.ctx.fillRect(x < 0 ? x + this.width * 1.2 : x, y, 2, 2);
      }
    }

    // sun / moon glow
    const sx = this.width * 0.7 - this.camera.x * 0.02, sy = th.sunY;
    const glow = this.ctx.createRadialGradient(sx, sy, th.sunR * 0.4, sx, sy, th.sunR * 4.6);
    glow.addColorStop(0, th.sunGlow); glow.addColorStop(1, 'rgba(0,0,0,0)');
    this.ctx.fillStyle = glow; this.ctx.fillRect(sx - th.sunR * 5, sy - th.sunR * 5, th.sunR * 10, th.sunR * 10);
    const disc = this.ctx.createRadialGradient(sx, sy, th.sunR * 0.15, sx, sy, th.sunR);
    disc.addColorStop(0, '#ffffff'); disc.addColorStop(0.45, th.sun); disc.addColorStop(1, th.sunGlow);
    this.ctx.fillStyle = disc; this.ctx.beginPath(); this.ctx.arc(sx, sy, th.sunR, 0, Math.PI * 2); this.ctx.fill();

    // clouds
    for (let i = 0; i < 5; i++) {
      const w = 150 + this.hash(i * 5.3) * 160;
      const drift = (t / 90 + this.hash(i * 2.2) * 2000) % 2600;
      const x = ((i * 430 + 120 - this.camera.x * 0.12 - drift) % 2600 + 2600) % 2600 - 260;
      const y = 50 + this.hash(i * 9.1) * 150;
      this.drawCloud(x, y, w / 150, th.cloudA * (0.6 + this.hash(i * 4.4) * 0.55), th.cloud);
    }
  }

  drawCloud(cx, cy, s, a, tint = '255,255,255') {
    const puffs = [[-18, 6, 34], [10, -8, 40], [42, 2, 32], [66, 10, 26], [-44, 10, 24], [28, 12, 28]];
    for (const [dx, dy, r] of puffs) {
      const px = cx + dx * s, py = cy + dy * s, pr = r * s;
      const g = this.ctx.createRadialGradient(px, py - pr * 0.3, pr * 0.15, px, py, pr);
      g.addColorStop(0, `rgba(${tint},${(a * 0.95).toFixed(3)})`);
      g.addColorStop(0.65, `rgba(${tint},${(a * 0.5).toFixed(3)})`);
      g.addColorStop(1, `rgba(${tint},0)`);
      this.ctx.fillStyle = g;
      this.ctx.beginPath(); this.ctx.ellipse(px, py, pr, pr * 0.72, 0, 0, Math.PI * 2); this.ctx.fill();
    }
  }

  drawBackdrop(th) {
    const groundY = 470;

    // far skyline
    const tileW = 300, speed = 0.16, off = (this.camera.x * speed) % tileW;
    this.ctx.fillStyle = th.far;
    for (let i = -1; i < this.width / tileW + 2; i++) {
      const bx = i * tileW - off;
      for (let b = 0; b < 4; b++) {
        const seed = i * 7 + b * 3;
        const w = 34 + this.hash(seed) * 34;
        const h = 60 + this.hash(seed + 1) * 150;
        const x = bx + b * 70 + this.hash(seed + 2) * 14;
        this.ctx.fillRect(x, groundY - h, w, h);
        if (this.hash(seed + 4) > 0.55) { // antenna / chimney
          this.ctx.fillRect(x + w / 2 - 2, groundY - h - 24, 4, 24);
        }
        if (th.stars) { // lit windows at night
          this.ctx.fillStyle = 'rgba(253,224,71,.35)';
          for (let wy = groundY - h + 10; wy < groundY - 12; wy += 16) {
            for (let wx = x + 6; wx < x + w - 8; wx += 12) {
              if (this.hash(wx * 0.7 + wy) > 0.6) this.ctx.fillRect(wx, wy, 4, 6);
            }
          }
          this.ctx.fillStyle = th.far;
        }
      }
    }

    // mid industrial silhouettes
    const tile2 = 420, speed2 = 0.34, off2 = (this.camera.x * speed2) % tile2;
    this.ctx.fillStyle = th.mid;
    for (let i = -1; i < this.width / tile2 + 2; i++) {
      const bx = i * tile2 - off2;
      const hBig = 120 + this.hash(i * 3.7) * 90;
      this.ctx.fillRect(bx + 40, groundY - hBig, 130, hBig);          // factory shed
      this.ctx.fillRect(bx + 60, groundY - hBig - 70, 26, 70);        // smokestack
      this.ctx.fillRect(bx + 100, groundY - hBig - 46, 18, 46);       // second stack
      this.ctx.beginPath();                                            // sawtooth roof
      this.ctx.moveTo(bx + 40, groundY - hBig);
      for (let k = 0; k < 5; k++) {
        this.ctx.lineTo(bx + 40 + k * 26 + 13, groundY - hBig - 16);
        this.ctx.lineTo(bx + 40 + k * 26 + 26, groundY - hBig);
      }
      this.ctx.closePath(); this.ctx.fill();
      this.ctx.fillRect(bx + 215, groundY - 70, 70, 70);
      this.ctx.fillRect(bx + 240, groundY - 96, 12, 26);
    }

    // horizon haze
    const hz = this.ctx.createLinearGradient(0, groundY - 190, 0, groundY);
    hz.addColorStop(0, 'rgba(0,0,0,0)'); hz.addColorStop(1, th.haze);
    this.ctx.fillStyle = hz; this.ctx.fillRect(0, groundY - 190, this.width, 190);
  }

  // --- terrain ----------------------------------------------------------
  drawPlatform(p, th, t) {
    if (p.h > 40) {
      const g = this.ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
      g.addColorStop(0, th.groundBody); g.addColorStop(0.55, th.groundDark); g.addColorStop(1, 'rgba(0,0,0,.62)');
      this.ctx.fillStyle = g; this.ctx.fillRect(p.x, p.y, p.w, p.h);

      // cliff edges: lit lip + dark face, so a gap reads as a drop
      this.ctx.fillStyle = 'rgba(255,255,255,.12)';
      this.ctx.fillRect(p.x, p.y, 4, 20);
      this.ctx.fillRect(p.x + p.w - 4, p.y, 4, 20);
      this.ctx.fillStyle = 'rgba(0,0,0,.55)';
      this.ctx.fillRect(p.x, p.y + 20, 5, p.h - 20);
      this.ctx.fillRect(p.x + p.w - 5, p.y + 20, 5, p.h - 20);

      // ballast bed (gravel the track sits on)
      const bed = this.ctx.createLinearGradient(0, p.y, 0, p.y + 22);
      bed.addColorStop(0, 'rgba(255,255,255,.10)');
      bed.addColorStop(1, 'rgba(0,0,0,.30)');
      this.ctx.fillStyle = (th.bed || th.groundTop); this.ctx.fillRect(p.x, p.y, p.w, 22);
      this.ctx.fillStyle = bed; this.ctx.fillRect(p.x, p.y, p.w, 22);

      // gravel speckle
      for (let x = p.x + 3; x < p.x + p.w; x += 11) {
        const a = 0.10 + this.hash(x * 0.37) * 0.22;
        this.ctx.fillStyle = `rgba(240,240,255,${a.toFixed(3)})`;
        this.ctx.fillRect(x, p.y + 6 + this.hash(x * 0.9) * 12, 3, 2);
      }

      if (th.railStyle === 'highway') {
        // lane dashes + guard rail
        this.ctx.fillStyle = 'rgba(253,230,138,.5)';
        for (let x = p.x + 20; x < p.x + p.w - 20; x += 90) this.ctx.fillRect(x, p.y + 14, 40, 3);
        this.ctx.fillStyle = 'rgba(156,163,175,.9)';
        this.ctx.fillRect(p.x, p.y - 14, p.w, 3);
        for (let x = p.x + 10; x < p.x + p.w; x += 46) this.ctx.fillRect(x, p.y - 14, 3, 14);
      } else {
        // sleepers + twin steel rails
        this.ctx.fillStyle = th.sleeper;
        for (let x = p.x + 4; x < p.x + p.w - 4; x += 30) this.ctx.fillRect(x, p.y + 5, 17, 8);
        for (const ry of [p.y + 3, p.y + 13]) {
          this.ctx.fillStyle = 'rgba(0,0,0,.35)'; this.ctx.fillRect(p.x, ry + 2.5, p.w, 2);
          this.ctx.fillStyle = th.rail; this.ctx.fillRect(p.x, ry, p.w, 2.5);
          this.ctx.fillStyle = 'rgba(255,255,255,.65)'; this.ctx.fillRect(p.x, ry, p.w, 1);
        }
      }

      // earth strata below the track bed
      this.ctx.strokeStyle = 'rgba(0,0,0,.22)'; this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      for (let x = p.x; x < p.x + p.w; x += 90) {
        const y = p.y + 34 + this.hash(x) * 16;
        this.ctx.moveTo(x, y); this.ctx.lineTo(x + 52, y + 3);
      }
      this.ctx.stroke();
      } else {
      // floating trestle platform
      this.ctx.strokeStyle = 'rgba(0,0,0,.45)'; this.ctx.lineWidth = 3;
      this.ctx.beginPath();
      this.ctx.moveTo(p.x + 14, p.y + p.h); this.ctx.lineTo(p.x + 24, p.y + p.h + 26);
      this.ctx.moveTo(p.x + p.w - 14, p.y + p.h); this.ctx.lineTo(p.x + p.w - 24, p.y + p.h + 26);
      this.ctx.stroke();
      this.ctx.fillStyle = 'rgba(0,0,0,.35)';
      this.ctx.beginPath(); this.ctx.arc(p.x + 24, p.y + p.h + 27, 3, 0, Math.PI * 2); this.ctx.fill();
      this.ctx.beginPath(); this.ctx.arc(p.x + p.w - 24, p.y + p.h + 27, 3, 0, Math.PI * 2); this.ctx.fill();
      const g = this.ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
      g.addColorStop(0, '#f8d9a0'); g.addColorStop(1, '#a9743a');
      this.fillRR(p.x, p.y, p.w, p.h, 4, g);
      this.ctx.fillStyle = 'rgba(255,255,255,.5)'; this.ctx.fillRect(p.x + 2, p.y + 1, p.w - 4, 2);
      this.ctx.fillStyle = 'rgba(90,50,20,.55)';
      for (let x = p.x + 10; x < p.x + p.w - 6; x += 26) { this.ctx.beginPath(); this.ctx.arc(x, p.y + p.h / 2, 1.8, 0, 6.3); this.ctx.fill(); }
    }
  }

  // --- grind rails ------------------------------------------------------
  /** A jump ramp: a stubby kicker with chevrons and a glowing lip. */
  drawRamp(r, t) {
    const ctx = this.ctx;
    const base = r.y, lipY = r.y - r.h;

    ctx.fillStyle = 'rgba(3,6,12,.4)';
    ctx.beginPath();
    ctx.moveTo(r.x + 8, base); ctx.lineTo(r.right - 6, lipY + 6); ctx.lineTo(r.right + 6, base);
    ctx.closePath(); ctx.fill();

    // the wedge itself
    const grad = ctx.createLinearGradient(r.x, base, r.right, lipY);
    grad.addColorStop(0, '#7c3f13');
    grad.addColorStop(0.55, '#b45309');
    grad.addColorStop(1, '#f59e0b');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(r.x, base); ctx.lineTo(r.x, base - 6);
    ctx.lineTo(r.right, lipY); ctx.lineTo(r.right, base);
    ctx.closePath(); ctx.fill();

    // deck planks
    ctx.strokeStyle = 'rgba(69,26,3,.55)'; ctx.lineWidth = 1.4;
    for (let i = 1; i < 5; i++) {
      const px = r.x + (r.w * i) / 5;
      ctx.beginPath(); ctx.moveTo(px, base); ctx.lineTo(px, base - r.heightAt(px)); ctx.stroke();
    }

    // dark outline so the kicker reads against the deck
    ctx.strokeStyle = 'rgba(41,15,3,.85)'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(r.x, base); ctx.lineTo(r.x, base - 6); ctx.lineTo(r.right, lipY); ctx.lineTo(r.right, base);
    ctx.stroke();

    // top edge + lip highlight
    ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(r.x, base - 6); ctx.lineTo(r.right, lipY); ctx.stroke();
    ctx.fillStyle = `rgba(254,240,138,${(0.55 + 0.3 * Math.sin(t / 160 + r.x)).toFixed(2)})`;
    ctx.beginPath(); ctx.moveTo(r.right - 10, lipY - 2); ctx.lineTo(r.right + 2, lipY - 10); ctx.lineTo(r.right + 2, lipY + 2); ctx.closePath(); ctx.fill();

    // chevrons pointing up the ramp
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const cx = r.x + 24 + i * 26;
      const cy = base - r.heightAt(cx) - 10;
      ctx.strokeStyle = 'rgba(69,26,3,.75)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(cx - 8, cy + 8); ctx.lineTo(cx, cy); ctx.lineTo(cx + 8, cy + 8); ctx.stroke();
      ctx.strokeStyle = '#fff7ed'; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(cx - 8, cy + 8); ctx.lineTo(cx, cy); ctx.lineTo(cx + 8, cy + 8); ctx.stroke();
    }
  }

  /** A level-crossing barrier: two posts, two striped arms that swing down. */
  drawGate(g, t) {
    const ctx = this.ctx;
    const gap = 54;                       // how far the arms reach past the slot
    const left = g.x - gap;
    const armLen = g.w + gap * 2;
    const angle = -g.openness * 1.16;          // 0 rad = across the track, -1.16 = raised

    // the slot the train actually has to squeeze through
    ctx.fillStyle = 'rgba(15,23,42,.35)';
    ctx.fillRect(g.x, g.y - 2, g.w, 4);

    for (const postX of [left - 5, left + armLen + 5]) {
      ctx.fillStyle = '#0f172a'; ctx.fillRect(postX, g.y - 92, 12, 92);
      ctx.fillStyle = '#334155'; ctx.fillRect(postX + 2, g.y - 92, 8, 92);
      ctx.fillStyle = 'rgba(148,163,184,.45)'; ctx.fillRect(postX + 2, g.y - 92, 2, 92);
      // lamp head
      ctx.fillStyle = '#1e293b'; ctx.fillRect(postX - 3, g.y - 108, 18, 16);
    }

    // lamps: green clear, red when dropping
    const warn = g.warning;
    const blink = warn && Math.floor(t / 110) % 2 === 0;
    const lamp = g.closed ? '#ef4444' : warn ? (blink ? '#ef4444' : '#fca5a5') : '#22c55e';
    for (const postX of [left - 5, left + armLen + 5]) {
      ctx.fillStyle = lamp;
      ctx.beginPath(); ctx.arc(postX + 6, g.y - 100, 4.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      ctx.beginPath(); ctx.arc(postX + 4.6, g.y - 101.4, 1.5, 0, Math.PI * 2); ctx.fill();
    }

    // the two arms, hinged on the left post and swinging down over the track
    const pivotY = g.y - 44;
    for (const offset of [0, 10]) {
      ctx.save();
      ctx.translate(left + 6, pivotY - offset);
      ctx.rotate(angle);
      ctx.fillStyle = 'rgba(3,6,12,.35)';
      ctx.fillRect(2, -6, armLen, 14);
      for (let i = 0; i < armLen / 24; i++) {
        ctx.fillStyle = i % 2 ? '#e2e8f0' : '#dc2626';
        ctx.fillRect(i * 24, -8, 24, 10);
      }
      ctx.fillStyle = 'rgba(15,23,42,.5)';
      ctx.fillRect(0, -9, armLen, 2);
      ctx.restore();
    }

    // warning stripe on the deck while the arms are down
    if (g.openness < 0.6) {
      ctx.fillStyle = `rgba(220,38,38,${(0.28 * (1 - g.openness)).toFixed(2)})`;
      ctx.fillRect(g.x - 40, g.y - 3, g.w + 80, 4);
    }
  }

  /** A driven belt set into the deck. */
  drawConveyor(belt, t) {
    const ctx = this.ctx;
    const top = belt.y;
    const fwd = belt.dir > 0;

    // recessed frame with metal side rails
    ctx.fillStyle = 'rgba(15,23,42,.55)';
    ctx.fillRect(belt.x - 6, top - 4, belt.w + 12, 26);
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(belt.x, top + 4, belt.w, 20);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(belt.x, top + 2, belt.w, 12);
    ctx.fillStyle = 'rgba(148,163,184,.55)';
    ctx.fillRect(belt.x, top + 2, belt.w, 2);

    // moving tread bars
    ctx.save();
    ctx.beginPath(); ctx.rect(belt.x + 4, top + 2, belt.w - 8, 12); ctx.clip();
    for (let x = belt.x - 26 + ((belt.phase % 26) + 26) % 26; x < belt.right + 26; x += 26) {
      ctx.fillStyle = 'rgba(203,213,225,.8)';
      ctx.fillRect(x, top + 2, 12, 12);
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      ctx.fillRect(x, top + 2, 12, 2);
    }
    ctx.restore();

    // rollers at both ends
    for (const rx of [belt.x + 2, belt.right - 2]) {
      ctx.fillStyle = '#334155';
      ctx.beginPath(); ctx.arc(rx, top + 8, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(rx, top + 8, 3, 0, Math.PI * 2); ctx.fill();
    }

    // direction chevrons marching above the belt
    const blink = 0.6 + 0.35 * Math.sin(t / 140 + belt.x);
    ctx.lineCap = 'round';
    for (let i = 0; i < Math.floor(belt.w / 64); i++) {
      const cx = belt.x + 30 + i * 64 + (((belt.phase % 64) + 64) % 64) * (fwd ? 1 : -1);
      const dir = fwd ? 1 : -1;
      ctx.strokeStyle = 'rgba(15,23,42,.55)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx - 9 * dir, top - 20); ctx.lineTo(cx, top - 12); ctx.lineTo(cx - 9 * dir, top - 4);
      ctx.stroke();
      ctx.strokeStyle = `rgba(250,204,21,${blink.toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 9 * dir, top - 20); ctx.lineTo(cx, top - 12); ctx.lineTo(cx - 9 * dir, top - 4);
      ctx.stroke();
    }

    // end caps
    ctx.fillStyle = '#facc15';
    ctx.fillRect(belt.x, top + 2, 4, 14);
    ctx.fillRect(belt.right - 4, top + 2, 4, 14);
    ctx.fillStyle = 'rgba(250,204,21,.25)';
    ctx.fillRect(belt.x - 2, top, 8, 18);
    ctx.fillRect(belt.right - 6, top, 8, 18);
  }

  /** The overhead crane: gantry, trolley and cables (the pallet itself is solid). */
  drawCraneRig(c, t) {
    const ctx = this.ctx;
    const left = c.leftX - 40;
    const right = c.rightX + c.w + 40;

    // gantry beam
    ctx.fillStyle = 'rgba(15,23,42,.85)';
    ctx.fillRect(left, c.gantryY, right - left, 14);
    ctx.fillStyle = '#475569';
    ctx.fillRect(left, c.gantryY + 2, right - left, 8);
    ctx.strokeStyle = 'rgba(148,163,184,.5)'; ctx.lineWidth = 1;
    for (let x = left + 8; x < right; x += 22) {
      ctx.beginPath(); ctx.moveTo(x, c.gantryY + 2); ctx.lineTo(x + 10, c.gantryY + 10); ctx.stroke();
    }
    // hangers up into the smog
    for (const hx of [left + 30, right - 30]) {
      ctx.fillStyle = 'rgba(15,23,42,.45)';
      ctx.fillRect(hx, 0, 7, c.gantryY);
      ctx.fillStyle = 'rgba(148,163,184,.22)';
      ctx.fillRect(hx + 1, 0, 2, c.gantryY);
    }

    // trolley + two cables down to the pallet
    const trolley = c.x + c.w / 2;
    ctx.fillStyle = '#1e293b'; ctx.fillRect(trolley - 18, c.gantryY + 12, 36, 12);
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(trolley - 18, c.gantryY + 12, 36, 3);
    ctx.strokeStyle = 'rgba(15,23,42,.75)'; ctx.lineWidth = 2;
    for (const cx of [c.x + 12, c.x + c.w - 12]) {
      ctx.beginPath(); ctx.moveTo(trolley, c.gantryY + 24); ctx.lineTo(cx, c.y - 2); ctx.stroke();
    }
  }

  /** The crane's pallet: a hazard-striped plate the train stands on. */
  drawCranePallet(c, t) {
    const ctx = this.ctx;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(c.x, c.y - 2, c.w, 16);
    for (let i = 0; i < c.w / 14 + 1; i++) {
      ctx.fillStyle = i % 2 ? '#f8fafc' : '#dc2626';
      ctx.fillRect(c.x + i * 14, c.y - 2, 14, 8);
    }
    ctx.fillStyle = '#334155';
    ctx.fillRect(c.x, c.y + 6, c.w, 8);
    // corner hooks
    for (const hx of [c.x + 4, c.x + c.w - 8]) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(hx, c.y - 8, 4, 8);
    }
    // a soft glow so it reads as "rideable"
    ctx.fillStyle = `rgba(250,204,21,${(0.10 + 0.06 * Math.sin(t / 220)).toFixed(2)})`;
    ctx.fillRect(c.x - 6, c.y - 8, c.w + 12, 4);
  }

  drawRail(r, t) {
    const y2 = (r.y2 === undefined ? r.y : r.y2);
    const yAt = x => r.yAt(x);

    // supports hanging into the pit
    this.ctx.lineCap = 'round';
    for (let x = r.x + 16; x < r.x + r.w - 6; x += 52) {
      const yy = yAt(x);
      this.ctx.strokeStyle = 'rgba(15,22,33,.55)'; this.ctx.lineWidth = 6;
      this.ctx.beginPath(); this.ctx.moveTo(x, yy + 4); this.ctx.lineTo(x, yy + 46); this.ctx.stroke();
      this.ctx.strokeStyle = 'rgba(148,163,184,.35)'; this.ctx.lineWidth = 2;
      this.ctx.beginPath(); this.ctx.moveTo(x - 1, yy + 4); this.ctx.lineTo(x - 1, yy + 44); this.ctx.stroke();
    }

    // steel bar: shadow, body, bevel, shine
    this.ctx.beginPath(); this.ctx.moveTo(r.x, r.y + 7); this.ctx.lineTo(r.x + r.w, y2 + 7);
    this.ctx.strokeStyle = 'rgba(3,6,12,.45)'; this.ctx.lineWidth = 7; this.ctx.stroke();

    this.ctx.beginPath(); this.ctx.moveTo(r.x, r.y + 3); this.ctx.lineTo(r.x + r.w, y2 + 3);
    this.ctx.strokeStyle = '#4b596b'; this.ctx.lineWidth = 6; this.ctx.stroke();

    this.ctx.beginPath(); this.ctx.moveTo(r.x, r.y); this.ctx.lineTo(r.x + r.w, y2);
    this.ctx.strokeStyle = '#aebccd'; this.ctx.lineWidth = 4; this.ctx.stroke();

    this.ctx.beginPath(); this.ctx.moveTo(r.x, r.y - 1.6); this.ctx.lineTo(r.x + r.w, y2 - 1.6);
    this.ctx.strokeStyle = 'rgba(255,255,255,.92)'; this.ctx.lineWidth = 1.6; this.ctx.stroke();

    // electrified stretches
    if (r.live) {
      const pulse = 0.5 + 0.5 * Math.sin(t / 80 + r.x);
      this.ctx.strokeStyle = `rgba(96,165,250,${(0.35 + 0.5 * pulse).toFixed(2)})`;
      this.ctx.lineWidth = 5;
      this.ctx.beginPath(); this.ctx.moveTo(r.x, r.y); this.ctx.lineTo(r.x + r.w, y2); this.ctx.stroke();
      this.ctx.strokeStyle = `rgba(224,242,254,${(0.5 + 0.4 * pulse).toFixed(2)})`;
      this.ctx.lineWidth = 1.6;
      this.ctx.beginPath();
      for (let x = r.x; x < r.x + r.w; x += 26) {
        const yy = r.yAt(x);
        this.ctx.lineTo(x, yy - 7 - Math.sin((x + t) / 30) * 3);
        this.ctx.lineTo(x + 9, yy - 2);
        this.ctx.lineTo(x + 13, yy - 9 - Math.cos((x + t) / 26) * 3);
      }
      this.ctx.stroke();
    }

    // bolts along the bar
    this.ctx.fillStyle = 'rgba(15,22,33,.6)';
    for (let x = r.x + 10; x < r.x + r.w; x += 34) {
      this.ctx.beginPath(); this.ctx.arc(x, yAt(x) + 3, 1.8, 0, Math.PI * 2); this.ctx.fill();
    }

    // sparks glow where the wheels bite
    if (this.player.grinding && this.player.grindRail === r) {
      const cx = this.player.x + this.player.w / 2, cy = this.player.y + this.player.h;
      const g = this.ctx.createRadialGradient(cx, cy, 2, cx, cy, 58);
      g.addColorStop(0, 'rgba(254,240,138,.6)');
      g.addColorStop(0.45, 'rgba(251,146,60,.22)');
      g.addColorStop(1, 'rgba(251,146,60,0)');
      this.ctx.fillStyle = g; this.ctx.fillRect(cx - 58, cy - 58, 116, 116);
      this.ctx.strokeStyle = `rgba(254,240,138,${(0.45 + 0.4 * Math.sin(t / 55)).toFixed(2)})`;
      this.ctx.lineWidth = 3;
      this.ctx.beginPath(); this.ctx.moveTo(cx - 30, cy); this.ctx.lineTo(cx + 30, cy); this.ctx.stroke();
    }
  }

  // --- collectibles -----------------------------------------------------
  drawStar(sx, sy, t) {
    const bob = Math.sin(t / 320 + sx) * 4;
    const pulse = 1 + Math.sin(t / 260 + sx) * 0.08;
    const x = sx, y = sy + bob, r = 11.5 * pulse;
    const glow = this.ctx.createRadialGradient(x, y, 2, x, y, r * 2.4);
    glow.addColorStop(0, 'rgba(253,224,71,.55)'); glow.addColorStop(1, 'rgba(253,224,71,0)');
    this.ctx.fillStyle = glow; this.ctx.beginPath(); this.ctx.arc(x, y, r * 2.4, 0, Math.PI * 2); this.ctx.fill();
    this.ctx.save(); this.ctx.translate(x, y); this.ctx.rotate(Math.sin(t / 900) * 0.12);
    this.ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.44;
      const a = -Math.PI / 2 + i * Math.PI / 5;
      this.ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    this.ctx.closePath();
    const sg = this.ctx.createLinearGradient(0, -r, 0, r);
    sg.addColorStop(0, '#fef9c3'); sg.addColorStop(1, '#f59e0b');
    this.ctx.fillStyle = sg; this.ctx.fill();
    this.ctx.strokeStyle = 'rgba(180,83,9,.8)'; this.ctx.lineWidth = 1.5; this.ctx.stroke();
    this.ctx.restore();
  }

  drawCoal(cx, cy, t) {
    const bob = Math.sin(t / 420 + cx) * 3;
    const x = cx, y = cy + bob;
    const cg = this.ctx.createRadialGradient(x, y, 2, x, y, 26);
    cg.addColorStop(0, 'rgba(148,163,184,.28)'); cg.addColorStop(1, 'rgba(148,163,184,0)');
    this.ctx.fillStyle = cg; this.ctx.beginPath(); this.ctx.arc(x, y, 26, 0, Math.PI * 2); this.ctx.fill();
    this.ctx.fillStyle = 'rgba(0,0,0,.10)';
    this.ctx.beginPath(); this.ctx.ellipse(x, y + 14, 9, 3, 0, 0, Math.PI * 2); this.ctx.fill();
    this.ctx.beginPath();
    this.ctx.moveTo(x - 12, y + 6); this.ctx.lineTo(x - 8, y - 8); this.ctx.lineTo(x + 1, y - 12);
    this.ctx.lineTo(x + 11, y - 4); this.ctx.lineTo(x + 10, y + 8); this.ctx.lineTo(x - 2, y + 12);
    this.ctx.closePath();
    const g = this.ctx.createLinearGradient(x - 10, y - 10, x + 10, y + 10);
    g.addColorStop(0, '#475569'); g.addColorStop(1, '#0f172a');
    this.ctx.fillStyle = g; this.ctx.fill();
    this.ctx.strokeStyle = 'rgba(148,163,184,.7)'; this.ctx.lineWidth = 1.2; this.ctx.stroke();
    this.ctx.fillStyle = 'rgba(255,255,255,.65)';
    this.ctx.beginPath(); this.ctx.moveTo(x - 4, y - 5); this.ctx.lineTo(x + 1, y - 8); this.ctx.lineTo(x + 2, y - 3); this.ctx.closePath(); this.ctx.fill();
    // sparkle
    const sp = (Math.sin(t / 300 + cx) + 1) / 2;
    this.ctx.fillStyle = `rgba(255,255,255,${(0.25 + sp * 0.55).toFixed(2)})`;
    this.ctx.beginPath(); this.ctx.arc(x + 9, y - 8, 2, 0, Math.PI * 2); this.ctx.fill();
  }

  // --- enemies ----------------------------------------------------------
  drawCar(car, t) {
    const { x, y, w, h, type, dir } = car;
    const ty = this.game.battle.enemyTypes[type];
    const isTruck = type === 'truck';

    this.ctx.fillStyle = 'rgba(0,0,0,.28)';
    this.ctx.beginPath(); this.ctx.ellipse(x + w / 2, y + h + 2, w * 0.52, 5.5, 0, 0, Math.PI * 2); this.ctx.fill();

    // visual is a touch larger than the hitbox
    this.ctx.save();
    const cx = x + w / 2, cy = y + h / 2, k = 1.24;
    this.ctx.translate(cx, cy); this.ctx.scale(k, k); this.ctx.translate(-cx, -cy);

    const bodyTop = y + h * (isTruck ? 0.18 : 0.32);
    const bodyH = y + h - bodyTop - 7;
    const bodyGrad = this.ctx.createLinearGradient(0, bodyTop, 0, bodyTop + bodyH);
    bodyGrad.addColorStop(0, ty.color); bodyGrad.addColorStop(1, 'rgba(0,0,0,.45)');
    this.rr(x - 1, bodyTop - 1, w + 2, bodyH + 2, 7); this.ctx.fillStyle = 'rgba(9,12,20,.55)'; this.ctx.fill();
    this.fillRR(x, bodyTop, w, bodyH, 6, ty.color);
    this.ctx.fillStyle = bodyGrad; this.rr(x, bodyTop, w, bodyH, 6); this.ctx.fill();
    this.ctx.fillStyle = 'rgba(255,255,255,.22)'; this.ctx.fillRect(x + 3, bodyTop + 1, w - 6, 2);

    if (isTruck) {
      // cab + trailer
      this.fillRR(x + w * 0.62, y + h * 0.2, w * 0.36, h * 0.52, 4, '#e2e8f0');
      this.ctx.fillStyle = 'rgba(30,41,59,.85)'; this.ctx.fillRect(x + w * 0.7, y + h * 0.28, w * 0.2, h * 0.2);
      this.ctx.fillStyle = ty.color; this.ctx.fillRect(x + 2, bodyTop + 2, w * 0.6, bodyH - 4);
    } else {
      // cabin with windows
      const cw = w * 0.52, cx0 = x + (w - cw) / 2;
      this.fillRR(cx0, y + h * 0.06, cw, h * 0.4, 5, ty.color);
      this.ctx.fillStyle = 'rgba(186,230,253,.92)';
      this.ctx.fillRect(cx0 + 5, y + h * 0.12, cw / 2 - 7, h * 0.24);
      this.ctx.fillRect(cx0 + cw / 2 + 1, y + h * 0.12, cw / 2 - 6, h * 0.24);
    }

    // headlight + beam
    const hx = dir > 0 ? x + w - 3 : x + 3;
    this.ctx.fillStyle = '#fde68a';
    this.ctx.beginPath(); this.ctx.arc(hx, bodyTop + bodyH * 0.45, 3, 0, Math.PI * 2); this.ctx.fill();
    if (dir) {
      const beam = this.ctx.createLinearGradient(hx, 0, hx + dir * 46, 0);
      beam.addColorStop(0, 'rgba(253,230,138,.28)'); beam.addColorStop(1, 'rgba(253,230,138,0)');
      this.ctx.fillStyle = beam;
      this.ctx.beginPath();
      this.ctx.moveTo(hx, bodyTop + bodyH * 0.45 - 5); this.ctx.lineTo(hx + dir * 46, bodyTop + bodyH * 0.45 - 14);
      this.ctx.lineTo(hx + dir * 46, bodyTop + bodyH * 0.45 + 14); this.ctx.lineTo(hx, bodyTop + bodyH * 0.45 + 5);
      this.ctx.closePath(); this.ctx.fill();
    }

    // wheels
    this.ctx.fillStyle = '#111827';
    const wr = Math.min(8, h * 0.22);
    for (const wx of [x + w * 0.24, x + w * 0.78]) {
      this.ctx.beginPath(); this.ctx.arc(wx, y + h - wr * 0.6, wr, 0, Math.PI * 2); this.ctx.fill();
      this.ctx.fillStyle = '#4b5563';
      this.ctx.beginPath(); this.ctx.arc(wx, y + h - wr * 0.6, wr * 0.42, 0, Math.PI * 2); this.ctx.fill();
      this.ctx.fillStyle = '#111827';
    }

    // stomp damage bar
    const fullHp = this.game.battle.enemyTypes[type].hp;
    if (car.hp !== undefined && car.hp < fullHp) {
      const pct = TG.Helpers.clamp(car.hp / fullHp, 0, 1);
      this.fillRR(x - 4, y - 30, w + 8, 6, 3, 'rgba(3,6,12,.6)');
      this.fillRR(x - 4, y - 30, (w + 8) * pct, 6, 3, pct > 0.5 ? '#4ade80' : pct > 0.25 ? '#fbbf24' : '#ef4444');
    }
    if (car.stun > 0) {
      this.ctx.fillStyle = '#fde68a'; this.ctx.font = 'bold 14px system-ui, sans-serif'; this.ctx.textAlign = 'center';
      this.ctx.fillText('⭐', x + w / 2 + Math.sin(t / 120) * 8, y - 38);
    }

    // "danger" marker so the enemy reads at a glance
    const py = y - 20 + Math.sin(t / 260 + x) * 3;
    this.ctx.fillStyle = 'rgba(239,68,68,.92)';
    this.ctx.beginPath();
    this.ctx.moveTo(x + w / 2, py - 7); this.ctx.lineTo(x + w / 2 + 7, py + 5); this.ctx.lineTo(x + w / 2 - 7, py + 5);
    this.ctx.closePath(); this.ctx.fill();
    this.ctx.fillStyle = '#fff'; this.ctx.font = 'bold 9px system-ui, sans-serif'; this.ctx.textAlign = 'center';
    this.ctx.fillText('!', x + w / 2, py + 3);
    this.ctx.restore();
  }

  // --- goal & boss ------------------------------------------------------
  drawGoal(g, t) {
    if (g.boss) return this.drawFactory(g, t);
    const baseY = g.y + g.h;
    const cx = g.x + 34;

    // post and footing
    this.ctx.fillStyle = '#3f4a5a'; this.ctx.fillRect(cx - 4, g.y - 6, 8, g.h + 6);
    this.ctx.fillStyle = '#2b3542'; this.ctx.fillRect(cx - 16, baseY - 7, 32, 7);

    // lamp housing
    this.ctx.fillStyle = '#0d131d';
    this.fillRR(cx - 17, g.y - 34, 34, 36, 7, '#0d131d');
    this.ctx.strokeStyle = 'rgba(148,163,184,.55)'; this.ctx.lineWidth = 2;
    this.rr(cx - 17, g.y - 34, 34, 36, 7); this.ctx.stroke();

    const pulse = 0.6 + 0.4 * Math.sin(t / 300);
    const glow = this.ctx.createRadialGradient(cx, g.y - 16, 1, cx, g.y - 16, 60);
    glow.addColorStop(0, `rgba(74,222,128,${(0.75 * pulse).toFixed(2)})`);
    glow.addColorStop(0.45, 'rgba(74,222,128,.22)');
    glow.addColorStop(1, 'rgba(74,222,128,0)');
    this.ctx.fillStyle = glow; this.ctx.fillRect(cx - 60, g.y - 76, 120, 120);
    this.ctx.fillStyle = '#4ade80'; this.ctx.beginPath(); this.ctx.arc(cx, g.y - 16, 8, 0, Math.PI * 2); this.ctx.fill();
    this.ctx.fillStyle = '#dcfce7'; this.ctx.beginPath(); this.ctx.arc(cx - 2, g.y - 18, 3, 0, Math.PI * 2); this.ctx.fill();

    // checkered flag
    this.ctx.fillStyle = '#f8fafc'; this.ctx.fillRect(cx + 18, g.y - 30, 34, 22);
    this.ctx.fillStyle = '#0f172a';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      if ((i + j) % 2 === 0) this.ctx.fillRect(cx + 18 + i * 8.5, g.y - 30 + j * 7.3, 8.5, 7.3);
    }
    this.ctx.fillRect(cx + 18, g.y - 34, 2, 30);

    // finish chevrons
    this.ctx.fillStyle = `rgba(74,222,128,${(0.35 + 0.35 * Math.sin(t / 260)).toFixed(2)})`;
    for (let i = 0; i < 3; i++) {
      const ax = cx - 26 + i * 9;
      this.ctx.beginPath();
      this.ctx.moveTo(ax, g.y - 58); this.ctx.lineTo(ax + 7, g.y - 51); this.ctx.lineTo(ax, g.y - 44);
      this.ctx.closePath(); this.ctx.fill();
    }
    this.fillRR(cx - 27, baseY + 6, 54, 18, 5, 'rgba(8,13,22,.85)');
    this.ctx.fillStyle = '#4ade80';
    this.ctx.font = 'bold 11px system-ui, sans-serif'; this.ctx.textAlign = 'center';
    this.ctx.fillText('GOAL', cx, baseY + 19);
  }

  drawFactory(g, t) {
    const { x, y, w, h } = g;
    const u = w / 170; // proportional unit

    // ambient red glow
    const amb = this.ctx.createRadialGradient(x + w / 2, y + h * 0.7, 10, x + w / 2, y + h * 0.7, w * 1.15);
    amb.addColorStop(0, 'rgba(239,68,68,.30)'); amb.addColorStop(1, 'rgba(239,68,68,0)');
    this.ctx.fillStyle = amb; this.ctx.fillRect(x - w, y - h, w * 3, h * 3);

    // main hall
    const body = this.ctx.createLinearGradient(0, y, 0, y + h);
    body.addColorStop(0, '#4a2a2c'); body.addColorStop(0.6, '#2a1a1e'); body.addColorStop(1, '#150f13');
    this.ctx.fillStyle = body; this.ctx.fillRect(x, y, w, h);

    // brick courses
    this.ctx.strokeStyle = 'rgba(0,0,0,.28)'; this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    for (let by = y + 10 * u; by < y + h; by += 11 * u) { this.ctx.moveTo(x, by); this.ctx.lineTo(x + w, by); }
    for (let bx = x + 18 * u; bx < x + w; bx += 22 * u) { this.ctx.moveTo(bx, y + 6 * u); this.ctx.lineTo(bx, y + h - 8 * u); }
    this.ctx.stroke();

    // roof
    this.ctx.fillStyle = '#0f0d12';
    this.ctx.beginPath();
    this.ctx.moveTo(x - 10 * u, y + 2); this.ctx.lineTo(x + w / 2, y - 30 * u); this.ctx.lineTo(x + w + 10 * u, y + 2);
    this.ctx.closePath(); this.ctx.fill();

    // chimneys + smoke
    for (const cx0 of [x + 16 * u, x + w - 42 * u]) {
      const cw = 22 * u;
      this.ctx.fillStyle = '#2b2126'; this.ctx.fillRect(cx0, y - 54 * u, cw, 54 * u);
      this.ctx.fillStyle = '#54404a'; this.ctx.fillRect(cx0 - 2 * u, y - 58 * u, cw + 4 * u, 6 * u);
      for (let i = 0; i < 5; i++) {
        const st = (t / 1600 + i * 0.2 + cx0 * 0.001) % 1;
        this.ctx.fillStyle = `rgba(120,130,150,${(0.30 * (1 - st)).toFixed(3)})`;
        this.ctx.beginPath();
        this.ctx.arc(cx0 + cw / 2 + Math.sin(st * 6 + i) * 10 * u, y - 62 * u - st * 96 * u, (8 + st * 20) * u, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }

    // glowing windows
    const wc = 4, wr = 3;
    for (let j = 0; j < wr; j++) {
      for (let i = 0; i < wc; i++) {
        const wx = x + (14 + i * 38) * u, wy = y + (20 + j * 26) * u;
        if (wy > y + h - 34 * u) continue;
        const on = this.hash(wx * 0.3 + wy * 0.7) > 0.3;
        if (on) {
          const g2 = this.ctx.createRadialGradient(wx + 9 * u, wy + 6 * u, 1, wx + 9 * u, wy + 6 * u, 16 * u);
          g2.addColorStop(0, 'rgba(251,146,60,.75)'); g2.addColorStop(1, 'rgba(251,146,60,0)');
          this.ctx.fillStyle = g2; this.ctx.fillRect(wx - 8 * u, wy - 8 * u, 34 * u, 28 * u);
        }
        this.ctx.fillStyle = on ? 'rgba(253,186,116,.92)' : 'rgba(24,16,20,.9)';
        this.ctx.fillRect(wx, wy, 18 * u, 12 * u);
      }
    }

    // main door with pulsing warning glow
    const gw = w * 0.44, gh = h * 0.40, gx = x + (w - gw) / 2, gy = y + h - gh;
    const pulse = 0.45 + 0.25 * Math.sin(t / 320);
    const doorGlow = this.ctx.createRadialGradient(gx + gw / 2, gy + gh * 0.55, 4, gx + gw / 2, gy + gh * 0.55, gw * 1.1);
    doorGlow.addColorStop(0, `rgba(239,68,68,${pulse.toFixed(2)})`); doorGlow.addColorStop(1, 'rgba(239,68,68,0)');
    this.ctx.fillStyle = doorGlow; this.ctx.fillRect(gx - gw, gy - gh, gw * 3, gh * 2.6);
    this.fillRR(gx, gy, gw, gh, 8, '#08070a');
    this.ctx.strokeStyle = 'rgba(248,113,113,.85)'; this.ctx.lineWidth = 2.5;
    this.rr(gx, gy, gw, gh, 8); this.ctx.stroke();
    // door "mouth" teeth
    this.ctx.fillStyle = 'rgba(239,68,68,.8)';
    for (let i = 0; i < 5; i++) this.ctx.fillRect(gx + 6 + i * (gw - 12) / 5, gy + 4, (gw - 12) / 10, 6);

    // sign board
    this.ctx.fillStyle = 'rgba(15,10,12,.9)';
    this.fillRR(x + 10 * u, y + 8 * u, w - 20 * u, 17 * u, 3, 'rgba(15,10,12,.9)');
    this.ctx.fillStyle = '#facc15';
    this.ctx.font = `bold ${Math.round(11 * u)}px system-ui, sans-serif`; this.ctx.textAlign = 'center';
    this.ctx.fillText('CAR FACTORY', x + w / 2, y + 20 * u);

    // hazard stripes at the base
    for (let i = 0; i < w; i += 14 * u) {
      this.ctx.fillStyle = (Math.floor(i / (14 * u)) % 2 === 0) ? 'rgba(250,204,21,.8)' : 'rgba(10,10,10,.85)';
      this.ctx.fillRect(x + i, y + h - 7 * u, 7 * u, 7 * u);
    }

    // boss tag
    this.ctx.fillStyle = '#ef4444';
    this.fillRR(x + w / 2 - 26 * u, y - 48 * u, 52 * u, 15 * u, 4, '#ef4444');
    this.ctx.fillStyle = '#fff'; this.ctx.font = `bold ${Math.round(9 * u)}px system-ui, sans-serif`;
    this.ctx.fillText('BOSS', x + w / 2, y - 37 * u);
  }

  drawHazard(hz, t) {
    const { x, y, w, h } = hz;
    const cx = x + w / 2;
    const closest = TG.Helpers.clamp(1 - (hz.max - y) / Math.max(1, hz.max - hz.min), 0, 1);

    // shadow on the deck: tightens as the piston drops
    this.ctx.fillStyle = `rgba(0,0,0,${(0.16 + 0.3 * closest).toFixed(2)})`;
    this.ctx.beginPath();
    this.ctx.ellipse(cx, hz.max + h + 8, w * (0.9 - 0.35 * closest), 7, 0, 0, Math.PI * 2);
    this.ctx.fill();
    // warning band on the floor
    this.ctx.fillStyle = `rgba(248,113,113,${(0.10 + 0.22 * closest).toFixed(2)})`;
    this.ctx.fillRect(x - 8, hz.max + h + 2, w + 16, 5);

    // guide rail hanging from the sky
    this.ctx.strokeStyle = 'rgba(15,23,42,.85)'; this.ctx.lineWidth = 9;
    this.ctx.beginPath(); this.ctx.moveTo(cx, 0); this.ctx.lineTo(cx, y + 10); this.ctx.stroke();
    this.ctx.strokeStyle = 'rgba(148,163,184,.55)'; this.ctx.lineWidth = 3;
    this.ctx.beginPath(); this.ctx.moveTo(cx, 0); this.ctx.lineTo(cx, y + 10); this.ctx.stroke();
    for (let by = 40; by < y - 10; by += 54) {
      this.ctx.strokeStyle = 'rgba(148,163,184,.35)'; this.ctx.lineWidth = 2;
      this.ctx.beginPath(); this.ctx.moveTo(cx - 8, by); this.ctx.lineTo(cx + 8, by); this.ctx.stroke();
    }
    // piston collar
    this.ctx.fillStyle = '#1e293b';
    this.ctx.fillRect(cx - 14, y - 12, 28, 14);

    this.ctx.fillStyle = 'rgba(0,0,0,.4)';
    this.ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    const g = this.ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#475569'); g.addColorStop(0.45, '#cbd5e1'); g.addColorStop(1, '#334155');
    this.ctx.fillStyle = g; this.ctx.fillRect(x, y, w, h);
    // warning stripes
    this.ctx.save();
    this.ctx.beginPath(); this.ctx.rect(x, y, w, h); this.ctx.clip();
    this.ctx.strokeStyle = 'rgba(250,204,21,.72)'; this.ctx.lineWidth = 9;
    for (let i = -h; i < w + h; i += 28) {
      this.ctx.beginPath(); this.ctx.moveTo(x + i, y); this.ctx.lineTo(x + i + h, y + h); this.ctx.stroke();
    }
    this.ctx.restore();

    // steel teeth
    const tooth = 10;
    for (let i = 0; i < w; i += tooth) {
      this.ctx.fillStyle = '#94a3b8';
      this.ctx.beginPath();
      this.ctx.moveTo(x + i, y + h); this.ctx.lineTo(x + i + tooth / 2, y + h + 11); this.ctx.lineTo(x + i + tooth, y + h);
      this.ctx.closePath(); this.ctx.fill();
      this.ctx.fillStyle = 'rgba(15,23,42,.45)';
      this.ctx.beginPath();
      this.ctx.moveTo(x + i + tooth / 2, y + h); this.ctx.lineTo(x + i + tooth / 2, y + h + 11); this.ctx.lineTo(x + i + tooth, y + h);
      this.ctx.closePath(); this.ctx.fill();
    }
    this.ctx.strokeStyle = 'rgba(226,232,240,.55)'; this.ctx.lineWidth = 2;
    this.ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }

  // --- the train --------------------------------------------------------
  drawTrain(x, y, facing, t) {
    const px = x + this.player.w / 2, py = y + this.player.h / 2;
    this.ctx.save();
    this.ctx.translate(px, py);

    // ground shadow
    this.ctx.save();
    this.ctx.scale(1, 1);
    this.ctx.fillStyle = 'rgba(0,0,0,.3)';
    this.ctx.beginPath(); this.ctx.ellipse(0, this.player.h / 2 + 2, this.player.w * 0.62, 6, 0, 0, Math.PI * 2); this.ctx.fill();
    this.ctx.restore();

    if (this.player.trickAnim > 0) this.ctx.rotate((22 - this.player.trickAnim) / 22 * Math.PI * 2);
    else if (this.player.grinding) this.ctx.rotate(this.player.grindDir * 0.04 * Math.sign(facing || 1));

    // squash / stretch
    const sy = 1 + TG.Helpers.clamp(this.player.vy / 60, -0.12, 0.12);
    const sx = 1 + TG.Helpers.clamp(-this.player.vy / 90, -0.08, 0.08);
    this.ctx.scale(facing * sx, sy);
    if (this.player.invuln > 0 && Math.floor(t / 90) % 2 === 0) this.ctx.globalAlpha = 0.55;

    const wag = this.player.wagons;
    const bob = this.player.onGround ? Math.sin(t / 160) * 0.8 : 0;
    this.ctx.translate(0, bob);

    // speed streak when boosted
    if (this.player.trickTimer > 0 || this.player.grinding) {
      this.ctx.fillStyle = this.player.grinding ? 'rgba(254,240,138,.45)' : 'rgba(250,204,21,.35)';
      for (let i = 0; i < 4; i++) this.ctx.fillRect(-70 - i * 18, -10 + i * 8, 26, 3);
    }

    // wagons
    for (let i = 1; i < wag; i++) {
      const wx = -this.player.w / 2 - i * 34;
      this.fillRR(wx, -10, 30, 24, 3, '#8a5a2b');
      this.ctx.fillStyle = '#a9713a'; this.ctx.fillRect(wx + 2, -10, 26, 7);
      this.ctx.fillStyle = 'rgba(0,0,0,.3)'; this.ctx.fillRect(wx + 4, -2, 22, 9);
      this.ctx.fillStyle = '#6b4423'; this.ctx.fillRect(wx + 12, -8, 6, 20);
      // wheels
      this.ctx.fillStyle = '#1f2937';
      this.ctx.beginPath(); this.ctx.arc(wx + 8, 15, 5, 0, Math.PI * 2); this.ctx.fill();
      this.ctx.beginPath(); this.ctx.arc(wx + 22, 15, 5, 0, Math.PI * 2); this.ctx.fill();
      this.ctx.fillStyle = '#64748b';
      this.ctx.beginPath(); this.ctx.arc(wx + 8, 15, 1.8, 0, Math.PI * 2); this.ctx.fill();
      this.ctx.beginPath(); this.ctx.arc(wx + 22, 15, 1.8, 0, Math.PI * 2); this.ctx.fill();
      // coupling
      this.ctx.fillStyle = '#374151'; this.ctx.fillRect(wx + 29, 2, 6, 3);
    }

    // headlight cone
    const cone = this.ctx.createLinearGradient(26, 0, 118, 0);
    cone.addColorStop(0, 'rgba(253,230,138,.20)'); cone.addColorStop(1, 'rgba(253,230,138,0)');
    this.ctx.fillStyle = cone;
    this.ctx.beginPath();
    this.ctx.moveTo(26, -6); this.ctx.lineTo(120, -30); this.ctx.lineTo(120, 26); this.ctx.lineTo(26, 8);
    this.ctx.closePath(); this.ctx.fill();

    // locomotive body
    const bodyGrad = this.ctx.createLinearGradient(0, -18, 0, 16);
    bodyGrad.addColorStop(0, '#ef4444'); bodyGrad.addColorStop(0.6, '#b91c1c'); bodyGrad.addColorStop(1, '#7f1d1d');
    this.fillRR(-this.player.w / 2 + 4, -16, 54, 32, 7, '#7f1d1d');
    this.ctx.fillStyle = '#b91c1c'; this.ctx.fillRect(-this.player.w / 2 + 4, -16, 54, 32);
    this.ctx.fillStyle = bodyGrad; this.fillRR(-this.player.w / 2 + 4, -16, 54, 32, 7, '#b91c1c');
    this.rr(-this.player.w / 2 + 4, -16, 54, 32, 7); this.ctx.fillStyle = bodyGrad; this.ctx.fill();

    // boiler bands
    this.ctx.fillStyle = 'rgba(0,0,0,.22)';
    for (let i = 0; i < 3; i++) this.ctx.fillRect(-this.player.w / 2 + 12 + i * 14, -16, 4, 32);
    // cab roof
    this.fillRR(-this.player.w / 2 - 2, -22, 26, 9, 3, '#1f2937');
    // cab window
    this.fillRR(-this.player.w / 2 + 2, -15, 15, 12, 3, '#7dd3fc');
    this.ctx.fillStyle = 'rgba(255,255,255,.5)'; this.ctx.fillRect(-this.player.w / 2 + 3, -14, 5, 10);

    // chimney + smoke
    this.ctx.fillStyle = '#111827'; this.fillRR(4, -28, 13, 14, 2, '#111827');
    this.ctx.fillStyle = '#374151'; this.ctx.fillRect(2, -30, 17, 4);

    // cowcatcher
    this.ctx.fillStyle = '#facc15';
    this.ctx.beginPath();
    this.ctx.moveTo(24, 6); this.ctx.lineTo(36, 16); this.ctx.lineTo(24, 16);
    this.ctx.closePath(); this.ctx.fill();

    // wheels with spokes and coupling rod
    for (const [wx, wr] of [[-20, 8], [4, 8]]) {
      this.ctx.fillStyle = '#111827'; this.ctx.beginPath(); this.ctx.arc(wx, 17, wr, 0, Math.PI * 2); this.ctx.fill();
      this.ctx.strokeStyle = '#64748b'; this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = t / 90 + i * 2.09;
        this.ctx.moveTo(wx, 17); this.ctx.lineTo(wx + Math.cos(a) * wr * 0.8, 17 + Math.sin(a) * wr * 0.8);
      }
      this.ctx.stroke();
      this.ctx.fillStyle = '#94a3b8'; this.ctx.beginPath(); this.ctx.arc(wx, 17, 2, 0, Math.PI * 2); this.ctx.fill();
    }
    this.ctx.fillStyle = '#475569'; this.ctx.fillRect(-22, 14, 28, 3);

    // headlight lamp on the front plate
    const lx = 27, ly = -9;
    this.ctx.fillStyle = '#3f3f46'; this.ctx.fillRect(lx - 4, ly - 5, 9, 11);
    this.ctx.fillStyle = '#fef08a'; this.ctx.beginPath(); this.ctx.arc(lx, ly, 3.6, 0, Math.PI * 2); this.ctx.fill();
    const hl = this.ctx.createRadialGradient(lx, ly, 1, lx, ly, 18);
    hl.addColorStop(0, 'rgba(254,240,138,.55)'); hl.addColorStop(1, 'rgba(254,240,138,0)');
    this.ctx.fillStyle = hl; this.ctx.beginPath(); this.ctx.arc(lx, ly, 18, 0, Math.PI * 2); this.ctx.fill();

    // angry face
    this.ctx.fillStyle = '#fff';
    this.ctx.beginPath(); this.ctx.ellipse(9, -2, 4.6, 4.2, 0, 0, Math.PI * 2); this.ctx.fill();
    this.ctx.beginPath(); this.ctx.ellipse(19.5, -2, 4.6, 4.2, 0, 0, Math.PI * 2); this.ctx.fill();
    this.ctx.fillStyle = '#111827';
    this.ctx.beginPath(); this.ctx.arc(10.4, -1.4, 2.1, 0, Math.PI * 2); this.ctx.fill();
    this.ctx.beginPath(); this.ctx.arc(20.9, -1.4, 2.1, 0, Math.PI * 2); this.ctx.fill();
    this.ctx.strokeStyle = '#111827'; this.ctx.lineWidth = 2.6; this.ctx.lineCap = 'round';
    this.ctx.beginPath(); this.ctx.moveTo(4, -9); this.ctx.lineTo(13, -6.5); this.ctx.stroke();
    this.ctx.beginPath(); this.ctx.moveTo(25, -9); this.ctx.lineTo(16, -6.5); this.ctx.stroke();
    // gritted teeth
    this.ctx.fillStyle = '#fff';
    this.ctx.beginPath(); this.ctx.moveTo(10, 6); this.ctx.lineTo(20, 6); this.ctx.lineTo(18.5, 10); this.ctx.lineTo(11.5, 10); this.ctx.closePath(); this.ctx.fill();
    this.ctx.strokeStyle = 'rgba(17,24,39,.85)'; this.ctx.lineWidth = 1;
    this.ctx.beginPath(); this.ctx.moveTo(13, 6); this.ctx.lineTo(13.4, 10); this.ctx.moveTo(16.6, 6); this.ctx.lineTo(17, 10); this.ctx.stroke();

    this.ctx.restore();
  }

  // --- overlay ----------------------------------------------------------
  /** The translucent BEST train racing your ghost. */
  drawGhost() {
    const ghost = this.ghost;
    if (!ghost || !ghost.s) return;
    const frame = Math.floor(this.level.clock / 8) * 2;
    if (frame + 1 >= ghost.s.length) return;
    const gx = ghost.s[frame], gy = ghost.s[frame + 1];
    const w = this.player.w, h = this.player.h;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    const r = 7;
    ctx.moveTo(gx + r, gy);
    ctx.lineTo(gx + w - r, gy); ctx.quadraticCurveTo(gx + w, gy, gx + w, gy + r);
    ctx.lineTo(gx + w, gy + h - r); ctx.quadraticCurveTo(gx + w, gy + h, gx + w - r, gy + h);
    ctx.lineTo(gx + r, gy + h); ctx.quadraticCurveTo(gx, gy + h, gx, gy + h - r);
    ctx.lineTo(gx, gy + r); ctx.quadraticCurveTo(gx, gy, gx + r, gy);
    ctx.fill();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#0e7490';
    ctx.beginPath(); ctx.arc(gx + 9, gy + h, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(gx + w - 9, gy + h, 6, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = '#a5f3fc';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BEST ' + TG.Helpers.formatTime(ghost.t), gx + w / 2, gy - 7);
    ctx.restore();
  }

  drawOverlay(th, t) {
    // atmosphere fog
    const fg = this.ctx.createLinearGradient(0, this.height - 150, 0, this.height);
    fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, th.fog);
    this.ctx.fillStyle = fg; this.ctx.fillRect(0, this.height - 150, this.width, 150);

    // vignette
    const vg = this.ctx.createRadialGradient(this.width / 2, this.height / 2, this.height * 0.32, this.width / 2, this.height / 2, this.height * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,6,23,.55)');
    this.ctx.fillStyle = vg; this.ctx.fillRect(0, 0, this.width, this.height);

    // level banner
    const label = this.level ? `${this.game.level.index + 1} · ${this.level.name}` : '';
    this.ctx.font = 'bold 13px system-ui, sans-serif'; this.ctx.textAlign = 'left';
    const bw = this.ctx.measureText(label).width + 44;
    this.fillRR(14, 14, bw, 30, 10, 'rgba(15,23,42,.72)');
    this.ctx.fillStyle = th.accent; this.ctx.fillRect(14, 14, 4, 30);
    this.ctx.fillStyle = '#f8fafc'; this.ctx.fillText(label, 30, 34);

    // momentum meter
    if (this.player.momentum > 0.6) {
      const mult = this.player.momentumMultiplier;
      const bw2 = 150, bh = 8, bx = 18, by = 64;
      this.fillRR(bx, by, bw2, bh, 4, 'rgba(15,23,42,.7)');
      const col = mult >= 4 ? '#f472b6' : mult >= 3 ? '#fb923c' : mult >= 2 ? '#fbbf24' : '#38bdf8';
      this.fillRR(bx, by, Math.max(4, bw2 * (this.player.momentum / 100)), bh, 4, col);
      if (mult > 1) {
        this.ctx.fillStyle = col; this.ctx.font = 'bold 13px system-ui, sans-serif'; this.ctx.textAlign = 'left';
        this.ctx.fillText(`×${mult}`, bx + bw2 + 8, by + 9);
      }
    }

    if (this.level) {
      // progress toward the goal
      const pct = TG.Helpers.clamp(this.player.x / this.level.goal.x, 0, 1);
      const barW = 180;
      this.fillRR(18, 50, barW, 6, 3, 'rgba(15,23,42,.55)');
      this.fillRR(18, 50, Math.max(6, barW * pct), 6, 3, th.accent);
      this.ctx.fillStyle = 'rgba(248,250,252,.85)';
      this.ctx.beginPath(); this.ctx.arc(18 + barW * pct, 53, 4, 0, Math.PI * 2); this.ctx.fill();
    }
  }

  draw() {
    const th = (this.level && this.level.theme) || this.themes[0];
    const t = performance.now();

    this.ctx.save();
    if (this.game.shake > 0) {
      this.ctx.translate(TG.Helpers.rand(-this.game.shake, this.game.shake), TG.Helpers.rand(-this.game.shake, this.game.shake));
      this.game.shake *= 0.85; if (this.game.shake < 0.5) this.game.shake = 0;
    }

    this.drawSky(th, t);
    this.drawBackdrop(th);

    // chasm: the world drops away below the track line
    const chasm = this.ctx.createLinearGradient(0, 462, 0, this.height);
    chasm.addColorStop(0, 'rgba(6,8,14,.55)');
    chasm.addColorStop(0.3, 'rgba(3,4,8,.92)');
    chasm.addColorStop(1, '#000');
    this.ctx.fillStyle = chasm; this.ctx.fillRect(0, 462, this.width, this.height - 462);
    // distant trestle legs fading into the dark
    this.ctx.fillStyle = 'rgba(255,255,255,.03)';
    for (let i = 0; i < 8; i++) {
      const px = ((i * 190 - this.camera.x * 0.5) % (this.width + 400) + this.width + 400) % (this.width + 400) - 200;
      this.ctx.fillRect(px, 474, 30, this.height - 474);
    }

    this.ctx.save();
    this.ctx.translate(-Math.round(this.camera.x), 0);

    for (const c of (this.level.cranes || [])) this.drawCraneRig(c, t);
    for (const p of this.level.platforms) { if (p.kind !== 'crane') this.drawPlatform(p, th, t); }
    for (const r of this.level.rails) this.drawRail(r, t);
    for (const rp of (this.level.ramps || [])) this.drawRamp(rp, t);
    for (const belt of (this.level.conveyors || [])) this.drawConveyor(belt, t);
    for (const c of (this.level.cranes || [])) this.drawCranePallet(c, t);
    this.drawGoal(this.level.goal, t);
    for (const s of this.level.stars) if (!s.taken) this.drawStar(s.x, s.y, t);
    for (const c of this.level.coals) if (!c.taken) this.drawCoal(c.x, c.y, t);
    for (const hz of (this.level.hazards || [])) this.drawHazard(hz, t);
    for (const gate of (this.level.gates || [])) this.drawGate(gate, t);
    for (const car of this.level.cars) if (!car.defeated) this.drawCar(car, t);

    this.drawGhost();
    this.drawTrain(this.player.x, this.player.y, this.player.facing, t);

    for (const p of this.particles) {
      this.ctx.globalAlpha = p.life / p.max;
      if (p.type === 'spark') {
        this.ctx.strokeStyle = p.color; this.ctx.lineWidth = 2.4; this.ctx.lineCap = 'round';
        this.ctx.beginPath();
        this.ctx.moveTo(p.x, p.y);
        this.ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
        this.ctx.stroke();
        this.ctx.fillStyle = '#ffffff';
        this.ctx.beginPath(); this.ctx.arc(p.x, p.y, 1.1, 0, Math.PI * 2); this.ctx.fill();
      } else {
        this.ctx.fillStyle = p.color;
        this.ctx.beginPath(); this.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); this.ctx.fill();
      }
    }
    this.ctx.globalAlpha = 1;

    this.ctx.restore();
    this.drawOverlay(th, t);
    this.ctx.restore();
  }
  }

  TG.RenderController = RenderController;
})(window.TG = window.TG || {});
