import { h } from '../../utils/dom.js';
import { createTileBoard } from '../../components/tile-board.js';

// pip positions on a 3 x 3 die face (cells 0-8, reading order)
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

export function dieFace(v) {
  const on = new Set(PIPS[v] || []);
  return h('span', { class: 'die', 'aria-hidden': 'true' },
    Array.from({ length: 9 }, (_, i) => h('span', { class: `pip-dot${on.has(i) ? ' on' : ''}` })));
}

const tileKey = (v) => [0, 1, 3, 5, 7, 9, 10][v];

// Tap a die in the tray (the first one is picked for you), then tap an empty cell to put it there.
export function TendoView({ boardEl, api, act, variant }) {
  const n = Number(variant);
  let sel = 0;
  let current = null;

  const board = createTileBoard({
    n,
    label: api.t('tendo.boardLabel', { n }),
    onCell: (i) => {
      if (!current || current.board[i]) return;
      if (!act([sel, i])) api.haptic('error');
    },
    tileKey,
    tileText: dieFace,
  });
  const trayEl = h('div', { class: 'dice-tray', role: 'group', 'aria-label': api.t('tendo.trayLabel') });
  boardEl.replaceChildren(h('div', { class: 'dice-wrap' }, board.el, trayEl));

  function drawTray() {
    if (!current.tray[sel]) sel = Math.max(0, current.tray.findIndex(Boolean));
    trayEl.replaceChildren(
      ...current.tray.map((v, t) =>
        h('button', {
          type: 'button',
          class: `tray-die${v ? '' : ' used'}${t === sel && v ? ' is-sel' : ''}`,
          disabled: !v,
          'aria-label': v ? api.t('tendo.dieLabel', { n: v }) : api.t('tendo.dieUsed'),
          'aria-pressed': String(t === sel && !!v),
          onClick: () => {
            sel = t;
            api.haptic('select');
            drawTray();
          },
        }, v ? h('span', { class: 'tile', 'data-k': String(tileKey(v)) }, dieFace(v)) : null)),
    );
  }

  return {
    render(state) {
      current = state;
      board.render(state.board, { spawn: [state.last.placed, ...(state.last.dropped || [])] });
      drawTray();
      if (state.last.cleared.length) board.flash();
    },
    // Keyboard: the number keys pick a die from the tray, the arrows and Space or Enter place it.
    onKey(e) {
      const t = Number(e.key) - 1;
      if (current && Number.isInteger(t) && t >= 0 && t < current.tray.length && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (current.tray[t]) {
          sel = t;
          api.haptic('select');
          drawTray();
        }
        return true;
      }
      return board.onKey(e);
    },
    destroy: board.destroy,
  };
}
