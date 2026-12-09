import { h } from '../../utils/dom.js';

// Cell state: { c: colour (0 = empty), fixed?: a numbered end, locked?: drawn by a hint }
// puzzle.solution[i] is the colour that cell i ends up with. Press a numbered end (or the loose end of a path) and drag
// through touching cells to draw. Drag back over your path to shorten it; cross another path to cut it. A whole drag is
// one move for undo. Tap a coloured cell to wipe that path.
// Keyboard: arrows move, Space or Enter on an end starts a path, arrows draw it, Space or Enter ends it.

export const COLORS = ['#E5484D', '#3B82F6', '#3FB950', '#F5832A', '#8B5CF6', '#F472B6', '#38BDF8', '#A16207', '#A3D95B', '#FFD43B', '#9AA5BD', '#1B2A4E'];
const DARK_TEXT = new Set([3, 4, 6, 7, 9, 10, 11]); // colours (1-based) light enough for dark numbers

export function NumberLinkScreen({ puzzle, savedState, api, boardEl }) {
  const { n, ends, solution } = puzzle;
  const total = n * n;
  const state = savedState || {
    cells: Array.from({ length: total }, () => ({ c: 0 })),
  };
  if (!savedState) ends.forEach(([a, b], k) => { state.cells[a] = { c: k + 1, fixed: true }; state.cells[b] = { c: k + 1, fixed: true }; });
  const isEnd = (i) => !!state.cells[i].fixed;
  let sel = 0;
  let gesture = null; // { pointerId, color, path: [cells] }

  const board = h('div', { class: 'nl-board', role: 'grid', 'aria-label': api.t('numberlink.boardLabel', { n }), style: { '--n': n } });
  const cellEls = [];
  for (let i = 0; i < total; i++) {
    const el = h('div', { class: 'nl-cell', role: 'gridcell', dataset: { i: String(i) }, style: { '--d': `${(Math.floor(i / n) + (i % n)) * 30}ms` } }, h('span', { class: 'nl-num' }));
    cellEls.push(el);
    board.append(el);
  }
  boardEl.append(board);

  const rowOf = (i) => Math.floor(i / n);
  const colOf = (i) => i % n;
  const near = (a, b) => (rowOf(a) === rowOf(b) && Math.abs(a - b) === 1) || Math.abs(a - b) === n;
  const nbrs = (i) => {
    const out = [];
    if (rowOf(i) > 0) out.push(i - n);
    if (rowOf(i) < n - 1) out.push(i + n);
    if (colOf(i) > 0) out.push(i - 1);
    if (colOf(i) < n - 1) out.push(i + 1);
    return out;
  };
  const frozen = (i) => !!(state.cells[i].fixed || state.cells[i].locked);

  // ---------- drawing ----------
  const cellAt = (x, y) => {
    const el = document.elementFromPoint(x, y);
    const cell = el && el.closest && el.closest('.nl-cell');
    return cell && board.contains(cell) ? Number(cell.dataset.i) : -1;
  };

  // the route from the nearest numbered end of colour c to cell x, through that colour's cells
  function routeFromEnd(x, c) {
    const prev = new Map([[x, -1]]);
    const queue = [x];
    for (let k = 0; k < queue.length; k++) {
      const cur = queue[k];
      if (isEnd(cur) && state.cells[cur].c === c) {
        const route = [];
        for (let v = cur; v !== -1; v = prev.get(v)) route.push(v);
        return route; // from the end to x
      }
      for (const j of nbrs(cur)) if (!prev.has(j) && state.cells[j].c === c) { prev.set(j, cur); queue.push(j); }
    }
    return null;
  }

  function wipe(c) {
    const patches = [];
    for (let i = 0; i < total; i++) {
      const cell = state.cells[i];
      if (cell.c === c && !cell.fixed && !cell.locked) patches.push({ i, before: cell, after: { c: 0 } });
    }
    if (patches.length) api.commit(patches);
  }

  board.addEventListener('pointerdown', (e) => {
    const cellEl = e.target.closest('.nl-cell');
    if (!cellEl) return;
    e.preventDefault();
    const x = Number(cellEl.dataset.i);
    sel = x;
    const cell = state.cells[x];
    if (!cell.c) return render();
    if (cell.locked) return render();
    let path;
    if (isEnd(x)) path = [x];
    else {
      const route = routeFromEnd(x, cell.c);
      if (!route) return wipe(cell.c);
      path = route; // end ... x
    }
    gesture = { pointerId: e.pointerId, color: cell.c, path, moved: false };
    if (board.setPointerCapture) { try { board.setPointerCapture(e.pointerId); } catch { /* not supported */ } }
    render();
  });

  function step(z) {
    const g = gesture;
    const path = g.path;
    const last = path[path.length - 1];
    if (path.length > 1 && z === path[path.length - 2]) {
      path.pop();
      return;
    }
    const at = path.indexOf(z);
    if (at >= 0) {
      path.length = at + 1;
      return;
    }
    if (isEnd(path[path.length - 1]) && path.length > 1 && state.cells[last].c === g.color) return; // already reached the other end
    const cell = state.cells[z];
    if (cell.fixed) {
      if (cell.c === g.color && z !== path[0]) path.push(z);
      return;
    }
    if (cell.locked) return;
    path.push(z);
  }

  board.addEventListener('pointermove', (e) => {
    if (!gesture || e.pointerId !== gesture.pointerId) return;
    const target = cellAt(e.clientX, e.clientY);
    if (target < 0) return;
    const path = gesture.path;
    let last = path[path.length - 1];
    let guard = 0;
    while (target !== last && guard++ < n * 2) {
      let next;
      if (near(last, target)) next = target;
      else {
        // a fast drag skips cells: walk toward the target one cell at a time
        const dr = rowOf(target) - rowOf(last);
        const dc = colOf(target) - colOf(last);
        next = Math.abs(dr) >= Math.abs(dc) ? last + Math.sign(dr) * n : last + Math.sign(dc);
      }
      const before = path.length;
      step(next);
      const now = path[path.length - 1];
      if (path.length === before && now === last) break; // blocked
      last = now;
      gesture.moved = true;
    }
    render();
  });

  function finish(e) {
    if (!gesture || (e && e.pointerId !== gesture.pointerId)) return;
    const { color, path, moved } = gesture;
    gesture = null;
    if (!moved) {
      // a tap on a path cell (not an end) wipes that path; a tap on an end does nothing
      if (path.length && !isEnd(path[path.length - 1])) wipe(color);
      return render();
    }
    const onPath = new Set(path);
    // A path can be drawn from both ends to meet in the middle: unless this drag reached the
    // other end, keep the cells already chained to it.
    const keep = new Set();
    let other = -1;
    for (let i = 0; i < total && other < 0; i++) if (i !== path[0] && isEnd(i) && state.cells[i].c === color) other = i;
    if (other >= 0 && path[path.length - 1] !== other) {
      const queue = [other];
      keep.add(other);
      for (let k = 0; k < queue.length; k++) {
        for (const j of nbrs(queue[k])) if (!keep.has(j) && !onPath.has(j) && state.cells[j].c === color) { keep.add(j); queue.push(j); }
      }
    }
    const patches = [];
    let mistake = false;
    for (let i = 0; i < total; i++) {
      const cell = state.cells[i];
      if (cell.fixed || cell.locked) continue;
      if (onPath.has(i)) {
        if (cell.c !== color) {
          patches.push({ i, before: cell, after: { c: color } });
          if (solution[i] !== color) mistake = true;
        }
      } else if (cell.c === color && !keep.has(i)) patches.push({ i, before: cell, after: { c: 0 } });
    }
    if (patches.length) api.commit(patches, { mistake });
    else render();
  }
  board.addEventListener('pointerup', finish);
  board.addEventListener('pointercancel', finish);

  // ---------- hints ----------
  const pathCells = (c) => solution.map((v, i) => (v === c ? i : -1)).filter((i) => i >= 0);
  function colorDone(c) {
    return pathCells(c).every((i) => state.cells[i].c === c);
  }

  // Reveal one whole path: the colour of a wrong cell first, otherwise the first colour not finished.
  function hint() {
    let target = 0;
    for (let i = 0; i < total; i++) {
      const cell = state.cells[i];
      if (cell.c && !cell.fixed && !cell.locked && cell.c !== solution[i]) { target = solution[i]; break; }
    }
    if (!target) for (let c = 1; c <= ends.length; c++) if (!colorDone(c)) { target = c; break; }
    if (!target) return null;
    const patches = [];
    const mine = new Set(pathCells(target));
    for (let i = 0; i < total; i++) {
      const cell = state.cells[i];
      if (cell.fixed) continue;
      if (mine.has(i)) patches.push({ i, before: cell, after: { c: target, locked: true } });
      else if (cell.c === target && !cell.locked) patches.push({ i, before: cell, after: { c: 0 } });
    }
    api.toast(api.t('hint.nl.path', { n: target }), { duration: 5000 });
    return patches;
  }

  function isSolved() {
    for (let i = 0; i < total; i++) if (state.cells[i].c !== solution[i]) return false;
    return true;
  }

  // Keyboard drawing: Space or Enter on a numbered end (or a path's loose end) starts a path, the arrows
  // draw it like a drag, and Space or Enter ends it as one move.
  function startKeyDraw() {
    const cell = state.cells[sel];
    if (!cell.c || cell.locked) return;
    let path;
    if (isEnd(sel)) path = [sel];
    else {
      const route = routeFromEnd(sel, cell.c);
      if (!route) return;
      path = route;
    }
    gesture = { pointerId: 'key', color: cell.c, path, moved: false };
    api.haptic('select');
    render();
  }

  function onKey(e) {
    const k = e.key;
    const r = rowOf(sel);
    const c = colOf(sel);
    const drawing = gesture && gesture.pointerId === 'key';
    if (drawing) {
      const steps = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
      if (steps[k]) {
        const last = gesture.path[gesture.path.length - 1];
        const nr = rowOf(last) + steps[k][0];
        const nc = colOf(last) + steps[k][1];
        if (nr >= 0 && nr < n && nc >= 0 && nc < n) {
          step(nr * n + nc);
          gesture.moved = true;
          sel = gesture.path[gesture.path.length - 1];
          render();
        }
        return true;
      }
      if (k === ' ' || k === 'Enter') {
        if (gesture.moved) finish();
        else {
          gesture = null;
          render();
        }
        return true;
      }
      return true;
    }
    if (k === ' ' || k === 'Enter') {
      startKeyDraw();
      return true;
    }
    const moves = { ArrowUp: [(r + n - 1) % n, c], ArrowDown: [(r + 1) % n, c], ArrowLeft: [r, (c + n - 1) % n], ArrowRight: [r, (c + 1) % n] };
    if (moves[k]) {
      sel = moves[k][0] * n + moves[k][1];
      api.haptic('select');
      render();
      return true;
    }
    if ((k === 'Backspace' || k === 'Delete') && state.cells[sel].c && !frozen(sel)) {
      wipe(state.cells[sel].c);
      return true;
    }
    return false;
  }

  // ---------- render ----------
  function render() {
    const s = api.settings();
    const view = state.cells.map((cell) => cell.c);
    if (gesture) {
      const onPath = new Set(gesture.path);
      for (let i = 0; i < total; i++) {
        if (!state.cells[i].fixed && !state.cells[i].locked) view[i] = onPath.has(i) ? gesture.color : view[i] === gesture.color ? 0 : view[i];
      }
    }
    for (let i = 0; i < total; i++) {
      const cell = state.cells[i];
      const c = view[i];
      let cls = 'nl-cell';
      if (c) {
        cls += cell.fixed ? ' end' : ' path';
        if (!cell.fixed) {
          for (const j of nbrs(i)) {
            if (view[j] !== c) continue;
            cls += j === i + 1 ? ' j-r' : j === i - 1 ? ' j-l' : j === i + n ? ' j-d' : ' j-u';
          }
        }
        if (DARK_TEXT.has(c)) cls += ' light';
      }
      if (cell.locked) cls += ' hinted';
      if (i === sel) cls += ' sel';
      if (s.autoCheck && c && !cell.fixed && !cell.locked && !gesture && c !== solution[i]) cls += ' err';
      const el = cellEls[i];
      if (el.className !== cls) el.className = cls;
      el.style.setProperty('--pc', c ? COLORS[(c - 1) % COLORS.length] : 'transparent');
      const num = el.firstChild;
      const text = cell.fixed ? String(cell.c) : '';
      if (num.textContent !== text) num.textContent = text;
      el.setAttribute('aria-label', `${api.t('cell.position', { r: rowOf(i) + 1, c: colOf(i) + 1 })}, ${cell.fixed ? api.t('numberlink.end', { n: cell.c }) : c ? api.t('numberlink.pathOf', { n: c }) : api.t('cell.empty')}`);
    }
  }

  return { state, render, hint, isSolved, onKey, destroy() { gesture = null; } };
}
