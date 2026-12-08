import { h, icon } from '../../utils/dom.js';
import { lineClue, lineSolve } from './solver.js';
import { explainNonogram } from './explain.js';

// Cell state: { v: 0 empty | 1 filled | 2 marked ✕, locked?: from hint }
// Gestures:
//   tap            fill (or ✕ in Mark mode); tapping the same state clears it
//   long-press     switch this gesture to ✕
//   drag           extend along the row or column where you started; only cells
//                  that were in the same state as the first cell change.
//                  A whole drag is one move for undo.

const LONG_PRESS_MS = 420;
const FILL = 1;
const CROSS = 2;

const SQUARE = '<svg viewBox="0 0 24 24" width="24" height="24" focusable="false"><rect x="4" y="4" width="16" height="16" rx="2.5" fill="currentColor"/></svg>';
const XMARK = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>';

export function NonogramScreen({ puzzle, savedState, api, boardEl, controlsEl }) {
  const { size: n, solution, clues } = puzzle;
  const state = savedState || { cells: solution.map(() => ({ v: 0 })) };

  let sel = 0;
  let mode = FILL;
  let gesture = null; // { pointerId, start, startV, target, axis, path: Set, timer }

  // Clue areas in cell units: row clues sit side by side, column clues stack.
  const maxRow = Math.max(...clues.rows.map((c) => c.length), 1);
  const maxCol = Math.max(...clues.cols.map((c) => c.length), 1);
  const kr = Math.round((maxRow * 0.78 + 0.35) * 100) / 100;
  const kc = Math.round((maxCol * 0.66 + 0.35) * 100) / 100;

  // ---------- board ----------
  const board = h('div', {
    class: 'ng-board',
    role: 'grid',
    'aria-label': api.t('nonogram.boardLabel', { n }),
    style: { '--n': n, '--kr': kr, '--kc': kc },
  });
  board.append(h('div', { class: 'ng-corner', 'aria-hidden': 'true' }));

  const colClueEls = [];
  for (let c = 0; c < n; c++) {
    const clue = clues.cols[c];
    const el = h(
      'div',
      { class: `ng-cc${c % 5 === 4 && c !== n - 1 ? ' g5' : ''}`, 'aria-label': api.t('nonogram.colClue', { c: c + 1, list: clue.join(' ') || '0' }) },
      (clue.length ? clue : [0]).map((v) => h('span', {}, String(v))),
    );
    colClueEls.push(el);
    board.append(el);
  }

  const rowClueEls = [];
  const cellEls = [];
  for (let r = 0; r < n; r++) {
    const clue = clues.rows[r];
    const rc = h(
      'div',
      { class: `ng-rc${r % 5 === 4 && r !== n - 1 ? ' g5' : ''}`, 'aria-label': api.t('nonogram.rowClue', { r: r + 1, list: clue.join(' ') || '0' }) },
      (clue.length ? clue : [0]).map((v) => h('span', {}, String(v))),
    );
    rowClueEls.push(rc);
    board.append(rc);
    for (let c = 0; c < n; c++) {
      const i = r * n + c;
      let edge = '';
      if (c % 5 === 4 && c !== n - 1) edge += ' g5r';
      if (r % 5 === 4 && r !== n - 1) edge += ' g5b';
      if (c === n - 1) edge += ' lc';
      if (r === n - 1) edge += ' lr';
      const el = h('div', { class: `ng-cell${edge}`, role: 'gridcell', dataset: { i: String(i), edge }, style: { '--d': `${(r + c) * 30}ms` } });
      cellEls.push(el);
      board.append(el);
    }
  }
  boardEl.classList.add('free-size');
  boardEl.append(board);

  // ---------- mode switch ----------
  const fillBtn = h('button', { type: 'button', class: 'ng-mode', 'aria-pressed': 'true', onClick: () => setMode(FILL) }, icon(SQUARE), h('span', {}, api.t('nonogram.fill')));
  const crossBtn = h('button', { type: 'button', class: 'ng-mode', 'aria-pressed': 'false', onClick: () => setMode(CROSS) }, icon(XMARK), h('span', {}, api.t('nonogram.mark')));
  controlsEl.append(
    h('div', { class: 'ng-modes', role: 'group', 'aria-label': api.t('nonogram.modeLabel') }, fillBtn, crossBtn),
    h('p', { class: 'ng-tip' }, api.t('nonogram.tip')),
  );

  function setMode(m) {
    if (mode === m) return;
    mode = m;
    api.haptic('toggle');
    render();
  }

  // ---------- gestures ----------
  const editable = (i) => !state.cells[i].locked;
  const cellAt = (x, y) => {
    const el = document.elementFromPoint(x, y);
    const cell = el && el.closest && el.closest('.ng-cell');
    return cell && board.contains(cell) ? Number(cell.dataset.i) : -1;
  };

  function targetFor(startV, m) {
    return startV === m ? 0 : m;
  }

  function linePath(a, b, axis) {
    const ar = Math.floor(a / n);
    const ac = a % n;
    const br = Math.floor(b / n);
    const bc = b % n;
    const out = [];
    if (axis === 'row') {
      const [lo, hi] = ac < bc ? [ac, bc] : [bc, ac];
      for (let c = lo; c <= hi; c++) out.push(ar * n + c);
    } else {
      const [lo, hi] = ar < br ? [ar, br] : [br, ar];
      for (let r = lo; r <= hi; r++) out.push(r * n + ac);
    }
    return out;
  }

  function onDown(e) {
    if (gesture || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const i = cellAt(e.clientX, e.clientY);
    if (i < 0) return;
    e.preventDefault();
    try {
      board.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    const startV = state.cells[i].v;
    gesture = {
      pointerId: e.pointerId,
      start: i,
      last: i,
      startV,
      kind: mode,
      target: targetFor(startV, mode),
      axis: null,
      path: [i],
      timer: null,
    };
    sel = i;
    // Long-press turns this gesture into marking ✕ (only matters in Fill mode).
    if (mode === FILL) {
      gesture.timer = setTimeout(() => {
        if (!gesture || gesture.axis) return;
        gesture.kind = CROSS;
        gesture.target = targetFor(startV, CROSS);
        api.haptic('toggle');
        render();
      }, LONG_PRESS_MS);
    }
    api.haptic('select');
    render();
  }

  function onMove(e) {
    if (!gesture || e.pointerId !== gesture.pointerId) return;
    const i = cellAt(e.clientX, e.clientY);
    if (i < 0 || i === gesture.last) return;
    const s = gesture.start;
    if (!gesture.axis) {
      if (i === s) return;
      const dr = Math.abs(Math.floor(i / n) - Math.floor(s / n));
      const dc = Math.abs((i % n) - (s % n));
      gesture.axis = dc >= dr ? 'row' : 'col';
      clearTimeout(gesture.timer);
    }
    // project the finger onto the locked axis
    const target = gesture.axis === 'row' ? Math.floor(s / n) * n + (i % n) : Math.floor(i / n) * n + (s % n);
    gesture.last = target;
    gesture.path = linePath(s, target, gesture.axis);
    sel = target;
    api.haptic('select');
    render();
  }

  function onUp(e) {
    if (!gesture || e.pointerId !== gesture.pointerId) return;
    clearTimeout(gesture.timer);
    const g = gesture;
    gesture = null;
    if (e.type === 'pointercancel') {
      render();
      return;
    }
    const patches = [];
    let mistake = false;
    for (const i of g.path) {
      const cell = state.cells[i];
      if (!editable(i) || cell.v !== g.startV || cell.v === g.target) continue;
      patches.push({ i, before: cell, after: { v: g.target } });
      if (g.target === FILL && solution[i] === 0) mistake = true;
      if (g.target === CROSS && solution[i] === 1) mistake = true;
    }
    if (patches.length) api.commit(patches, { mistake });
    else render();
  }

  board.addEventListener('pointerdown', onDown);
  board.addEventListener('pointermove', onMove);
  board.addEventListener('pointerup', onUp);
  board.addEventListener('pointercancel', onUp);
  board.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---------- keyboard ----------
  function applyKey(kind) {
    const cell = state.cells[sel];
    if (!editable(sel)) {
      api.haptic('error');
      return;
    }
    const target = targetFor(cell.v, kind);
    const mistake = (target === FILL && solution[sel] === 0) || (target === CROSS && solution[sel] === 1);
    api.commit([{ i: sel, before: cell, after: { v: target } }], { mistake });
  }

  function onKey(e) {
    const key = e.key;
    if (key === ' ' || key === 'Enter' || key === 'f' || key === 'F') {
      applyKey(FILL);
      return true;
    }
    if (key === 'x' || key === 'X') {
      applyKey(CROSS);
      return true;
    }
    if (key === 'Backspace' || key === 'Delete') {
      const cell = state.cells[sel];
      if (editable(sel) && cell.v) api.commit([{ i: sel, before: cell, after: { v: 0 } }]);
      return true;
    }
    const r = Math.floor(sel / n);
    const c = sel % n;
    const moves = {
      ArrowUp: [(r + n - 1) % n, c],
      ArrowDown: [(r + 1) % n, c],
      ArrowLeft: [r, (c + n - 1) % n],
      ArrowRight: [r, (c + 1) % n],
    };
    if (moves[key]) {
      sel = moves[key][0] * n + moves[key][1];
      api.haptic('select');
      render();
      return true;
    }
    return false;
  }

  // ---------- hints ----------
  // First fix a wrong cell. Otherwise reveal a cell that follows by line logic
  // from what the player has already got right.
  function hint() {
    const wrong = [];
    for (let i = 0; i < n * n; i++) {
      const v = state.cells[i].v;
      if (!editable(i)) continue;
      if ((v === FILL && solution[i] === 0) || (v === CROSS && solution[i] === 1)) wrong.push(i);
    }
    let target = -1;
    if (wrong.length) target = wrong.includes(sel) ? sel : wrong[0];
    else {
      const known = state.cells.map((c, i) => {
        if (c.v === FILL && solution[i] === 1) return 1;
        if (c.v === CROSS && solution[i] === 0) return 0;
        return -1;
      });
      const res = lineSolve(clues, n, n, known);
      const open = (i) => known[i] === -1 && solution[i] === 1 && state.cells[i].v !== FILL;
      const deducible = [];
      for (let i = 0; i < n * n; i++) if (open(i) && res.state[i] === 1) deducible.push(i);
      if (deducible.length) target = deducible.includes(sel) ? sel : deducible[0];
      else {
        for (let i = 0; i < n * n; i++) if (open(i)) {
          target = i;
          break;
        }
      }
    }
    if (target < 0) return null;
    sel = target;
    const before = state.cells[target];
    const rc = { r: Math.floor(target / n) + 1, c: (target % n) + 1 };
    if (before.v && (before.v === FILL) !== (solution[target] === 1)) api.toast(api.t('hint.wrongCell', rc), { duration: 5000 });
    else {
      const known = state.cells.map((c, i) => {
        if (c.v === FILL && solution[i] === 1) return 1;
        if (c.v === CROSS && solution[i] === 0) return 0;
        return -1;
      });
      const why = explainNonogram(clues, n, known, target);
      const unit = api.t(why.unit === 'col' ? 'hint.unit.col' : 'hint.unit.row');
      const k = why.unit === 'col' ? rc.c : rc.r;
      api.toast(api.t(`hint.ng.${why.kind}`, { ...rc, k, unit, clue: why.clue }), { duration: 5000 });
    }
    return [{ i: target, before, after: { v: solution[target] === 1 ? FILL : CROSS, locked: true } }];
  }

  function isSolved() {
    for (let i = 0; i < n * n; i++) {
      const filled = state.cells[i].v === FILL;
      if (filled !== (solution[i] === 1)) return false;
    }
    return true;
  }

  // ---------- render ----------
  function lineDone(cells, clue) {
    const got = lineClue(cells.map((c) => (c === FILL ? 1 : 0)));
    return got.length === clue.length && got.every((v, j) => v === clue[j]);
  }

  function render() {
    const s = api.settings();
    const selR = Math.floor(sel / n);
    const selC = sel % n;
    const preview = new Map();
    if (gesture) {
      for (const i of gesture.path) {
        const cell = state.cells[i];
        if (editable(i) && cell.v === gesture.startV) preview.set(i, gesture.target);
      }
    }

    for (let i = 0; i < n * n; i++) {
      const r = Math.floor(i / n);
      const c = i % n;
      const cell = state.cells[i];
      const v = preview.has(i) ? preview.get(i) : cell.v;
      let cls = 'ng-cell' + cellEls[i].dataset.edge;
      if (v === FILL) cls += ' f';
      else if (v === CROSS) cls += ' x';
      if (preview.has(i)) cls += ' pv';
      if (cell.locked) cls += ' hinted';
      if (i === sel) cls += ' sel';
      else if (s.highlightArea && (r === selR || c === selC)) cls += ' peer';
      if (s.autoCheck && !preview.has(i) && ((v === FILL && solution[i] === 0) || (v === CROSS && solution[i] === 1))) cls += ' err';
      if (cellEls[i].className !== cls) cellEls[i].className = cls;
      const label = api.t('cell.position', { r: r + 1, c: c + 1 }) + ', ' + api.t(v === FILL ? 'nonogram.filled' : v === CROSS ? 'nonogram.marked' : 'cell.empty');
      cellEls[i].setAttribute('aria-label', label);
    }

    const vals = state.cells.map((c) => c.v);
    for (let r = 0; r < n; r++) {
      const el = rowClueEls[r];
      el.classList.toggle('done', lineDone(vals.slice(r * n, r * n + n), clues.rows[r]));
      el.classList.toggle('on', r === selR);
    }
    for (let c = 0; c < n; c++) {
      const col = [];
      for (let r = 0; r < n; r++) col.push(vals[r * n + c]);
      const el = colClueEls[c];
      el.classList.toggle('done', lineDone(col, clues.cols[c]));
      el.classList.toggle('on', c === selC);
    }

    const active = gesture ? gesture.kind : mode;
    fillBtn.setAttribute('aria-pressed', active === FILL ? 'true' : 'false');
    crossBtn.setAttribute('aria-pressed', active === CROSS ? 'true' : 'false');
  }

  function destroy() {
    if (gesture) clearTimeout(gesture.timer);
    gesture = null;
  }

  return { state, render, hint, isSolved, onKey, destroy };
}
