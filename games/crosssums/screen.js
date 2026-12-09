import { h } from '../../utils/dom.js';

// Cell state: { v: 0 plain | 1 crossed out | 2 kept (given), fixed?: given, locked?: from a hint }
// puzzle.solution[i] is 1 where the digit must be crossed out. Tap a digit to cross it out or bring it back.
// A fixed or locked plain cell is shown ringed: it is known to stay.

export function CrossSumsScreen({ puzzle, savedState, api, boardEl }) {
  const { n, digits, rowSums, colSums, givens, solution } = puzzle;
  const state = savedState || {
    cells: digits.map((_, i) => (givens[i] === 1 ? { v: 1, fixed: true } : givens[i] === 0 ? { v: 2, fixed: true } : { v: 0 })),
  };
  let sel = 0;

  const board = h('div', { class: 'cs-board', role: 'grid', 'aria-label': api.t('crosssums.boardLabel', { n }), style: { '--n': n + 1 } });
  const colClues = [];
  const rowClues = [];
  board.append(h('div', { class: 'cs-corner', 'aria-hidden': 'true' }));
  for (let c = 0; c < n; c++) {
    const el = h('div', { class: 'cs-clue' }, String(colSums[c]));
    colClues.push(el);
    board.append(el);
  }
  const cellEls = [];
  for (let r = 0; r < n; r++) {
    const clue = h('div', { class: 'cs-clue' }, String(rowSums[r]));
    rowClues.push(clue);
    board.append(clue);
    for (let c = 0; c < n; c++) {
      const i = r * n + c;
      const el = h('div', { class: 'cs-cell', role: 'gridcell', dataset: { i: String(i) }, style: { '--d': `${(r + c) * 35}ms` } },
        h('span', { class: 'cs-num' }, String(digits[i])));
      cellEls.push(el);
      board.append(el);
    }
  }
  board.addEventListener('pointerdown', (e) => {
    const cell = e.target.closest('.cs-cell');
    if (!cell) return;
    e.preventDefault();
    tap(Number(cell.dataset.i));
  });
  boardEl.append(board);

  const rowOf = (i) => Math.floor(i / n);
  const colOf = (i) => i % n;
  const frozen = (cell) => !!(cell.fixed || cell.locked);
  const wrongCross = (i) => state.cells[i].v === 1 && !solution[i];

  function tap(i) {
    if (i !== sel) {
      sel = i;
      api.haptic('select');
    }
    const cell = state.cells[i];
    if (frozen(cell)) return render();
    set(i, cell.v === 1 ? 0 : 1);
  }

  function set(i, v) {
    const cell = state.cells[i];
    if (frozen(cell) || cell.v === v) return;
    api.commit([{ i, before: cell, after: { v } }], { mistake: v === 1 && !solution[i] });
  }

  // Fix a wrong cross first, otherwise cross out the needed digit in the line that has the fewest left.
  function hint() {
    const wrong = [];
    for (let i = 0; i < n * n; i++) if (!frozen(state.cells[i]) && wrongCross(i)) wrong.push(i);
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
    const rc = { r: rowOf(target) + 1, c: colOf(target) + 1, num: digits[target] };
    if (before.v === 1 && !solution[target]) api.toast(api.t('hint.wrongCell', rc), { duration: 5000 });
    else api.toast(api.t('hint.cs.cross', rc), { duration: 5000 });
    sel = target;
    return [{ i: target, before, after: { v: solution[target] ? 1 : 0, locked: true } }];
  }

  function isSolved() {
    for (let i = 0; i < n * n; i++) if ((state.cells[i].v === 1) !== !!solution[i]) return false;
    return true;
  }

  function onKey(e) {
    const k = e.key;
    if (k === ' ' || k === 'Enter' || k === 'x' || k === 'X') {
      const cell = state.cells[sel];
      if (!frozen(cell)) set(sel, cell.v === 1 ? 0 : 1);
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
      if (state.cells[i].v !== 1) {
        rowSum[rowOf(i)] += digits[i];
        colSum[colOf(i)] += digits[i];
      }
    }
    for (let k = 0; k < n; k++) {
      rowClues[k].className = `cs-clue${rowSum[k] === rowSums[k] ? ' met' : s.autoCheck && rowSum[k] < rowSums[k] ? ' over' : ''}`;
      colClues[k].className = `cs-clue${colSum[k] === colSums[k] ? ' met' : s.autoCheck && colSum[k] < colSums[k] ? ' over' : ''}`;
    }
    for (let i = 0; i < n * n; i++) {
      const cell = state.cells[i];
      let cls = 'cs-cell';
      if (cell.v === 1) cls += ' crossed';
      else if (cell.v === 2 || (cell.locked && cell.v === 0)) cls += ' kept';
      if (cell.locked) cls += ' hinted';
      if (i === sel) cls += ' sel';
      if (s.autoCheck && wrongCross(i)) cls += ' err';
      if (cellEls[i].className !== cls) cellEls[i].className = cls;
      const word = cell.v === 1 ? api.t('crosssums.crossed') : cell.v === 2 || cell.locked ? api.t('crosssums.kept') : api.t('cell.empty');
      cellEls[i].setAttribute('aria-label', `${api.t('cell.position', { r: rowOf(i) + 1, c: colOf(i) + 1 })}, ${digits[i]}, ${word}`);
      cellEls[i].setAttribute('aria-selected', i === sel ? 'true' : 'false');
    }
  }

  return { state, render, hint, isSolved, onKey, destroy() {} };
}
