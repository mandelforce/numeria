import { h } from '../../utils/dom.js';
import { MAX_GUESSES, validGuess } from './engine.js';

// Type a code with the keypad and press Enter. Each row shows the guess and its clues: a filled dot for every digit in the
// right place (bull), a hollow dot for every digit in the code but in the wrong place (cow).
export function BullsCowsView({ boardEl, api, act, variant }) {
  const len = Number(variant);
  const max = MAX_GUESSES[len];
  let current = null;
  let typed = '';
  const keyEls = new Map();

  boardEl.classList.add('free-size');
  const roundText = h('span', { class: 'mono-nums' });
  const livesEl = h('span', { class: 'ar-lives' });
  const top = h('div', { class: 'ar-top' }, h('span', {}, api.t('bullscows.guess'), ' ', roundText), livesEl);
  const rowsEl = h('div', { class: 'bc-rows', role: 'list', 'aria-label': api.t('bullscows.boardLabel', { len }) });
  const key = (d) => {
    const el = h('button', { type: 'button', class: 'eq-key', onClick: () => press(d) }, d);
    keyEls.set(d, el);
    return el;
  };
  const del = h('button', { type: 'button', class: 'eq-key eq-wide', 'aria-label': api.t('bullscows.delete'), onClick: () => press('del') }, '⌫');
  const enter = h('button', { type: 'button', class: 'eq-key eq-wide eq-enter', onClick: () => press('enter') }, api.t('bullscows.enter'));
  const keypad = h('div', { class: 'eq-keypad' },
    h('div', { class: 'eq-krow' }, ...'12345'.split('').map(key)),
    h('div', { class: 'eq-krow' }, ...'67890'.split('').map(key)),
    h('div', { class: 'eq-krow' }, del, enter));
  boardEl.replaceChildren(h('div', { class: 'bc-wrap' }, top, rowsEl, keypad));

  function press(k) {
    if (!current || current.lives <= 0) return;
    if (k === 'del') typed = typed.slice(0, -1);
    else if (k === 'enter') {
      if (typed.length !== len) return reject(api.t('bullscows.tooShort', { len }));
      if (!validGuess(typed, len)) return reject(api.t('bullscows.repeat'));
      const text = typed;
      typed = '';
      if (!act(text)) reject(api.t('bullscows.repeat'));
      return;
    } else if (typed.length < len && !typed.includes(k)) typed += k;
    else if (typed.includes(k)) return reject(api.t('bullscows.repeat'));
    api.haptic('select');
    draw();
  }

  function reject(message) {
    api.haptic('error');
    api.toast(message);
    return false;
  }

  const pips = (bulls, cows) => [
    ...Array.from({ length: bulls }, () => h('span', { class: 'bc-pip bull' })),
    ...Array.from({ length: cows }, () => h('span', { class: 'bc-pip cow' })),
  ];

  function draw() {
    roundText.textContent = `${Math.min(current.guesses.length + 1, max)} / ${max}`;
    livesEl.textContent = '♥'.repeat(Math.max(0, current.lives));
    livesEl.setAttribute('aria-label', api.t('arith.livesLeft', { n: current.lives }));
    keyEls.forEach((el, d) => { el.classList.toggle('used', typed.includes(d)); });
    const rows = current.guesses.map((g) =>
      h('div', { class: 'bc-row', role: 'listitem', 'aria-label': `${g.text.split('').join(' ')}, ${api.t('bullscows.result', { bulls: g.bulls, cows: g.cows })}` },
        h('span', { class: 'bc-code' }, g.text.split('').map((ch) => h('span', { class: 'bc-digit' }, ch))),
        h('span', { class: 'bc-clue', 'aria-hidden': 'true' }, g.bulls + g.cows ? pips(g.bulls, g.cows) : h('span', { class: 'bc-none' }, '–'))));
    if (current.guesses.length < max) {
      rows.push(h('div', { class: 'bc-row current', role: 'listitem' },
        h('span', { class: 'bc-code' }, Array.from({ length: len }, (_, c) => h('span', { class: `bc-digit${typed[c] ? ' filled' : ''}${c === typed.length ? ' cursor' : ''}` }, typed[c] || ''))),
        h('span', { class: 'bc-clue' })));
    }
    rowsEl.replaceChildren(...rows);
    rowsEl.scrollTop = rowsEl.scrollHeight;
  }

  function onKey(e) {
    const k = e.key;
    if (/^\d$/.test(k)) {
      press(k);
      return true;
    }
    if (k === 'Backspace') {
      press('del');
      return true;
    }
    if (k === 'Enter') {
      press('enter');
      return true;
    }
    return false;
  }

  return {
    render(state) {
      const prev = current;
      current = state;
      typed = '';
      draw();
      const kind = state.last.replay ? '' : state.last.kind;
      if (prev && kind === 'solved') api.toast(api.t('bullscows.solved', { tries: state.last.tries }));
      else if (prev && kind === 'failed') api.toast(api.t('bullscows.failed', { answer: state.last.answer }), { duration: 7000 });
    },
    onKey,
  };
}
