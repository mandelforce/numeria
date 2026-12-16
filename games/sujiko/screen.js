import { h } from '../../utils/dom.js';
import { toolButton } from '../../components/ui.js';
import { ICONS } from '../../components/icons.js';

// Cell state: { v: number (0 = empty), fixed?: given, locked?: from a hint }
// puzzle.solution[i] is the number that belongs in cell i. Circles sit where four cells meet and show the sum of
// those four. Select a cell, then tap a number in the row below; the row lists only the numbers not yet on the board.

export function SujikoScreen({ puzzle, savedState, api, boardEl, toolsEl, controlsEl }) {
  const { n, givens, circles, solution } = puzzle;
  const total = n * n;
  const state = savedState || { cells: givens.map((v) => (v ? { v, fixed: true } : { v: 0 })) };
  let sel = Math.max(0, givens.findIndex((v) => !v));
  let active = 0; // digit-first: the number a cell tap places (it stays active until tapped again)
  let typed = '';
  let typedTimer = null;

  const board = h('div', { class: `sj-board${n > 3 ? ' big' : ''}`, role: 'grid', 'aria-label': api.t('sujiko.boardLabel', { n }), style: { '--n': n } });
  const cellEls = [];
  for (let i = 0; i < total; i++) {
    const el = h('div', { class: 'sj-cell', role: 'gridcell', dataset: { i: String(i) }, style: { '--d': `${(Math.floor(i / n) + (i % n)) * 40}ms` } },
      h('span', { class: 'sj-num' }));
    cellEls.push(el);
    board.append(el);
  }
  const circleEls = circles.map((sum, k) => {
    const r = Math.floor(k / (n - 1));
    const c = k % (n - 1);
    const el = h('div', {
      class: 'sj-circle',
      'aria-label': api.t('sujiko.circleLabel', { sum, r: r + 1, c: c + 1 }),
      style: { left: `${((c + 1) / n) * 100}%`, top: `${((r + 1) / n) * 100}%` },
    }, String(sum));
    board.append(el);
    return el;
  });
  board.addEventListener('pointerdown', (e) => {
    const cell = e.target.closest('.sj-cell');
    if (!cell) return;
    e.preventDefault();
    tapCell(Number(cell.dataset.i));
  });
  boardEl.append(board);

  const eraseBtn = toolButton({ svg: ICONS.erase, label: api.t('tool.erase'), onClick: () => put(0) });
  toolsEl.append(eraseBtn);
  const chips = h('div', { class: 'hd-chips', role: 'group', 'aria-label': api.t('sujiko.chipsLabel') });
  controlsEl.append(chips);

  const frozen = (cell) => !!(cell.fixed || cell.locked);
  const rowOf = (i) => Math.floor(i / n);
  const colOf = (i) => i % n;
  const placed = () => new Set(state.cells.map((c) => c.v).filter(Boolean));
  const wrongAt = (i) => state.cells[i].v !== 0 && state.cells[i].v !== solution[i];
  const circleCells = (k) => {
    const i = Math.floor(k / (n - 1)) * n + (k % (n - 1));
    return [i, i + 1, i + n, i + n + 1];
  };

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

  // Fix a wrong number first. Otherwise find a circle with exactly one empty cell: its sum forces the number.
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
    for (let k = 0; k < circles.length; k++) {
      const empty = circleCells(k).filter((i) => !state.cells[i].v);
      if (empty.length === 1) {
        const i = empty[0];
        api.toast(api.t('hint.sj.forced', { r: rowOf(i) + 1, c: colOf(i) + 1, num: solution[i], sum: circles[k] }), { duration: 5000 });
        sel = i;
        return [{ i, before: state.cells[i], after: { v: solution[i], locked: true } }];
      }
    }
    const open = [];
    for (let i = 0; i < total; i++) if (!state.cells[i].v) open.push(i);
    if (!open.length) return null;
    const i = open.includes(sel) ? sel : open[0];
    api.toast(api.t('hint.sj.any', { r: rowOf(i) + 1, c: colOf(i) + 1, num: solution[i] }), { duration: 5000 });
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
    if (!missing.length) chips.append(h('span', { class: 'hd-allin' }, api.t('sujiko.allPlaced')));
  }

  function render() {
    const s = api.settings();
    const cur = state.cells[sel];
    for (let i = 0; i < total; i++) {
      const cell = state.cells[i];
      let cls = 'sj-cell';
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
    circles.forEach((sum, k) => {
      const cells = circleCells(k).map((i) => state.cells[i].v);
      const full = cells.every(Boolean);
      const now = cells.reduce((a, b) => a + b, 0);
      const cls = `sj-circle${full && now === sum ? ' met' : ''}${full && now !== sum && s.autoCheck ? ' bad' : ''}`;
      if (circleEls[k].className !== cls) circleEls[k].className = cls;
    });
    const have = placed();
    const missing = [];
    for (let v = 1; v <= total; v++) if (!have.has(v) || v === active) missing.push(v);
    renderChips(missing);
    eraseBtn.disabled = frozen(cur) || !cur.v;
  }

  return { state, render, hint, isSolved, onKey, destroy() { clearTimeout(typedTimer); } };
}
