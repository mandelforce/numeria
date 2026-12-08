import { h, icon } from '../utils/dom.js';
import { t } from '../core/i18n.js';
import { listGames, gameName } from '../core/registry.js';
import { LEVELS, getLevelStats, isUnlocked } from '../core/progress.js';
import { loadSession } from '../core/session.js';
import { navigate } from '../app/router.js';
import { iconButton } from '../components/ui.js';
import { ICONS } from '../components/icons.js';
import { haptic } from '../core/haptics.js';

export function HomeScreen(root) {
  const screen = h('main', { class: 'screen home' });

  const header = h(
    'header',
    { class: 'home-head' },
    h('div', { class: 'home-actions' },
      iconButton({ svg: ICONS.stats, label: t('nav.stats'), onClick: () => navigate('stats') }),
      iconButton({ svg: ICONS.settings, label: t('nav.settings'), onClick: () => navigate('settings') })),
    h('h1', { class: 'wordmark' }, t('app.name')),
    h('p', { class: 'tagline' }, t('home.tagline')),
  );

  const list = h('ul', { class: 'game-list', role: 'list' });

  for (const game of listGames()) {
    const session = loadSession(game.id);
    const solvedLevels = LEVELS.filter((lvl) => getLevelStats(game.id, lvl).won > 0).length;

    const pips = h(
      'span',
      { class: 'pips', role: 'img', 'aria-label': t('home.levelsSolved', { n: solvedLevels }) },
      LEVELS.map((lvl) => {
        const won = getLevelStats(game.id, lvl).won > 0;
        const open = isUnlocked(game.id, lvl);
        return h('span', { class: `pip ${won ? 'won' : open ? 'open' : 'locked'}` });
      }),
    );

    const row = h(
      'li',
      { class: 'game-row' },
      h(
        'button',
        {
          type: 'button',
          class: 'game-main',
          onClick: () => {
            haptic('tap');
            navigate(`game/${game.id}`);
          },
        },
        h('span', { class: 'game-icon', 'aria-hidden': 'true', html: game.icon }),
        h('span', { class: 'game-text' },
          h('span', { class: 'game-name' }, gameName(game)),
          h('span', { class: 'game-desc' }, t(`${game.id}.desc`)),
          pips),
        session ? null : icon(ICONS.chevron, 'icon game-chevron'),
      ),
      session
        ? h(
            'button',
            {
              type: 'button',
              class: 'resume-chip',
              onClick: () => {
                haptic('tap');
                navigate(`play/${game.id}/resume`);
              },
            },
            icon(ICONS.play),
            h('span', {}, t('home.resume')),
          )
        : null,
    );
    list.append(row);
  }

  screen.append(header, list);
  root.append(screen);
}
