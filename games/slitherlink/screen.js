import { h } from '../../utils/dom.js';
import { createSettle } from '../../utils/settle.js';
import { layoutOf, propagate } from './solver.js';

// State cells are the edges of the grid: { v: 0 open | 1 line | 2 cross (no line here), locked?: from hint }
// puzzle.clues[i]: -1 blank, else 0..3 for cell i. puzzle.solution[e] = 1 where the loop runs.
// Tap near an edge to cycle open -> line -> cross -> open.

const PAD = 0.3;
const SVG = 'http://www.w3.org/2000/svg';
const el = (name, attrs = {}) => {
  const node = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
};

export function SlitherlinkScreen({ puzzle, savedState, api, boardEl }) {
  const { n, clues, solution } = puzzle;
  const { cells: cellEdges, dots, nH, total, ends } = layoutOf(n);
  const state = savedState || { cells: solution.map(() => ({ v: 0 })) };
  let sel = -1;

  const svg = el('svg', { viewBox: `${-PAD} ${-PAD} ${n + PAD * 2} ${n + PAD * 2}`, class: 'sl-svg', role: 'img', 'aria-label': api.t('slitherlink.boardLabel', { n }) });
  const edgeEls = [];
  const geometry = (e) => {
    if (e < nH) {
      const r = Math.floor(e / n);
      const c = e % n;
      return { x1: c, y1: r, x2: c + 1, y2: r };
    }
    const k = e - nH;
    const r = Math.floor(k / (n + 1));
    const c = k % (n + 1);
    return { x1: c, y1: r, x2: c, y2: r + 1 };
  };
  for (let e = 0; e < total; e++) {
    const g = geometry(e);
    const group = el('g', { class: 'sl-edge' });
    group.append(el('line', { class: 'sl-guide', ...g }));
    group.append(el('line', { class: 'sl-line', ...g }));
    const mx = (g.x1 + g.x2) / 2;
    const my = (g.y1 + g.y2) / 2;
    group.append(el('path', { class: 'sl-cross', d: `M${mx - 0.11} ${my - 0.11}l0.22 0.22M${mx + 0.11} ${my - 0.11}l-0.22 0.22` }));
    edgeEls.push(group);
    svg.append(group);
  }
  const dotEls = [];
  for (let r = 0; r <= n; r++) {
    for (let c = 0; c <= n; c++) {
      const d = el('circle', { class: 'sl-dot', cx: c, cy: r, r: 0.07 });
      dotEls.push(d);
      svg.append(d);
    }
  }
  const numEls = [];
  for (let i = 0; i < n * n; i++) {
    if (clues[i] < 0) { numEls.push(null); continue; }
    const t = el('text', { class: 'sl-num', x: (i % n) + 0.5, y: Math.floor(i / n) + 0.5, dy: '0.36em' });
    t.textContent = String(clues[i]);
    numEls.push(t);
    svg.append(t);
  }
  const wrap = h('div', { class: 'sl-board' });
  wrap.append(svg);
  boardEl.append(wrap);

  function edgeAt(clientX, clientY) {
    const rect = svg.getBoundingClientRect();
    const size = n + PAD * 2;
    const scale = Math.min(rect.width, rect.height) / size;
    const x = (clientX - rect.left - (rect.width - scale * size) / 2) / scale - PAD;
    const y = (clientY - rect.top - (rect.height - scale * size) / 2) / scale - PAD;
    const r = Math.max(0, Math.min(n - 1, Math.floor(y)));
    const c = Math.max(0, Math.min(n - 1, Math.floor(x)));
    const options = [
      [y - r, cellEdges[r * n + c][0]],
      [r + 1 - y, cellEdges[r * n + c][1]],
      [x - c, cellEdges[r * n + c][2]],
      [c + 1 - x, cellEdges[r * n + c][3]],
    ];
    options.sort((a, b) => a[0] - b[0]);
    return options[0][1];
  }
  svg.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    tap(edgeAt(e.clientX, e.clientY));
  });

  const editable = (cell) => !cell.locked;
  const wrongMark = (i) => (state.cells[i].v === 1 && !solution[i]) || (state.cells[i].v === 2 && !!solution[i]);

  // A tap on a cell whose answer is the second mark passes the first one: see utils/settle.js.
  const settle = createSettle({ api, cells: () => state.cells, isWrong: (i) => {
    const v = state.cells[i].v;
    return (v === 1 && !solution[i]) || (v === 2 && !!solution[i]);
  } });

  function set(i, v, cycling = false) {
    const cell = state.cells[i];
    if (!editable(cell) || cell.v === v) return;
    api.commit([{ i, before: cell, after: { v } }], { mistake: settle.step(i, (v === 1 && !solution[i]) || (v === 2 && !!solution[i]), cycling && v === 1 && !solution[i]) });
  }

  function tap(i) {
    if (i !== sel) {
      sel = i;
      api.haptic('select');
    }
    if (!editable(state.cells[i])) return render();
    set(i, (state.cells[i].v + 1) % 3, true);
  }

  function sideOf(e) {
    if (e < nH) {
      const r = Math.floor(e / n);
      const c = e % n;
      return r < n ? { r: r + 1, c: c + 1, side: 'top' } : { r: n, c: c + 1, side: 'bottom' };
    }
    const k = e - nH;
    const r = Math.floor(k / (n + 1));
    const c = k % (n + 1);
    return c < n ? { r: r + 1, c: c + 1, side: 'left' } : { r: r + 1, c: n, side: 'right' };
  }

  function hint() {
    const wrong = [];
    for (let i = 0; i < total; i++) if (editable(state.cells[i]) && wrongMark(i)) wrong.push(i);
    let target;
    let forced = false;
    if (wrong.length) target = wrong.includes(sel) ? sel : wrong[0];
    else {
      const known = new Int8Array(total).fill(-1);
      state.cells.forEach((c, i) => {
        if (c.v === 1 && solution[i]) known[i] = 1;
        else if (c.v === 2 && !solution[i]) known[i] = 0;
      });
      const deduced = Int8Array.from(known);
      propagate(deduced, clues, n);
      const open = [];
      const sure = [];
      for (let i = 0; i < total; i++) {
        if (!solution[i] || state.cells[i].v === 1 || !editable(state.cells[i])) continue;
        open.push(i);
        if (deduced[i] === 1) sure.push(i);
      }
      if (!open.length) return null;
      const pool = sure.length ? sure : open;
      forced = sure.length > 0;
      target = pool.includes(sel) ? sel : pool[0];
    }
    const before = state.cells[target];
    const where = sideOf(target);
    const params = { r: where.r, c: where.c, side: api.t(`slitherlink.side.${where.side}`) };
    if (before.v) api.toast(api.t('hint.sl.wrong', params), { duration: 5000 });
    else api.toast(api.t(forced ? 'hint.sl.logic' : 'hint.sl.other', params), { duration: 5000 });
    sel = target;
    return [{ i: target, before, after: { v: solution[target] ? 1 : 2, locked: true } }];
  }

  function isSolved() {
    for (let i = 0; i < total; i++) if ((state.cells[i].v === 1) !== !!solution[i]) return false;
    return true;
  }

  function onKey() {
    return false;
  }

  function render() {
    const s = api.settings();
    for (let i = 0; i < total; i++) {
      const cell = state.cells[i];
      let cls = 'sl-edge';
      if (cell.v === 1) cls += ' on';
      else if (cell.v === 2) cls += ' x';
      if (cell.locked) cls += ' hinted';
      if (i === sel) cls += ' sel';
      if (s.autoCheck && wrongMark(i)) cls += ' err';
      if (edgeEls[i].getAttribute('class') !== cls) edgeEls[i].setAttribute('class', cls);
    }
    dots.forEach((list, d) => {
      const deg = list.reduce((a, x) => a + (state.cells[x].v === 1 ? 1 : 0), 0);
      const cls = `sl-dot${deg > 2 ? ' bad' : deg ? ' used' : ''}`;
      if (dotEls[d].getAttribute('class') !== cls) dotEls[d].setAttribute('class', cls);
    });
    for (let i = 0; i < n * n; i++) {
      if (!numEls[i]) continue;
      const around = cellEdges[i].reduce((a, x) => a + (state.cells[x].v === 1 ? 1 : 0), 0);
      const cls = `sl-num${around === clues[i] ? ' done' : around > clues[i] ? ' over' : ''}`;
      if (numEls[i].getAttribute('class') !== cls) numEls[i].setAttribute('class', cls);
    }
  }

  return { state, render, hint, isSolved, onKey, destroy() { settle.destroy(); } };
}
