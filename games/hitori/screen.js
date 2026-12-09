import { h } from '../../utils/dom.js';
import { createSettle } from '../../utils/settle.js';
import { propagate, twinsOf } from './solver.js';

// Cell state: { v: 0 plain | 1 shaded | 2 circled (kept), locked?: from hint }
// puzzle.solution[i] is 1 where the cell must be shaded.
// Tap a cell to cycle plain -> shaded -> circled -> plain. Only the shaded cells decide the win.

export function HitoriScreen({ puzzle, savedState, api, boardEl }) {
  const { n, numbers, solution } = puzzle;
  const state = savedState || { cells: numbers.map(() => ({ v: 0 })) };
  let sel = 0;

  const board = h('div', { class: 'ht-board', role: 'grid', 'aria-label': api.t('hitori.boardLabel', { n }), style: { '--n': n } });
  const cellEls = [];
  for (let i = 0; i < n * n; i++) {
    const el = h('div', { class: 'ht-cell', role: 'gridcell', dataset: { i: String(i) }, style: { '--d': `${(Math.floor(i / n) + (i % n)) * 35}ms` } }, h('span', { class: 'ht-num' }, String(numbers[i])));
    cellEls.push(el);
    board.append(el);
  }
  board.addEventListener('pointerdown', (e) => {
    const cell = e.target.closest('.ht-cell');
    if (!cell) return;
    e.preventDefault();
    tap(Number(cell.dataset.i));
  });
  boardEl.append(board);

  const rowOf = (i) => Math.floor(i / n);
  const colOf = (i) => i % n;
  const editable = (cell) => !cell.locked;
  const wrongMark = (i) => {
    const v = state.cells[i].v;
    return (v === 1 && !solution[i]) || (v === 2 && !!solution[i]);
  };

  function tap(i) {
    if (i !== sel) {
      sel = i;
      api.haptic('select');
    }
    if (!editable(state.cells[i])) return render();
    set(i, (state.cells[i].v + 1) % 3, true);
  }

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

  // Marks the player has right become known facts; the rules then show which cell must be shaded next.
  function hint() {
    const wrong = [];
    for (let i = 0; i < n * n; i++) if (editable(state.cells[i]) && wrongMark(i)) wrong.push(i);
    let target;
    let forced = false;
    if (wrong.length) target = wrong.includes(sel) ? sel : wrong[0];
    else {
      const known = new Int8Array(n * n).fill(-1);
      state.cells.forEach((c, i) => {
        if (c.v === 1 && solution[i]) known[i] = 1;
        else if (c.v === 2 && !solution[i]) known[i] = 0;
      });
      const deduced = Int8Array.from(known);
      propagate(deduced, numbers, n);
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
    const after = solution[target] ? 1 : 2;
    const rc = { r: rowOf(target) + 1, c: colOf(target) + 1, num: numbers[target] };
    if (before.v) api.toast(api.t('hint.wrongCell', rc), { duration: 5000 });
    else api.toast(api.t(forced ? 'hint.ht.logic' : 'hint.ht.other', rc), { duration: 5000 });
    sel = target;
    return [{ i: target, before, after: { v: after, locked: true } }];
  }

  function isSolved() {
    for (let i = 0; i < n * n; i++) if ((state.cells[i].v === 1) !== !!solution[i]) return false;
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

  const twins = twinsOf(numbers, n);

  function render() {
    const s = api.settings();
    for (let i = 0; i < n * n; i++) {
      const cell = state.cells[i];
      const shaded = cell.v === 1;
      const dup = !shaded && twins[i].some((j) => state.cells[j].v !== 1);
      let cls = 'ht-cell';
      if (shaded) cls += ' shaded';
      else if (cell.v === 2) cls += ' circled';
      if (cell.locked) cls += ' hinted';
      if (i === sel) cls += ' sel';
      if (dup && s.autoCheck) cls += ' dup';
      if (s.autoCheck && wrongMark(i)) cls += ' err';
      if (cellEls[i].className !== cls) cellEls[i].className = cls;
      const word = shaded ? api.t('hitori.shaded') : cell.v === 2 ? api.t('hitori.circled') : api.t('cell.empty');
      cellEls[i].setAttribute('aria-label', `${api.t('cell.position', { r: rowOf(i) + 1, c: colOf(i) + 1 })}, ${numbers[i]}, ${word}`);
      cellEls[i].setAttribute('aria-selected', i === sel ? 'true' : 'false');
    }
  }

  return { state, render, hint, isSolved, onKey, destroy() { settle.destroy(); } };
}
