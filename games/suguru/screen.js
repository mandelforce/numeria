import { h } from '../../utils/dom.js';
import { createKeypad } from '../../components/keypad.js';
import { toolButton } from '../../components/ui.js';
import { ICONS } from '../../components/icons.js';
import { logicSolveSuguru, layoutOf } from './solver.js';
import { POP } from '../../utils/sums.js';
import { explainSuguru } from './explain.js';

// Cell state: { v: 0..5, n: notes bitmask, fixed?: given, locked?: from hint }
// Thick lines mark region borders. A region of k cells holds 1..k; touching cells (diagonals too) differ.

export function SuguruScreen({ puzzle, savedState, api, boardEl, toolsEl, controlsEl }) {
  const { n, solution, regions } = puzzle;
  const { peers, size } = layoutOf(regions, n);
  const maxDigit = Math.max(...size);
  const state = savedState || {
    cells: puzzle.givens.map((v) => (v ? { v, n: 0, fixed: true } : { v: 0, n: 0 })),
  };

  let sel = state.cells.findIndex((c) => !c.v);
  if (sel < 0) sel = 0;
  let notesMode = false;

  // ---------- board ----------
  const board = h('div', {
    class: 'sg-board',
    role: 'grid',
    'aria-label': api.t('suguru.boardLabel', { n }),
    style: { '--n': n },
  });
  const borders = (i) => {
    const r = Math.floor(i / n);
    const c = i % n;
    let out = '';
    if (r === 0 || regions[i - n] !== regions[i]) out += ' bt';
    if (c === 0 || regions[i - 1] !== regions[i]) out += ' bl';
    if (r === n - 1) out += ' bb';
    if (c === n - 1) out += ' br';
    return out;
  };
  const cellEls = new Array(n * n);
  const lastHtml = new Array(n * n).fill(null);

  for (let i = 0; i < n * n; i++) {
    const el = h('div', {
      class: 'sg-cell' + borders(i),
      role: 'gridcell',
      dataset: { i: String(i) },
      style: { '--d': `${(Math.floor(i / n) + (i % n)) * 40}ms` },
    });
    cellEls[i] = el;
    board.append(el);
  }
  board.addEventListener('pointerdown', (e) => {
    const cell = e.target.closest('.sg-cell');
    if (!cell) return;
    e.preventDefault();
    tapCell(Number(cell.dataset.i));
  });
  boardEl.append(board);

  // ---------- tools & keypad ----------
  const notesBtn = toolButton({ svg: ICONS.pencil, label: api.t('tool.notes'), onClick: toggleNotes, toggle: true });
  toolsEl.append(notesBtn);
  const digits = Array.from({ length: maxDigit }, (_, k) => k + 1);
  const columns = maxDigit + 1;
  const keypad = createKeypad({ digits, onDigit: input, onErase: erase, onActive: () => render(), columns });
  controlsEl.append(keypad.el);

  // ---------- helpers ----------
  const rowOf = (i) => Math.floor(i / n);
  const colOf = (i) => i % n;
  const peersOf = (i) => peers[i];
  const editable = (cell) => !cell.fixed && !cell.locked;

  function select(i) {
    if (i === sel) return;
    sel = i;
    api.haptic('select');
    render();
  }

  // Digit-first input: with a digit active, tapping a cell selects it and enters that digit.
  // A filled cell is never overwritten by a different digit (that would hint which entries are right);
  // tapping one that holds the active digit clears it, as before.
  function tapCell(i) {
    select(i);
    const d = keypad.active;
    const cell = state.cells[i];
    if (d && sel === i && editable(cell) && (!cell.v || (cell.v === d && !notesMode))) input(d);
  }

  function toggleNotes() {
    notesMode = !notesMode;
    api.haptic('toggle');
    render();
  }

  function clearNotePatches(i, bit) {
    const out = [];
    for (const p of peersOf(i)) {
      const pc = state.cells[p];
      if (!pc.v && pc.n & bit) out.push({ i: p, before: pc, after: { ...pc, n: pc.n & ~bit } });
    }
    return out;
  }

  function input(d) {
    const cell = state.cells[sel];
    if (!editable(cell)) {
      api.haptic('error');
      return;
    }
    const s = api.settings();
    const bit = 1 << d;
    if (notesMode) {
      if (cell.v) {
        api.haptic('error');
        return;
      }
      api.commit([{ i: sel, before: cell, after: { ...cell, n: cell.n ^ bit } }]);
      return;
    }
    if (cell.v === d) {
      api.commit([{ i: sel, before: cell, after: { v: 0, n: 0 } }]);
      return;
    }
    const wrong = d !== solution[sel];
    const patches = [{ i: sel, before: cell, after: { v: d, n: 0 } }];
    if (s.autoClearNotes && !(wrong && s.autoCheck)) patches.push(...clearNotePatches(sel, bit));
    api.commit(patches, { mistake: wrong });
  }

  function erase() {
    const cell = state.cells[sel];
    if (!editable(cell) || (!cell.v && !cell.n)) return;
    api.commit([{ i: sel, before: cell, after: { v: 0, n: 0 } }]);
  }

  // Fix a wrong digit first; otherwise reveal a digit logic can reach from the player's correct entries.
  function hint() {
    const needs = (i) => editable(state.cells[i]) && state.cells[i].v !== solution[i];
    let target = -1;
    const wrong = [];
    for (let i = 0; i < n * n; i++) if (needs(i) && state.cells[i].v) wrong.push(i);
    if (wrong.length) target = wrong.includes(sel) ? sel : wrong[0];
    else {
      const known = state.cells.map((c, i) => (c.v === solution[i] ? c.v : 0));
      const { cand } = logicSolveSuguru(regions, n, known);
      const open = [];
      for (let i = 0; i < n * n; i++) if (needs(i)) open.push(i);
      if (!open.length) return null;
      open.sort((a, b) => POP[cand[a]] - POP[cand[b]]);
      target = needs(sel) && POP[cand[sel]] === 1 ? sel : open[0];
    }
    const d = solution[target];
    const before = state.cells[target];
    const rc = { r: rowOf(target) + 1, c: colOf(target) + 1, d };
    if (before.v) api.toast(api.t('hint.wrongCell', rc), { duration: 5000 });
    else {
      const known = state.cells.map((c, i) => (c.v === solution[i] ? c.v : 0));
      const why = explainSuguru(known, n, regions, target, d);
      api.toast(api.t(`hint.sg.${why.kind}`, rc), { duration: 5000 });
    }
    const patches = [{ i: target, before, after: { v: d, n: 0, locked: true } }];
    if (api.settings().autoClearNotes) patches.push(...clearNotePatches(target, 1 << d));
    sel = target;
    return patches;
  }

  function isSolved() {
    for (let i = 0; i < n * n; i++) if (state.cells[i].v !== solution[i]) return false;
    return true;
  }

  function onKey(e) {
    const k = e.key;
    const d = Number(k);
    if (d >= 1 && d <= maxDigit) {
      input(d);
      return true;
    }
    if (k === 'Backspace' || k === 'Delete' || k === '0') {
      erase();
      return true;
    }
    if (k === 'n' || k === 'N') {
      toggleNotes();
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
      select(moves[k][0] * n + moves[k][1]);
      return true;
    }
    return false;
  }

  // A digit d appears once in every region that has at least d cells.
  const regionsWith = (d) => size.filter((k) => k >= d).length;

  // ---------- render ----------
  function render() {
    const s = api.settings();
    const selVal = keypad.active || state.cells[sel].v;
    const counts = new Array(maxDigit + 1).fill(0);

    for (let i = 0; i < n * n; i++) {
      const cell = state.cells[i];
      if (cell.v) counts[cell.v]++;
      const el = cellEls[i];
      const wrong = s.autoCheck && cell.v && !cell.fixed && cell.v !== solution[i];
      let cls = 'sg-cell' + borders(i);
      if (cell.fixed) cls += ' given';
      if (cell.locked) cls += ' hinted';
      if (i === sel) cls += ' sel';
      else if (selVal && (s.highlightSame || keypad.active) && cell.v === selVal) cls += ' same';
      else if (s.highlightArea && (rowOf(i) === rowOf(sel) || colOf(i) === colOf(sel))) cls += ' peer';
      if (wrong) cls += ' err';
      if (el.className !== cls) el.className = cls;

      let content;
      let label = api.t('cell.position', { r: rowOf(i) + 1, c: colOf(i) + 1 }) + ', ';
      if (cell.v) {
        content = `<span class="sg-val">${cell.v}</span>`;
        label += String(cell.v);
      } else if (cell.n) {
        const list = [];
        let html = `<span class="sg-notes" style="--nc:3">`;
        for (let d = 1; d <= maxDigit; d++) {
          const on = cell.n & (1 << d);
          if (on) list.push(d);
          html += `<span>${on ? d : ''}</span>`;
        }
        content = html + '</span>';
        label += api.t('cell.notes', { list: list.join(' ') });
      } else {
        content = '';
        label += api.t('cell.empty');
      }
      if (lastHtml[i] !== content) {
        el.innerHTML = content;
        lastHtml[i] = content;
      }
      el.setAttribute('aria-label', label);
      el.setAttribute('aria-selected', i === sel ? 'true' : 'false');
    }

    notesBtn.setPressed(notesMode);
    keypad.update({
      notesMode,
      sub: (d) => String(Math.max(0, regions.length && regionsWith(d) - counts[d])),
      done: (d) => counts[d] >= regionsWith(d),
    });
  }

  return { state, render, hint, isSolved, onKey, destroy() {} };
}
