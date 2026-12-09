import { h, formatTime } from '../utils/dom.js';
import { t } from '../core/i18n.js';
import { showSheet } from '../components/ui.js';
import { ICONS } from '../components/icons.js';

// Shared by every game. Opened by the play screen once the puzzle is solved.
export function showVictory({ ms, mistakes, hints, autoCheck, isBest, unlocked, streak = 0, streakBest = false, extra = null, onNext, onLevels, onHome }) {
  const stat = (label, value, extra = '') =>
    h('div', { class: `v-stat ${extra}` }, h('span', { class: 'v-value' }, value), h('span', { class: 'v-label' }, label));

  const notes = [];
  if (isBest) notes.push(h('p', { class: 'v-note v-best' }, t('victory.best')));
  if (mistakes === 0 && hints === 0 && autoCheck) notes.push(h('p', { class: 'v-note' }, t('victory.perfect')));
  if (streak > 0) notes.push(h('p', { class: 'v-note v-best' }, t(streakBest ? 'victory.streakBest' : 'victory.streak', { n: streak })));
  if (unlocked) notes.push(h('p', { class: 'v-note v-unlock' }, t('victory.unlocked', { level: t(`level.${unlocked}`) })));

  const body = h(
    'div',
    { class: 'victory' },
    extra,
    h('div', { class: 'v-stats' },
      stat(t('victory.time'), formatTime(ms), isBest ? 'is-best' : ''),
      stat(t('victory.mistakes'), autoCheck ? String(mistakes) : '–'),
      stat(t('victory.hints'), String(hints))),
    notes,
  );

  return showSheet({
    title: t('victory.title'),
    className: 'sheet-victory',
    dismissible: false,
    body,
    actions: [
      onNext && { label: t('victory.next'), variant: 'primary', svg: ICONS.plus, onClick: onNext },
      { label: t('victory.levels'), variant: onNext ? 'secondary' : 'primary', onClick: onLevels },
      { label: t('victory.home'), variant: 'ghost', onClick: onHome },
    ].filter(Boolean),
  });
}
