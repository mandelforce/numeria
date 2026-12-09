// A square board of tiles, moved by swiping or arrow keys (onDir) and/or tapped cell by cell (onCell).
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
  }

  function flash() {
    el.classList.remove('flash');
    void el.offsetWidth;
    el.classList.add('flash');
  }

  function onKey(e) {
    const dir = ARROW_DIRS[e.key];
    if (!dir || e.ctrlKey || e.metaKey || e.altKey) return false;
    onDir(dir);
    return true;
  }

  return { el, render, flash, onKey, destroy: detach };
}
