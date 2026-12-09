import { h, formatTime } from '../utils/dom.js';
import { t } from '../core/i18n.js';
import { listPuzzleGames, listArcadeGames, gameName } from '../core/registry.js';
import { getArcadeStats } from '../core/arcade.js';
import { LEVELS, getGameStats } from '../core/progress.js';
import { navigate } from '../app/router.js';
import { topBar } from '../components/ui.js';
import { getAchievements } from '../core/achievements.js';
import { getStreak, getSolvedDays, monthGrid, dateKey } from '../core/daily.js';
import { getLanguage } from '../core/i18n.js';

export function StatsScreen(root) {
  const screen = h('main', { class: 'screen stats' });
  screen.append(topBar({ title: t('stats.title'), onBack: () => navigate('') }));

  let totalWon = 0;
  let totalMs = 0;
  let totalPerfect = 0;
  const perGame = listPuzzleGames().map((game) => {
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

  screen.append(h('h2', { class: 'section-title' }, t('daily.title')), dailySection());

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

  for (const game of listArcadeGames()) {
    const rows = game.variants.map((v) => {
      const s = getArcadeStats(game.id, v);
      return h('tr', {},
        h('th', { scope: 'row' }, t(`${game.id}.variant.${v}`)),
        h('td', {}, String(s.started)),
        h('td', {}, s.finished ? String(Math.round(s.totalScore / s.finished)) : '–'),
        h('td', {}, s.best ? String(s.best) : '–'));
    });
    screen.append(
      h('section', { class: 'stats-game' },
        h('h2', { class: 'section-title stats-title' },
          h('span', { class: 'game-icon small', 'aria-hidden': 'true', html: game.icon }), gameName(game)),
        h('div', { class: 'table-scroll' },
          h('table', { class: 'stats-table mono-nums' },
            h('thead', {}, h('tr', {},
              h('th', { scope: 'col' }, t('arcade.col.board')),
              h('th', { scope: 'col' }, t('stats.started')),
              h('th', { scope: 'col' }, t('stats.average')),
              h('th', { scope: 'col' }, t('stats.best')))),
            h('tbody', {}, rows)))),
    );
  }

  root.append(screen);
}

// Streak numbers and a month calendar of the daily puzzles you solved.
function dailySection() {
  const lang = getLanguage();
  const weekStart = lang === 'pt-BR' ? 1 : 0;
  const streak = getStreak();
  const { total, set } = getSolvedDays();
  const today = new Date();
  let year = today.getFullYear();
  let month = today.getMonth();

  const big = (value, label) =>
    h('div', { class: 'big-stat' }, h('span', { class: 'big-value mono-nums' }, value), h('span', { class: 'big-label' }, label));

  const title = h('h3', { class: 'cal-title', 'aria-live': 'polite' });
  const table = h('table', { class: 'cal' });
  const prev = h('button', { type: 'button', class: 'icon-btn cal-nav', 'aria-label': t('daily.prevMonth'), onClick: () => shift(-1) }, '‹');
  const next = h('button', { type: 'button', class: 'icon-btn cal-nav', 'aria-label': t('daily.nextMonth'), onClick: () => shift(1) }, '›');

  function shift(delta) {
    month += delta;
    if (month < 0) { month = 11; year--; }
    if (month > 11) { month = 0; year++; }
    draw();
  }

  function draw() {
    const now = new Date();
    const atCurrent = year === now.getFullYear() && month === now.getMonth();
    next.disabled = atCurrent;
    title.textContent = new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric' }).format(new Date(year, month, 1));
    const names = Array.from({ length: 7 }, (_, k) =>
      new Intl.DateTimeFormat(lang, { weekday: 'short' }).format(new Date(2023, 0, 1 + ((k + weekStart) % 7))));
    const head = h('thead', {}, h('tr', {}, names.map((n) => h('th', { scope: 'col' }, n))));
    const body = h('tbody', {}, monthGrid(year, month, set, dateKey(), weekStart).map((week) =>
      h('tr', {}, week.map((c) => {
        if (!c) return h('td', { class: 'cal-pad' });
        const label = new Intl.DateTimeFormat(lang, { dateStyle: 'long' }).format(new Date(year, month, c.day));
        return h('td', {
          class: `cal-day${c.solved ? ' solved' : ''}${c.isToday ? ' today' : ''}${c.isFuture ? ' future' : ''}`,
          'aria-label': c.solved ? `${label}, ${t('daily.solvedDay')}` : label,
        }, h('span', {}, String(c.day)));
      }))));
    table.replaceChildren(head, body);
  }
  draw();

  return h('section', { class: 'daily-stats' },
    h('div', { class: 'big-stats' },
      big(String(streak.current), t('daily.current')),
      big(String(streak.best), t('daily.best')),
      big(String(total), t('daily.total'))),
    h('div', { class: 'cal-head' }, prev, title, next),
    table);
}
