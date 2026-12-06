const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs');
const path = require('path');

const REPO = require('path').resolve(__dirname, '..');

function ctxStub() {
  const grad = { addColorStop() {} };
  return new Proxy({}, {
    get(t, k) {
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => grad;
      if (k === 'measureText') return () => ({ width: 10 });
      if (k === 'canvas') return t.canvas;
      if (k in t) return t[k];
      return () => {};
    },
    set(t, k, v) { t[k] = v; return true; },
  });
}

/** Boots index.html in jsdom with a disk-backed fetch for data/*.json. */
async function bootPage(options = {}) {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => errors.push(e.message));
  vc.on('error', (...a) => errors.push(a.join(' ')));

  const dom = new JSDOM(fs.readFileSync(path.join(REPO, 'index.html'), 'utf8'), {
    runScripts: 'dangerously',
    resources: 'usable',
    pretendToBeVisual: true,
    url: 'file://' + REPO + '/index.html',
    virtualConsole: vc,
    beforeParse(win) {
      win.HTMLCanvasElement.prototype.getContext = function () {
        if (options.realCanvas) return options.realCanvas.getContext('2d');
        const c = ctxStub(); c.canvas = this; return c;
      };
      win.addEventListener('error', e => errors.push((e.error && e.error.stack) || e.message));
      win.fetch = async (url) => {
        const rel = String(url).replace(/^.*?data\//, 'data/');
        const file = path.join(REPO, rel);
        const text = fs.readFileSync(file, 'utf8');
        return { ok: true, json: async () => JSON.parse(text), text: async () => text };
      };
      const store = new Map();
      Object.defineProperty(win, 'localStorage', {
        configurable: true,
        value: {
          getItem: k => (store.has(String(k)) ? store.get(String(k)) : null),
          setItem: (k, v) => { store.set(String(k), String(v)); },
          removeItem: k => { store.delete(String(k)); },
          clear: () => store.clear(),
          key: i => Array.from(store.keys())[i] ?? null,
          get length() { return store.size; },
        },
      });
      win.requestAnimationFrame = (cb) => { win.__raf = cb; return 1; };
      win.Audio = function () { this.play = () => Promise.resolve(); this.pause = () => {}; this.loop = false; this.volume = 1; };
      win.performance = win.performance || { now: () => Date.now() };
    },
  });

  const win = dom.window;
  await new Promise(r => win.addEventListener('load', r));
  for (let i = 0; i < 100 && !(win.TG && win.TG.game); i++) await new Promise(r => setTimeout(r, 20));
  if (!(win.TG && win.TG.game)) throw new Error('game never booted: ' + errors.slice(0, 3).join(' | '));
  return { dom, win, errors, game: win.TG.game, ev: c => win.eval(c) };
}

module.exports = { bootPage, REPO };

if (require.main === module) {
  (async () => {
    const { game, errors } = await bootPage();
    console.log('booted. state =', game.state, '| level =', game.level.current.name, '| platforms =', game.level.current.platforms.length,
                '| cars =', game.level.current.cars.length, '| rails =', game.level.current.rails.length);
    // run a few frames of update + draw
    game.startGame();
    for (let i = 0; i < 120; i++) { game.update(); game.renderer.draw(); }
    console.log('after 120 frames: x =', Math.round(game.player.x), 'state =', game.state, 'hp =', game.player.hp);
    game.level.load(1); for (let i = 0; i < 60; i++) { game.update(); game.renderer.draw(); }
    game.level.load(2); for (let i = 0; i < 60; i++) { game.update(); game.renderer.draw(); }
    console.log('errors:', errors.length ? errors.slice(0, 4) : 'none');
    process.exit(errors.length ? 1 : 0);
  })();
}
