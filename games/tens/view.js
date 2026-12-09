import { createTileBoard } from '../../components/tile-board.js';

export function TensView({ boardEl, api, act, variant }) {
  const n = Number(variant);
  const board = createTileBoard({
    n,
    label: api.t('tens.boardLabel', { n }),
    onDir: act,
    tileKey: (v) => v,
  });
  boardEl.replaceChildren(board.el);

  return {
    render(state) {
      board.render(state.board, { spawn: state.last.spawn });
      if (state.last.cleared.length) board.flash();
    },
    onKey: board.onKey,
    destroy: board.destroy,
  };
}
