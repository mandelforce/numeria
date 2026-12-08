// Shared play shell. Every game runs inside this screen.
//
// The shell owns: timer, mistake counter, hints (max 3), undo/redo, pause,
// auto-save/resume, victory, haptics and keyboard shortcuts.
// The game owns: its board, its input, its tools and its controls.
//
// GameScreen contract
//   game.GameScreen({ puzzle, savedState, level, api, boardEl, toolsEl, controlsEl }) -> controller
//     boardEl     where the board goes (square, sized by CSS var --board-size;
//                 --board-w and --board-h give the full area for non-square boards)
//     toolsEl     extra toolbar buttons (e.g. Notes) placed between Redo and Hint
//     controlsEl  area under the toolbar (e.g. the numeric keypad)
//     api.commit(patches, { mistake, record })   apply a move; patches = [{ i, before, after }]
//     api.settings()  current settings     api.haptic(kind)     api.t(key, params)     api.toast(msg)
//   controller = {
//     state,          live state object: { cells: [...] }. Cells are immutable snapshots;
//                     a cell with fixed:true (given) or locked:true (from a hint) never changes.
//     render(),       redraw from state
//     hint(),         -> patches revealing one correct cell (after.locked = true), or null
//     isSolved(),     -> boolean
//     onKey(event),   optional, return true if handled
//     destroy(),      optional
//   }

import { h, icon, formatTime } from '../utils/dom.js';
import { t } from '../core/i18n.js';
import { getGame, gameName } from '../core/registry.js';
import { LEVELS, MAX_HINTS, isUnlocked, recordStart, recordWin } from '../core/progress.js';
import { loadSession, saveSession, clearSession, newSession } from '../core/session.js';
import { getSettings, onSettingsChange } from '../core/settings.js';
import { Timer } from '../core/timer.js';
import { History } from '../core/history.js';
import { haptic } from '../core/haptics.js';
import { randomSeed } from '../utils/random.js';
import { dateKey, getStreak, recordDailyWin, parseSeedParam, seedParam, shareCode } from '../core/daily.js';
import { navigate, replaceQuiet } from '../app/router.js';
import { topBar, iconButton, toolButton, showSheet, confirmDialog, toast } from '../components/ui.js';
import { ICONS } from '../components/icons.js';
import { showVictory } from './victory.js';

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function PlayScreen(root, { id, level, seed: seedText }) {
  const game = getGame(id);
  if (!game) {
    navigate('', { replace: true });
    return;
  }

  const screen = h('main', { class: 'screen play' });
  root.append(screen);
  let destroyed = false;
  let teardown = null;

  if (level === 'resume') {
    const saved = loadSession(id);
    if (!saved) {
      toast(t('play.notFound'));
      navigate(`game/${id}`, { replace: true });
      return;
    }
    teardown = mount(saved);
  } else {
    // A shared or daily puzzle (seed in the URL) can be played at any level.
    const fixed = seedText ? parseSeedParam(seedText, id) : null;
    if (!LEVELS.includes(level) || (!fixed && !isUnlocked(id, level))) {
      navigate(`game/${id}`, { replace: true });
      return;
    }
    screen.append(
      h('div', { class: 'loading', role: 'status' },
        h('span', { class: 'loading-grid', 'aria-hidden': 'true' }, Array.from({ length: 9 }, () => h('span'))),
        h('p', {}, t('play.generating'))),
    );
    // Let the loading view paint before the synchronous generator runs.
    requestAnimationFrame(() =>
      setTimeout(() => {
        if (destroyed) return;
        try {
          const puzzle = game.generatePuzzle(level, fixed ? fixed.seed : randomSeed());
          const session = newSession(id, level, puzzle);
          if (fixed) session.daily = fixed.daily;
          recordStart(id, level);
          saveSession(session);
          replaceQuiet(`play/${id}/resume`);
          teardown = mount(session);
        } catch (err) {
          console.error(err);
          toast(String(err.message || err));
          navigate(`game/${id}`, { replace: true });
        }
      }, 30),
    );
  }

  return {
    destroy() {
      destroyed = true;
      if (teardown) teardown();
    },
  };

  function mount(session) {
    screen.replaceChildren();
    const settings = () => getSettings();
    let paused = false;
    let finished = false;
    let autoPaused = false;
    let pauseSheet = null;
    let victorySheet = null;
    let saveTimer = null;
    const history = new History(400, session.history);

    // ---------- layout ----------
    const timerText = h('span', { class: 'mono-nums' });
    const timerBox = h('div', { class: 'stat stat-time', 'aria-label': t('play.time') }, icon(ICONS.clock), timerText);
    const mistakesText = h('span', { class: 'mono-nums' });
    const mistakesBox = h('div', { class: 'stat' }, h('span', { class: 'stat-label' }, t('play.mistakes')), mistakesText);
    const pauseBtn = iconButton({ svg: ICONS.pause, label: t('play.pause'), onClick: openPause });

    const header = topBar({
      title: gameName(game),
      subtitle: t(`level.${session.level}`),
      onBack: quit,
      actions: [pauseBtn],
    });
    const status = h('div', { class: 'status-row' }, timerBox, mistakesBox);
    const boardEl = h('div', { class: 'board-slot' });
    const boardWrap = h('div', { class: 'board-wrap' }, boardEl);
    const undoBtn = toolButton({ svg: ICONS.undo, label: t('play.undo'), onClick: undo });
    const redoBtn = toolButton({ svg: ICONS.redo, label: t('play.redo'), onClick: redo });
    const toolsEl = h('div', { class: 'tool-slot' });
    const hintBtn = toolButton({ svg: ICONS.hint, label: t('play.hint'), onClick: hint, badge: '3' });
    const toolbar = h('div', { class: 'toolbar' }, undoBtn, redoBtn, toolsEl, hintBtn);
    const controlsEl = h('div', { class: 'controls' });
    screen.append(header, status, boardWrap, toolbar, controlsEl);

    const api = { commit, settings, haptic, t, toast };
    let controller = createController(session.state);

    function createController(savedState) {
      boardEl.replaceChildren();
      toolsEl.replaceChildren();
      controlsEl.replaceChildren();
      const c = game.GameScreen({
        puzzle: session.puzzle,
        savedState,
        level: session.level,
        api,
        boardEl,
        toolsEl,
        controlsEl,
      });
      session.state = c.state;
      return c;
    }

    // ---------- sizing: keep the board square and as large as fits ----------
    const resize = () => {
      const r = boardWrap.getBoundingClientRect();
      const size = Math.max(160, Math.floor(Math.min(r.width, r.height)));
      boardWrap.style.setProperty('--board-size', `${size}px`);
      // Non-square boards (Nonogram) size themselves from the full area.
      boardWrap.style.setProperty('--board-w', `${Math.floor(r.width)}px`);
      boardWrap.style.setProperty('--board-h', `${Math.floor(r.height)}px`);
    };
    // Assistive tech (VoiceOver double-tap, switch control) activates a cell with a plain click that has no
    // pointer events before it. A real tap or mouse click has detail >= 1 and already ran the board's
    // pointer handlers, so only detail 0 is replayed as a quick press and release.
    boardWrap.addEventListener('click', (e) => {
      if (e.detail !== 0 || !e.target.closest || !e.target.closest('[role="gridcell"]')) return;
      // Some boards find the cell from screen coordinates, so use the cell's centre when the click has none.
      const rect = e.target.getBoundingClientRect();
      const x = e.clientX || rect.left + rect.width / 2;
      const y = e.clientY || rect.top + rect.height / 2;
      const init = { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'touch', isPrimary: true, button: 0, clientX: x, clientY: y };
      e.target.dispatchEvent(new PointerEvent('pointerdown', init));
      e.target.dispatchEvent(new PointerEvent('pointerup', init));
    });

    const ro = new ResizeObserver(resize);
    ro.observe(boardWrap);
    resize();

    // ---------- timer & saving ----------
    const timer = new Timer(session.elapsed || 0, (ms) => {
      timerText.textContent = formatTime(ms);
    });

    function snapshot() {
      return {
        ...session,
        state: controller.state,
        elapsed: Math.round(timer.get()),
        history: history.toJSON(),
      };
    }
    function save() {
      if (finished) return;
      saveSession(snapshot());
    }
    function scheduleSave() {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(save, 400);
    }
    const periodic = setInterval(save, 10000);

    // ---------- moves ----------
    const isFrozen = (cell) => !!(cell && (cell.fixed || cell.locked));

    function apply(patches, dir) {
      const cells = controller.state.cells;
      for (const p of patches) {
        if (isFrozen(cells[p.i])) continue;
        cells[p.i] = { ...p[dir] };
      }
    }

    function commit(patches, { mistake = false, record = true } = {}) {
      if (finished || paused || !patches || !patches.length) return;
      const cells = controller.state.cells;
      const real = patches.filter((p) => !isFrozen(cells[p.i]));
      if (!real.length) return;
      apply(real, 'after');
      if (record) history.push({ p: real });
      if (mistake && settings().autoCheck) {
        session.mistakes += 1;
        haptic('error');
        mistakesBox.classList.remove('bump');
        void mistakesBox.offsetWidth;
        mistakesBox.classList.add('bump');
      } else {
        haptic('tap');
      }
      afterChange();
      checkWin();
    }

    function afterChange() {
      controller.render();
      updateStatus();
      scheduleSave();
    }

    function undo() {
      if (paused || finished) return;
      const move = history.undo();
      if (!move) return;
      apply(move.p, 'before');
      haptic('tap');
      afterChange();
    }

    function redo() {
      if (paused || finished) return;
      const move = history.redo();
      if (!move) return;
      apply(move.p, 'after');
      haptic('tap');
      afterChange();
      checkWin();
    }

    function hint() {
      if (paused || finished) return;
      if (session.hintsUsed >= MAX_HINTS) {
        haptic('error');
        toast(t('play.noHints'));
        return;
      }
      const patches = controller.hint();
      if (!patches || !patches.length) {
        toast(t('play.nothingToHint'));
        return;
      }
      session.hintsUsed += 1;
      commit(patches, { record: false });
    }

    function updateStatus() {
      const s = settings();
      timerBox.hidden = !s.showTimer;
      mistakesText.textContent = s.autoCheck ? String(session.mistakes) : t('common.off');
      undoBtn.disabled = finished || !history.canUndo;
      redoBtn.disabled = finished || !history.canRedo;
      const left = Math.max(0, MAX_HINTS - session.hintsUsed);
      hintBtn.setBadge(String(left));
      hintBtn.classList.toggle('is-empty', left === 0);
      hintBtn.disabled = finished;
      hintBtn.setAttribute('aria-label', `${t('play.hint')}, ${t('play.hintsLeft', { n: left })}`);
    }

    // ---------- victory ----------
    function checkWin() {
      if (finished || !controller.isSolved()) return;
      finished = true;
      timer.pause();
      const ms = Math.round(timer.get());
      clearSession(id);
      const result = recordWin(id, session.level, { ms, mistakes: session.mistakes, hints: session.hintsUsed });
      const streak = session.daily && session.daily === dateKey() ? recordDailyWin(session.daily).current : 0;
      haptic('success');
      updateStatus();
      boardWrap.classList.add('solved');
      setTimeout(
        () => {
          if (destroyed) return;
          victorySheet = showVictory({
            ms,
            mistakes: session.mistakes,
            hints: session.hintsUsed,
            autoCheck: settings().autoCheck,
            isBest: result.isBest,
            unlocked: result.unlocked,
            streak,
            onNext: () => navigate(`play/${id}/${session.level}`),
            onLevels: () => navigate(`game/${id}`),
            onHome: () => navigate(''),
          });
        },
        reducedMotion() ? 0 : 800,
      );
    }

    // ---------- pause ----------
    function setPaused(on) {
      if (destroyed) return;
      paused = on;
      boardWrap.classList.toggle('is-paused', on);
      if (on) timer.pause();
      else if (!finished && !document.hidden) timer.start();
    }

    function openPause() {
      if (finished || pauseSheet) return;
      setPaused(true);
      save();
      const rulesKey = `${id}.rules`;
      const rules = t(rulesKey);
      pauseSheet = showSheet({
        title: t('play.paused'),
        body: h(
          'div',
          {},
          h('p', {}, t('play.pausedBody')),
          rules !== rulesKey
            ? h(
                'details',
                { class: 'rules rules-in-sheet' },
                h('summary', {}, t('levels.howToPlay')),
                h('div', { class: 'rules-body' }, rules.split('\n').map((line) => h('p', {}, line))),
              )
            : null,
        ),
        actions: [
          { label: t('play.resume'), variant: 'primary', svg: ICONS.play },
          {
            label: t('play.restart'),
            svg: ICONS.restart,
            onClick: async () => {
              const ok = await confirmDialog({
                title: t('play.restart'),
                body: t('play.restartConfirm'),
                confirmLabel: t('common.restart'),
                danger: true,
              });
              if (!ok) return false;
              restart();
            },
          },
          { label: t('play.share'), svg: ICONS.share, onClick: share },
          {
            label: t('play.newPuzzle'),
            svg: ICONS.plus,
            onClick: async () => {
              const ok = await confirmDialog({
                title: t('play.newPuzzle'),
                body: t('play.newConfirm'),
                confirmLabel: t('common.discard'),
                danger: true,
              });
              if (!ok) return false;
              finished = true; // prevents saving the discarded game
              clearSession(id);
              navigate(`play/${id}/${session.level}`);
            },
          },
          { label: t('play.quit'), variant: 'ghost', svg: ICONS.exit, onClick: quit },
        ],
        onClose: () => {
          pauseSheet = null;
          if (!finished) setPaused(false);
        },
      });
    }

    async function share() {
      const param = seedParam({ seed: session.puzzle.seed, daily: session.daily });
      const base = location.href.split('#')[0];
      const url = `${base}#/play/${id}/${session.level}/${param}`;
      const code = shareCode(id, session.level, param);
      try {
        if (navigator.share) {
          await navigator.share({ title: gameName(game), text: t('play.shareText', { code }), url });
          return false;
        }
        await navigator.clipboard.writeText(url);
        toast(t('play.shareCopied'));
      } catch (err) {
        if (err && err.name === 'AbortError') return false;
        toast(t('play.shareCode', { code }), { duration: 8000 });
      }
      return false;
    }

    function restart() {
      session.mistakes = 0;
      session.hintsUsed = 0;
      history.clear();
      if (controller.destroy) controller.destroy();
      controller = createController(null);
      timer.reset(0);
      afterChange();
      save();
    }

    function quit() {
      save();
      navigate(`game/${id}`);
    }

    // ---------- environment ----------
    function onVisibility() {
      if (document.hidden) {
        if (timer.running) {
          autoPaused = true;
          timer.pause();
        }
        save();
      } else if (autoPaused) {
        autoPaused = false;
        if (!paused && !finished) timer.start();
      }
    }

    function onKey(e) {
      if (document.querySelector('.sheet-backdrop')) return;
      if (e.target && e.target.closest && e.target.closest('input, textarea, select')) return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
        return;
      }
      if (mod && (key === 'y' || (key === 'z' && e.shiftKey))) {
        e.preventDefault();
        redo();
        return;
      }
      if (mod || e.altKey) return;
      if (key === 'p' || e.key === 'Escape') {
        e.preventDefault();
        openPause();
        return;
      }
      if (paused || finished) return;
      if (controller.onKey && controller.onKey(e)) e.preventDefault();
    }

    const offSettings = onSettingsChange(() => {
      controller.render();
      updateStatus();
    });
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', save);
    document.addEventListener('keydown', onKey);

    updateStatus();
    controller.render();
    if (!document.hidden) timer.start();
    else autoPaused = true;

    return function teardownGame() {
      if (!finished) save();
      clearTimeout(saveTimer);
      clearInterval(periodic);
      timer.destroy();
      ro.disconnect();
      offSettings();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', save);
      document.removeEventListener('keydown', onKey);
      if (controller.destroy) controller.destroy();
      if (pauseSheet) pauseSheet.close();
      if (victorySheet) victorySheet.close();
    };
  }
}
