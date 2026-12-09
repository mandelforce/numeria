// Shell for arcade games (endless, score-based): the menu where you pick a board, and the play screen.
// The game supplies pure rules (init, move, isOver, score) and a view; this file owns score and best,
// limited undo, pause menu, auto-save, game over and the stats. Contract: core/registry.js.

import { h, icon, formatTime } from '../utils/dom.js';
import { t, has } from '../core/i18n.js';
import { getGame, gameName } from '../core/registry.js';
import { loadSession, saveSession, clearSession, newSession } from '../core/session.js';
import { getArcadeStats, noteArcadeScore, recordArcadeStart, recordArcadeEnd } from '../core/arcade.js';
import { getSettings, onSettingsChange } from '../core/settings.js';
import { haptic } from '../core/haptics.js';
import { Timer } from '../core/timer.js';
import { randomSeed } from '../utils/random.js';
import { navigate, replaceQuiet } from '../app/router.js';
import { topBar, iconButton, toolButton, showSheet, confirmDialog, toast } from '../components/ui.js';
import { ICONS } from '../components/icons.js';

export const MAX_UNDOS = 3;

const extraOf = (game, state) => (game.extra ? game.extra(state) : 0);
const variantName = (game, v) => t(`${game.id}.variant.${v}`);

// ---------- menu: choose a board ----------
export function ArcadeMenuScreen(root, { id }) {
  const game = getGame(id);
  if (!game) {
    navigate('', { replace: true });
    return;
  }
  const screen = h('main', { class: 'screen levels' });
  screen.append(topBar({ title: gameName(game), onBack: () => navigate('') }));

  const session = loadSession(id);
  if (session) {
    const state = session.state;
    screen.append(
      h('button', { type: 'button', class: 'continue-card', onClick: () => { haptic('tap'); navigate(`play/${id}/resume`); } },
        h('span', { class: 'continue-text' },
          h('span', { class: 'continue-title' }, t('levels.continue')),
          h('span', { class: 'continue-sub' },
            t('arcade.inProgress', { board: variantName(game, session.level), score: state ? game.score(state) : 0 }))),
        icon(ICONS.play, 'icon continue-icon')),
    );
  }

  screen.append(h('h2', { class: 'section-title' }, t('arcade.chooseBoard')));
  const list = h('ul', { class: 'level-list', role: 'list' });
  for (const variant of game.variants) {
    const stats = getArcadeStats(id, variant);
    const detail = stats.started
      ? [h('span', {}, t('arcade.best', { n: stats.best })), h('span', {}, t('arcade.played', { n: stats.started }))]
      : [h('span', {}, t('levels.notPlayed'))];
    list.append(
      h('li', {},
        h('button', {
          type: 'button',
          class: 'level-btn',
          'data-variant': variant,
          onClick: async () => {
            haptic('tap');
            const existing = loadSession(id);
            if (existing) {
              const ok = await confirmDialog({
                title: t('levels.replaceTitle'),
                body: t('arcade.replaceBody', { board: variantName(game, existing.level) }),
                confirmLabel: t('common.discard'),
                danger: true,
              });
              if (!ok) return;
              clearSession(id);
            }
            navigate(`play/${id}/${variant}`);
          },
        },
        h('span', { class: 'level-text' },
          h('span', { class: 'level-name' }, variantName(game, variant)),
          h('span', { class: 'level-desc' }, t(`${id}.variantDesc.${variant}`)),
          h('span', { class: 'level-detail' }, detail)),
        icon(ICONS.chevron, 'icon level-icon'))),
    );
  }
  screen.append(list);

  const rules = t(`${id}.rules`);
  screen.append(
    h('details', { class: 'rules' },
      h('summary', {}, t('levels.howToPlay')),
      h('div', { class: 'rules-body' }, rules.split('\n').map((line) => h('p', {}, line)))),
  );
  root.append(screen);
}

// ---------- play ----------
// Moves that show the round's answer; undo must not reach back past them.
const REVEALS = new Set(['skip', 'failed']);

export function ArcadePlayScreen(root, { id, level }) {
  const game = getGame(id);
  const screen = h('main', { class: 'screen play arcade' });
  let teardown = null;

  let session;
  if (level === 'resume') {
    session = loadSession(id);
    if (!session || !session.state || !game.variants.includes(session.level)) {
      toast(t('play.notFound'));
      navigate(`game/${id}`, { replace: true });
      return;
    }
  } else {
    if (!game.variants.includes(level)) {
      navigate(`game/${id}`, { replace: true });
      return;
    }
    const seed = randomSeed();
    session = newSession(id, level, { variant: level, seed });
    session.state = game.init(level, seed);
    session.undo = [];
    session.undosUsed = 0;
    session.bestAtStart = getArcadeStats(id, level).best; // "new best" compares with this, even after a resume
    recordArcadeStart(id, level);
    saveSession(session);
    replaceQuiet(`play/${id}/resume`);
  }
  root.append(screen);
  teardown = mount(session);

  return { destroy: () => teardown && teardown() };

  function mount(session) {
    const variant = session.level;
    let state = session.state;
    let over = false;
    let menuSheet = null;
    let overSheet = null;
    let saveTimer = null;
    let overTimer = null;
    const previousBest = session.bestAtStart ?? getArcadeStats(id, variant).best;
    let shownBest = previousBest;

    const scoreText = h('span', { class: 'mono-nums' });
    const bestText = h('span', { class: 'mono-nums' });
    // A timed variant (game.timeLimit(variant) in seconds) ends when the clock runs out. The time used is
    // saved with the session; undo does not give time back, and the clock stops in the menu and in the background.
    const limitMs = (game.timeLimit ? game.timeLimit(variant) : 0) * 1000;
    const timeText = h('span', { class: 'mono-nums' });
    const timeBox = limitMs ? h('div', { class: 'stat stat-time', 'aria-label': t('arcade.time') }, icon(ICONS.clock), timeText) : null;
    const status = h('div', { class: 'status-row' },
      h('div', { class: 'stat' }, h('span', { class: 'stat-label' }, t('arcade.score')), scoreText),
      timeBox,
      h('div', { class: 'stat' }, h('span', { class: 'stat-label' }, t('arcade.bestLabel')), bestText));
    const clock = limitMs ? new Timer(session.timeUsed || 0, (ms) => {
      const left = Math.max(0, limitMs - ms);
      timeText.textContent = formatTime(Math.ceil(left / 1000) * 1000);
      timeBox.classList.toggle('is-low', left <= 10000);
      if (left <= 0 && !over) finish(true);
    }) : null;
    const runClock = () => {
      if (clock && !over && !menuSheet && !document.hidden) clock.start();
    };
    const boardEl = h('div', { class: 'board-slot' });
    const boardWrap = h('div', { class: 'board-wrap' }, boardEl);
    const undoBtn = toolButton({ svg: ICONS.undo, label: t('play.undo'), onClick: undo, badge: String(MAX_UNDOS) });
    const menuBtn = iconButton({ svg: ICONS.pause, label: t('arcade.menu'), onClick: openMenu });
    const toolbar = h('div', { class: 'toolbar' }, undoBtn);
    const hint = h('p', { class: 'arcade-hint' }, t(has(`${id}.hint`) ? `${id}.hint` : 'arcade.swipeHint'));
    screen.append(
      topBar({ title: gameName(game), subtitle: variantName(game, variant), onBack: quit, actions: [menuBtn] }),
      status, boardWrap, toolbar, hint,
    );

    const api = { settings: getSettings, haptic, t, toast };
    const view = game.GameView({ boardEl, api, act, variant });

    const resize = () => {
      const r = boardWrap.getBoundingClientRect();
      const size = Math.max(160, Math.floor(Math.min(r.width, r.height)));
      boardWrap.style.setProperty('--board-size', `${size}px`);
      // games with a taller layout than a square (the equation game) use the whole area
      boardWrap.style.setProperty('--board-w', `${Math.floor(r.width)}px`);
      boardWrap.style.setProperty('--board-h', `${Math.floor(r.height)}px`);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(boardWrap);
    resize();

    function snapshot() {
      return clock ? { ...session, state, timeUsed: Math.round(clock.get()) } : { ...session, state };
    }
    function save() {
      if (over) return;
      saveSession(snapshot());
    }
    function scheduleSave() {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(save, 300);
    }

    function updateStatus() {
      const s = game.score(state);
      scoreText.textContent = String(s);
      // noteArcadeScore has already saved the best, so an undo must not make it look lower.
      shownBest = Math.max(shownBest, s);
      bestText.textContent = String(shownBest);
      const left = MAX_UNDOS - session.undosUsed;
      undoBtn.setBadge(String(left));
      undoBtn.disabled = over || left <= 0 || !session.undo.length;
      undoBtn.setAttribute('aria-label', `${t('play.undo')}, ${t('arcade.undosLeft', { n: left })}`);
    }

    // Returns true when the action was a legal move, so a view can signal a refused one.
    function act(action) {
      if (over || menuSheet) return false;
      const next = game.move(state, action);
      if (!next) return false;
      // After a move that shows the answer (a skipped or failed round), undo would give it back.
      session.undo = REVEALS.has(next.last?.kind) ? [] : [...session.undo, state].slice(-MAX_UNDOS);
      state = next;
      haptic('tap');
      view.render(state);
      noteArcadeScore(id, variant, game.score(state), extraOf(game, state), !!game.extraLow);
      updateStatus();
      if (game.isOver(state)) finish();
      else scheduleSave();
      return true;
    }

    function undo() {
      if (over || menuSheet || session.undosUsed >= MAX_UNDOS || !session.undo.length) return;
      state = session.undo[session.undo.length - 1];
      session.undo = session.undo.slice(0, -1);
      session.undosUsed += 1;
      haptic('tap');
      view.render({ ...state, last: { ...state.last, milestone: false, replay: true } });
      updateStatus();
      scheduleSave();
    }

    function finish(timeUp = false) {
      over = true;
      if (clock) clock.pause();
      clearTimeout(saveTimer);
      clearSession(id);
      const s = game.score(state);
      const extra = extraOf(game, state);
      const { isBest } = recordArcadeEnd(id, variant, { score: s, extra, previousBest, extraLow: !!game.extraLow });
      haptic('success');
      updateStatus();
      overTimer = setTimeout(() => {
        overSheet = showSheet({
          title: t(timeUp ? 'arcade.timeUp' : game.overKey || 'arcade.over'), // a game that ends by being solved can say so
          className: 'sheet-victory',
          dismissible: false,
          body: h('div', { class: 'victory' },
            h('div', { class: 'v-stats' },
              h('div', { class: `v-stat ${isBest ? 'is-best' : ''}` }, h('span', { class: 'v-value' }, String(s)), h('span', { class: 'v-label' }, t('arcade.score'))),
              h('div', { class: 'v-stat' }, h('span', { class: 'v-value' }, String(Math.max(previousBest, s))), h('span', { class: 'v-label' }, t('arcade.bestLabel'))),
              game.extra ? h('div', { class: 'v-stat' }, h('span', { class: 'v-value' }, String(extra)), h('span', { class: 'v-label' }, t(`${id}.extra`))) : null),
            isBest ? h('p', { class: 'v-note v-best' }, t('arcade.newBest')) : null),
          actions: [
            { label: t('arcade.playAgain'), variant: 'primary', svg: ICONS.plus, onClick: () => navigate(`play/${id}/${variant}`, { replace: true }) },
            { label: t('arcade.chooseBoard'), variant: 'secondary', onClick: () => navigate(`game/${id}`) },
            { label: t('victory.home'), variant: 'ghost', onClick: () => navigate('') },
          ],
        });
      }, 450);
    }

    function openMenu() {
      if (over || menuSheet) return;
      if (clock) clock.pause();
      save();
      const rules = t(`${id}.rules`);
      menuSheet = showSheet({
        title: t('arcade.menu'),
        body: h('details', { class: 'rules rules-in-sheet' },
          h('summary', {}, t('levels.howToPlay')),
          h('div', { class: 'rules-body' }, rules.split('\n').map((line) => h('p', {}, line)))),
        actions: [
          { label: t('play.resume'), variant: 'primary', svg: ICONS.play },
          {
            label: t('arcade.newGame'),
            svg: ICONS.restart,
            onClick: async () => {
              const ok = await confirmDialog({ title: t('arcade.newGame'), body: t('arcade.newConfirm'), confirmLabel: t('common.discard'), danger: true });
              if (!ok) return false;
              over = true; // stops the discarded game from being saved again
              clearSession(id);
              navigate(`play/${id}/${variant}`, { replace: true });
            },
          },
          { label: t('play.quit'), variant: 'ghost', svg: ICONS.exit, onClick: quit },
        ],
        onClose: () => {
          menuSheet = null;
          runClock();
        },
      });
    }

    function quit() {
      save();
      navigate(`game/${id}`);
    }

    function onKey(e) {
      if (document.querySelector('.sheet-backdrop')) return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && key === 'z') { e.preventDefault(); undo(); return; }
      if (mod || e.altKey) return;
      if (key === 'p' || e.key === 'Escape') { e.preventDefault(); openMenu(); return; }
      if (key === 'u') { undo(); return; }
      // Space or Enter on a focused button presses that button, not the board's cursor cell.
      if ((e.key === ' ' || e.key === 'Enter') && e.target && e.target.closest && e.target.closest('button')) return;
      if (view.onKey && view.onKey(e)) e.preventDefault();
    }
    const onHide = () => {
      if (document.hidden) {
        if (clock) clock.pause();
        save();
      } else runClock();
    };
    const offSettings = onSettingsChange(() => view.render(state));
    document.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', save);

    view.render({ ...state, last: { ...state.last, milestone: false, replay: true } });
    updateStatus();
    if (clock) {
      clock.tick(true);
      runClock();
    }

    return function teardownGame() {
      clearTimeout(overTimer);
      if (clock) clock.pause();
      save();
      if (clock) clock.destroy();
      clearTimeout(saveTimer);
      ro.disconnect();
      offSettings();
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', save);
      if (view.destroy) view.destroy();
      if (menuSheet) menuSheet.close();
      if (overSheet) overSheet.close();
    };
  }
}
