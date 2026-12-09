import { h } from '../../utils/dom.js';
import { CHARS, MAX_GUESSES, validEquation } from './engine.js';

const SHOW = { '*': '×', '/': '÷', '-': '−' };
const show = (ch) => SHOW[ch] || ch;
const RANK = { g: 3, y: 2, x: 1 };

// Type the equation with the keypad and press Enter. Rows turn green, gold or grey; the keys remember what you learned.
export function EquationView({ boardEl, api, act, variant }) {
  const len = Number(variant);
  let current = null;
  let typed = '';
  const keyEls = new Map();

  boardEl.classList.add('free-size');
  const rowsEl = h('div', { class: 'eq-rows', role: 'group', 'aria-label': api.t('equation.boardLabel', { len }), style: { '--len': len } });
  const note = h('p', { class: 'eq-note', role: 'status', 'aria-live': 'polite' });
  const key = (ch, label, extra = '') => {
    const el = h('button', { type: 'button', class: `eq-key${extra}`, 'aria-label': label || show(ch), onClick: () => press(ch) }, label ? '' : show(ch));
    keyEls.set(ch, el);
    return el;
  };
  const del = h('button', { type: 'button', class: 'eq-key eq-wide', 'aria-label': api.t('equation.delete'), onClick: () => press('del') }, '⌫');
  const enter = h('button', { type: 'button', class: 'eq-key eq-wide eq-enter', 'aria-label': api.t('equation.enter'), onClick: () => press('enter') }, api.t('equation.enter'));
  const keypad = h('div', { class: 'eq-keypad' },
    h('div', { class: 'eq-krow' }, ...'12345'.split('').map((c) => key(c))),
    h('div', { class: 'eq-krow' }, ...'67890'.split('').map((c) => key(c))),
    h('div', { class: 'eq-krow' }, ...'+-*/='.split('').map((c) => key(c, null, ' op'))),
    h('div', { class: 'eq-krow' }, del, enter));
  boardEl.replaceChildren(h('div', { class: 'eq-wrap' }, rowsEl, note, keypad));

  // Cells are sized by width; on a short screen six rows of them would spill over the score and
  // the keypad, so also cap a cell by the height the rows actually get.
  const fit = () => {
    const height = rowsEl.clientHeight;
    const gap = parseFloat(getComputedStyle(rowsEl).rowGap) || 0;
    if (height > 0) rowsEl.style.setProperty('--cell-max', `${Math.max(16, Math.floor((height - (MAX_GUESSES - 1) * gap) / MAX_GUESSES))}px`);
  };
  const ro = new ResizeObserver(fit);
  ro.observe(rowsEl);

  function press(k) {
    if (!current || current.lives <= 0) return;
    if (k === 'del') typed = typed.slice(0, -1);
    else if (k === 'enter') {
      if (typed.length !== len) return reject(api.t('equation.tooShort', { len }));
      if (!validEquation(typed, len)) return reject(api.t('equation.notEquation'));
      const text = typed;
      typed = '';
      if (!act(text)) reject(api.t('equation.notEquation'));
      return;
    } else if (typed.length < len) typed += k;
    api.haptic('select');
    draw();
  }

  function reject(message) {
    api.haptic('error');
    api.toast(message);
    return false;
  }

  function draw() {
    const best = {};
    current.guesses.forEach((g) => [...g.text].forEach((ch, i) => { if ((RANK[g.marks[i]] || 0) > (RANK[best[ch]] || 0)) best[ch] = g.marks[i]; }));
    keyEls.forEach((el, ch) => {
      const m = best[ch];
      el.className = `eq-key${'+-*/='.includes(ch) ? ' op' : ''}${m ? ` m-${m}` : ''}`;
    });
    rowsEl.replaceChildren(
      ...Array.from({ length: MAX_GUESSES }, (_, r) => {
        const guess = current.guesses[r];
        const isCurrent = r === current.guesses.length;
        const text = guess ? guess.text : isCurrent ? typed : '';
        return h('div', { class: 'eq-row', role: 'row' },
          ...Array.from({ length: len }, (_, c) => {
            const ch = text[c];
            const m = guess ? guess.marks[c] : '';
            return h('div', { class: `eq-cell${m ? ` m-${m}` : ''}${isCurrent && c === typed.length ? ' cursor' : ''}${ch ? ' filled' : ''}`, role: 'gridcell', 'aria-label': ch ? `${show(ch)}${m ? `, ${api.t(`equation.mark.${m}`)}` : ''}` : api.t('cell.empty') }, ch ? show(ch) : '');
          }));
      }),
    );
  }

  function onKey(e) {
    const k = e.key;
    if (CHARS.includes(k)) {
      press(k);
      return true;
    }
    if (k === 'x' || k === 'X') {
      press('*');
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
      note.textContent = '';
      draw();
      const kind = state.last.replay ? '' : state.last.kind;
      if (prev && kind === 'solved') api.toast(api.t('equation.solved', { tries: state.last.tries }));
      else if (prev && kind === 'failed') api.toast(api.t('equation.failed', { answer: state.last.answer.replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−') }), { duration: 7000 });
    },
    onKey,
    destroy() {
      ro.disconnect();
    },
  };
}
