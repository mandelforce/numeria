import { h } from '../../utils/dom.js';
import { createSettle } from '../../utils/settle.js';
import { propagate } from './solver.js';
import { explainBinairo } from './explain.js';

// Cell state: { v: 0 empty | 1 dark | 2 light, fixed?: given, locked?: from hint }
// Tap a cell to cycle empty -> dark -> light -> empty.

export function BinairoScreen({ puzzle, savedState, api, boardEl, controlsEl }) {
  const { n, solution } = puzzle;
  const half = n / 2;
  const state = savedState || {
    cells: puzzle.givens.map((v) => (v ? { v, fixed: true } : { v: 0 })),
  };

  let sel = state.cells.findIndex((c) => !c.v);
  if (sel < 0) sel = 0;

  const board = h('div', {
    class: 'bn-board',
    role: 'grid',
    'aria-label': api.t('binairo.boardLabel', { n }),
    style: { '--n': n },
  });
  const cellEls = [];
  for (let i = 0; i < n * n; i++) {
    const disc = h('span', { class: 'bn-disc' });
    const el = h('div', { class: 'bn-cell', role: 'gridcell', dataset: { i: String(i) }, style: { '--d': `${(Math.floor(i / n) + (i % n)) * 35}ms` } }, disc);
    cellEls.push(el);
    board.append(el);
  }
  board.addEventListener('pointerdown', (e) => {
    const cell = e.target.closest('.bn-cell');
    if (!cell) return;
    e.preventDefault();
    tap(Number(cell.dataset.i));
  });
  boardEl.append(board);

  const info = h('div', { class: 'bn-info', 'aria-live': 'polite' }, h('span', { class: 'bn-row' }), h('span', { class: 'bn-col' }));
  controlsEl.append(info);

  const rowOf = (i) => Math.floor(i / n);
  const colOf = (i) => i % n;
  const editable = (cell) => !cell.fixed && !cell.locked;

  function tap(i) {
    const cell = state.cells[i];
    if (i !== sel) {
      sel = i;
      api.haptic('select');
    }
    if (!editable(cell)) {
      render();
      return;
    }
    cycle(i);
  }

  // A light disc is reached through dark (empty → dark → light): see utils/settle.js.
  const settle = createSettle({ api, cells: () => state.cells, isWrong: (i) => state.cells[i].v !== 0 && state.cells[i].v !== solution[i] });

  function cycle(i) {
    const cell = state.cells[i];
    const v = (cell.v + 1) % 3;
    const wrong = v !== 0 && v !== solution[i];
    api.commit([{ i, before: cell, after: { v } }], { mistake: settle.step(i, wrong, (v + 1) % 3 === solution[i]) });
  }

  function setValue(v) {
    const cell = state.cells[sel];
    if (!editable(cell) || cell.v === v) return;
    api.commit([{ i: sel, before: cell, after: { v } }], { mistake: settle.step(sel, v !== 0 && v !== solution[sel], false) });
  }

  // Fix a wrong disc first; otherwise reveal one the rules already force
  // from the player's correct discs, or any empty cell.
  function hint() {
    const needs = (i) => editable(state.cells[i]) && state.cells[i].v !== solution[i];
    const wrong = [];
    for (let i = 0; i < n * n; i++) if (needs(i) && state.cells[i].v) wrong.push(i);
    let target = -1;
    if (wrong.length) target = wrong.includes(sel) ? sel : wrong[0];
    else {
      const known = state.cells.map((c, i) => (c.v === solution[i] ? c.v : 0));
      const deduced = known.slice();
      propagate(deduced, n);
      const forced = [];
      const open = [];
      for (let i = 0; i < n * n; i++) {
        if (!needs(i)) continue;
        open.push(i);
        if (deduced[i]) forced.push(i);
      }
      if (!open.length) return null;
      const pool = forced.length ? forced : open;
      target = pool.includes(sel) ? sel : pool[0];
    }
    const before = state.cells[target];
    const d = solution[target];
    const color = (v) => api.t(v === 1 ? 'binairo.dark' : 'binairo.light');
    const rc = { r: rowOf(target) + 1, c: colOf(target) + 1, color: color(d), other: color(3 - d) };
    if (before.v) api.toast(api.t('hint.wrongCell', rc), { duration: 5000 });
    else {
      const known = state.cells.map((c, i) => (c.v === solution[i] ? c.v : 0));
      const why = explainBinairo(known, n, target, d);
      const key = `hint.bn.${why.kind}`;
      api.toast(api.t(key, { ...rc, unit: api.t(why.unit === 'col' ? 'hint.unit.col' : 'hint.unit.row') }), { duration: 5000 });
    }
    sel = target;
    return [{ i: target, before, after: { v: d, locked: true } }];
  }

  function isSolved() {
    for (let i = 0; i < n * n; i++) if (state.cells[i].v !== solution[i]) return false;
    return true;
  }

  function onKey(e) {
    const k = e.key;
    if (k === '1' || k === '2' || k === '0') {
      setValue(Number(k));
      return true;
    }
    if (k === 'Backspace' || k === 'Delete') {
      setValue(0);
      return true;
    }
    if (k === ' ' || k === 'Enter') {
      if (editable(state.cells[sel])) cycle(sel);
      return true;
    }
    const r = rowOf(sel);
    const c = colOf(sel);
    const moves = {
      ArrowUp: [(r + n - 1) % n, c],
      ArrowDown: [(r + 1) % n, c],
      ArrowLeft: [r, (c + n - 1) % n],
      ArrowRight: [r, (c + 1) % n],
    };
    if (moves[k]) {
      sel = moves[k][0] * n + moves[k][1];
      api.haptic('select');
      render();
      return true;
    }
    return false;
  }

  function lineCounts(cells) {
    let dark = 0;
    let light = 0;
    for (const i of cells) {
      if (state.cells[i].v === 1) dark++;
      else if (state.cells[i].v === 2) light++;
    }
    return { dark, light };
  }

  function render() {
    const s = api.settings();
    for (let i = 0; i < n * n; i++) {
      const cell = state.cells[i];
      const el = cellEls[i];
      const wrong = s.autoCheck && cell.v && !cell.fixed && cell.v !== solution[i];
      let cls = 'bn-cell';
      if (cell.v === 1) cls += ' dark';
      else if (cell.v === 2) cls += ' light';
      if (cell.fixed) cls += ' given';
      if (cell.locked) cls += ' hinted';
      if (i === sel) cls += ' sel';
      else if (s.highlightArea && (rowOf(i) === rowOf(sel) || colOf(i) === colOf(sel))) cls += ' peer';
      if (wrong) cls += ' err';
      if (el.className !== cls) el.className = cls;
      const word = cell.v === 1 ? api.t('binairo.dark') : cell.v === 2 ? api.t('binairo.light') : api.t('cell.empty');
      el.setAttribute('aria-label', `${api.t('cell.position', { r: rowOf(i) + 1, c: colOf(i) + 1 })}, ${word}`);
      el.setAttribute('aria-selected', i === sel ? 'true' : 'false');
    }
    const r = rowOf(sel);
    const c = colOf(sel);
    const rowCells = Array.from({ length: n }, (_, k) => r * n + k);
    const colCells = Array.from({ length: n }, (_, k) => k * n + c);
    info.querySelector('.bn-row').textContent = api.t('binairo.rowInfo', { k: r + 1, ...lineCounts(rowCells), half });
    info.querySelector('.bn-col').textContent = api.t('binairo.colInfo', { k: c + 1, ...lineCounts(colCells), half });
  }

  return { state, render, hint, isSolved, onKey, destroy() { settle.destroy(); } };
}
