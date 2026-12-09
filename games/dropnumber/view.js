import { h } from '../../utils/dom.js';

const tileKey = (v) => Math.min(12, Math.round(Math.log2(v)));
const digitsClass = (v) => (String(v).length > 3 ? ` digits-${Math.min(String(v).length, 5)}` : '');

// Tap in a column (or beside it) to drop the next block into it. The keyboard works too: 1-6 pick a column, or move with the
// arrow keys and press Space or Down to drop.
export function DropNumberView({ boardEl, api, act, variant }) {
  const w = { 4: 4, 5: 5, 6: 6 }[variant];
  const h_ = { 4: 6, 5: 7, 6: 8 }[variant];
  let current = null;
  let focus = Math.floor(w / 2);

  const nextTile = h('div', { class: 'tile peek-tile' });
  const peek = h('div', { class: 'next-peek', role: 'status', 'aria-live': 'polite' }, h('span', { class: 'next-label' }, api.t('dropnumber.next')), nextTile);
  const cols = Array.from({ length: w }, (_, c) => h('div', { class: 'dm-col', role: 'button', 'data-c': String(c), tabindex: '-1' }));
  const grid = h('div', { class: 'dm-grid', role: 'group', 'aria-label': api.t('dropnumber.boardLabel', { w }), style: { '--w': w, '--h': h_ } }, cols);
  boardEl.replaceChildren(h('div', { class: 'dm-wrap' }, peek, grid));

  function drop(c) {
    if (!act(c)) api.haptic('error');
  }

  // A tap anywhere in the board's square picks the nearest column, so the narrow board is easy to hit with a thumb.
  const wrap = boardEl.firstChild;
  wrap.addEventListener('pointerdown', (e) => {
    if (peek.contains(e.target)) return;
    e.preventDefault();
    const rect = grid.getBoundingClientRect();
    focus = Math.max(0, Math.min(w - 1, Math.floor(((e.clientX - rect.left) / rect.width) * w)));
    drop(focus);
  });

  function draw() {
    const landed = current.last.cell;
    const hit = new Set(current.last.merged);
    cols.forEach((colEl, c) => {
      const full = !!current.board[c];
      colEl.className = `dm-col${full ? ' full' : ''}${c === focus ? ' focus' : ''}`;
      colEl.setAttribute('aria-label', api.t('dropnumber.colLabel', { c: c + 1, state: full ? api.t('dropnumber.full') : api.t('dropnumber.free') }));
      colEl.replaceChildren(
        ...Array.from({ length: h_ }, (_, r) => {
          const i = r * w + c;
          const v = current.board[i];
          return h('div', { class: 'dm-cell' },
            v ? h('div', { class: `tile${i === landed ? ' is-new' : ''}${hit.has(i) ? ' is-hit' : ''}${digitsClass(v)}`, 'data-k': String(tileKey(v)), 'aria-label': String(v) }, String(v)) : null);
        }),
      );
    });
    nextTile.textContent = String(current.next);
    nextTile.className = `tile peek-tile${digitsClass(current.next)}`;
    nextTile.setAttribute('data-k', String(tileKey(current.next)));
    peek.setAttribute('aria-label', api.t('dropnumber.nextIs', { n: current.next }));
  }

  function onKey(e) {
    const k = e.key;
    if (/^[1-9]$/.test(k) && Number(k) <= w) {
      focus = Number(k) - 1;
      drop(focus);
      return true;
    }
    if (k === 'ArrowLeft') focus = (focus + w - 1) % w;
    else if (k === 'ArrowRight') focus = (focus + 1) % w;
    else if (k === ' ' || k === 'ArrowDown' || k === 'Enter') {
      drop(focus);
      return true;
    } else return false;
    if (current) draw();
    return true;
  }

  return {
    render(state) {
      current = state;
      draw();
      if (state.last.chain >= 3 && !state.last.replay) api.toast(api.t('dropnumber.chain', { n: state.last.chain }));
    },
    onKey,
  };
}
