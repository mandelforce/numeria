import { h, formatTime } from '../utils/dom.js';
import { t } from '../core/i18n.js';
import { listGames, gameName } from '../core/registry.js';
import { LEVELS, getGameStats } from '../core/progress.js';
import { navigate } from '../app/router.js';
import { topBar } from '../components/ui.js';
import { getAchievements } from '../core/achievements.js';

export function StatsScreen(root) {
  const screen = h('main', { class: 'screen stats' });
  screen.append(topBar({ title: t('stats.title'), onBack: () => navigate('') }));

  let totalWon = 0;
  let totalMs = 0;
  let totalPerfect = 0;
  const perGame = listGames().map((game) => {
    const stats = getGameStats(game.id);
    for (const lvl of LEVELS) {
      totalWon += stats[lvl].won;
      totalMs += stats[lvl].totalMs;
      totalPerfect += stats[lvl].perfect;
    }
    return { game, stats };
  });

  const big = (value, label) =>
    h('div', { class: 'big-stat' }, h('span', { class: 'big-value mono-nums' }, value), h('span', { class: 'big-label' }, label));

  screen.append(
    h('div', { class: 'big-stats' },
      big(String(totalWon), t('stats.solved')),
      big(formatTime(totalMs), t('stats.timeSolving')),
      big(String(totalPerfect), t('stats.perfect'))),
  );

  const list = h('ul', { class: 'ach-list', role: 'list' });
  for (const a of getAchievements()) {
    list.append(
      h('li', { class: `ach ${a.done ? 'done' : ''}` },
        h('span', { class: 'ach-mark', 'aria-hidden': 'true' }, a.done ? '✓' : ''),
        h('span', { class: 'ach-text' },
          h('span', { class: 'ach-name' }, t(`ach.${a.id}`)),
          h('span', { class: 'ach-desc' }, t(`ach.${a.id}.desc`))),
        h('span', { class: 'ach-count mono-nums' }, `${a.value}/${a.goal}`)),
    );
  }
  screen.append(h('h2', { class: 'section-title' }, t('ach.title')), list);

  if (totalWon === 0) screen.append(h('p', { class: 'empty-note' }, t('stats.empty')));

  for (const { game, stats } of perGame) {
    const rows = LEVELS.map((lvl) => {
      const s = stats[lvl];
      return h(
        'tr',
        {},
        h('th', { scope: 'row' }, t(`level.${lvl}`)),
        h('td', {}, String(s.started)),
        h('td', {}, String(s.won)),
        h('td', {}, s.bestMs !== null ? formatTime(s.bestMs) : '–'),
        h('td', {}, s.won ? formatTime(s.totalMs / s.won) : '–'),
      );
    });
    screen.append(
      h(
        'section',
        { class: 'stats-game' },
        h('h2', { class: 'section-title stats-title' },
          h('span', { class: 'game-icon small', 'aria-hidden': 'true', html: game.icon }),
          gameName(game)),
        h(
          'div',
          { class: 'table-scroll' },
          h(
            'table',
            { class: 'stats-table mono-nums' },
            h('thead', {}, h('tr', {},
              h('th', { scope: 'col' }, t('stats.level')),
              h('th', { scope: 'col' }, t('stats.started')),
              h('th', { scope: 'col' }, t('stats.solved')),
              h('th', { scope: 'col' }, t('stats.best')),
              h('th', { scope: 'col' }, t('stats.average')))),
            h('tbody', {}, rows),
          ),
        ),
      ),
    );
  }

  root.append(screen);
}
