/* localStorage: best score, best grade per level and the BEST ghost replay. */
(function (TG) {
  'use strict';

  const KEY = {
    best: 'angrytrain.best',
    ghost: 'angrytrain.ghost.',
    grade: 'angrytrain.grade.',
  };

  class StorageController {
    constructor(game) {
      this.game = game;
      this.ghostSamples = [];   // flat [x,y,x,y,...] sampled this run
      this.ghostBest = null;    // { t, s } for the fastest clear of this level
    }

    /** Storage can be blocked (private mode, file://) — every call is safe. */
    read(key) {
      try { return localStorage.getItem(key); } catch (error) { return null; }
    }

    write(key, value) {
      try { localStorage.setItem(key, value); } catch (error) { /* blocked */ }
    }

    get bestScore() {
      return Number(this.read(KEY.best) || 0) || 0;
    }

    saveBestScore(score) {
      if (score > this.bestScore) this.write(KEY.best, String(score));
      this.game.hud.setBestScore(this.bestScore);
    }

    loadGhost(index) {
      try {
        const raw = this.read(KEY.ghost + index);
        return raw ? JSON.parse(raw) : null;
      } catch (error) {
        return null;
      }
    }

    saveGhost(index, seconds, samples) {
      this.write(KEY.ghost + index, JSON.stringify({ t: seconds, s: samples }));
    }

    bestGrade(index) { return this.read(KEY.grade + index); }

    saveGrade(index, grade) { this.write(KEY.grade + index, grade); }

    // ------------------------------------------------------ ghost recording
    startGhostRecording() {
      this.ghostSamples = [];
      this.ghostBest = this.loadGhost(this.game.level.index);
    }

    /** Called every GHOST_STEP frames while playing. */
    recordFrame(player) {
      this.ghostSamples.push(Math.round(player.x), Math.round(player.y));
      if (this.ghostSamples.length > 4000) this.ghostSamples.splice(0, 2); // ~4 min cap
    }

    /** Returns { x, y } of the best run at the current level clock, or null. */
    ghostAt(levelClock, step) {
      if (!this.ghostBest || !this.ghostBest.s) return null;
      const frame = Math.floor(levelClock / step) * 2;
      if (frame + 1 >= this.ghostBest.s.length) return null;
      return { x: this.ghostBest.s[frame], y: this.ghostBest.s[frame + 1], time: this.ghostBest.t };
    }
  }

  TG.StorageController = StorageController;
})(window.TG = window.TG || {});
