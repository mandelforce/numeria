import { h } from '../../utils/dom.js';
import { createSettle } from '../../utils/settle.js';
import { propagate, layoutOf } from './solver.js';

// Cell state: { v: 0 empty | 1 sea | 2 land (dot), fixed?: clue, locked?: from hint }
// puzzle.clues[i] = island size on a clue cell. puzzle.solution[i] = 1 for sea.
// Tap a cell to cycle empty -> sea -> land -> empty. Only the sea cells decide the win.

export function NurikabeScreen({ puzzle, savedState, api, boardEl }) {
  const { n, clues, solution } = puzzle;
  const { blocks } = layoutOf(clues, n);
  const state = savedState || { cells: clues.map((c) => (c ? { v: 2, fixed: true } : { v: 0 })) };
  let sel = Math.max(0, clues.findIndex((c) => !c));

  const board = h('div', { class: 'nk-board', role: 'grid', 'aria-label': api.t('nurikabe.boardLabel', { n }), style: { '--n': n } });
  const cellEls = [];
  for (let i = 0; i < n * n; i++) {
    const el = h('div', { class: 'nk-cell', role: 'gridcell', dataset: { i: String(i) }, style: { '--d': `${(Math.floor(i / n) + (i % n)) * 35}ms` } }, h('span', { class: 'nk-num' }, clues[i] ? String(clues[i]) : ''));
    cellEls.push(el);
    board.append(el);
  }
  board.addEventListener('pointerdown', (e) => {
    const cell = e.target.closest('.nk-cell');
    if (!cell) return;
    e.preventDefault();
    tap(Number(cell.dataset.i));
  });
  boardEl.append(board);

  const rowOf = (i) => Math.floor(i / n);
  const colOf = (i) => i % n;
  const editable = (cell) => !cell.fixed && !cell.locked;
  const wrongMark = (i) => {
    const cell = state.cells[i];
    return !cell.fixed && ((cell.v === 1 && !solution[i]) || (cell.v === 2 && !!solution[i]));
  };

  // A tap on a cell whose answer is the second mark passes the first one: see utils/settle.js.
  const settle = createSettle({ api, cells: () => state.cells, isWrong: (i) => {
    const v = state.cells[i].v;
    return (v === 1 && !solution[i]) || (v === 2 && !!solution[i]);
  } });

  function set(i, v, cycling = false) {
    const cell = state.cells[i];
    if (!editable(cell) || cell.v === v) return;
    api.commit([{ i, before: cell, after: { v } }], { mistake: settle.step(i, (v === 1 && !solution[i]) || (v === 2 && !!solution[i]), cycling && v === 1 && !solution[i]) });
  }

  function tap(i) {
    if (i !== sel) {
      sel = i;
      api.haptic('select');
    }
    if (!editable(state.cells[i])) return render();
    set(i, (state.cells[i].v + 1) % 3, true);
  }

  function hint() {
    const wrong = [];
    for (let i = 0; i < n * n; i++) if (editable(state.cells[i]) && wrongMark(i)) wrong.push(i);
    let target;
    let forced = false;
    if (wrong.length) target = wrong.includes(sel) ? sel : wrong[0];
    else {
      const known = new Int8Array(n * n).fill(-1);
      state.cells.forEach((c, i) => {
        if (c.fixed) known[i] = 0;
        else if (c.v === 1 && solution[i]) known[i] = 1;
        else if (c.v === 2 && !solution[i]) known[i] = 0;
      });
      const deduced = Int8Array.from(known);
      propagate(deduced, clues, n);
      const open = [];
      const sure = [];
      for (let i = 0; i < n * n; i++) {
        if (!solution[i] || state.cells[i].v === 1 || !editable(state.cells[i])) continue;
        open.push(i);
        if (deduced[i] === 1) sure.push(i);
      }
      if (!open.length) return null;
      const pool = sure.length ? sure : open;
      forced = sure.length > 0;
      target = pool.includes(sel) ? sel : pool[0];
    }
    const before = state.cells[target];
    const rc = { r: rowOf(target) + 1, c: colOf(target) + 1 };
    if (before.v) api.toast(api.t('hint.wrongCell', rc), { duration: 5000 });
    else api.toast(api.t(forced ? 'hint.nk.logic' : 'hint.nk.other', rc), { duration: 5000 });
    sel = target;
    return [{ i: target, before, after: { v: solution[target] ? 1 : 2, locked: true } }];
  }

  function isSolved() {
    for (let i = 0; i < n * n; i++) if (!clues[i] && (state.cells[i].v === 1) !== !!solution[i]) return false;
    return true;
  }

  function onKey(e) {
    const k = e.key;
    if (k === '1' || k === '2' || k === '0') {
      set(sel, Number(k));
      return true;
    }
    if (k === 'Backspace' || k === 'Delete') {
      set(sel, 0);
      return true;
    }
    if (k === ' ' || k === 'Enter') {
      if (editable(state.cells[sel])) set(sel, (state.cells[sel].v + 1) % 3, true);
      return true;
    }
    const r = rowOf(sel);
    const c = colOf(sel);
    const moves = { ArrowUp: [(r + n - 1) % n, c], ArrowDown: [(r + 1) % n, c], ArrowLeft: [r, (c + n - 1) % n], ArrowRight: [r, (c + 1) % n] };
    if (moves[k]) {
      sel = moves[k][0] * n + moves[k][1];
      api.haptic('select');
      render();
      return true;
    }
    return false;
  }

  function render() {
    const s = api.settings();
    const pool = new Set();
    for (const blk of blocks) if (blk.every((j) => state.cells[j].v === 1)) blk.forEach((j) => pool.add(j));
    for (let i = 0; i < n * n; i++) {
      const cell = state.cells[i];
      let cls = 'nk-cell';
      if (clues[i]) cls += ' clue';
      else if (cell.v === 1) cls += ' sea';
      else if (cell.v === 2) cls += ' land';
      if (cell.locked) cls += ' hinted';
      if (i === sel) cls += ' sel';
      if (cell.v === 1 && pool.has(i) && s.autoCheck) cls += ' pool';
      if (s.autoCheck && wrongMark(i)) cls += ' err';
      if (cellEls[i].className !== cls) cellEls[i].className = cls;
      const word = clues[i] ? api.t('nurikabe.clue', { k: clues[i] }) : cell.v === 1 ? api.t('nurikabe.sea') : cell.v === 2 ? api.t('nurikabe.land') : api.t('cell.empty');
      cellEls[i].setAttribute('aria-label', `${api.t('cell.position', { r: rowOf(i) + 1, c: colOf(i) + 1 })}, ${word}`);
      cellEls[i].setAttribute('aria-selected', i === sel ? 'true' : 'false');
    }
  }

  return { state, render, hint, isSolved, onKey, destroy() { settle.destroy(); } };
}
