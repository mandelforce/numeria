import { h } from '../../utils/dom.js';
import { createTileBoard } from '../../components/tile-board.js';

// 1 is blue, 2 is red, then 3 and up climb the colour ramp one step per doubling.
export const tileKey = (v) => (v === 1 ? 1 : v === 2 ? 9 : Math.min(11, 2 + Math.round(Math.log2(v / 3)) + 1));

export function TriplesView({ boardEl, api, act, variant }) {
  const n = Number(variant);
  const board = createTileBoard({ n, label: api.t('triples.boardLabel', { n }), onDir: act, tileKey });
  const nextTile = h('div', { class: 'tile peek-tile' });
  const peek = h('div', { class: 'next-peek', role: 'status', 'aria-live': 'polite' },
    h('span', { class: 'next-label' }, api.t('triples.next')), nextTile);
  boardEl.replaceChildren(h('div', { class: 'next-wrap' }, peek, board.el));

  return {
    render(state) {
      board.render(state.board, { spawn: state.last.spawn, hit: state.last.merged });
      const v = state.deck[0];
      nextTile.textContent = String(v);
      nextTile.setAttribute('data-k', String(tileKey(v)));
      peek.setAttribute('aria-label', api.t('triples.nextIs', { n: v }));
    },
    onKey: board.onKey,
    destroy: board.destroy,
  };
}
