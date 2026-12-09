import { h } from '../../utils/dom.js';
import { createTileBoard } from '../../components/tile-board.js';

// Tap a tile in the gap's row or column to slide it (and any tiles in between). Arrow keys move the tile on the
// opposite side of the gap in that direction.
export function SlidePuzzleView({ boardEl, api, act, variant }) {
  const n = Number(variant);
  let current = null;

  const board = createTileBoard({
    n,
    label: api.t('slidepuzzle.boardLabel', { n }),
    onCell: (i) => {
      if (!act(i)) api.haptic('error');
    },
    tileKey: () => 1,
    tileText: (v) => String(v),
  });
  const movesText = h('span', { class: 'mono-nums' });
  const minText = h('span', { class: 'mono-nums' });
  const head = h('div', { class: 'cn-head', role: 'status', 'aria-live': 'polite' },
    h('span', {}, api.t('slidepuzzle.moves'), ' ', movesText),
    h('span', {}, api.t('slidepuzzle.atLeast'), ' ', minText));
  boardEl.replaceChildren(h('div', { class: 'next-wrap' }, head, board.el));

  function onKey(e) {
    if (!current) return false;
    const blank = current.board.indexOf(0);
    const r = Math.floor(blank / n);
    const c = blank % n;
    const from = { ArrowLeft: [r, c + 1], ArrowRight: [r, c - 1], ArrowUp: [r + 1, c], ArrowDown: [r - 1, c] }[e.key];
    if (!from) return false;
    const [rr, cc] = from;
    if (rr >= 0 && rr < n && cc >= 0 && cc < n) act(rr * n + cc);
    return true;
  }

  return {
    render(state) {
      current = state;
      const home = [];
      state.board.forEach((v, i) => v && v === i + 1 && home.push(i));
      board.render(state.board, { marked: home, hit: state.last.moved });
      movesText.textContent = String(state.moves);
      minText.textContent = String(state.lb);
    },
    onKey,
    destroy: board.destroy,
  };
}
