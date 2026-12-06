/* Procedural sound effects (WebAudio only — no audio files to download). */
(function (TG) {
  'use strict';

  class AudioController {
    constructor() {
      this.context = null;
      this.muted = false;
    }

    /** One short oscillator note. Silently ignores browsers without WebAudio. */
    beep(freq, duration = 0.12, type = 'square', volume = 0.08) {
      try {
        if (this.muted) return;
        if (!this.context) {
          const Ctor = window.AudioContext || window.webkitAudioContext;
          if (!Ctor) return;
          this.context = new Ctor();
        }
        const ctx = this.context;
        if (ctx.state === 'suspended') ctx.resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(volume, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        osc.connect(gain).connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + duration);
      } catch (error) {
        /* audio unavailable — the game keeps running silently */
      }
    }

    /** Two-note arpeggio helper. */
    arpeggio(freqs, step = 90, duration = 0.16) {
      freqs.forEach((freq, i) => setTimeout(() => this.beep(freq, duration), i * step));
    }

    get sfx() {
      const self = this;
      return {
        jump: () => self.beep(520, 0.12, 'square', 0.06),
        trick: () => { self.beep(700, 0.1, 'square', 0.06); setTimeout(() => self.beep(900, 0.12, 'square', 0.06), 70); },
        coin: () => self.beep(880, 0.1, 'sine', 0.08),
        heal: () => self.beep(440, 0.2, 'sine', 0.08),
        hit: () => self.beep(160, 0.2, 'sawtooth', 0.1),
        win: () => self.arpeggio([523, 659, 784], 110, 0.18),
        lose: () => self.beep(140, 0.5, 'sawtooth', 0.1),
        levelup: () => self.arpeggio([660, 880, 1100], 90, 0.14),
        grind: () => { self.beep(1400, 0.09, 'sawtooth', 0.045); setTimeout(() => self.beep(1050, 0.12, 'sawtooth', 0.035), 60); },
      };
    }
  }

  TG.AudioController = AudioController;
})(window.TG = window.TG || {});
