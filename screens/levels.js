import { h, icon, formatTime } from '../utils/dom.js';
import { t } from '../core/i18n.js';
import { getGame, gameName, isArcade } from '../core/registry.js';
import { ArcadeMenuScreen } from './arcade.js';
import { LEVELS, WINS_TO_UNLOCK, getLevelStats, isUnlocked } from '../core/progress.js';
import { loadSession, clearSession } from '../core/session.js';
import { navigate } from '../app/router.js';
import { topBar, confirmDialog } from '../components/ui.js';
import { ICONS } from '../components/icons.js';
import { haptic } from '../core/haptics.js';

export function LevelsScreen(root, { id }) {
  const game = getGame(id);
  if (!game) {
    navigate('', { replace: true });
    return;
  }
  if (isArcade(game)) return ArcadeMenuScreen(root, { id });

  const screen = h('main', { class: 'screen levels' });
  screen.append(topBar({ title: gameName(game), onBack: () => navigate('') }));

  const session = loadSession(id);
  if (session) {
    screen.append(
      h(
        'button',
        {
          type: 'button',
          class: 'continue-card',
          onClick: () => {
            haptic('tap');
            navigate(`play/${id}/resume`);
          },
        },
        h('span', { class: 'continue-text' },
          h('span', { class: 'continue-title' }, t('levels.continue')),
          h('span', { class: 'continue-sub' },
            t('levels.inProgress', { level: t(`level.${session.level}`) }),
            ' ',
            h('span', { class: 'mono-nums' }, formatTime(session.elapsed || 0)))),
        icon(ICONS.play, 'icon continue-icon'),
      ),
    );
  }

  screen.append(h('h2', { class: 'section-title' }, t('levels.title')));

  const list = h('ul', { class: 'level-list', role: 'list' });
  LEVELS.forEach((level, idx) => {
    const stats = getLevelStats(id, level);
    const open = isUnlocked(id, level);
    let detail;
    if (!open) {
      const prev = LEVELS[idx - 1];
      const prevWon = getLevelStats(id, prev).won;
      detail = [
        t('levels.locked', { n: WINS_TO_UNLOCK, prev: t(`level.${prev}`) }),
        h('span', { class: 'level-progress' }, t('levels.lockedProgress', { won: prevWon, n: WINS_TO_UNLOCK })),
      ];
    } else if (stats.won > 0) {
      detail = [
        h('span', {}, t('levels.solved', { n: stats.won })),
        h('span', { class: 'mono-nums' }, t('levels.best', { time: formatTime(stats.bestMs) })),
      ];
    } else {
      detail = [h('span', {}, t('levels.notPlayed'))];
    }

    const btn = h(
      'button',
      {
        type: 'button',
        class: `level-btn ${open ? '' : 'is-locked'}`,
        disabled: !open,
        'data-level': level,
        onClick: async () => {
          haptic('tap');
          const existing = loadSession(id);
          if (existing) {
            const ok = await confirmDialog({
              title: t('levels.replaceTitle'),
              body: t('levels.replaceBody', { level: t(`level.${existing.level}`) }),
              confirmLabel: t('common.discard'),
              danger: true,
            });
            if (!ok) return;
            clearSession(id);
          }
          navigate(`play/${id}/${level}`);
        },
      },
      h('span', { class: 'level-rank', 'aria-hidden': 'true' },
        Array.from({ length: 4 }, (_, i) => h('span', { class: i <= idx ? 'on' : '' }))),
      h('span', { class: 'level-text' },
        h('span', { class: 'level-name' }, t(`level.${level}`)),
        h('span', { class: 'level-detail' }, detail)),
      icon(open ? ICONS.chevron : ICONS.lock, 'icon level-icon'),
    );
    list.append(h('li', {}, btn));
  });
  screen.append(list);
  if (game.LevelsExtra) screen.append(game.LevelsExtra());

  const rulesKey = `${id}.rules`;
  const rules = t(rulesKey);
  if (rules !== rulesKey) {
    screen.append(
      h(
        'details',
        { class: 'rules' },
        h('summary', {}, t('levels.howToPlay')),
        h('div', { class: 'rules-body' }, rules.split('\n').map((line) => h('p', {}, line))),
      ),
    );
  }

  root.append(screen);
}
