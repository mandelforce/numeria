import { h } from '../../utils/dom.js';
import { createKeypad } from '../../components/keypad.js';
import { toolButton } from '../../components/ui.js';
import { ICONS } from '../../components/icons.js';
import { logicSolveKenKen, satisfies, prepare } from './solver.js';
import { explainKenKen, cageLabel } from './explain.js';
import { POP } from '../../utils/sums.js';

// Cell state: { v: 0..n, n: notes bitmask, fixed?: one-cell cage, locked?: from hint }
// Cages are drawn with heavy borders; the target and operation sit in the cage's first cell.

export function KenKenScreen({ puzzle, savedState, api, boardEl, toolsEl, controlsEl }) {
  const { n, solution, cages } = puzzle;
  const prepared = prepare(cages, n);
  const cageOf = new Int16Array(n * n);
  cages.forEach((cage, k) => cage.cells.forEach((i) => (cageOf[i] = k)));

  const state = savedState || {
    cells: Array.from({ length: n * n }, (_, i) => {
      const cage = cages[cageOf[i]];
      return cage.op === '=' ? { v: cage.target, n: 0, fixed: true } : { v: 0, n: 0 };
    }),
  };

  let sel = state.cells.findIndex((c) => !c.v);
  if (sel < 0) sel = 0;
  let notesMode = false;

  // ---------- board ----------
  const board = h('div', {
    class: 'kn-board',
    role: 'grid',
    'aria-label': api.t('kenken.boardLabel', { n }),
    style: { '--n': n },
  });
  const cellEls = new Array(n * n);
  const lastHtml = new Array(n * n).fill(null);
  const labelEls = new Array(cages.length).fill(null);

  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n);
    const c = i % n;
    const k = cageOf[i];
    let edges = '';
    if (r === 0 || cageOf[i - n] !== k) edges += ' bt';
    if (r === n - 1 || cageOf[i + n] !== k) edges += ' bb';
    if (c === 0 || cageOf[i - 1] !== k) edges += ' bl';
    if (c === n - 1 || cageOf[i + 1] !== k) edges += ' br';
    const el = h('div', {
      class: `kn-cell${edges}`,
      role: 'gridcell',
      dataset: { i: String(i), edges },
      style: { '--d': `${(r + c) * 40}ms` },
    });
    cellEls[i] = el;
    if (cages[k].cells[0] === i && cages[k].op !== '=') {
      const label = h('span', { class: 'kn-label', 'aria-hidden': 'true' }, cageLabel(cages[k]));
      labelEls[k] = label;
      el.append(label);
    }
    board.append(el);
  }
  board.addEventListener('pointerdown', (e) => {
    const cell = e.target.closest('.kn-cell');
    if (!cell) return;
    e.preventDefault();
    tapCell(Number(cell.dataset.i));
  });
  boardEl.append(board);

  // ---------- tools & keypad ----------
  const notesBtn = toolButton({ svg: ICONS.pencil, label: api.t('tool.notes'), onClick: toggleNotes, toggle: true });
  toolsEl.append(notesBtn);
  const digits = Array.from({ length: n }, (_, k) => k + 1);
  const columns = n + 1 <= 5 ? n + 1 : Math.ceil((n + 1) / 2);
  const keypad = createKeypad({ digits, onDigit: input, onErase: erase, onActive: () => render(), columns });
  controlsEl.append(keypad.el);

  // ---------- helpers ----------
  const rowOf = (i) => Math.floor(i / n);
  const colOf = (i) => i % n;
  const peersOf = (i) => {
    const out = [];
    for (let k = 0; k < n; k++) {
      const a = rowOf(i) * n + k;
      const b = k * n + colOf(i);
      if (a !== i) out.push(a);
      if (b !== i) out.push(b);
    }
    return out;
  };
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
      const { cand } = logicSolveKenKen(cages, n, known, prepared);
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
      const why = explainKenKen(known, n, cages, target, d);
      const key = why.kind === 'hidden' ? `hint.hidden.${why.unit}` : why.kind === 'naked' ? 'hint.naked2' : `hint.kn.${why.kind}`;
      api.toast(api.t(key, { ...rc, cage: why.cage }), { duration: 5000 });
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
    if (d >= 1 && d <= n) {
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

  // ---------- render ----------
  function render() {
    const s = api.settings();
    const selVal = keypad.active || state.cells[sel].v;
    const selCage = cageOf[sel];
    const counts = new Array(n + 1).fill(0);

    for (let i = 0; i < n * n; i++) {
      const cell = state.cells[i];
      if (cell.v) counts[cell.v]++;
      const el = cellEls[i];
      const wrong = s.autoCheck && cell.v && !cell.fixed && cell.v !== solution[i];
      let cls = `kn-cell${el.dataset.edges}`;
      if (cell.fixed) cls += ' given';
      if (cell.locked) cls += ' hinted';
      if (i === sel) cls += ' sel';
      else if (selVal && (s.highlightSame || keypad.active) && cell.v === selVal) cls += ' same';
      else if (cageOf[i] === selCage) cls += ' incage';
      else if (s.highlightArea && (rowOf(i) === rowOf(sel) || colOf(i) === colOf(sel))) cls += ' peer';
      if (wrong) cls += ' err';
      if (el.className !== cls) el.className = cls;

      const cage = cages[cageOf[i]];
      let content;
      let label = api.t('cell.position', { r: rowOf(i) + 1, c: colOf(i) + 1 }) + ', ';
      if (cell.v) {
        content = `<span class="kn-val">${cell.v}</span>`;
        label += String(cell.v);
      } else if (cell.n) {
        const list = [];
        let html = `<span class="kn-notes" style="--nc:${n <= 4 ? 2 : 3}">`;
        for (let d = 1; d <= n; d++) {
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
      if (cage.op !== '=') label += `, ${api.t('kenken.cageAria', { target: cage.target, op: api.t(`kenken.op.${cage.op}`) })}`;
      if (lastHtml[i] !== content) {
        // Keep the cage label; replace only the value part.
        for (const child of Array.from(el.children)) if (!child.classList.contains('kn-label')) child.remove();
        el.insertAdjacentHTML('beforeend', content);
        lastHtml[i] = content;
      }
      el.setAttribute('aria-label', label);
      el.setAttribute('aria-selected', i === sel ? 'true' : 'false');
    }

    // A cage label turns red when the cage is full and misses its target.
    cages.forEach((cage, k) => {
      const labelEl = labelEls[k];
      if (!labelEl) return;
      const vals = cage.cells.map((i) => state.cells[i].v);
      const full = vals.every(Boolean);
      labelEl.classList.toggle('bad', s.autoCheck && full && !satisfies(cage.op, cage.target, vals));
      labelEl.classList.toggle('on', k === selCage);
    });

    notesBtn.setPressed(notesMode);
    keypad.update({
      notesMode,
      sub: (d) => String(Math.max(0, n - counts[d])),
      done: (d) => counts[d] >= n,
    });
  }

  return { state, render, hint, isSolved, onKey, destroy() {} };
}
