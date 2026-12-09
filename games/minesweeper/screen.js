import { h } from '../../utils/dom.js';
import { toolButton } from '../../components/ui.js';
import { ICONS } from '../../components/icons.js';
import { neighborsOf, numbersOf, floodFrom, deduce } from './solver.js';

// Cell state: { v: 0 hidden | 1 flag | 2 revealed | 3 exploded (a mine that was stepped on), fixed?: opened at the start, locked?: from hint }
// puzzle.solution[i] = 1 for a mine. The puzzle never needs a guess: a safe cell can always be found by logic.
// Tap reveals (or flags, in flag mode). Press and hold flags. Tap a number with enough flags to open its neighbors.

const HOLD_MS = 420;
const MINE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="5.5" fill="currentColor"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const FLAG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 21V3" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M7 3.5h11l-3 4.5 3 4.5H7z" fill="currentColor"/></svg>';

export function MinesweeperScreen({ puzzle, savedState, api, boardEl, toolsEl, controlsEl }) {
  const { n, solution, count, start } = puzzle;
  const nums = numbersOf(solution, n);
  const nb = neighborsOf(n);
  const state = savedState || {
    cells: Array.from({ length: n * n }, (_, i) => (start.includes(i) ? { v: 2, fixed: true } : { v: 0 })),
  };
  let sel = start.length ? start[0] : 0;
  let flagMode = false;

  const board = h('div', { class: 'ms-board', role: 'grid', 'aria-label': api.t('minesweeper.boardLabel', { n }), style: { '--n': n } });
  const cellEls = [];
  for (let i = 0; i < n * n; i++) {
    const el = h('div', { class: 'ms-cell', role: 'gridcell', dataset: { i: String(i) }, style: { '--d': `${(Math.floor(i / n) + (i % n)) * 30}ms` } });
    cellEls.push(el);
    board.append(el);
  }
  boardEl.append(board);

  const flagBtn = toolButton({ svg: ICONS.flag, label: api.t('minesweeper.flagMode'), onClick: () => { flagMode = !flagMode; flagBtn.setPressed(flagMode); }, toggle: true });
  toolsEl.append(flagBtn);
  const info = h('div', { class: 'ms-info', 'aria-live': 'polite' });
  controlsEl.append(info);

  // Press and hold flags; a quick tap reveals (or flags in flag mode).
  let hold = null;
  board.addEventListener('pointerdown', (e) => {
    const cell = e.target.closest('.ms-cell');
    if (!cell) return;
    e.preventDefault();
    const i = Number(cell.dataset.i);
    hold = { i, timer: setTimeout(() => { hold = { i, done: true }; toggleFlag(i); }, HOLD_MS) };
  });
  const release = (e) => {
    if (!hold) return;
    clearTimeout(hold.timer);
    const { i, done } = hold;
    hold = null;
    if (!done && e.type === 'pointerup') tap(i);
  };
  board.addEventListener('pointerup', release);
  board.addEventListener('pointercancel', release);
  board.addEventListener('pointerleave', release);

  const rowOf = (i) => Math.floor(i / n);
  const colOf = (i) => i % n;
  const flagsAround = (i) => nb[i].reduce((a, j) => a + (state.cells[j].v === 1 || state.cells[j].v === 3 ? 1 : 0), 0);

  // Reveals i and whatever a zero opens up. Returns patches; a mine stepped on is a mistake.
  function revealPatches(i, extra = []) {
    const open = (x) => state.cells[x].v === 2 || extra.includes(x);
    const patches = [];
    let boom = false;
    if (solution[i]) {
      patches.push({ i, before: state.cells[i], after: { v: 3 } });
      boom = true;
    } else {
      for (const j of floodFrom(i, nums, n, open)) {
        if (state.cells[j].v === 1 || state.cells[j].v === 3) continue;
        patches.push({ i: j, before: state.cells[j], after: { v: 2 } });
      }
    }
    return { patches, boom };
  }

  function tap(i) {
    if (i !== sel) {
      sel = i;
      api.haptic('select');
    }
    const cell = state.cells[i];
    if (flagMode && cell.v !== 2) return toggleFlag(i);
    if (cell.v === 1) return toggleFlag(i);
    if (cell.v === 3) return render();
    if (cell.v === 2) return chord(i);
    const { patches, boom } = revealPatches(i);
    if (patches.length) api.commit(patches, { mistake: boom });
  }

  // Tap a number that has all its flags: open every other neighbor at once.
  function chord(i) {
    if (nums[i] <= 0 || flagsAround(i) !== nums[i]) return render();
    const patches = [];
    let boom = false;
    const taken = [];
    for (const j of nb[i]) {
      if (state.cells[j].v !== 0 || taken.includes(j)) continue;
      const r = revealPatches(j, taken);
      for (const p of r.patches) { patches.push(p); taken.push(p.i); }
      boom = boom || r.boom;
    }
    if (patches.length) api.commit(patches, { mistake: boom });
  }

  function toggleFlag(i) {
    const cell = state.cells[i];
    if (cell.fixed || cell.locked || cell.v === 2 || cell.v === 3) return render();
    if (i !== sel) sel = i;
    api.haptic('select');
    api.commit([{ i, before: cell, after: { v: cell.v === 1 ? 0 : 1 } }], { mistake: false });
  }

  function hint() {
    const wrong = [];
    for (let i = 0; i < n * n; i++) if (state.cells[i].v === 1 && !solution[i] && !state.cells[i].locked) wrong.push(i);
    if (wrong.length) {
      const i = wrong.includes(sel) ? sel : wrong[0];
      api.toast(api.t('hint.wrongCell', { r: rowOf(i) + 1, c: colOf(i) + 1 }), { duration: 5000 });
      sel = i;
      return [{ i, before: state.cells[i], after: { v: 0 } }];
    }
    // What the board shows: revealed cells are known safe; correct flags and stepped-on mines are known mines.
    const known = new Int8Array(n * n).fill(-1);
    state.cells.forEach((c, i) => {
      if (c.v === 2) known[i] = 0;
      else if (c.v === 3 || (c.v === 1 && solution[i])) known[i] = 1;
    });
    const moves = deduce(known, nums, n, count, true).filter((d) => state.cells[d.i].v === 0 || (d.mine && state.cells[d.i].v === 0));
    const safe = moves.find((d) => !d.mine);
    const mine = moves.find((d) => d.mine);
    const pick = safe || mine;
    if (!pick) {
      // Cannot happen on a guess-free board; reveal any safe cell rather than leave the player stuck.
      const i = state.cells.findIndex((c, k) => c.v === 0 && !solution[k]);
      if (i < 0) return null;
      const { patches } = revealPatches(i);
      patches[0].after = { ...patches[0].after, locked: true };
      api.toast(api.t('hint.ms.other', { r: rowOf(i) + 1, c: colOf(i) + 1 }), { duration: 5000 });
      sel = i;
      return patches;
    }
    const i = pick.i;
    const params = {
      r: rowOf(i) + 1, c: colOf(i) + 1,
      sr: pick.src >= 0 ? rowOf(pick.src) + 1 : 0, sc: pick.src >= 0 ? colOf(pick.src) + 1 : 0,
      tr: pick.other >= 0 ? rowOf(pick.other) + 1 : 0, tc: pick.other >= 0 ? colOf(pick.other) + 1 : 0,
      num: pick.src >= 0 ? nums[pick.src] : 0,
    };
    api.toast(api.t(`hint.ms.${pick.rule}.${pick.mine ? 'mine' : 'safe'}`, params), { duration: 5000 });
    sel = i;
    if (pick.mine) return [{ i, before: state.cells[i], after: { v: 1, locked: true } }];
    const { patches } = revealPatches(i);
    patches[0].after = { ...patches[0].after, locked: true };
    return patches;
  }

  function isSolved() {
    for (let i = 0; i < n * n; i++) if (!solution[i] && state.cells[i].v !== 2) return false;
    return true;
  }

  function onKey(e) {
    const k = e.key;
    if (k === 'f' || k === 'F') {
      toggleFlag(sel);
      return true;
    }
    if (k === ' ' || k === 'Enter') {
      tap(sel);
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
    let marked = 0;
    for (let i = 0; i < n * n; i++) {
      const cell = state.cells[i];
      let cls = 'ms-cell';
      let html = '';
      let word = api.t('minesweeper.hidden');
      if (cell.v === 2) {
        cls += ' open';
        if (nums[i] > 0) { html = String(nums[i]); cls += ` n${nums[i]}`; word = api.t('minesweeper.near', { k: nums[i] }); }
        else word = api.t('cell.empty');
      } else if (cell.v === 3) {
        cls += ' boom';
        html = MINE;
        marked++;
        word = api.t('minesweeper.mine');
      } else if (cell.v === 1) {
        cls += ' flag';
        html = FLAG;
        marked++;
        word = api.t('minesweeper.flag');
        if (s.autoCheck && !solution[i]) cls += ' err';
      }
      if (cell.locked) cls += ' hinted';
      if (i === sel) cls += ' sel';
      if (cellEls[i].className !== cls) cellEls[i].className = cls;
      if (drawn[i] !== html) { cellEls[i].innerHTML = html; drawn[i] = html; }
      cellEls[i].setAttribute('aria-label', `${api.t('cell.position', { r: rowOf(i) + 1, c: colOf(i) + 1 })}, ${word}`);
      cellEls[i].setAttribute('aria-selected', i === sel ? 'true' : 'false');
    }
    info.textContent = api.t('minesweeper.left', { k: count - marked });
  }

  return { state, render, hint, isSolved, onKey, destroy() { if (hold) clearTimeout(hold.timer); } };
}
