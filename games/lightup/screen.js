import { h } from '../../utils/dom.js';
import { createSettle } from '../../utils/settle.js';
import { BLACK, WHITE, propagate, layoutOf } from './solver.js';

// Cell state: { v: 0 empty | 1 bulb | 2 dot (no bulb here), fixed?: black cell, locked?: from hint }
// puzzle.grid[i]: -1 white, 0..4 numbered black cell, 5 plain black cell. puzzle.solution[i] = 1 where a bulb goes.
// Tap a white cell to cycle empty -> bulb -> dot -> empty.

export function LightUpScreen({ puzzle, savedState, api, boardEl }) {
  const { n, grid, solution } = puzzle;
  const { see } = layoutOf(grid, n);
  const state = savedState || {
    cells: grid.map((g) => (g === WHITE ? { v: 0 } : { v: 0, fixed: true })),
  };
  let sel = Math.max(0, grid.indexOf(WHITE));

  const board = h('div', { class: 'lu-board', role: 'grid', 'aria-label': api.t('lightup.boardLabel', { n }), style: { '--n': n } });
  const cellEls = [];
  for (let i = 0; i < n * n; i++) {
    const black = grid[i] !== WHITE;
    const el = h('div', { class: 'lu-cell', role: 'gridcell', dataset: { i: String(i) }, style: { '--d': `${(Math.floor(i / n) + (i % n)) * 35}ms` } },
      h('span', { class: 'lu-mark' }, black && grid[i] < BLACK ? String(grid[i]) : ''));
    cellEls.push(el);
    board.append(el);
  }
  board.addEventListener('pointerdown', (e) => {
    const cell = e.target.closest('.lu-cell');
    if (!cell) return;
    e.preventDefault();
    tap(Number(cell.dataset.i));
  });
  boardEl.append(board);

  const rowOf = (i) => Math.floor(i / n);
  const colOf = (i) => i % n;
  const editable = (cell) => !cell.fixed && !cell.locked;
  const wrongMark = (i) => {
    const v = state.cells[i].v;
    return !state.cells[i].fixed && ((v === 1 && !solution[i]) || (v === 2 && !!solution[i]));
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
      propagate(deduced, grid, n);
      const open = [];
      const sure = [];
      for (let i = 0; i < n * n; i++) {
        if (grid[i] !== WHITE || !solution[i] || state.cells[i].v === 1 || !editable(state.cells[i])) continue;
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
    else api.toast(api.t(forced ? 'hint.lu.logic' : 'hint.lu.other', rc), { duration: 5000 });
    sel = target;
    return [{ i: target, before, after: { v: solution[target] ? 1 : 2, locked: true } }];
  }

  function isSolved() {
    for (let i = 0; i < n * n; i++) if (grid[i] === WHITE && (state.cells[i].v === 1) !== !!solution[i]) return false;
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
    const bulbs = new Set();
    state.cells.forEach((c, i) => { if (c.v === 1 && grid[i] === WHITE) bulbs.add(i); });
    for (let i = 0; i < n * n; i++) {
      const cell = state.cells[i];
      const el = cellEls[i];
      let cls = 'lu-cell';
      if (grid[i] !== WHITE) {
        cls += ' black';
        if (grid[i] < BLACK) {
          let around = 0;
          for (const j of [i - n, i + n, i - 1, i + 1]) if (bulbs.has(j) && Math.abs(colOf(j) - colOf(i)) <= 1) around++;
          if (s.autoCheck && around > grid[i]) cls += ' over';
          else if (around === grid[i]) cls += ' done';
        }
        el.className !== cls && (el.className = cls);
        el.setAttribute('aria-label', `${api.t('cell.position', { r: rowOf(i) + 1, c: colOf(i) + 1 })}, ${grid[i] < BLACK ? api.t('lightup.wall', { k: grid[i] }) : api.t('lightup.wallPlain')}`);
        continue;
      }
      const lit = bulbs.has(i) || see[i].some((j) => bulbs.has(j));
      if (lit) cls += ' lit';
      if (cell.v === 1) cls += ' bulb';
      else if (cell.v === 2) cls += ' dot';
      if (cell.locked) cls += ' hinted';
      if (i === sel) cls += ' sel';
      if (cell.v === 1 && see[i].some((j) => bulbs.has(j))) cls += ' clash';
      if (s.autoCheck && wrongMark(i)) cls += ' err';
      if (el.className !== cls) el.className = cls;
      const word = cell.v === 1 ? api.t('lightup.bulb') : cell.v === 2 ? api.t('lightup.dot') : api.t('cell.empty');
      el.setAttribute('aria-label', `${api.t('cell.position', { r: rowOf(i) + 1, c: colOf(i) + 1 })}, ${word}${lit && cell.v !== 1 ? `, ${api.t('lightup.lit')}` : ''}`);
      el.setAttribute('aria-selected', i === sel ? 'true' : 'false');
    }
  }

  return { state, render, hint, isSolved, onKey, destroy() { settle.destroy(); } };
}
