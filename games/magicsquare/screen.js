import { h } from '../../utils/dom.js';
import { toolButton } from '../../components/ui.js';
import { ICONS } from '../../components/icons.js';
import { magicSum } from './solver.js';

// Cell state: { v: number (0 = empty), fixed?: given, locked?: from a hint }
// puzzle.solution[i] is the number that belongs in cell i. A badge at the end of every row and column, and two in the
// corner, shows the running sum of that line. Select a cell, then tap a number in the row below.

export function MagicSquareScreen({ puzzle, savedState, api, boardEl, toolsEl, controlsEl }) {
  const { n, givens, solution } = puzzle;
  const total = n * n;
  const target = magicSum(n);
  const state = savedState || { cells: givens.map((v) => (v ? { v, fixed: true } : { v: 0 })) };
  let sel = Math.max(0, givens.findIndex((v) => !v));
  let active = 0; // digit-first: the number a cell tap places (it stays active until tapped again)
  let typed = '';
  let typedTimer = null;

  // lines: rows, then columns, then the two diagonals
  const lines = [];
  for (let r = 0; r < n; r++) lines.push({ name: api.t('magicsquare.row', { k: r + 1 }), cells: Array.from({ length: n }, (_, c) => r * n + c) });
  for (let c = 0; c < n; c++) lines.push({ name: api.t('magicsquare.col', { k: c + 1 }), cells: Array.from({ length: n }, (_, r) => r * n + c) });
  lines.push({ name: api.t('magicsquare.diag'), cells: Array.from({ length: n }, (_, k) => k * n + k) });
  lines.push({ name: api.t('magicsquare.anti'), cells: Array.from({ length: n }, (_, k) => k * n + (n - 1 - k)) });

  const target_ = h('p', { class: 'mq-target' }, api.t('magicsquare.target', { sum: target }));
  const board = h('div', { class: `mq-board${n > 3 ? ' big' : ''}`, role: 'grid', 'aria-label': api.t('magicsquare.boardLabel', { n, sum: target }), style: { '--n': n } });
  const cellEls = [];
  for (let i = 0; i < total; i++) {
    const r = Math.floor(i / n);
    const c = i % n;
    const el = h('div', { class: 'mq-cell', role: 'gridcell', dataset: { i: String(i) }, style: { gridRow: String(r + 1), gridColumn: String(c + 1), '--d': `${(r + c) * 40}ms` } },
      h('span', { class: 'mq-num' }));
    cellEls.push(el);
    board.append(el);
  }
  const badgeEls = lines.map((line, k) => {
    const el = h('div', { class: 'mq-sum', 'aria-hidden': 'true' });
    if (k < n) { el.style.gridRow = String(k + 1); el.style.gridColumn = String(n + 1); }
    else if (k < 2 * n) { el.style.gridRow = String(n + 1); el.style.gridColumn = String(k - n + 1); }
    else {
      // the two diagonals share the corner: one above the other
      el.classList.add('diag');
      el.style.gridRow = String(n + 1);
      el.style.gridColumn = String(n + 1);
      el.dataset.part = k === 2 * n ? 'main' : 'anti';
    }
    return el;
  });
  const corner = h('div', { class: 'mq-corner', style: { gridRow: String(n + 1), gridColumn: String(n + 1) } }, badgeEls[2 * n], badgeEls[2 * n + 1]);
  badgeEls.slice(0, 2 * n).forEach((el) => board.append(el));
  board.append(corner);
  board.addEventListener('pointerdown', (e) => {
    const cell = e.target.closest('.mq-cell');
    if (!cell) return;
    e.preventDefault();
    tapCell(Number(cell.dataset.i));
  });
  // The target line makes the content taller than the square slot, so the slot sizes to its content.
  boardEl.classList.add('free-size');
  const wrap = h('div', { class: 'mq-wrap' }, target_, board);
  boardEl.append(wrap);
  // The target line sits above the board, so the board gets the slot height minus that line.
  const fitTarget = () => wrap.style.setProperty('--mq-top', `${target_.offsetHeight}px`);
  const ro = new ResizeObserver(fitTarget);
  ro.observe(target_);

  const eraseBtn = toolButton({ svg: ICONS.erase, label: api.t('tool.erase'), onClick: () => put(0) });
  toolsEl.append(eraseBtn);
  const chips = h('div', { class: 'hd-chips', role: 'group', 'aria-label': api.t('magicsquare.chipsLabel') });
  controlsEl.append(chips);

  const frozen = (cell) => !!(cell.fixed || cell.locked);
  const rowOf = (i) => Math.floor(i / n);
  const colOf = (i) => i % n;
  const placed = () => new Set(state.cells.map((c) => c.v).filter(Boolean));
  const wrongAt = (i) => state.cells[i].v !== 0 && state.cells[i].v !== solution[i];

  function select(i) {
    if (i !== sel) {
      sel = i;
      api.haptic('select');
    }
    render();
  }

  // Digit-first input. A chip tap activates its number (and, with nothing active before, also puts it in the
  // selected cell). Each number exists once, so a cell tap with a number active MOVES it there if it is already on
  // the board. A filled cell is never overwritten by another number; tapping the cell that holds it clears it.
  function pressChip(v) {
    const was = active;
    active = was === v ? 0 : v;
    if (!was && active) put(v);
    render();
  }

  function tapCell(i) {
    select(i);
    const v = active;
    const cell = state.cells[i];
    if (!v || frozen(cell)) return;
    if (cell.v === v) return put(0);
    if (cell.v) return;
    const from = state.cells.findIndex((c) => c.v === v);
    if (from < 0) return put(v);
    if (frozen(state.cells[from])) return;
    api.commit(
      [
        { i: from, before: state.cells[from], after: { v: 0 } },
        { i, before: cell, after: { v } },
      ],
      { mistake: v !== solution[i] },
    );
  }

  function put(v) {
    const cell = state.cells[sel];
    if (frozen(cell) || cell.v === v) return;
    if (v && placed().has(v)) return;
    api.commit([{ i: sel, before: cell, after: { v } }], { mistake: v !== 0 && v !== solution[sel] });
  }

  // Fix a wrong number first. Otherwise find a line with exactly one empty cell: its sum forces the number.
  // If none, reveal any empty cell.
  function hint() {
    const wrong = [];
    for (let i = 0; i < total; i++) if (!frozen(state.cells[i]) && wrongAt(i)) wrong.push(i);
    if (wrong.length) {
      const i = wrong.includes(sel) ? sel : wrong[0];
      api.toast(api.t('hint.wrongCell', { r: rowOf(i) + 1, c: colOf(i) + 1 }), { duration: 5000 });
      sel = i;
      return [{ i, before: state.cells[i], after: { v: solution[i], locked: true } }];
    }
    for (const line of lines) {
      const empty = line.cells.filter((i) => !state.cells[i].v);
      if (empty.length === 1) {
        const i = empty[0];
        const need = solution[i];
        api.toast(api.t('magicsquare.hint.forced', { name: line.name, need, sum: target, r: rowOf(i) + 1, c: colOf(i) + 1, num: need }), { duration: 5000 });
        sel = i;
        return [{ i, before: state.cells[i], after: { v: need, locked: true } }];
      }
    }
    const open = [];
    for (let i = 0; i < total; i++) if (!state.cells[i].v) open.push(i);
    if (!open.length) return null;
    const i = open.includes(sel) ? sel : open[0];
    api.toast(api.t('magicsquare.hint.any', { r: rowOf(i) + 1, c: colOf(i) + 1, num: solution[i] }), { duration: 5000 });
    sel = i;
    return [{ i, before: state.cells[i], after: { v: solution[i], locked: true } }];
  }

  function isSolved() {
    for (let i = 0; i < total; i++) if (state.cells[i].v !== solution[i]) return false;
    return true;
  }

  function flushTyped() {
    clearTimeout(typedTimer);
    const v = Number(typed);
    typed = '';
    if (v >= 1 && v <= total) put(v);
    render();
  }

  function onKey(e) {
    const k = e.key;
    if (/^[0-9]$/.test(k)) {
      typed += k;
      clearTimeout(typedTimer);
      if (Number(typed) * 10 > total || typed.length >= String(total).length) flushTyped();
      else typedTimer = setTimeout(flushTyped, 700);
      return true;
    }
    if (k === 'Backspace' || k === 'Delete') {
      put(0);
      return true;
    }
    const r = rowOf(sel);
    const c = colOf(sel);
    const moves = { ArrowUp: [(r + n - 1) % n, c], ArrowDown: [(r + 1) % n, c], ArrowLeft: [r, (c + n - 1) % n], ArrowRight: [r, (c + 1) % n] };
    if (moves[k]) {
      select(moves[k][0] * n + moves[k][1]);
      return true;
    }
    return false;
  }

  let chipKey = '';
  function renderChips(missing) {
    const key = `${missing.join(',')}|${active}`;
    if (key === chipKey) return;
    chipKey = key;
    chips.replaceChildren(
      ...missing.map((v) => h('button', { type: 'button', class: `hd-chip${v === active ? ' active' : ''}`, 'aria-pressed': v === active ? 'true' : 'false', 'aria-label': String(v), onClick: () => pressChip(v) }, String(v))),
    );
    if (!missing.length) chips.append(h('span', { class: 'hd-allin' }, api.t('magicsquare.allPlaced')));
  }

  function render() {
    const s = api.settings();
    const cur = state.cells[sel];
    for (let i = 0; i < total; i++) {
      const cell = state.cells[i];
      let cls = 'mq-cell';
      if (cell.fixed) cls += ' given';
      if (cell.locked) cls += ' hinted';
      if (i === sel) cls += ' sel';
      else if (active && cell.v === active) cls += ' same';
      if (s.autoCheck && wrongAt(i)) cls += ' err';
      const el = cellEls[i];
      if (el.className !== cls) el.className = cls;
      const text = cell.v ? String(cell.v) : '';
      if (el.firstChild.textContent !== text) el.firstChild.textContent = text;
      el.setAttribute('aria-label', `${api.t('cell.position', { r: rowOf(i) + 1, c: colOf(i) + 1 })}, ${cell.v || api.t('cell.empty')}`);
      el.setAttribute('aria-selected', i === sel ? 'true' : 'false');
    }
    lines.forEach((line, k) => {
      const vals = line.cells.map((i) => state.cells[i].v);
      const full = vals.every(Boolean);
      const sum = vals.reduce((a, b) => a + b, 0);
      const el = badgeEls[k];
      const diag = k >= 2 * n;
      const cls = `mq-sum${diag ? ' diag' : ''}${full && sum === target ? ' met' : ''}${full && sum !== target && s.autoCheck ? ' bad' : ''}${sum === 0 ? ' none' : ''}`;
      if (el.className !== cls) el.className = cls;
      const arrow = diag ? (k === 2 * n ? '↘ ' : '↗ ') : '';
      const text = `${arrow}${sum}`;
      if (el.textContent !== text) el.textContent = text;
    });
    const have = placed();
    const missing = [];
    for (let v = 1; v <= total; v++) if (!have.has(v) || v === active) missing.push(v);
    renderChips(missing);
    eraseBtn.disabled = frozen(cur) || !cur.v;
  }

  return { state, render, hint, isSolved, onKey, destroy() { clearTimeout(typedTimer); ro.disconnect(); } };
}
