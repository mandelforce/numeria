import { createTileBoard } from '../../components/tile-board.js';

// Tap a number to pick it up, then tap an empty cell it can walk to. Tap it again to put it down.
export function Match4View({ boardEl, api, act, variant }) {
  const n = Number(variant);
  let sel = -1;
  let current = null;

  const board = createTileBoard({
    n,
    label: api.t('match4.boardLabel', { n }),
    onCell: (i) => {
      if (!current) return;
      if (current.board[i]) {
        sel = sel === i ? -1 : i;
        api.haptic('select');
      } else if (sel >= 0) {
        if (act([sel, i])) {
          sel = -1;
          return;
        }
        api.haptic('error');
      }
      draw();
    },
    // four tints, told apart by the number as well as the colour
    tileKey: (v) => [0, 2, 4, 6, 9][v],
  });
  boardEl.replaceChildren(board.el);

  function draw() {
    board.render(current.board, { spawn: current.last.spawn, selected: sel });
  }

  return {
    render(state) {
      current = state;
      sel = -1;
      draw();
      if (state.last.cleared.length) board.flash();
    },
    onKey: board.onKey,
    destroy: board.destroy,
  };
}
