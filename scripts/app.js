/* Main class: owns the state machine, the loop and every controller. */
(function (TG) {
  'use strict';

  const { Helpers } = TG;
  const { $, clamp, formatTime } = Helpers;

  const DATA_FILES = ['config', 'levels', 'enemies', 'themes', 'perks'];

  /** Loads every JSON file in /data before the game starts. */
  async function loadGameData() {
    const loaded = await Promise.all(DATA_FILES.map(async name => {
      const response = await fetch(`data/${name}.json`);
      if (!response.ok) throw new Error(`No se pudo cargar data/${name}.json`);
      return [name, await response.json()];
    }));
    return Object.fromEntries(loaded);
  }

  class Game {
    constructor(canvas, data) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.width = canvas.width;
      this.height = canvas.height;

      this.config = data.config;
      this.physics = data.config.physics;
      this.data = data;

      this.state = 'title';   // title | playing | battle | paused | level | over | win | perk
      this.shake = 0;
      this.interlude = null;
      this.lastTime = 0;

      // systems
      this.audio = new TG.AudioController();
      this.dialogue = new TG.DialogueController(this);
      this.effects = new TG.EffectsController(this);
      this.hud = new TG.HudController(this);
      this.storage = new TG.StorageController(this);
      this.music = new TG.MusicController(this);
      this.level = new TG.LevelController(this, data);
      this.player = new TG.Player(this, data.config.player);
      this.battle = new TG.BattleController(this, data);
      this.perks = new TG.PerkController(this, data.perks);
      this.renderer = new TG.RenderController(this, data.config.levels);

      this.input = new TG.InputController({
        onJump: () => this.handleJump(),
        onTrick: () => { if (this.state === 'playing') this.player.forceTrick(); },
        onPause: () => this.togglePause(),
        onConfirm: () => this.handleConfirm(),
        onMusic: () => this.music.toggle(),
      });

      this.battle.buildActions();
      this.bindButtons();
      this.prepareTitleBackdrop();
    }

    // ------------------------------------------------------------ lifecycle
    setState(next) { this.state = next; }

    bindButtons() {
      $('btn-start').addEventListener('click', () => this.startGame());
      $('btn-how').addEventListener('click', () => this.hud.showScreen('screen-how'));
      $('btn-how-back').addEventListener('click', () => this.hud.showScreen('screen-title'));
      $('btn-mute').addEventListener('click', () => this.music.toggle());
      $('btn-pause').addEventListener('click', () => { if (this.state === 'playing') this.openPause(); });
      $('btn-resume').addEventListener('click', () => this.closePause());
      $('btn-restart-level').addEventListener('click', () => {
        this.level.load(this.level.index);
        this.closePause();
      });
      $('btn-quit-title').addEventListener('click', () => this.toTitle());
      $('btn-next-level').addEventListener('click', () => this.nextLevel());
      $('btn-retry').addEventListener('click', () => {
        this.music.play();
        this.player.hp = this.player.maxHp;
        this.level.load(this.level.index);
        this.setState('playing');
        this.hud.showScreen(null);
      });
      $('btn-over-title').addEventListener('click', () => this.toTitle());
      $('btn-win-again').addEventListener('click', () => this.startGame());
      $('btn-win-title').addEventListener('click', () => this.toTitle());
    }

    toTitle() {
      this.setState('title');
      this.hud.showScreen('screen-title');
    }

    /** A level is built up front so the title screen has a world to draw. */
    prepareTitleBackdrop() {
      this.player.reset(true);
      this.level.load(0);
      this.hud.setBestScore(this.storage.bestScore);
      this.hud.showScreen('screen-title');
    }

    start() {
      this.input.bind();
      requestAnimationFrame(ts => this.loop(ts));
    }

    // ------------------------------------------------------------ input intents
    handleJump() {
      if (this.state === 'playing') this.player.jump();
    }

    handleConfirm() {
      if (this.state === 'title') this.startGame();
      else if (this.state === 'level') this.nextLevel();
    }

    togglePause() {
      if (this.state === 'playing') this.openPause();
      else if (this.state === 'paused') this.closePause();
    }

    openPause() {
      this.setState('paused');
      $('pause-stats').textContent = `Level ${this.level.index + 1} · Lv ${this.player.level} · HP ${Math.ceil(this.player.hp)}/${this.player.maxHp} · Score ${this.player.score}`;
      this.hud.showScreen('screen-pause');
    }

    closePause() {
      this.setState('playing');
      this.hud.showScreen(null);
    }

    // ------------------------------------------------------------ flow
    startGame() {
      this.music.play();
      this.player.reset(true);
      this.level.load(0);
      this.setState('playing');
      this.hud.showScreen(null);
      this.dialogue.hideToast();
    }

    onPlayerDeath() {
      this.gameOver();
    }

    gameOver() {
      this.setState('over');
      this.storage.saveBestScore(this.player.score);
      $('over-stats').textContent = `Reached Level ${this.level.index + 1} · Lv ${this.player.level} · Score ${this.player.score} · Battles won ${this.player.battlesWon} · Tricks ${this.player.tricks}`;
      this.hud.showScreen('screen-over');
    }

    victory() {
      this.setState('win');
      this.storage.saveBestScore(this.player.score);
      this.player.score += 500;
      this.audio.sfx.win();
      $('win-stats').textContent = `Final Level ${this.player.level} · HP ${Math.ceil(this.player.hp)}/${this.player.maxHp} · Score ${this.player.score} · Battles won ${this.player.battlesWon} · Tricks ${this.player.tricks}`;
      this.hud.showScreen('screen-win');
    }

    /** S/A/B/C medal for the clear screen. */
    gradeFor(index, seconds, stars, totalStars, tricks) {
      const par = this.config.levels.parTime[index] || 100;
      let points = 0;
      if (seconds <= par) points += 40; else if (seconds <= par * 1.4) points += 24;
      if (tricks >= 4) points += 25; else if (tricks >= 2) points += 12;
      if (totalStars && stars === totalStars) points += 35; else if (stars >= totalStars * 0.6) points += 18;
      return points >= 85 ? 'S' : points >= 60 ? 'A' : points >= 35 ? 'B' : 'C';
    }

    completeLevel() {
      const level = this.level.current;
      const player = this.player;
      this.setState('level');
      player.score += 100;
      player.hp = clamp(player.hp + 20, 0, player.maxHp); // small repair
      player.frontBroken = false;
      player.rearBroken = false;                          // pit stop repairs
      this.audio.sfx.win();

      const seconds = this.level.clock / 60;
      const stars = level.stars.filter(s => s.taken).length;
      const total = level.stars.length;
      const tricks = Math.max(0, player.tricks - this.level.tricksAtStart);
      const grade = this.gradeFor(this.level.index, seconds, stars, total, tricks);

      const previousGhost = this.storage.loadGhost(this.level.index);
      if (!previousGhost || seconds < previousGhost.t) this.storage.saveGhost(this.level.index, seconds, this.storage.ghostSamples);

      const { gradeValue } = this.config.levels;
      let best = this.storage.bestGrade(this.level.index);
      if (!best || gradeValue[grade] > (gradeValue[best] || 0)) {
        this.storage.saveGrade(this.level.index, grade);
        best = grade;
      }

      $('level-title').textContent = `✅ ${level.name} Cleared — Grade ${grade}`;
      $('level-stats').textContent = `${formatTime(seconds)} · ⭐ ${stars}/${total} · tricks ${tricks} · Lv ${player.level} · Score ${player.score} · Best ${best}`;
      $('level-story').textContent = level.outro || '';
      this.hud.showScreen('screen-level');
    }

    nextLevel() {
      if (this.level.index >= this.level.defs.length - 1) { this.victory(); return; }
      this.level.index++;
      this.level.load(this.level.index);
      this.setState('playing');
      this.hud.showScreen(null);
      this.dialogue.toast(`📍 ${this.level.current.name}`);
    }

    // ------------------------------------------------------------ boss interlude
    enterInterlude(boss) {
      const level = this.level.current;
      this.interlude = {
        boss,
        savedLevel: level,
        savedIndex: this.level.index,
        savedCam: this.level.camera.x,
        savedX: this.player.x,
      };
      this.level.current = TG.buildInterludeLevel(this.level.themes[this.level.themes.length - 1]);
      this.level.camera.x = 0;
      this.level.clock = 0;
      this.setState('playing');
      $('screen-battle').hidden = true;
      this.battle.active = null;

      const player = this.player;
      player.grinding = false;
      player.grindRail = null;
      player.x = this.level.current.start.x;
      player.y = this.level.current.start.y;
      player.vx = 0;
      player.vy = 0;
      player.stamina = player.maxStamina;
      player.invuln = 70;
      player.launchTimer = 0;
      player.momentum = 0;
      this.effects.clear();
      this.dialogue.toast('🏭 PHASE 2 — tear out the production line!', 3200);
      this.hud.update();
    }

    endInterlude() {
      if (!this.interlude) return;
      const { boss, savedLevel, savedIndex, savedCam, savedX } = this.interlude;
      this.interlude = null;
      this.level.current = savedLevel;
      this.level.index = savedIndex;
      const player = this.player;
      player.x = savedX;
      player.y = 400;
      player.vx = 0;
      player.vy = 0;
      this.level.camera.x = savedCam;
      player.invuln = 140;
      player.stamina = this.battle.stamMax();
      this.battle.resumeBoss(boss);
      this.hud.update();
    }

    // ------------------------------------------------------------ frame
    update() {
      if (this.state !== 'playing') return;
      const player = this.player;

      if (player.pendingPerks > 0) {
        this.perks.maybeShow();
        if (this.state !== 'playing') return;
      }

      if (!this.interlude) {
        this.level.clock++;
        if (this.level.clock % this.config.levels.ghostStep === 0) this.storage.recordFrame(player);
      }

      if (player.grinding) player.updateGrind(this.input.left, this.input.right);
      else player.updateRun(this.input.left, this.input.right, this.input.down);

      if (this.state !== 'playing') return; // a battle may have started

      this.level.tryCatchRail();
      player.updateMomentum();
      player.tickTimers();

      this.level.updateEntities();
      if (this.state !== 'playing') return;

      this.effects.update();
      this.hud.updateStamina();
    }

    loop(timestamp) {
      const dt = Math.min(32, timestamp - this.lastTime || 16);
      this.lastTime = timestamp;

      if (this.level.current) {
        this.update();
        this.renderer.draw();
      } else {
        this.drawTitleBackdrop();
      }
      requestAnimationFrame(ts => this.loop(ts));
    }

    drawTitleBackdrop() {
      const ctx = this.ctx;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.font = '80px serif';
      ctx.textAlign = 'center';
      ctx.fillText('🚂', this.width / 2, this.height / 2 - 20);
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('ANGRY TRAIN', this.width / 2, this.height / 2 + 40);
    }
  }

  /** Boots the game once the DOM and the JSON data are ready. */
  async function boot() {
    const canvas = document.getElementById('game');
    try {
      const data = await loadGameData();
      const game = new Game(canvas, data);
      TG.game = game;
      game.start();
    } catch (error) {
      console.error(error);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No se pudieron cargar los datos del juego.', canvas.width / 2, canvas.height / 2 - 10);
      ctx.font = '16px system-ui, sans-serif';
      ctx.fillText('Sírvelo por HTTP: python3 -m http.server', canvas.width / 2, canvas.height / 2 + 24);
    }
  }

  TG.Game = Game;
  TG.loadGameData = loadGameData;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window.TG = window.TG || {});
