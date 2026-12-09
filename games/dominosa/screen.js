import { h } from '../../utils/dom.js';
import { dims } from './solver.js';

// Cell state: { p: partner cell index, or -1 for none, locked?: placed by a hint }
// puzzle.solution[i] is the cell that cell i is joined to. Tap a cell, then a touching cell, to place a domino there.
// Tap a placed domino to take it back. The strip under the board lists every pairing and dims the ones you have placed.

export function DominosaScreen({ puzzle, savedState, api, boardEl, controlsEl }) {
  const { n, numbers, solution } = puzzle;
  const { rows, cols } = dims(n);
  const total = rows * cols;
  const state = savedState || { cells: numbers.map(() => ({ p: -1 })) };
  let sel = -1;

  boardEl.classList.add('free-size');
  const board = h('div', { class: 'dn-board', role: 'grid', 'aria-label': api.t('dominosa.boardLabel', { rows, cols }), style: { '--cols': cols, '--rows': rows } });
  const cellEls = [];
  for (let i = 0; i < total; i++) {
    const el = h('div', { class: 'dn-cell', role: 'gridcell', dataset: { i: String(i) }, style: { '--d': `${(Math.floor(i / cols) + (i % cols)) * 30}ms` } }, h('span', { class: 'dn-num' }, String(numbers[i])));
    cellEls.push(el);
    board.append(el);
  }
  board.addEventListener('pointerdown', (e) => {
    const cell = e.target.closest('.dn-cell');
    if (!cell) return;
    e.preventDefault();
    tap(Number(cell.dataset.i));
  });
  boardEl.append(board);

  const pairEls = new Map();
  const tracker = h('div', { class: 'dn-pairs', role: 'group', 'aria-label': api.t('dominosa.pairsLabel') });
  for (let a = 0; a <= n; a++) {
    for (let b = a; b <= n; b++) {
      const el = h('span', { class: 'dn-pair' }, `${a}·${b}`);
      pairEls.set(`${a}-${b}`, el);
      tracker.append(el);
    }
  }
  controlsEl.append(tracker);

  const adjacent = (a, b) => (Math.floor(a / cols) === Math.floor(b / cols) && Math.abs(a - b) === 1) || Math.abs(a - b) === cols;
  const pairOf = (a, b) => (numbers[a] < numbers[b] ? `${numbers[a]}-${numbers[b]}` : `${numbers[b]}-${numbers[a]}`);
  const rowOf = (i) => Math.floor(i / cols);
  const colOf = (i) => i % cols;
  const frozen = (cell) => !!cell.locked;

  function tap(i) {
    const cell = state.cells[i];
    if (cell.p >= 0) {
      sel = -1;
      if (frozen(cell)) return render();
      const j = cell.p;
      api.commit([{ i, before: cell, after: { p: -1 } }, { i: j, before: state.cells[j], after: { p: -1 } }]);
      return;
    }
    if (sel >= 0 && sel !== i && adjacent(sel, i) && state.cells[sel].p < 0) {
      const a = sel;
      sel = -1;
      api.commit(
        [{ i: a, before: state.cells[a], after: { p: i } }, { i, before: cell, after: { p: a } }],
        { mistake: solution[a] !== i },
      );
      return;
    }
    sel = sel === i ? -1 : i;
    api.haptic('select');
    render();
  }

  // Pairs that can only go in one place, given the dominoes already placed correctly.
  function forced() {
    const placed = new Set();
    for (let i = 0; i < total; i++) if (state.cells[i].p > i && solution[i] === state.cells[i].p) placed.add(pairOf(i, state.cells[i].p));
    const spots = new Map();
    for (let i = 0; i < total; i++) {
      if (state.cells[i].p >= 0) continue;
      for (const j of [i + 1, i + cols]) {
        if (j >= total || !adjacent(i, j) || state.cells[j].p >= 0) continue;
        const key = pairOf(i, j);
        if (placed.has(key)) continue;
        if (!spots.has(key)) spots.set(key, []);
        spots.get(key).push([i, j]);
      }
    }
    for (const [key, list] of spots) if (list.length === 1 && solution[list[0][0]] === list[0][1]) return { key, cells: list[0] };
    return null;
  }

  function hint() {
    // a wrong domino first: take it back
    for (let i = 0; i < total; i++) {
      const cell = state.cells[i];
      if (cell.p > i && !frozen(cell) && solution[i] !== cell.p) {
        const j = cell.p;
        api.toast(api.t('hint.dn.wrong', { r: rowOf(i) + 1, c: colOf(i) + 1 }), { duration: 5000 });
        sel = -1;
        return [{ i, before: cell, after: { p: -1 } }, { i: j, before: state.cells[j], after: { p: -1 } }];
      }
    }
    const open = [];
    for (let i = 0; i < total; i++) if (state.cells[i].p < 0 && solution[i] > i) open.push(i);
    if (!open.length) return null;
    const f = forced();
    let a;
    let b;
    if (f) {
      [a, b] = f.cells;
      const [x, y] = f.key.split('-');
      api.toast(api.t('hint.dn.forced', { x, y, r: rowOf(a) + 1, c: colOf(a) + 1 }), { duration: 5000 });
    } else {
      a = open.includes(sel) ? sel : open[0];
      b = solution[a];
      api.toast(api.t('hint.dn.any', { x: numbers[a], y: numbers[b], r: rowOf(a) + 1, c: colOf(a) + 1 }), { duration: 5000 });
    }
    sel = -1;
    return [{ i: a, before: state.cells[a], after: { p: b, locked: true } }, { i: b, before: state.cells[b], after: { p: a, locked: true } }];
  }

  function isSolved() {
    for (let i = 0; i < total; i++) if (state.cells[i].p !== solution[i]) return false;
    return true;
  }

  function onKey(e) {
    const k = e.key;
    const r = sel >= 0 ? rowOf(sel) : 0;
    const c = sel >= 0 ? colOf(sel) : 0;
    const moves = { ArrowUp: [(r + rows - 1) % rows, c], ArrowDown: [(r + 1) % rows, c], ArrowLeft: [r, (c + cols - 1) % cols], ArrowRight: [r, (c + 1) % cols] };
    if (moves[k]) {
      const next = moves[k][0] * cols + moves[k][1];
      if (sel >= 0 && state.cells[sel].p < 0 && state.cells[next].p < 0 && adjacent(sel, next) && e.shiftKey) return tap(next), true;
      sel = next;
      api.haptic('select');
      render();
      return true;
    }
    if (k === ' ' || k === 'Enter') {
      if (sel >= 0) tap(sel);
      return true;
    }
    return false;
  }

  function render() {
    const s = api.settings();
    const used = new Map();
    for (let i = 0; i < total; i++) {
      const cell = state.cells[i];
      if (cell.p > i) used.set(pairOf(i, cell.p), (used.get(pairOf(i, cell.p)) || 0) + 1);
    }
    for (let i = 0; i < total; i++) {
      const cell = state.cells[i];
      let cls = 'dn-cell';
      if (cell.p >= 0) {
        cls += ' placed';
        if (cell.p === i + 1) cls += ' j-r';
        else if (cell.p === i - 1) cls += ' j-l';
        else if (cell.p === i + cols) cls += ' j-d';
        else if (cell.p === i - cols) cls += ' j-u';
        if (cell.locked) cls += ' hinted';
        if (s.autoCheck && solution[i] !== cell.p && !cell.locked) cls += ' err';
        else if (s.autoCheck && used.get(pairOf(i, cell.p)) > 1) cls += ' dup';
      }
      if (i === sel) cls += ' sel';
      if (cellEls[i].className !== cls) cellEls[i].className = cls;
      const partner = cell.p >= 0 ? api.t('dominosa.joined', { r: rowOf(cell.p) + 1, c: colOf(cell.p) + 1 }) : api.t('cell.empty');
      cellEls[i].setAttribute('aria-label', `${api.t('cell.position', { r: rowOf(i) + 1, c: colOf(i) + 1 })}, ${numbers[i]}, ${partner}`);
      cellEls[i].setAttribute('aria-selected', i === sel ? 'true' : 'false');
    }
    pairEls.forEach((el, key) => {
      const cls = `dn-pair${used.get(key) ? ' used' : ''}`;
      if (el.className !== cls) el.className = cls;
    });
  }

  return { state, render, hint, isSolved, onKey, destroy() {} };
}
