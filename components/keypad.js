// Numeric keypad used by the number-entry puzzle games.
// Two rows sized for thumbs: 1-5 / 6-9 + erase (for 9 digits).
//
// Digit-first input: tapping a key ACTIVATES that digit (the key stays pressed) and the screen then
// applies it to every cell the player taps (`keypad.active`). Tapping the active key again turns it off,
// tapping another key switches to it. When nothing was active, the tap also applies the digit to the
// selected cell, so "cell first, then digit" still works and starts the mode.
// onDigit(d) enters the digit in the selected cell; onActive() asks the screen to re-render.

import { h, icon } from '../utils/dom.js';
import { ICONS } from './icons.js';
import { t } from '../core/i18n.js';

export function createKeypad({ digits = [1, 2, 3, 4, 5, 6, 7, 8, 9], onDigit, onErase, onActive, columns = 5 }) {
  let active = 0;
  const keys = new Map();
  const el = h('div', { class: 'keypad', style: { '--cols': columns } });

  function press(d) {
    const wasActive = active;
    active = wasActive === d ? 0 : d;
    if (!wasActive && active) onDigit(d);
    paint();
    if (onActive) onActive(active);
  }

  function paint() {
    for (const [d, k] of keys) {
      k.btn.classList.toggle('active', d === active);
      k.btn.setAttribute('aria-pressed', d === active ? 'true' : 'false');
    }
  }

  for (const d of digits) {
    const sub = h('span', { class: 'key-sub', 'aria-hidden': 'true' });
    const btn = h(
      'button',
      { type: 'button', class: 'key', 'aria-label': String(d), onClick: () => press(d), 'aria-pressed': 'false' },
      h('span', { class: 'key-num' }, String(d)),
      sub,
    );
    keys.set(d, { btn, sub });
    el.append(btn);
  }

  if (onErase) {
    el.append(
      h(
        'button',
        { type: 'button', class: 'key key-erase', 'aria-label': t('tool.erase'), onClick: onErase },
        icon(ICONS.erase),
        h('span', { class: 'key-sub' }, t('tool.erase')),
      ),
    );
  }

  // sub(d) -> small caption under the digit, done(d) -> dim the key
  function update({ sub = null, done = null, notesMode = false } = {}) {
    el.classList.toggle('notes', notesMode);
    for (const [d, k] of keys) {
      if (sub) k.sub.textContent = sub(d) ?? '';
      const isDone = done ? done(d) : false;
      k.btn.classList.toggle('done', isDone);
    }
  }

  return {
    el,
    update,
    get active() {
      return active;
    },
  };
}
