import { h, icon } from '../../utils/dom.js';
import { ICONS } from '../../components/icons.js';
import { canMatch, findPair } from './engine.js';

// Tap a number, then a second one to take the pair away. Taking a different number instead moves the selection.
// The board scrolls when it grows; "Add numbers" and "Hint" sit under it.
// Keyboard: the arrows move a cursor over the numbers, Space or Enter picks the one under it.
export function NumberMatchView({ boardEl, api, act, variant }) {
  const w = Number(variant);
  let current = null;
  let sel = -1;
  let hinted = [];
  let hintTimer = null;
  let cursor = -1;

  const grid = h('div', { class: 'nm-grid', role: 'grid', 'aria-label': api.t('numbermatch.boardLabel', { w }), style: { '--n': w } });
  const addBadge = h('span', { class: 'nm-badge' });
  const addBtn = h('button', { type: 'button', class: 'nm-btn nm-add', onClick: add }, icon(ICONS.plus), h('span', {}, api.t('numbermatch.add')), addBadge);
  const hintBtn = h('button', { type: 'button', class: 'nm-btn', onClick: hint }, icon(ICONS.hint), h('span', {}, api.t('play.hint')));
  boardEl.replaceChildren(h('div', { class: 'nm-wrap' }, grid, h('div', { class: 'nm-actions' }, addBtn, hintBtn)));

  grid.addEventListener('pointerdown', (e) => {
    const cell = e.target.closest('.nm-cell');
    if (!cell || !current) return;
    pick(Number(cell.dataset.i));
  });

  function pick(i) {
    if (!current.board[i]) return;
    if (sel < 0) sel = i;
    else if (sel === i) sel = -1;
    else if (canMatch(current.board, w, sel, i)) {
      const pair = [sel, i];
      sel = -1;
      act(pair);
      return;
    } else {
      api.haptic('error');
      sel = i;
    }
    api.haptic('select');
    draw();
  }

  function onKey(e) {
    if (!current || e.ctrlKey || e.metaKey || e.altKey) return false;
    const moves = { ArrowUp: -w, ArrowDown: w, ArrowLeft: -1, ArrowRight: 1 };
    const size = current.board.length;
    if (e.key in moves) {
      if (cursor < 0 || cursor >= size) cursor = 0;
      else {
        const next = cursor + moves[e.key];
        const sameRow = Math.floor(next / w) === Math.floor(cursor / w);
        if (next >= 0 && next < size && (Math.abs(moves[e.key]) === w || sameRow)) cursor = next;
      }
      draw();
      const el = grid.querySelector(`[data-i="${cursor}"]`);
      if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
      return true;
    }
    if (e.key === ' ' || e.key === 'Enter') {
      if (cursor < 0 || cursor >= size) {
        cursor = 0;
        draw();
      } else pick(cursor);
      return true;
    }
    return false;
  }

  function add() {
    if (!act('add')) api.haptic('error');
    else requestAnimationFrame(() => { grid.scrollTop = grid.scrollHeight; }); // show the new rows
  }

  function hint() {
    if (!current) return;
    const pair = findPair(current.board, w);
    if (!pair) return api.toast(api.t('numbermatch.noPair'));
    hinted = pair;
    sel = -1;
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => { hinted = []; if (current) draw(); }, 1800);
    draw();
    const top = grid.querySelector(`[data-i="${pair[0]}"]`);
    if (top && top.scrollIntoView) top.scrollIntoView({ block: 'nearest' });
  }

  function draw() {
    const keep = grid.scrollTop;
    const hintSet = new Set(hinted);
    grid.replaceChildren(
      ...current.board.map((v, i) =>
        h('div', { class: `nm-cell${v ? '' : ' empty'}${i === cursor ? ' is-cursor' : ''}`, role: 'gridcell', 'data-i': String(i) },
          v ? h('div', { class: `tile${i === sel ? ' is-sel' : ''}${hintSet.has(i) ? ' is-hint' : ''}`, 'data-k': String(v), 'aria-label': String(v) }, String(v)) : null)),
    );
    grid.scrollTop = keep;
    addBadge.textContent = String(current.adds);
    addBtn.disabled = current.adds <= 0;
    addBtn.setAttribute('aria-label', `${api.t('numbermatch.add')}, ${api.t('numbermatch.addsLeft', { n: current.adds })}`);
  }

  return {
    render(state) {
      const reset = !current || state.stage !== current.stage || state.moves < current.moves;
      current = state;
      sel = -1;
      hinted = [];
      draw();
      if (reset && grid.scrollTo) grid.scrollTop = 0;
      if (state.last.newStage && !state.last.replay) api.toast(api.t('numbermatch.stageCleared', { n: state.stage + 1 }));
    },
    onKey,
    destroy() {
      clearTimeout(hintTimer);
    },
  };
}
