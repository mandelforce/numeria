import { explainPlacement } from './explain.js';
import { h } from '../../utils/dom.js';
import { createKeypad } from '../../components/keypad.js';
import { toolButton, confirmDialog } from '../../components/ui.js';
import { ICONS } from '../../components/icons.js';
import { PEERS, rowOf, colOf } from './solver.js';

// Cell state: { v: 0..9, n: notes bitmask (bit d = note d), fixed?: given, locked?: from hint }
//
// createSudokuScreen(options) builds the GameScreen for Sudoku and its variants.
//   options.boardLabelKey   i18n key for the board's accessible name
// If puzzle.cages is present ([{ cells, sum }]), the screen also draws Killer
// cages: dashed outlines, the sum in each cage's first cell, the cage in the
// highlight and in note clearing, and a bar showing the selected cage's sum.

export function createSudokuScreen({ boardLabelKey = 'sudoku.boardLabel' } = {}) {
  return function SudokuScreen({ puzzle, savedState, api, boardEl, toolsEl, controlsEl }) {
    const { givens, solution } = puzzle;
    const cages = puzzle.cages || null;
    const state = savedState || {
      cells: givens.map((v) => (v ? { v, n: 0, fixed: true } : { v: 0, n: 0 })),
    };

    // Peers: row, column and box, plus the cage when there is one.
    const cageOf = new Int16Array(81).fill(-1);
    if (cages) cages.forEach((cage, k) => cage.cells.forEach((i) => (cageOf[i] = k)));
    const peers = PEERS.map((list, i) => {
      if (!cages) return list;
      const set = new Set(list);
      for (const j of cages[cageOf[i]].cells) if (j !== i) set.add(j);
      return [...set];
    });
    const peerSets = peers.map((list) => new Set(list));

    let sel = state.cells.findIndex((c) => !c.v);
    if (sel < 0) sel = 0;
    let notesMode = false;

    // ---------- board ----------
    const board = h('div', {
      class: `sd-board${cages ? ' killer' : ''}`,
      role: 'grid',
      'aria-label': api.t(boardLabelKey),
    });
    const cellEls = [];
    const contentEls = [];
    const sumEls = new Map(); // cage index -> sum label
    const lastHtml = new Array(81).fill(null);
    for (let i = 0; i < 81; i++) {
      const r = rowOf(i);
      const c = colOf(i);
      let edge = '';
      if (c % 3 === 2 && c !== 8) edge += ' bx-r';
      if (r % 3 === 2 && r !== 8) edge += ' bx-b';
      const content = h('span', { class: 'sd-content' });
      const el = h('div', {
        class: `sd-cell${edge}`,
        role: 'gridcell',
        dataset: { i: String(i), edge },
        style: { '--d': `${(r + c) * 35}ms` },
      });
      if (cages) {
        const k = cageOf[i];
        const same = (j) => j >= 0 && j < 81 && cageOf[j] === k;
        let sides = '';
        if (r === 0 || !same(i - 9)) sides += ' t';
        if (c === 8 || !same(i + 1)) sides += ' r';
        if (r === 8 || !same(i + 9)) sides += ' b';
        if (c === 0 || !same(i - 1)) sides += ' l';
        const overlay = h('span', { class: `ks-cage${sides}`, 'aria-hidden': 'true' });
        el.append(overlay);
        if (cages[k].cells[0] === i) {
          const label = h('span', { class: 'ks-sum', 'aria-hidden': 'true' }, String(cages[k].sum));
          el.append(label);
          el.classList.add('has-sum');
          sumEls.set(k, label);
        }
      }
      el.append(content);
      cellEls.push(el);
      contentEls.push(content);
      board.append(el);
    }
    board.addEventListener('pointerdown', (e) => {
      const cell = e.target.closest('.sd-cell');
      if (!cell) return;
      e.preventDefault();
      tapCell(Number(cell.dataset.i));
    });
    boardEl.append(board);

    // ---------- tools & keypad ----------
    const fillBtn = toolButton({ svg: ICONS.fill, label: api.t('tool.fillNotes'), onClick: fillNotes });
    const notesBtn = toolButton({ svg: ICONS.pencil, label: api.t('tool.notes'), onClick: toggleNotes, toggle: true });
    toolsEl.append(notesBtn, fillBtn);

    const cageInfo = cages ? h('div', { class: 'kk-runbar', 'aria-live': 'polite' }, h('span', { class: 'kk-run' })) : null;
    const keypad = createKeypad({ onDigit: input, onErase: erase, onActive: () => render() });
    if (cageInfo) controlsEl.append(cageInfo);
    controlsEl.append(keypad.el);

    // ---------- actions ----------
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

    const editable = (cell) => !cell.fixed && !cell.locked;

    // Pencil in every digit that no peer already uses, in one undoable move.
    function fillNotePatches() {
      const patches = [];
      state.cells.forEach((cell, i) => {
        if (cell.v || !editable(cell)) return;
        let mask = 0;
        for (let d = 1; d <= 9; d++) mask |= 1 << d;
        for (const p of peers[i]) if (state.cells[p].v) mask &= ~(1 << state.cells[p].v);
        if (mask !== cell.n) patches.push({ i, before: cell, after: { ...cell, n: mask } });
      });
      return patches;
    }

    // Asks first, because an accidental tap is easy to make and hard to untangle after more moves.
    async function fillNotes() {
      const preview = fillNotePatches();
      if (!preview.length) return api.toast(api.t('tool.fillNotesNone'));
      const replacing = preview.some((p) => p.before.n);
      const ok = await confirmDialog({
        title: api.t('tool.fillNotesTitle'),
        body: api.t(replacing ? 'tool.fillNotesReplace' : 'tool.fillNotesBody'),
        confirmLabel: api.t('tool.fillNotes'),
      });
      if (!ok) return;
      api.commit(fillNotePatches());
    }

    function clearNotePatches(i, bit) {
      const out = [];
      for (const p of peers[i]) {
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
        // Tapping the same number again clears it.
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

    const filledPeers = (i) => peers[i].reduce((n, p) => n + (state.cells[p].v ? 1 : 0), 0);

    // Killer: the last empty cell of a cage whose other cells are right is forced by the cage sum.
    const cageForced = (i) => !!cages && !state.cells[i].v && cages[cageOf[i]].cells.every((j) => j === i || state.cells[j].v === solution[j]);

    function hint() {
      const wrongOrEmpty = (i) => editable(state.cells[i]) && state.cells[i].v !== solution[i];
      let target = wrongOrEmpty(sel) ? sel : -1;
      if (target < 0) {
        const options = [];
        for (let i = 0; i < 81; i++) if (wrongOrEmpty(i)) options.push(i);
        if (!options.length) return null;
        // Prefer wrong entries, then the cell with the most filled peers.
        // Among empty cells, prefer ones a named technique (single) can explain.
        const values = state.cells.map((x) => x.v);
        const easy = (i) => (state.cells[i].v || explainPlacement(values, i, solution[i]).kind === 'other' ? 0 : 1);
        const cage = (i) => (cageForced(i) ? 1 : 0);
        options.sort((a, b) => (state.cells[b].v ? 1 : 0) - (state.cells[a].v ? 1 : 0) || cage(b) - cage(a) || easy(b) - easy(a) || filledPeers(b) - filledPeers(a));
        target = options[0];
      }
      const d = solution[target];
      const before = state.cells[target];
      const rc = { r: Math.floor(target / 9) + 1, c: (target % 9) + 1, d };
      if (before.v) api.toast(api.t('hint.wrong', rc), { duration: 5000 });
      else if (cageForced(target)) api.toast(api.t('hint.cage', { ...rc, sum: cages[cageOf[target]].sum }), { duration: 5000 });
      else {
        const why = explainPlacement(state.cells.map((x) => x.v), target, d);
        const key = why.kind === 'hidden' ? `hint.hidden.${why.unit}` : `hint.${why.kind}`;
        api.toast(api.t(key, rc), { duration: 5000 });
      }
      const patches = [{ i: target, before, after: { v: d, n: 0, locked: true } }];
      if (api.settings().autoClearNotes) patches.push(...clearNotePatches(target, 1 << d));
      sel = target;
      return patches;
    }

    function isSolved() {
      for (let i = 0; i < 81; i++) if (state.cells[i].v !== solution[i]) return false;
      return true;
    }

    function onKey(e) {
      const k = e.key;
      if (k >= '1' && k <= '9') {
        input(Number(k));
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
        ArrowUp: [(r + 8) % 9, c],
        ArrowDown: [(r + 1) % 9, c],
        ArrowLeft: [r, (c + 8) % 9],
        ArrowRight: [r, (c + 1) % 9],
      };
      if (moves[k]) {
        const [nr, nc] = moves[k];
        select(nr * 9 + nc);
        return true;
      }
      return false;
    }

    // ---------- render ----------
    function cageStatus(k) {
      let total = 0;
      let filled = 0;
      for (const j of cages[k].cells) {
        if (state.cells[j].v) {
          total += state.cells[j].v;
          filled++;
        }
      }
      const size = cages[k].cells.length;
      const over = total > cages[k].sum || (filled === size && total !== cages[k].sum);
      return { total, filled, size, over };
    }

    function render() {
      const s = api.settings();
      const selCell = state.cells[sel];
      const selVal = keypad.active || (selCell ? selCell.v : 0);
      const counts = new Array(10).fill(0);
      const selCage = cages ? cageOf[sel] : -1;

      for (let i = 0; i < 81; i++) {
        const cell = state.cells[i];
        const el = cellEls[i];
        if (cell.v) counts[cell.v]++;

        const wrong = s.autoCheck && cell.v && !cell.fixed && cell.v !== solution[i];
        let cls = 'sd-cell' + el.dataset.edge;
        if (cell.fixed) cls += ' given';
        if (cell.locked) cls += ' hinted';
        if (sumEls.has(cageOf[i]) && cages[cageOf[i]].cells[0] === i) cls += ' has-sum';
        if (selCage >= 0 && cageOf[i] === selCage) cls += ' in-cage';
        if (i === sel) cls += ' sel';
        else if (selVal && (s.highlightSame || keypad.active) && cell.v === selVal) cls += ' same';
        else if (s.highlightArea && peerSets[sel].has(i)) cls += ' peer';
        if (wrong) cls += ' err';
        if (el.className !== cls) el.className = cls;

        let content;
        let label = api.t('cell.position', { r: rowOf(i) + 1, c: colOf(i) + 1 }) + ', ';
        if (cages && cages[cageOf[i]].cells[0] === i) label += api.t('killer.cageLabel', { sum: cages[cageOf[i]].sum, n: cages[cageOf[i]].cells.length }) + ', ';
        if (cell.v) {
          content = `<span class="sd-val">${cell.v}</span>`;
          label += String(cell.v);
        } else if (cell.n) {
          const list = [];
          let html = '<span class="sd-notes">';
          for (let d = 1; d <= 9; d++) {
            const on = cell.n & (1 << d);
            if (on) list.push(d);
            const hit = on && (s.highlightSame || keypad.active) && d === selVal;
            html += `<span${hit ? ' class="hit"' : ''}>${on ? d : ''}</span>`;
          }
          content = html + '</span>';
          label += api.t('cell.notes', { list: list.join(' ') });
        } else {
          content = '';
          label += api.t('cell.empty');
        }
        if (lastHtml[i] !== content) {
          contentEls[i].innerHTML = content;
          lastHtml[i] = content;
        }
        el.setAttribute('aria-label', label);
        el.setAttribute('aria-selected', i === sel ? 'true' : 'false');
      }

      if (cages) {
        for (const [k, label] of sumEls) {
          const st = cageStatus(k);
          label.classList.toggle('over', s.autoCheck && st.over);
          label.classList.toggle('on', k === selCage);
        }
        const st = cageStatus(selCage);
        const base = api.t('killer.cageInfo', { sum: cages[selCage].sum, n: st.size });
        const left = cages[selCage].sum - st.total;
        cageInfo.firstChild.textContent =
          st.filled && st.filled < st.size ? `${base} · ${api.t('killer.left', { n: left })}` : base;
      }

      notesBtn.setPressed(notesMode);
      keypad.update({
        notesMode,
        sub: (d) => String(Math.max(0, 9 - counts[d])),
        done: (d) => counts[d] >= 9,
      });
    }

    return { state, render, hint, isSolved, onKey, destroy() {} };
  };
}

export const SudokuScreen = createSudokuScreen();
