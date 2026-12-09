import { h, icon } from '../utils/dom.js';
import { t } from '../core/i18n.js';
import { listGames, getGame, gameName, isArcade } from '../core/registry.js';
import { getArcadeBest } from '../core/arcade.js';
import { LEVELS, getLevelStats, isUnlocked } from '../core/progress.js';
import { loadSession, clearSession } from '../core/session.js';
import { DAILY_LEVEL, dateKey, dailyGameId, getStreak, parseShare } from '../core/daily.js';
import { navigate } from '../app/router.js';
import { iconButton, confirmDialog, showSheet, toast } from '../components/ui.js';
import { ICONS } from '../components/icons.js';
import { haptic } from '../core/haptics.js';
import { getFavorites, isFavorite, toggleFavorite } from '../core/favorites.js';

// Start (or resume) a puzzle with a fixed seed. Asks before discarding an unfinished game.
async function openFixed(id, level, param, daily = null) {
  const existing = loadSession(id);
  if (existing) {
    const same = daily && existing.daily === daily;
    if (same) return navigate(`play/${id}/resume`);
    const ok = await confirmDialog({
      title: t('levels.replaceTitle'),
      body: t('levels.replaceBody', { level: t(`level.${existing.level}`) }),
      confirmLabel: t('common.discard'),
      danger: true,
    });
    if (!ok) return;
    clearSession(id);
  }
  navigate(`play/${id}/${level}/${param}`);
}

function enterCode() {
  const input = h('input', {
    type: 'text',
    class: 'text-input',
    'aria-label': t('home.codeLabel'),
    placeholder: 'sudoku-medium-1x2y3z',
    autocapitalize: 'none',
    autocomplete: 'off',
    spellcheck: 'false',
  });
  showSheet({
    title: t('home.codeTitle'),
    body: h('div', {}, h('p', {}, t('home.codeBody')), input),
    actions: [
      {
        label: t('home.codePlay'),
        variant: 'primary',
        svg: ICONS.play,
        onClick: () => {
          const found = parseShare(input.value);
          if (!found) {
            toast(t('home.codeInvalid'));
            return false;
          }
          setTimeout(() => openFixed(found.id, found.level, found.param, found.param.startsWith('d-') ? found.param.slice(2) : null), 0);
        },
      },
      { label: t('common.cancel'), variant: 'secondary' },
    ],
  });
}

function starButton(game, onChange) {
  const label = () => t(isFavorite(game.id) ? 'home.unfavorite' : 'home.favorite', { game: gameName(game) });
  const btn = h('button', { type: 'button', class: 'fav-btn', 'aria-pressed': String(isFavorite(game.id)), 'aria-label': label() },
    icon(ICONS.star));
  btn.addEventListener('click', () => {
    haptic('tap');
    const on = toggleFavorite(game.id);
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', label());
    if (onChange) onChange();
  });
  return btn;
}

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

  // Daily puzzle: same puzzle for everyone on a given date.
  const today = dateKey();
  const dailyId = dailyGameId(today);
  const dailyGame = getGame(dailyId);
  const streak = getStreak(today);
  const daily = h(
    'button',
    {
      type: 'button',
      class: `daily-card ${streak.doneToday ? 'is-done' : ''}`,
      onClick: () => {
        haptic('tap');
        // The screen may have stayed open past midnight: show the new day's puzzle instead.
        if (dateKey() !== today) return navigate('', { replace: true });
        if (streak.doneToday) return toast(t('daily.done'));
        openFixed(dailyId, DAILY_LEVEL, `d-${today}`, today);
      },
    },
    icon(streak.doneToday ? ICONS.check : ICONS.calendar, 'icon daily-icon'),
    h('span', { class: 'daily-text' },
      h('span', { class: 'daily-title' }, t('daily.title')),
      h('span', { class: 'daily-sub' },
        streak.doneToday
          ? t('daily.done')
          : t('daily.today', { game: gameName(dailyGame), level: t(`level.${DAILY_LEVEL}`) }))),
    h('span', { class: 'daily-streak', 'aria-label': t('daily.streak', { n: streak.current }) },
      h('span', { class: 'mono-nums' }, String(streak.current)),
      h('span', { class: 'daily-streak-label' }, t('daily.streakShort')),
      streak.best > 0 ? h('span', { class: 'daily-best' }, t('daily.bestShort', { n: streak.best })) : null),
  );

  // Favorites strip: starred games as tiles, for one-tap access.
  const favSection = h('section', { class: 'fav-strip', 'aria-label': t('home.favorites') });
  const list = h('ul', { class: 'game-list', role: 'list' });

  function renderFavorites() {
    favSection.replaceChildren();
    const games = getFavorites().map((id) => getGame(id)).filter(Boolean);
    favSection.hidden = games.length === 0;
    if (!games.length) return;
    favSection.append(
      h('h2', { class: 'fav-title' }, t('home.favorites')),
      h('div', { class: 'fav-tiles' }, games.map((game) =>
        h('button', {
          type: 'button',
          class: 'fav-tile',
          onClick: () => {
            haptic('tap');
            navigate(`game/${game.id}`);
          },
        },
        h('span', { class: 'game-icon', 'aria-hidden': 'true', html: game.icon }),
        h('span', { class: 'fav-name' }, gameName(game))))),
    );
  }

  for (const game of listGames()) {
    const session = loadSession(game.id);
    const solvedLevels = LEVELS.filter((lvl) => getLevelStats(game.id, lvl).won > 0).length;

    const arcadeBest = isArcade(game) ? getArcadeBest(game.id) : 0;
    const pips = isArcade(game)
      ? h('span', { class: 'arcade-best' }, arcadeBest ? t('home.bestScore', { n: arcadeBest }) : t('home.arcade'))
      : h(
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
      starButton(game, renderFavorites),
    );
    list.append(row);
  }

  const codeBtn = h('button', { type: 'button', class: 'btn btn-secondary btn-block code-btn', onClick: enterCode },
    icon(ICONS.share), h('span', {}, t('home.enterCode')));

  renderFavorites();
  screen.append(header, daily, favSection, list, codeBtn);
  root.append(screen);

  // Coming back to the app on a new day refreshes the daily card and streak.
  const onShow = () => {
    if (!document.hidden && dateKey() !== today) navigate('', { replace: true });
  };
  document.addEventListener('visibilitychange', onShow);
  return {
    destroy() {
      document.removeEventListener('visibilitychange', onShow);
    },
  };
}
