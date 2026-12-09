import { h } from '../../utils/dom.js';
import { createSettle } from '../../utils/settle.js';
import { propagate, layoutOf } from './solver.js';

// Cell state: { v: 0 empty | 1 tent | 2 grass (no tent), fixed?: tree, locked?: from hint }
// puzzle.grid[i] = 1 for a tree. puzzle.solution[i] = 1 where a tent goes.
// Tap a cell to cycle empty -> tent -> grass -> empty. Clues sit above each column and left of each row.

const TREE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2 5 11h4l-4 6h14l-4-6h4z" fill="currentColor"/><rect x="10.5" y="17" width="3" height="5" fill="currentColor"/></svg>';
const TENT = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3 2 20h20z" fill="currentColor"/><path d="M12 11l-3.5 9h7z" fill="var(--tent-door, #fff)"/></svg>';

export function TentsScreen({ puzzle, savedState, api, boardEl }) {
  const { n, grid, solution, rowClues, colClues } = puzzle;
  layoutOf(grid, n);
  const state = savedState || { cells: grid.map((g) => (g === 1 ? { v: 0, fixed: true } : { v: 0 })) };
  let sel = Math.max(0, grid.findIndex((g) => g !== 1));

  const board = h('div', { class: 'tn-board', role: 'grid', 'aria-label': api.t('tents.boardLabel', { n }), style: { '--n': n } });
  board.append(h('div', { class: 'tn-clue corner', 'aria-hidden': 'true' }));
  const colEls = colClues.map((c, k) => {
    const el = h('div', { class: 'tn-clue', 'aria-label': api.t('tents.colClue', { k: k + 1, v: c }) }, String(c));
    board.append(el);
    return el;
  });
  const rowEls = [];
  const cellEls = [];
  for (let r = 0; r < n; r++) {
    const el = h('div', { class: 'tn-clue', 'aria-label': api.t('tents.rowClue', { k: r + 1, v: rowClues[r] }) }, String(rowClues[r]));
    rowEls.push(el);
    board.append(el);
    for (let c = 0; c < n; c++) {
      const i = r * n + c;
      const cell = h('div', { class: 'tn-cell', role: 'gridcell', dataset: { i: String(i) }, style: { '--d': `${(r + c) * 35}ms` } });
      cellEls.push(cell);
      board.append(cell);
    }
  }
  board.addEventListener('pointerdown', (e) => {
    const cell = e.target.closest('.tn-cell');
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
        if (c.fixed) return;
        if (c.v === 1 && solution[i]) known[i] = 1;
        else if (c.v === 2 && !solution[i]) known[i] = 0;
      });
      const deduced = Int8Array.from(known);
      for (let i = 0; i < n * n; i++) if (grid[i] !== 1 && deduced[i] < 0 && !hasTreeNear(i)) deduced[i] = 0;
      propagate(deduced, grid, n, rowClues, colClues);
      const open = [];
      const sure = [];
      for (let i = 0; i < n * n; i++) {
        if (grid[i] === 1 || !solution[i] || state.cells[i].v === 1 || !editable(state.cells[i])) continue;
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
    else api.toast(api.t(forced ? 'hint.tn.logic' : 'hint.tn.other', rc), { duration: 5000 });
    sel = target;
    return [{ i: target, before, after: { v: solution[target] ? 1 : 2, locked: true } }];
  }

  function hasTreeNear(i) {
    return layoutOf(grid, n).side[i].some((j) => grid[j] === 1);
  }

  function isSolved() {
    for (let i = 0; i < n * n; i++) if (grid[i] !== 1 && (state.cells[i].v === 1) !== !!solution[i]) return false;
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

  const drawn = new Array(n * n).fill('');

  function render() {
    const s = api.settings();
    const rowCount = new Array(n).fill(0);
    const colCount = new Array(n).fill(0);
    state.cells.forEach((c, i) => {
      if (c.v === 1 && grid[i] !== 1) { rowCount[rowOf(i)]++; colCount[colOf(i)]++; }
    });
    const { near } = layoutOf(grid, n);
    for (let i = 0; i < n * n; i++) {
      const cell = state.cells[i];
      const el = cellEls[i];
      let cls = 'tn-cell';
      let mark = '';
      if (grid[i] === 1) {
        cls += ' tree';
        mark = TREE;
      } else {
        if (cell.v === 1) { cls += ' tent'; mark = TENT; if (near[i].some((j) => state.cells[j].v === 1 && grid[j] !== 1)) cls += ' clash'; }
        else if (cell.v === 2) cls += ' grass';
        if (cell.locked) cls += ' hinted';
        if (s.autoCheck && wrongMark(i)) cls += ' err';
        if (i === sel) cls += ' sel';
      }
      if (el.className !== cls) el.className = cls;
      if (drawn[i] !== mark) { el.innerHTML = mark; drawn[i] = mark; }
      const word = grid[i] === 1 ? api.t('tents.tree') : cell.v === 1 ? api.t('tents.tent') : cell.v === 2 ? api.t('tents.grass') : api.t('cell.empty');
      el.setAttribute('aria-label', `${api.t('cell.position', { r: rowOf(i) + 1, c: colOf(i) + 1 })}, ${word}`);
      el.setAttribute('aria-selected', i === sel ? 'true' : 'false');
    }
    const mark = (el, have, want) => {
      const cls = `tn-clue${have === want ? ' done' : have > want ? ' over' : ''}`;
      if (el.className !== cls) el.className = cls;
    };
    rowEls.forEach((el, r) => mark(el, rowCount[r], rowClues[r]));
    colEls.forEach((el, c) => mark(el, colCount[c], colClues[c]));
  }

  return { state, render, hint, isSolved, onKey, destroy() { settle.destroy(); } };
}
