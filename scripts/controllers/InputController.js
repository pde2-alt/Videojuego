/* Keyboard + touch input. Translates raw events into game intents. */
(function (TG) {
  'use strict';

  const { $ } = TG.Helpers;

  const PREVENT_DEFAULT = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

  class InputController {
    /**
     * @param {{onJump:Function, onTrick:Function, onPause:Function, onConfirm:Function, onMusic:Function}} handlers
     */
    constructor(handlers) {
      this.handlers = handlers;
      this.keys = Object.create(null);
    }

    bind() {
      window.addEventListener('keydown', event => {
        if (event.code === 'Escape') {
          this.handlers.onPause();
          return;
        }
        this.keys[event.code] = true;
        if (PREVENT_DEFAULT.includes(event.code)) event.preventDefault();
        if (event.code === 'Space' || event.code === 'KeyW' || event.code === 'ArrowUp') {
          this.handlers.onJump();
        }
        if (event.code === 'Enter') this.handlers.onConfirm();
        if (event.code === 'KeyM' && this.handlers.onMusic) this.handlers.onMusic();
      });

      window.addEventListener('keyup', event => { this.keys[event.code] = false; });

      this.bindTouch('tc-left', 'KeyA');
      this.bindTouch('tc-right', 'KeyD');
      this.bindTouch('tc-jump', 'Space', () => this.handlers.onJump());
      this.bindTouch('tc-trick', 'Space', () => this.handlers.onTrick());

      if ('ontouchstart' in window) $('touch-controls').hidden = false;
    }

    /** A touch/mouse button that behaves like a held key. */
    bindTouch(id, code, onPress) {
      const element = $(id);
      if (!element) return;
      const press = event => {
        event.preventDefault();
        this.keys[code] = true;
        if (onPress) onPress();
      };
      const release = event => {
        event.preventDefault();
        this.keys[code] = false;
      };
      element.addEventListener('touchstart', press, { passive: false });
      element.addEventListener('touchend', release, { passive: false });
      element.addEventListener('mousedown', press);
      element.addEventListener('mouseup', release);
    }

    isDown(...codes) {
      return codes.some(code => this.keys[code]);
    }

    get left() { return this.isDown('KeyA', 'ArrowLeft'); }

    get right() { return this.isDown('KeyD', 'ArrowRight'); }

    get down() { return this.isDown('KeyS', 'ArrowDown'); }

    /** Used by the test harness and by the pause overlay. */
    clear() {
      for (const code of Object.keys(this.keys)) this.keys[code] = false;
    }
  }

  TG.InputController = InputController;
})(window.TG = window.TG || {});
