// The screen shared by the 24 Game and Countdown: a target, the numbers, four operations, Reset and Skip.
// Tap a number, tap an operation, tap a second number: the two are replaced by the result.
import { h } from '../utils/dom.js';
import { OP_SIGNS, OPS, text } from '../utils/arith.js';

export function createArithView() {
  return function ArithView({ boardEl, api, act }) {
    let current = null;
    let selA = -1;
    let op = '';

    const roundText = h('span', { class: 'mono-nums' });
    const livesEl = h('span', { class: 'ar-lives' });
    const top = h('div', { class: 'ar-top' }, h('span', {}, api.t('arith.round'), ' ', roundText), livesEl);
    const targetNum = h('span', { class: 'ar-target-num mono-nums' });
    const target = h('div', { class: 'ar-target', role: 'status', 'aria-live': 'polite' }, h('span', { class: 'ar-target-label' }, api.t('arith.target')), targetNum);
    const tilesEl = h('div', { class: 'ar-tiles', role: 'group', 'aria-label': api.t('arith.numbers') });
    const opEls = OPS.map((o) => h('button', { type: 'button', class: 'ar-op', 'aria-label': api.t(`arith.op.${o}`), onClick: () => pickOp(o) }, OP_SIGNS[o]));
    const opsEl = h('div', { class: 'ar-ops', role: 'group', 'aria-label': api.t('arith.operations') }, opEls);
    const resetBtn = h('button', { type: 'button', class: 'ar-btn', onClick: () => { if (!act('reset')) api.haptic('error'); } }, api.t('arith.reset'));
    const skipBtn = h('button', { type: 'button', class: 'ar-btn ar-skip', onClick: skip }, api.t('arith.skip'));
    const note = h('p', { class: 'ar-note', role: 'status', 'aria-live': 'polite' });
    boardEl.replaceChildren(h('div', { class: 'ar-wrap' }, top, target, tilesEl, opsEl, h('div', { class: 'ar-actions' }, resetBtn, skipBtn), note));

    function skip() {
      act('skip');
    }

    function pickOp(o) {
      if (selA < 0) return api.haptic('error');
      op = op === o ? '' : o;
      api.haptic('select');
      draw();
    }

    function pickTile(i) {
      if (selA < 0 || !op) {
        selA = selA === i ? -1 : i;
        api.haptic('select');
        return draw();
      }
      if (i === selA) return;
      if (!act([selA, op, i])) api.haptic('error'); // not allowed (a fraction in Countdown, a negative, a divide by zero)
    }

    function draw() {
      const { tiles } = current;
      roundText.textContent = String(current.solved + 1);
      livesEl.textContent = '♥'.repeat(Math.max(0, current.lives));
      livesEl.setAttribute('aria-label', api.t('arith.livesLeft', { n: current.lives }));
      targetNum.textContent = text(current.target);
      tilesEl.classList.toggle('wrap3', tiles.length > 4); // five or six numbers wrap as 3 + 2 or 3 + 3
      tilesEl.replaceChildren(
        ...tiles.map((t, i) =>
          h('button', {
            type: 'button',
            class: `ar-tile${i === selA ? ' sel' : ''}${text(t).length > 4 ? ' long' : ''}`,
            'aria-pressed': String(i === selA),
            'aria-label': text(t),
            onClick: () => pickTile(i),
          }, text(t))),
      );
      opEls.forEach((el, k) => {
        el.classList.toggle('on', OPS[k] === op);
        el.disabled = selA < 0;
      });
      resetBtn.disabled = JSON.stringify(current.tiles) === JSON.stringify(current.start);
      note.textContent = current.last.kind === 'stuck' ? api.t('arith.stuck') : '';
    }

    function onKey(e) {
      const k = e.key;
      if (OPS.includes(k)) {
        pickOp(k);
        return true;
      }
      if (k === 'x' || k === 'X') {
        pickOp('*');
        return true;
      }
      if (/^[1-9]$/.test(k) && current && Number(k) <= current.tiles.length) {
        pickTile(Number(k) - 1);
        return true;
      }
      if (k === 'r' || k === 'R') {
        if (!act('reset')) api.haptic('error');
        return true;
      }
      return false;
    }

    return {
      render(state) {
        current = state;
        selA = -1;
        op = '';
        draw();
        const kind = state.last.replay ? '' : state.last.kind;
        if (kind === 'solved') api.toast(api.t('arith.solved'));
        else if (kind === 'skip') api.toast(state.last.solution ? api.t('arith.skipped', { solution: state.last.solution }) : api.t('arith.skippedNone'), { duration: 7000 });
      },
      onKey,
    };
  };
}
