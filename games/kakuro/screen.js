import { h } from '../../utils/dom.js';
import { createKeypad } from '../../components/keypad.js';
import { toolButton } from '../../components/ui.js';
import { ICONS } from '../../components/icons.js';
import { deriveRuns, runCandidates, popcount } from './solver.js';
import { explainKakuro } from './explain.js';

// Cell state for white cells: { v: 0..9, n: notes bitmask, locked?: from hint }
// Black cells are stored as { v: 0, n: 0, fixed: true } so the shell never edits them.

export function KakuroScreen({ puzzle, savedState, api, boardEl, toolsEl, controlsEl }) {
  const { n, blocks, solution } = puzzle;
  const { runs, cellRuns } = deriveRuns(blocks, n);
  const isWhite = (i) => !blocks[i];

  const state = savedState || {
    cells: blocks.map((b) => (b ? { v: 0, n: 0, fixed: true } : { v: 0, n: 0 })),
  };

  let sel = blocks.findIndex((b) => !b);
  let notesMode = false;

  // ---------- board ----------
  const board = h('div', {
    class: 'kk-board',
    role: 'grid',
    'aria-label': api.t('kakuro.boardLabel', { n: n - 1 }),
    style: { '--n': n },
  });
  const cellEls = [];
  const clueEls = new Map(); // clue index -> { a, d } spans
  const lastHtml = new Array(n * n).fill(null);

  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n);
    const c = i % n;
    const b = blocks[i];
    let el;
    if (!b) {
      el = h('div', { class: 'kk-cell', role: 'gridcell', dataset: { i: String(i) }, style: { '--d': `${(r + c) * 35}ms` } });
    } else if (b[0] || b[1]) {
      const dSpan = b[0] ? h('span', { class: 'kk-down' }, String(b[0])) : null;
      const aSpan = b[1] ? h('span', { class: 'kk-across' }, String(b[1])) : null;
      const parts = [];
      if (b[1]) parts.push(api.t('kakuro.acrossClue', { n: b[1] }));
      if (b[0]) parts.push(api.t('kakuro.downClue', { n: b[0] }));
      el = h('div', { class: 'kk-block kk-clue', role: 'gridcell', 'aria-label': parts.join(', ') }, aSpan, dSpan);
      clueEls.set(i, { a: aSpan, d: dSpan });
    } else {
      el = h('div', { class: 'kk-block', role: 'presentation', 'aria-hidden': 'true' });
    }
    cellEls.push(el);
    board.append(el);
  }

  board.addEventListener('pointerdown', (e) => {
    const cell = e.target.closest('.kk-cell');
    if (!cell) return;
    e.preventDefault();
    tapCell(Number(cell.dataset.i));
  });
  boardEl.append(board);

  // ---------- tools, run info, keypad ----------
  const notesBtn = toolButton({ svg: ICONS.pencil, label: api.t('tool.notes'), onClick: toggleNotes, toggle: true });
  toolsEl.append(notesBtn);

  const acrossInfo = h('span', { class: 'kk-run' });
  const downInfo = h('span', { class: 'kk-run' });
  const runBar = h('div', { class: 'kk-runbar', 'aria-live': 'polite' }, acrossInfo, downInfo);
  const keypad = createKeypad({ onDigit: input, onErase: erase, onActive: () => render() });
  controlsEl.append(runBar, keypad.el);

  // ---------- helpers ----------
  const editable = (i) => isWhite(i) && !state.cells[i].locked;
  const runPeers = (i) => {
    const out = new Set();
    for (const rid of cellRuns[i]) for (const j of runs[rid].cells) if (j !== i) out.add(j);
    return [...out];
  };

  function select(i) {
    if (i === sel || !isWhite(i)) return;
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
    if (d && sel === i && editable(i) && (!cell.v || (cell.v === d && !notesMode))) input(d);
  }

  function toggleNotes() {
    notesMode = !notesMode;
    api.haptic('toggle');
    render();
  }

  function input(d) {
    if (sel < 0 || !editable(sel)) {
      api.haptic('error');
      return;
    }
    const cell = state.cells[sel];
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
    if (s.autoClearNotes && !(wrong && s.autoCheck)) {
      for (const j of runPeers(sel)) {
        const pc = state.cells[j];
        if (!pc.v && pc.n & bit) patches.push({ i: j, before: pc, after: { ...pc, n: pc.n & ~bit } });
      }
    }
    api.commit(patches, { mistake: wrong });
  }

  function erase() {
    if (sel < 0 || !editable(sel)) return;
    const cell = state.cells[sel];
    if (!cell.v && !cell.n) return;
    api.commit([{ i: sel, before: cell, after: { v: 0, n: 0 } }]);
  }

  // Easiest open cell: fewest digits allowed by its two runs, counting only correct entries.
  function openness(i) {
    let m = 0x3fe;
    for (const rid of cellRuns[i]) {
      const run = runs[rid];
      let used = 0;
      for (const j of run.cells) if (j !== i && state.cells[j].v === solution[j]) used |= 1 << solution[j];
      m &= runCandidates(run.cells.length, run.sum, used);
    }
    return popcount(m);
  }

  function hint() {
    const needs = (i) => editable(i) && state.cells[i].v !== solution[i];
    let target = sel >= 0 && needs(sel) ? sel : -1;
    if (target < 0) {
      const wrong = [];
      const empty = [];
      for (let i = 0; i < n * n; i++) {
        if (!needs(i)) continue;
        (state.cells[i].v ? wrong : empty).push(i);
      }
      if (wrong.length) target = wrong[0];
      else if (empty.length) {
        empty.sort((a, b) => openness(a) - openness(b));
        target = empty[0];
      } else return null;
    }
    const d = solution[target];
    const bit = 1 << d;
    const before = state.cells[target];
    const rc = { r: Math.floor(target / n), c: target % n, d };
    if (before.v) api.toast(api.t('hint.wrongCell', rc), { duration: 5000 });
    else {
      const known = state.cells.map((c, i) => (c.v === solution[i] ? c.v : 0));
      const why = explainKakuro(runs, cellRuns, known, target, d);
      api.toast(api.t(`hint.kk.${why.kind}`, { ...rc, sum: why.sum }), { duration: 5000 });
    }
    const patches = [{ i: target, before, after: { v: d, n: 0, locked: true } }];
    if (api.settings().autoClearNotes) {
      for (const j of runPeers(target)) {
        const pc = state.cells[j];
        if (!pc.v && pc.n & bit) patches.push({ i: j, before: pc, after: { ...pc, n: pc.n & ~bit } });
      }
    }
    sel = target;
    return patches;
  }

  function isSolved() {
    for (let i = 0; i < n * n; i++) if (isWhite(i) && state.cells[i].v !== solution[i]) return false;
    return true;
  }

  function move(dr, dc) {
    let r = Math.floor(sel / n);
    let c = sel % n;
    for (let k = 0; k < n; k++) {
      r += dr;
      c += dc;
      if (r < 1 || r >= n || c < 1 || c >= n) return;
      const i = r * n + c;
      if (isWhite(i)) {
        select(i);
        return;
      }
    }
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
    const dirs = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    if (dirs[k]) {
      move(...dirs[k]);
      return true;
    }
    return false;
  }

  function runText(rid, dirKey) {
    if (rid < 0) return '';
    const run = runs[rid];
    let placed = 0;
    let filled = 0;
    for (const j of run.cells) {
      if (state.cells[j].v) {
        placed += state.cells[j].v;
        filled++;
      }
    }
    const left = run.sum - placed;
    const base = api.t(dirKey, { sum: run.sum, n: run.cells.length });
    return filled && filled < run.cells.length ? `${base} · ${api.t('kakuro.left', { n: left })}` : base;
  }

  // ---------- render ----------
  function render() {
    const s = api.settings();
    const selVal = keypad.active || (sel >= 0 ? state.cells[sel].v : 0);
    const [selA, selD] = sel >= 0 ? cellRuns[sel] : [-1, -1];
    const inRun = new Set();
    if (s.highlightArea && sel >= 0) {
      for (const rid of [selA, selD]) for (const j of runs[rid].cells) inRun.add(j);
    }

    for (let i = 0; i < n * n; i++) {
      if (!isWhite(i)) continue;
      const cell = state.cells[i];
      const el = cellEls[i];
      const wrong = s.autoCheck && cell.v && cell.v !== solution[i];
      let cls = 'kk-cell';
      if (cell.locked) cls += ' hinted';
      if (i === sel) cls += ' sel';
      else if (selVal && (s.highlightSame || keypad.active) && cell.v === selVal) cls += ' same';
      else if (inRun.has(i)) cls += ' peer';
      if (wrong) cls += ' err';
      if (el.className !== cls) el.className = cls;

      let content;
      const r = Math.floor(i / n);
      const c = i % n;
      let label = api.t('cell.position', { r, c }) + ', ';
      if (cell.v) {
        content = `<span class="kk-val">${cell.v}</span>`;
        label += String(cell.v);
      } else if (cell.n) {
        const list = [];
        let html = '<span class="kk-notes">';
        for (let d = 1; d <= 9; d++) {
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

    // clue highlights for the selected cell's two runs
    for (const [ci, spans] of clueEls) {
      if (spans.a) spans.a.classList.toggle('on', selA >= 0 && runs[selA].clue === ci);
      if (spans.d) spans.d.classList.toggle('on', selD >= 0 && runs[selD].clue === ci);
    }

    acrossInfo.textContent = runText(selA, 'kakuro.runAcross');
    downInfo.textContent = runText(selD, 'kakuro.runDown');
    notesBtn.setPressed(notesMode);
    keypad.update({ notesMode, sub: () => '', done: () => false });
  }

  return { state, render, hint, isSolved, onKey, destroy() {} };
}
