import { createTileBoard } from '../../components/tile-board.js';

export function MergeView({ boardEl, api, act, variant }) {
  const n = Number(variant);
  const board = createTileBoard({
    n,
    label: api.t('merge.boardLabel', { n }),
    onDir: act,
    tileKey: (v) => Math.min(12, Math.round(Math.log2(v))),
  });
  boardEl.replaceChildren(board.el);

  return {
    render(state) {
      board.render(state.board, { spawn: state.last.spawn, hit: state.last.merged });
      if (state.last.milestone) api.toast(api.t('merge.reached'));
    },
    onKey: board.onKey,
    destroy: board.destroy,
  };
}
