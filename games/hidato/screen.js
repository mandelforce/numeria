import { h } from '../../utils/dom.js';
import { toolButton } from '../../components/ui.js';
import { ICONS } from '../../components/icons.js';
import { around } from './solver.js';

// Cell state: { v: number (0 = empty), fixed?: given, locked?: from a hint }
// puzzle.solution[i] is the number that belongs in cell i. Select a cell, then tap a number in the row below.
// The row lists only numbers not yet on the board, and highlights the ones that fit next to the selected cell.

export function HidatoScreen({ puzzle, savedState, api, boardEl, toolsEl, controlsEl }) {
  const { n, givens, solution } = puzzle;
  const total = n * n;
  const state = savedState || { cells: givens.map((v) => (v ? { v, fixed: true } : { v: 0 })) };
  let sel = givens.findIndex((v) => !v);
  if (sel < 0) sel = 0;
  let active = 0; // digit-first: the number a cell tap places (it stays active until tapped again)
  let typed = '';
  let typedTimer = null;

  const board = h('div', { class: 'hd-board', role: 'grid', 'aria-label': api.t('hidato.boardLabel', { n }), style: { '--n': n } });
  const cellEls = [];
  for (let i = 0; i < total; i++) {
    const el = h('div', { class: 'hd-cell', role: 'gridcell', dataset: { i: String(i) }, style: { '--d': `${(Math.floor(i / n) + (i % n)) * 35}ms` } },
      h('span', { class: 'hd-num' }));
    cellEls.push(el);
    board.append(el);
  }
  board.addEventListener('pointerdown', (e) => {
    const cell = e.target.closest('.hd-cell');
    if (!cell) return;
    e.preventDefault();
    tapCell(Number(cell.dataset.i));
  });
  boardEl.append(board);

  const eraseBtn = toolButton({ svg: ICONS.erase, label: api.t('tool.erase'), onClick: () => erase() });
  toolsEl.append(eraseBtn);
  const chips = h('div', { class: 'hd-chips', role: 'group', 'aria-label': api.t('hidato.chipsLabel') });
  controlsEl.append(chips);

  const frozen = (cell) => !!(cell.fixed || cell.locked);
  const placed = () => new Set(state.cells.map((c) => c.v).filter(Boolean));
  const rowOf = (i) => Math.floor(i / n);
  const colOf = (i) => i % n;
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
  function erase() {
    put(0);
  }

  // Fix a wrong number first. Otherwise place the lowest missing number that sits next to a number already
  // on the board (so it can be explained), and say which neighbor it follows.
  function hint() {
    const wrong = [];
    for (let i = 0; i < total; i++) if (!frozen(state.cells[i]) && wrongAt(i)) wrong.push(i);
    if (wrong.length) {
      const i = wrong.includes(sel) ? sel : wrong[0];
      const rc = { r: rowOf(i) + 1, c: colOf(i) + 1 };
      api.toast(api.t('hint.wrongCell', rc), { duration: 5000 });
      sel = i;
      return [{ i, before: state.cells[i], after: { v: solution[i], locked: true } }];
    }
    const have = new Set(state.cells.filter((c) => c.v).map((c) => c.v));
    const posOf = new Array(total + 2).fill(-1);
    solution.forEach((v, i) => { posOf[v] = i; });
    let pick = -1;
    let anchor = 0;
    for (let k = 2; k < total && pick < 0; k++) {
      if (have.has(k)) continue;
      if (have.has(k - 1)) { pick = k; anchor = k - 1; }
      else if (have.has(k + 1)) { pick = k; anchor = k + 1; }
    }
    if (pick < 0) {
      for (let k = 1; k <= total; k++) if (!have.has(k)) { pick = k; break; }
    }
    if (pick < 0) return null;
    const i = posOf[pick];
    const rc = { num: pick, r: rowOf(i) + 1, c: colOf(i) + 1, other: anchor };
    api.toast(api.t(anchor ? 'hint.hd.next' : 'hint.hd.any', rc), { duration: 5000 });
    sel = i;
    return [{ i, before: state.cells[i], after: { v: pick, locked: true } }];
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
      erase();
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
  function renderChips(missing, suggested) {
    const key = `${missing.join(',')}|${[...suggested].join(',')}|${active}`;
    if (key === chipKey) return;
    chipKey = key;
    chips.replaceChildren(
      ...missing.map((v) =>
        h('button', { type: 'button', class: `hd-chip${suggested.has(v) ? ' sugg' : ''}${v === active ? ' active' : ''}`, 'aria-pressed': v === active ? 'true' : 'false', 'aria-label': String(v), onClick: () => pressChip(v) }, String(v))),
    );
    if (!missing.length) chips.append(h('span', { class: 'hd-allin' }, api.t('hidato.allPlaced')));
  }

  function render() {
    const s = api.settings();
    const cur = state.cells[sel];
    const near = new Set(around(sel, n));
    for (let i = 0; i < total; i++) {
      const cell = state.cells[i];
      let cls = 'hd-cell';
      if (cell.fixed) cls += ' given';
      if (cell.locked) cls += ' hinted';
      if (i === sel) cls += ' sel';
      else if (active && cell.v === active) cls += ' same';
      else if (near.has(i)) cls += ' near';
      if (cur.v && cell.v && (cell.v === cur.v + 1 || cell.v === cur.v - 1) && i !== sel) cls += ' chain';
      if (s.autoCheck && wrongAt(i)) cls += ' err';
      const el = cellEls[i];
      if (el.className !== cls) el.className = cls;
      const num = el.firstChild;
      const text = cell.v ? String(cell.v) : '';
      if (num.textContent !== text) num.textContent = text;
      el.setAttribute('aria-label', `${api.t('cell.position', { r: rowOf(i) + 1, c: colOf(i) + 1 })}, ${cell.v || api.t('cell.empty')}`);
      el.setAttribute('aria-selected', i === sel ? 'true' : 'false');
    }
    const have = placed();
    const missing = [];
    for (let v = 1; v <= total; v++) if (!have.has(v) || v === active) missing.push(v);
    // numbers that would continue the chain from a neighbor of the selected cell
    const suggested = new Set();
    for (const j of near) {
      const v = state.cells[j].v;
      if (!v) continue;
      if (!have.has(v + 1)) suggested.add(v + 1);
      if (!have.has(v - 1)) suggested.add(v - 1);
    }
    renderChips(missing, suggested);
    eraseBtn.disabled = frozen(cur) || !cur.v;
  }

  return { state, render, hint, isSolved, onKey, destroy() { clearTimeout(typedTimer); } };
}
