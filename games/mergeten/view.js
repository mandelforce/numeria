import { sizeOf } from './engine.js';
import { createTileBoard } from '../../components/tile-board.js';

export function MergeTenView({ boardEl, api, act, variant }) {
  const n = sizeOf(variant);
  const board = createTileBoard({
    n,
    label: api.t('mergeten.boardLabel', { n }),
    onCell: (i) => {
      if (!act(i)) api.haptic('error');
    },
    tileKey: (v) => (v >= 10 ? 11 : v),
  });
  boardEl.replaceChildren(board.el);

  return {
    render(state) {
      board.render(state.board, { spawn: state.last.spawn, hit: state.last.merged });
      if (state.last.milestone) api.toast(api.t('mergeten.reached'));
    },
    onKey: board.onKey,
    destroy: board.destroy,
  };
}
