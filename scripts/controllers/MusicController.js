/* Background music: one looping track from /resources/audio, started on the first click. */
(function (TG) {
  'use strict';

  const TRACK = 'resources/audio/railway-loop.wav';
  const KEY = 'angrytrain.music';

  class MusicController {
    constructor(game) {
      this.game = game;
      this.track = null;
      this.muted = game.storage.read(KEY) === 'off';
    }

    /**
     * Browsers only allow audio after a gesture, so this is called from
     * the Start / Retry buttons (a real click) rather than from the loop.
     */
    play() {
      if (this.muted) return;
      try {
        if (!this.track) {
          this.track = new Audio(TRACK);
          this.track.loop = true;
          this.track.volume = 0.32;
        }
        const started = this.track.play();
        if (started && started.catch) started.catch(() => { /* autoplay blocked */ });
      } catch (error) { /* no audio support: the game is still playable */ }
    }

    pause() {
      try { if (this.track) this.track.pause(); } catch (error) { /* ignore */ }
    }

    /** M mutes the music and remembers the choice. */
    toggle() {
      this.muted = !this.muted;
      this.game.storage.write(KEY, this.muted ? 'off' : 'on');
      if (this.muted) this.pause();
      else this.play();
      this.game.dialogue.toast(this.muted ? '🔇 Music off' : '🎵 Music on');
    }
  }

  TG.MusicController = MusicController;
})(window.TG = window.TG || {});
