import { h } from '../../utils/dom.js';
import { createTileBoard } from '../../components/tile-board.js';

const tileKey = (v) => [0, 1, 3, 5, 7, 9, 10][v];
const touching = (a, b, n) => Math.abs(Math.floor(a / n) - Math.floor(b / n)) + Math.abs((a % n) - (b % n)) === 1;

// Tap a tile, then a touching tile, to swap them. Tiles that already touch an equal number are marked.
export function CloseNumbersView({ boardEl, api, act, variant }) {
  const n = Number(variant);
  let sel = -1;
  let current = null;

  const board = createTileBoard({
    n,
    label: api.t('closenumbers.boardLabel', { n }),
    onCell: (i) => {
      if (!current) return;
      if (sel < 0 || sel === i) {
        sel = sel === i ? -1 : i;
      } else if (touching(sel, i, n)) {
        if (act([sel, i])) return;
        api.haptic('error');
        sel = current.board[sel] === current.board[i] ? i : sel;
      } else {
        sel = i;
      }
      api.haptic('select');
      draw();
    },
    tileKey,
  });
  const roundText = h('span', { class: 'mono-nums' });
  const leftText = h('span', { class: 'mono-nums' });
  const head = h('div', { class: 'cn-head', role: 'status', 'aria-live': 'polite' },
    h('span', {}, api.t('closenumbers.round'), ' ', roundText),
    h('span', { class: 'cn-left' }, api.t('closenumbers.movesLeft'), ' ', leftText));
  boardEl.replaceChildren(h('div', { class: 'next-wrap' }, head, board.el));

  function draw() {
    const marked = [];
    current.board.forEach((v, i) => {
      const r = Math.floor(i / n);
      const c = i % n;
      const nb = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([a, b]) => a >= 0 && a < n && b >= 0 && b < n).map(([a, b]) => a * n + b);
      if (nb.some((j) => current.board[j] === v)) marked.push(i);
    });
    board.render(current.board, { selected: sel, marked, hit: current.last.swapped });
    roundText.textContent = String(current.round + 1);
    leftText.textContent = String(current.movesLeft);
    head.classList.toggle('low', current.movesLeft <= 2);
  }

  return {
    render(state) {
      current = state;
      sel = -1;
      draw();
      if (state.last.newRound && !state.last.replay) {
        board.flash();
        api.toast(api.t('closenumbers.solved'));
      }
    },
    onKey: board.onKey,
    destroy: board.destroy,
  };
}
