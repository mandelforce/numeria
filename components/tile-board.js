// A square board of tiles, moved by swiping or arrow keys (onDir) and/or tapped cell by cell (onCell).
// A tap-only board (onCell, no onDir) gets a keyboard cursor: the arrows move it, Space or Enter taps that cell.
// Used by 2048, Tens, Merge Ten and Match 4.
import { h } from '../utils/dom.js';
import { attachSwipe, ARROW_DIRS } from '../utils/swipe.js';

// opts: { n, label, onDir(dir), onCell(index), tileKey(value) -> 1..12 colour step, tileText(value) -> string or node }
export function createTileBoard({ n, label, onDir = null, onCell = null, tileKey, tileText = String }) {
  const el = h('div', { class: 'tile-board', role: 'group', 'aria-label': label, style: `--n:${n}` });
  const detach = onDir ? attachSwipe(el, onDir) : () => {};
  if (onCell) {
    el.classList.add('tappable');
    el.addEventListener('pointerdown', (e) => {
      const cell = e.target.closest('.tile-cell');
      if (!cell) return;
      e.preventDefault();
      onCell(Number(cell.dataset.i));
    });
  }

  // spawn: a cell index or a list of them (they pop in); hit: cells that merged; selected: a ringed cell;
  // marked: cells to show as "in place"
  let cursor = -1;
  function showCursor() {
    [...el.children].forEach((cell, i) => cell.classList.toggle('is-cursor', i === cursor));
  }

  function render(board, { spawn = -1, hit = [], selected = -1, marked = [] } = {}) {
    const hitSet = new Set(hit);
    const markedSet = new Set(marked);
    const spawnSet = new Set([].concat(spawn));
    el.replaceChildren(
      ...board.map((v, i) => {
        const text = v ? tileText(v) : '';
        const isText = typeof text === 'string';
        const tile = v
          ? h('div', {
              class: `tile${spawnSet.has(i) ? ' is-new' : ''}${hitSet.has(i) ? ' is-hit' : ''}${i === selected ? ' is-sel' : ''}${markedSet.has(i) ? ' is-ok' : ''}${isText && text.length > 3 ? ` digits-${Math.min(text.length, 5)}` : ''}`,
              'data-k': String(tileKey(v)),
            }, text)
          : null;
        return h('div', { class: 'tile-cell', 'data-i': String(i) }, tile);
      }),
    );
    if (cursor >= 0) showCursor();
  }

  function flash() {
    el.classList.remove('flash');
    void el.offsetWidth;
    el.classList.add('flash');
  }

  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    const dir = ARROW_DIRS[e.key];
    if (onDir) {
      if (!dir) return false;
      onDir(dir);
      return true;
    }
    if (!onCell) return false;
    if (dir) {
      if (cursor < 0) cursor = 0;
      else {
        const r = Math.floor(cursor / n);
        const c = cursor % n;
        if (dir === 'up' && r > 0) cursor -= n;
        else if (dir === 'down' && r < n - 1) cursor += n;
        else if (dir === 'left' && c > 0) cursor -= 1;
        else if (dir === 'right' && c < n - 1) cursor += 1;
      }
      showCursor();
      return true;
    }
    if (e.key === ' ' || e.key === 'Enter') {
      if (cursor < 0) {
        cursor = 0;
        showCursor();
      } else onCell(cursor);
      return true;
    }
    return false;
  }

  return { el, render, flash, onKey, destroy: detach };
}
