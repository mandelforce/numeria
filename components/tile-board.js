// A square board of tiles that is moved by swiping or arrow keys. Used by 2048 and Tens.
import { h } from '../utils/dom.js';
import { attachSwipe, ARROW_DIRS } from '../utils/swipe.js';

// opts: { n, label, onDir(dir), tileKey(value) -> 1..12 colour step, tileText(value) -> string }
export function createTileBoard({ n, label, onDir, tileKey, tileText = String }) {
  const el = h('div', { class: 'tile-board', role: 'group', 'aria-label': label, style: `--n:${n}` });
  const detach = attachSwipe(el, onDir);

  function render(board, { spawn = -1, hit = [] } = {}) {
    const hitSet = new Set(hit);
    el.replaceChildren(
      ...board.map((v, i) => {
        const text = v ? tileText(v) : '';
        const tile = v
          ? h('div', {
              class: `tile${i === spawn ? ' is-new' : ''}${hitSet.has(i) ? ' is-hit' : ''}${text.length > 3 ? ` digits-${Math.min(text.length, 5)}` : ''}`,
              'data-k': String(tileKey(v)),
            }, text)
          : null;
        return h('div', { class: 'tile-cell' }, tile);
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
