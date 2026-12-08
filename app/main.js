import { getSettings, onSettingsChange } from '../core/settings.js';
import { applyTheme } from '../core/theme.js';
import { setLanguage, t } from '../core/i18n.js';
import { setHapticsEnabled } from '../core/haptics.js';
import { requestPersistence } from '../core/storage.js';
import { route, startRouter, refresh } from './router.js';
import { toast } from '../components/ui.js';
import '../games/index.js';

import { HomeScreen } from '../screens/home.js';
import { LevelsScreen } from '../screens/levels.js';
import { PlayScreen } from '../screens/play.js';
import { SettingsScreen } from '../screens/settings.js';
import { StatsScreen } from '../screens/stats.js';

function applyAll(settings) {
  setLanguage(settings.language);
  applyTheme(settings);
  setHapticsEnabled(settings.haptics);
}

applyAll(getSettings());
onSettingsChange((settings, patch) => {
  applyAll(settings);
  if ('language' in patch) refresh();
});

route('', HomeScreen);
route('game/:id', LevelsScreen);
route('play/:id/:level', PlayScreen);
route('play/:id/:level/:seed', PlayScreen);
route('settings', SettingsScreen);
route('stats', StatsScreen);

// iPhone Safari can ignore touch-action for double-tap zoom, so block it in script too.
// Only a second tap on the same spot within 350 ms is blocked: that is what zooms. Fast taps on
// different keys, and pinch zoom, are unaffected. Game boards act on pointerdown, so they still
// see both taps.
let lastTap = { t: 0, x: 0, y: 0 };
document.addEventListener(
  'touchend',
  (e) => {
    const touch = e.changedTouches && e.changedTouches[0];
    if (!touch || e.touches.length) return;
    const now = Date.now();
    const near = Math.abs(touch.clientX - lastTap.x) < 40 && Math.abs(touch.clientY - lastTap.y) < 40;
    if (now - lastTap.t < 350 && near && e.cancelable) e.preventDefault();
    lastTap = { t: now, x: touch.clientX, y: touch.clientY };
  },
  { passive: false },
);

startRouter(document.getElementById('app'));
requestPersistence();

// Offline support. Service workers need HTTPS or localhost.
// The single-file build (scripts/build-single-file.mjs) sets NUMERIA_EMBEDDED and has no sw.js.
const canUseServiceWorker =
  !window.NUMERIA_EMBEDDED &&
  'serviceWorker' in navigator &&
  (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1');
if (canUseServiceWorker) {
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js');
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) {
            toast(t('toast.updateReady'), {
              action: { label: t('common.reload'), onClick: () => location.reload() },
            });
          }
        });
      });
    } catch (err) {
      console.warn('Service worker registration failed', err);
    }
  });
}
