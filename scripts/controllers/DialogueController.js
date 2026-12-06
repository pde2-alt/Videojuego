/* All text the player reads: radio intros, toasts and the battle log. */
(function (TG) {
  'use strict';

  const { $ } = TG.Helpers;

  class DialogueController {
    constructor(game) {
      this.game = game;
      this.toastTimer = null;
    }

    /** Bottom-of-screen message. Passing 0 keeps it until the next toast. */
    toast(message, ms = 2200) {
      const element = $('toast');
      if (!element) return;
      element.textContent = message;
      element.hidden = false;
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => { element.hidden = true; }, ms);
    }

    hideToast() {
      clearTimeout(this.toastTimer);
      const element = $('toast');
      if (element) element.hidden = true;
    }

    /** Radio line shown when a level starts. */
    intro(level) {
      if (level && level.intro) this.toast('📻 ' + level.intro, 3400);
    }

    /** Appends one line to the battle log. */
    logBattle(html) {
      const log = $('battle-log');
      if (!log) return;
      const paragraph = document.createElement('p');
      paragraph.innerHTML = html;
      log.appendChild(paragraph);
      log.scrollTop = log.scrollHeight;
    }

    clearBattleLog() {
      const log = $('battle-log');
      if (log) log.innerHTML = '';
    }
  }

  TG.DialogueController = DialogueController;
})(window.TG = window.TG || {});
