import { h } from '../../utils/dom.js';
import { createSettle } from '../../utils/settle.js';

// Cell state: { v: 0 plain | 1 shaded | 2 marked empty, fixed?: given, locked?: from a hint }
// puzzle.solution[i] is 1 where the cell must be shaded. Tap a cell to cycle plain, shaded, marked empty.
// Row clues sit on the left and column clues on top. The weights 1..n run along the right and bottom edges:
// a shaded cell is worth its column number in its row and its row number in its column.

export function KakurasuScreen({ puzzle, savedState, api, boardEl }) {
  const { n, rowClues, colClues, givens, solution } = puzzle;
  const state = savedState || {
    cells: givens.map((g) => (g === 1 ? { v: 1, fixed: true } : g === 0 ? { v: 2, fixed: true } : { v: 0 })),
  };
  let sel = 0;

  const board = h('div', { class: 'kr-board', role: 'grid', 'aria-label': api.t('kakurasu.boardLabel', { n }), style: { '--n': n } });
  const rowEls = [];
  const colEls = [];
  const cellEls = [];
  const weight = (w) => h('div', { class: 'kr-weight', 'aria-hidden': 'true' }, String(w));
  board.append(h('div', { class: 'kr-corner', 'aria-hidden': 'true' }));
  for (let c = 0; c < n; c++) {
    const el = h('div', { class: 'kr-clue', 'aria-label': api.t('kakurasu.colClue', { c: c + 1, sum: colClues[c] }) }, String(colClues[c]));
    colEls.push(el);
    board.append(el);
  }
  board.append(h('div', { class: 'kr-corner', 'aria-hidden': 'true' }));
  for (let r = 0; r < n; r++) {
    const clue = h('div', { class: 'kr-clue', 'aria-label': api.t('kakurasu.rowClue', { r: r + 1, sum: rowClues[r] }) }, String(rowClues[r]));
    rowEls.push(clue);
    board.append(clue);
    for (let c = 0; c < n; c++) {
      const i = r * n + c;
      const el = h('div', { class: 'kr-cell', role: 'gridcell', dataset: { i: String(i) }, style: { '--d': `${(r + c) * 35}ms` } });
      cellEls.push(el);
      board.append(el);
    }
    board.append(weight(r + 1));
  }
  board.append(h('div', { class: 'kr-corner', 'aria-hidden': 'true' }));
  for (let c = 0; c < n; c++) board.append(weight(c + 1));
  board.append(h('div', { class: 'kr-corner', 'aria-hidden': 'true' }));
  board.addEventListener('pointerdown', (e) => {
    const cell = e.target.closest('.kr-cell');
    if (!cell) return;
    e.preventDefault();
    tap(Number(cell.dataset.i));
  });
  boardEl.append(board);

  const rowOf = (i) => Math.floor(i / n);
  const colOf = (i) => i % n;
  const frozen = (cell) => !!(cell.fixed || cell.locked);
  const wrongMark = (i) => {
    const v = state.cells[i].v;
    return (v === 1 && !solution[i]) || (v === 2 && !!solution[i]);
  };

  function tap(i) {
    if (i !== sel) {
      sel = i;
      api.haptic('select');
    }
    if (frozen(state.cells[i])) return render();
    set(i, (state.cells[i].v + 1) % 3, true);
  }

  // A tap on a cell whose answer is the second mark passes the first one: see utils/settle.js.
  const settle = createSettle({ api, cells: () => state.cells, isWrong: (i) => {
    const v = state.cells[i].v;
    return (v === 1 && !solution[i]) || (v === 2 && !!solution[i]);
  } });

  function set(i, v, cycling = false) {
    const cell = state.cells[i];
    if (frozen(cell) || cell.v === v) return;
    api.commit([{ i, before: cell, after: { v } }], { mistake: settle.step(i, (v === 1 && !solution[i]) || (v === 2 && !!solution[i]), cycling && v === 1 && !solution[i]) });
  }

  // Fix a wrong mark first, otherwise shade the needed cell in the line with the fewest left to find.
  function hint() {
    const wrong = [];
    for (let i = 0; i < n * n; i++) if (!frozen(state.cells[i]) && wrongMark(i)) wrong.push(i);
    let target;
    if (wrong.length) target = wrong.includes(sel) ? sel : wrong[0];
    else {
      const open = [];
      for (let i = 0; i < n * n; i++) if (solution[i] && state.cells[i].v !== 1 && !frozen(state.cells[i])) open.push(i);
      if (!open.length) return null;
      const left = (i) => Math.min(
        open.filter((j) => rowOf(j) === rowOf(i)).length,
        open.filter((j) => colOf(j) === colOf(i)).length,
      );
      target = open.includes(sel) ? sel : open.reduce((best, i) => (left(i) < left(best) ? i : best), open[0]);
    }
    const before = state.cells[target];
    const rc = { r: rowOf(target) + 1, c: colOf(target) + 1 };
    api.toast(api.t(wrong.length ? 'hint.wrongCell' : 'hint.ks.shade', rc), { duration: 5000 });
    sel = target;
    return [{ i: target, before, after: { v: solution[target] ? 1 : 2, locked: true } }];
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
    if (k === ' ' || k === 'Enter') {
      if (!frozen(state.cells[sel])) set(sel, (state.cells[sel].v + 1) % 3, true);
      return true;
    }
    if (k === 'Backspace' || k === 'Delete') {
      set(sel, 0);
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
    const rowSum = new Array(n).fill(0);
    const colSum = new Array(n).fill(0);
    for (let i = 0; i < n * n; i++) {
      if (state.cells[i].v === 1) {
        rowSum[rowOf(i)] += colOf(i) + 1;
        colSum[colOf(i)] += rowOf(i) + 1;
      }
    }
    for (let k = 0; k < n; k++) {
      const rc = `kr-clue${rowSum[k] === rowClues[k] ? ' met' : s.autoCheck && rowSum[k] > rowClues[k] ? ' over' : ''}`;
      const cc = `kr-clue${colSum[k] === colClues[k] ? ' met' : s.autoCheck && colSum[k] > colClues[k] ? ' over' : ''}`;
      if (rowEls[k].className !== rc) rowEls[k].className = rc;
      if (colEls[k].className !== cc) colEls[k].className = cc;
    }
    for (let i = 0; i < n * n; i++) {
      const cell = state.cells[i];
      let cls = 'kr-cell';
      if (cell.v === 1) cls += ' on';
      else if (cell.v === 2) cls += ' off';
      if (cell.locked) cls += ' hinted';
      if (i === sel) cls += ' sel';
      if (s.autoCheck && wrongMark(i)) cls += ' err';
      if (cellEls[i].className !== cls) cellEls[i].className = cls;
      const word = cell.v === 1 ? api.t('kakurasu.shaded') : cell.v === 2 ? api.t('kakurasu.markedEmpty') : api.t('cell.empty');
      cellEls[i].setAttribute('aria-label', `${api.t('cell.position', { r: rowOf(i) + 1, c: colOf(i) + 1 })}, ${word}`);
      cellEls[i].setAttribute('aria-selected', i === sel ? 'true' : 'false');
    }
  }

  return { state, render, hint, isSolved, onKey, destroy() { settle.destroy(); } };
}
