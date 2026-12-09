import { h } from '../../utils/dom.js';
import { PAGE } from './generator.js';

// Cell state: { v: 0 not found | 1 found, locked?: from a hint }
// puzzle.layout[i] is the number shown in cell i; puzzle.solution[k] is the cell holding number k + 1.
// Numbers come in pages of 25 (5×5). The board shows the page that holds the next number.

const SIDE = 5;

export function FindNumScreen({ puzzle, savedState, api, boardEl, controlsEl }) {
  const { total, layout, style, solution } = puzzle;
  const state = savedState || { cells: layout.map(() => ({ v: 0 })) };
  const pages = total / PAGE;
  let wrong = -1;
  let wrongTimer = null;

  const found = () => state.cells.reduce((s, c) => s + (c.v === 1 ? 1 : 0), 0);
  // The smallest number not found yet. Not found() + 1: undo can take back a number found
  // before a hinted one, which stays found because hints cannot be undone.
  const nextNum = () => {
    for (let k = 0; k < total; k++) if (state.cells[solution[k]].v !== 1) return k + 1;
    return total + 1;
  };

  const board = h('div', { class: 'fn-board', role: 'grid', 'aria-label': api.t('findnum.boardLabel'), style: { '--n': SIDE } });
  const cellEls = [];
  for (let j = 0; j < PAGE; j++) {
    const el = h('button', { type: 'button', class: 'fn-cell', role: 'gridcell', dataset: { j: String(j) } }, h('span', { class: 'fn-num' }));
    cellEls.push(el);
    board.append(el);
  }
  board.addEventListener('pointerdown', (e) => {
    const cell = e.target.closest('.fn-cell');
    if (!cell) return;
    e.preventDefault();
    tap(pageStart() + Number(cell.dataset.j));
  });
  // Enter or Space on a focused cell (a click with no pointer behind it).
  board.addEventListener('click', (e) => {
    const cell = e.target.closest('.fn-cell');
    if (!cell || e.detail !== 0) return;
    tap(pageStart() + Number(cell.dataset.j));
  });
  boardEl.append(board);

  const target = h('span', { class: 'fn-target-num mono-nums' });
  const pageText = h('span', { class: 'fn-page' });
  const bar = h('div', { class: 'fn-bar', role: 'status', 'aria-live': 'polite' },
    h('span', { class: 'fn-target-label' }, api.t('findnum.find')), target, pageText);
  controlsEl.append(bar);

  const pageStart = () => {
    const k = Math.min(nextNum() - 1, total - 1);
    return k - (k % PAGE);
  };

  function tap(i) {
    const cell = state.cells[i];
    if (!cell || cell.v === 1) return;
    if (layout[i] === nextNum()) {
      api.commit([{ i, before: cell, after: { v: 1 } }]);
      return;
    }
    // A wrong tap changes nothing on the board: count it, but keep it out of undo.
    wrong = i;
    clearTimeout(wrongTimer);
    wrongTimer = setTimeout(() => { wrong = -1; render(); }, 450);
    api.commit([{ i, before: cell, after: { ...cell } }], { mistake: true, record: false });
  }

  function hint() {
    if (found() >= total) return null;
    const i = solution[nextNum() - 1];
    const before = state.cells[i];
    const j = i % PAGE;
    api.toast(api.t('hint.fn.find', { num: nextNum(), r: Math.floor(j / SIDE) + 1, c: (j % SIDE) + 1 }), { duration: 5000 });
    return [{ i, before, after: { v: 1, locked: true } }];
  }

  const isSolved = () => found() === total;

  // Keyboard: the arrows move focus over the cells; Enter or Space taps the focused one (a button click).
  function onKey(e) {
    const moves = { ArrowUp: -SIDE, ArrowDown: SIDE, ArrowLeft: -1, ArrowRight: 1 };
    if (!(e.key in moves)) return false;
    const at = cellEls.indexOf(document.activeElement);
    let j = at < 0 ? 0 : at + moves[e.key];
    if (at >= 0 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && Math.floor(j / SIDE) !== Math.floor(at / SIDE)) j = at;
    if (j < 0 || j >= PAGE) j = at;
    cellEls[j].focus();
    return true;
  }

  function render() {
    const start = pageStart();
    const s = api.settings();
    for (let j = 0; j < PAGE; j++) {
      const i = start + j;
      const cell = state.cells[i];
      const st = style[i];
      const done = cell.v === 1;
      let cls = 'fn-cell';
      if (done) cls += ' found';
      if (cell.locked) cls += ' hinted';
      if (i === wrong && s.autoCheck) cls += ' err';
      const el = cellEls[j];
      if (el.className !== cls) el.className = cls;
      const num = el.firstChild;
      num.textContent = String(layout[i]);
      num.style.transform = st.r || st.s !== 100 ? `rotate(${st.r}deg) scale(${st.s / 100})` : '';
      el.setAttribute('aria-label', done ? `${layout[i]}, ${api.t('findnum.done')}` : String(layout[i]));
      el.disabled = false;
    }
    const f = found();
    target.textContent = f >= total ? '✓' : String(nextNum());
    pageText.textContent = pages > 1 ? api.t('findnum.page', { n: Math.floor(start / PAGE) + 1, of: pages }) : '';
  }

  return { state, render, hint, isSolved, onKey, destroy() { clearTimeout(wrongTimer); } };
}
