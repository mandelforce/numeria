// Numeric keypad used by Sudoku, Kakuro and Killer Sudoku.
// Two rows sized for thumbs: 1-5 / 6-9 + erase (for 9 digits).

import { h, icon } from '../utils/dom.js';
import { ICONS } from './icons.js';
import { t } from '../core/i18n.js';

export function createKeypad({ digits = [1, 2, 3, 4, 5, 6, 7, 8, 9], onDigit, onErase, columns = 5 }) {
  const keys = new Map();
  const el = h('div', { class: 'keypad', style: { '--cols': columns } });

  for (const d of digits) {
    const sub = h('span', { class: 'key-sub', 'aria-hidden': 'true' });
    const btn = h(
      'button',
      { type: 'button', class: 'key', 'aria-label': String(d), onClick: () => onDigit(d) },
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

  return { el, update };
}
