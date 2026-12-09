import { h } from '../../utils/dom.js';
import { buildLinks, propagate, initialDomains } from './solver.js';

// State cells are the possible bridges (links): { v: 0 | 1 | 2 bridges, locked?: from hint }
// puzzle.islands: [[row, col, number]], puzzle.links: [[a, b]] island index pairs, puzzle.solution[l] = bridges.
// Tap an island, then a facing island to cycle 0 -> 1 -> 2 -> 0 bridges. Tapping a bridge cycles it too.
// Keyboard: the arrows move between islands, Shift + arrow cycles the bridge on that side of the selected island.

const SVG = 'http://www.w3.org/2000/svg';
const el = (name, attrs = {}) => {
  const node = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
};
const PAD = 0.15;

export function HashiScreen({ puzzle, savedState, api, boardEl }) {
  const { n, islands, links, solution } = puzzle;
  const { cross, at, horizontal } = buildLinks(islands);
  const state = savedState || { cells: links.map(() => ({ v: 0 })) };
  let sel = -1;

  const svg = el('svg', { viewBox: `${-PAD} ${-PAD} ${n + PAD * 2} ${n + PAD * 2}`, class: 'hs-svg', role: 'img', 'aria-label': api.t('hashi.boardLabel', { n }) });
  const center = (i) => ({ x: islands[i][1] + 0.5, y: islands[i][0] + 0.5 });
  // Faint guides show where a bridge could go.
  const linkEls = links.map(([a, b], l) => {
    const p = center(a);
    const q = center(b);
    const g = el('g', { class: 'hs-link' });
    g.append(el('line', { class: 'hs-guide', x1: p.x, y1: p.y, x2: q.x, y2: q.y }));
    const off = 0.09;
    const dx = horizontal[l] ? 0 : off;
    const dy = horizontal[l] ? off : 0;
    g.append(el('line', { class: 'hs-bridge b1', x1: p.x, y1: p.y, x2: q.x, y2: q.y }));
    g.append(el('line', { class: 'hs-bridge b2', x1: p.x - dx, y1: p.y - dy, x2: q.x - dx, y2: q.y - dy }));
    g.append(el('line', { class: 'hs-bridge b2', x1: p.x + dx, y1: p.y + dy, x2: q.x + dx, y2: q.y + dy }));
    svg.append(g);
    return g;
  });
  const islandEls = islands.map(([r, c, num], i) => {
    const g = el('g', { class: 'hs-island' });
    g.append(el('circle', { cx: c + 0.5, cy: r + 0.5, r: 0.4 }));
    const t = el('text', { x: c + 0.5, y: r + 0.5, dy: '0.35em' });
    t.textContent = String(num);
    g.append(t);
    svg.append(g);
    return g;
  });
  const wrap = h('div', { class: 'hs-board' });
  wrap.append(svg);
  boardEl.append(wrap);

  const editable = (cell) => !cell.locked;
  const degree = (i) => at[i].reduce((a, l) => a + state.cells[l].v, 0);
  const linkBetween = (a, b) => links.findIndex(([x, y]) => (x === a && y === b) || (x === b && y === a));

  function pointOf(clientX, clientY) {
    const rect = svg.getBoundingClientRect();
    const size = n + PAD * 2;
    const scale = Math.min(rect.width, rect.height) / size;
    return {
      x: (clientX - rect.left - (rect.width - scale * size) / 2) / scale - PAD,
      y: (clientY - rect.top - (rect.height - scale * size) / 2) / scale - PAD,
    };
  }

  svg.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const { x, y } = pointOf(e.clientX, e.clientY);
    // The nearest island within reach, else the nearest bridge.
    let best = -1;
    let bestD = 0.62;
    islands.forEach(([r, c], i) => {
      const d = Math.hypot(c + 0.5 - x, r + 0.5 - y);
      if (d < bestD) { bestD = d; best = i; }
    });
    if (best >= 0) return tapIsland(best);
    let link = -1;
    let linkD = 0.3;
    links.forEach(([a, b], l) => {
      const p = center(a);
      const q = center(b);
      const len2 = (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
      const t = Math.max(0, Math.min(1, ((x - p.x) * (q.x - p.x) + (y - p.y) * (q.y - p.y)) / len2));
      const d = Math.hypot(p.x + t * (q.x - p.x) - x, p.y + t * (q.y - p.y) - y);
      if (d < linkD) { linkD = d; link = l; }
    });
    if (link >= 0) cycle(link);
  });

  function tapIsland(i) {
    if (sel >= 0 && sel !== i) {
      const l = linkBetween(sel, i);
      if (l >= 0) {
        cycle(l);
        sel = i;
        return render();
      }
    }
    sel = sel === i ? -1 : i;
    api.haptic('select');
    render();
  }

  function setLink(l, v) {
    const cell = state.cells[l];
    if (!editable(cell) || cell.v === v) return;
    const patches = [{ i: l, before: cell, after: { v } }];
    // A bridge that crosses this one goes away.
    if (v > 0) for (const o of cross[l]) if (state.cells[o].v > 0 && editable(state.cells[o])) patches.push({ i: o, before: state.cells[o], after: { v: 0 } });
    api.commit(patches, { mistake: v > solution[l] });
  }

  function cycle(l) {
    if (!editable(state.cells[l])) return api.haptic('error');
    setLink(l, (state.cells[l].v + 1) % 3);
  }

  function hint() {
    const wrong = [];
    for (let l = 0; l < links.length; l++) if (editable(state.cells[l]) && state.cells[l].v > solution[l]) wrong.push(l);
    let target = -1;
    let forced = false;
    if (wrong.length) target = wrong[0];
    else {
      const known = new Array(links.length).fill(-1);
      state.cells.forEach((c, l) => { if (c.v === solution[l]) known[l] = c.v; });
      const dom = initialDomains(islands, known);
      propagate(dom, islands);
      const open = [];
      const sure = [];
      for (let l = 0; l < links.length; l++) {
        if (state.cells[l].v === solution[l] || !editable(state.cells[l])) continue;
        open.push(l);
        if (dom[l] === 1 << solution[l]) sure.push(l);
      }
      if (!open.length) return null;
      const pool = sure.length ? sure : open;
      forced = sure.length > 0;
      target = pool[0];
    }
    const before = state.cells[target];
    const [a, b] = links[target];
    const params = { r1: islands[a][0] + 1, c1: islands[a][1] + 1, r2: islands[b][0] + 1, c2: islands[b][1] + 1, k: solution[target] };
    if (before.v > solution[target]) api.toast(api.t('hint.hs.wrong', params), { duration: 5000 });
    else api.toast(api.t(forced ? 'hint.hs.logic' : 'hint.hs.other', params), { duration: 5000 });
    sel = b;
    return [{ i: target, before, after: { v: solution[target], locked: true } }];
  }

  function isSolved() {
    for (let l = 0; l < links.length; l++) if (state.cells[l].v !== solution[l]) return false;
    return true;
  }

  // The island to go to from island i in direction (dr, dc): the one a bridge would reach, else the nearest that way.
  function islandToward(i, dr, dc) {
    const [r0, c0] = islands[i];
    for (const l of at[i]) {
      const j = links[l][0] === i ? links[l][1] : links[l][0];
      if (Math.sign(islands[j][0] - r0) === dr && Math.sign(islands[j][1] - c0) === dc) return { j, l };
    }
    let best = -1;
    let bestScore = Infinity;
    islands.forEach(([r, c], j) => {
      const along = (r - r0) * dr + (c - c0) * dc;
      if (along <= 0) return;
      const score = along + 2 * Math.abs(dr ? c - c0 : r - r0);
      if (score < bestScore) { bestScore = score; best = j; }
    });
    return best < 0 ? null : { j: best, l: -1 };
  }

  function onKey(e) {
    const moves = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const k = e.key;
    if (moves[k]) {
      if (sel < 0) {
        sel = 0;
        api.haptic('select');
        render();
        return true;
      }
      const to = islandToward(sel, ...moves[k]);
      if (!to) return true;
      if (e.shiftKey) {
        if (to.l >= 0) cycle(to.l);
        else api.haptic('error');
        return true;
      }
      sel = to.j;
      api.haptic('select');
      render();
      return true;
    }
    if (k === ' ' || k === 'Enter') {
      // like a tap on the island: select it, or clear the selection
      sel = sel < 0 ? 0 : -1;
      api.haptic('select');
      render();
      return true;
    }
    return false;
  }

  function render() {
    const s = api.settings();
    links.forEach((_, l) => {
      const cell = state.cells[l];
      let cls = `hs-link v${cell.v}`;
      if (cell.locked) cls += ' hinted';
      if (s.autoCheck && cell.v > solution[l]) cls += ' err';
      if (linkEls[l].getAttribute('class') !== cls) linkEls[l].setAttribute('class', cls);
    });
    islands.forEach(([, , num], i) => {
      const d = degree(i);
      let cls = 'hs-island';
      if (d === num) cls += ' full';
      else if (d > num) cls += ' over';
      if (i === sel) cls += ' sel';
      else if (sel >= 0 && linkBetween(sel, i) >= 0) cls += ' reach';
      if (islandEls[i].getAttribute('class') !== cls) islandEls[i].setAttribute('class', cls);
    });
  }

  return { state, render, hint, isSolved, onKey, destroy() {} };
}
