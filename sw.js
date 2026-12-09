// Numeria service worker: precaches the app shell so it runs fully offline.
// When you change any file, bump CACHE_VERSION (and APP_VERSION in core/version.js).
// Every file the app loads must be listed in ASSETS.

const CACHE_VERSION = 'numeria-v1.17.1';

const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './styles/main.css',
  './icons/icon.svg',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './app/main.js',
  './app/router.js',
  './core/registry.js',
  './core/storage.js',
  './core/settings.js',
  './core/theme.js',
  './core/haptics.js',
  './core/timer.js',
  './core/history.js',
  './core/i18n.js',
  './core/progress.js',
  './core/session.js',
  './core/version.js',
  './core/daily.js',
  './core/favorites.js',
  './core/arcade.js',
  './components/tile-board.js',
  './utils/swipe.js',
  './utils/slide.js',
  './screens/arcade.js',
  './games/crosssums/index.js',
  './games/crosssums/solver.js',
  './games/crosssums/generator.js',
  './games/crosssums/screen.js',
  './games/findnum/index.js',
  './games/findnum/generator.js',
  './games/findnum/screen.js',
  './games/hidato/index.js',
  './games/hidato/solver.js',
  './games/hidato/generator.js',
  './games/hidato/screen.js',
  './games/magicsquare/index.js',
  './games/magicsquare/solver.js',
  './games/magicsquare/generator.js',
  './games/magicsquare/screen.js',
  './games/sujiko/index.js',
  './games/sujiko/solver.js',
  './games/sujiko/generator.js',
  './games/sujiko/screen.js',
  './games/kakurasu/index.js',
  './games/kakurasu/solver.js',
  './games/kakurasu/generator.js',
  './games/kakurasu/screen.js',
  './games/nonopic/index.js',
  './games/nonopic/pictures.js',
  './games/nonopic/gallery.js',
  './games/nonopic/screen.js',
  './games/dominosa/index.js',
  './games/dominosa/solver.js',
  './games/dominosa/generator.js',
  './games/dominosa/screen.js',
  './games/numberlink/index.js',
  './games/numberlink/solver.js',
  './games/numberlink/generator.js',
  './games/numberlink/screen.js',
  './games/merge/index.js',
  './games/merge/engine.js',
  './games/merge/view.js',
  './games/tens/index.js',
  './games/tens/engine.js',
  './games/tens/view.js',
  './games/mergeten/index.js',
  './games/mergeten/engine.js',
  './games/mergeten/view.js',
  './games/match4/index.js',
  './games/match4/engine.js',
  './games/match4/view.js',
  './games/triples/index.js',
  './games/triples/engine.js',
  './games/triples/view.js',
  './games/tendo/index.js',
  './games/tendo/engine.js',
  './games/tendo/view.js',
  './games/closenumbers/index.js',
  './games/closenumbers/engine.js',
  './games/closenumbers/view.js',
  './games/numbermatch/index.js',
  './games/numbermatch/engine.js',
  './games/numbermatch/view.js',
  './utils/arith.js',
  './utils/arith-engine.js',
  './components/arith-view.js',
  './games/game24/index.js',
  './games/game24/engine.js',
  './games/slidepuzzle/index.js',
  './games/slidepuzzle/engine.js',
  './games/slidepuzzle/view.js',
  './games/equation/index.js',
  './games/equation/engine.js',
  './games/equation/view.js',
  './games/bullscows/index.js',
  './games/bullscows/engine.js',
  './games/bullscows/view.js',
  './games/countdown/index.js',
  './games/countdown/engine.js',
  './games/dropnumber/index.js',
  './games/dropnumber/engine.js',
  './games/dropnumber/view.js',
  './core/achievements.js',
  './core/backup.js',
  './locales/en.js',
  './locales/pt-BR.js',
  './components/icons.js',
  './components/ui.js',
  './components/keypad.js',
  './screens/home.js',
  './screens/levels.js',
  './screens/play.js',
  './screens/victory.js',
  './screens/settings.js',
  './screens/stats.js',
  './utils/dom.js',
  './utils/random.js',
  './utils/sums.js',
  './utils/settle.js',
  './games/index.js',
  './games/sudoku/index.js',
  './games/sudoku/solver.js',
  './games/sudoku/generator.js',
  './games/sudoku/screen.js',
  './games/sudoku/explain.js',
  './games/kakuro/index.js',
  './games/kakuro/solver.js',
  './games/kakuro/generator.js',
  './games/kakuro/screen.js',
  './games/kakuro/explain.js',
  './games/nonogram/index.js',
  './games/nonogram/solver.js',
  './games/nonogram/generator.js',
  './games/nonogram/screen.js',
  './games/nonogram/explain.js',
  './games/killer/index.js',
  './games/killer/solver.js',
  './games/killer/generator.js',
  './games/skyscrapers/index.js',
  './games/skyscrapers/solver.js',
  './games/skyscrapers/generator.js',
  './games/skyscrapers/screen.js',
  './games/skyscrapers/explain.js',
  './games/hitori/index.js',
  './games/hitori/solver.js',
  './games/hitori/generator.js',
  './games/hitori/screen.js',
  './games/lightup/index.js',
  './games/lightup/solver.js',
  './games/lightup/generator.js',
  './games/lightup/screen.js',
  './games/tents/index.js',
  './games/tents/solver.js',
  './games/tents/generator.js',
  './games/tents/screen.js',
  './games/nurikabe/index.js',
  './games/nurikabe/solver.js',
  './games/nurikabe/generator.js',
  './games/nurikabe/screen.js',
  './games/slitherlink/index.js',
  './games/slitherlink/solver.js',
  './games/slitherlink/generator.js',
  './games/slitherlink/screen.js',
  './games/minesweeper/index.js',
  './games/minesweeper/solver.js',
  './games/minesweeper/generator.js',
  './games/minesweeper/screen.js',
  './games/suguru/index.js',
  './games/suguru/solver.js',
  './games/suguru/generator.js',
  './games/suguru/screen.js',
  './games/suguru/explain.js',
  './games/hashi/index.js',
  './games/hashi/solver.js',
  './games/hashi/generator.js',
  './games/hashi/screen.js',
  './games/fillomino/index.js',
  './games/fillomino/solver.js',
  './games/fillomino/generator.js',
  './games/fillomino/screen.js',
  './games/binairo/index.js',
  './games/binairo/solver.js',
  './games/binairo/generator.js',
  './games/binairo/screen.js',
  './games/binairo/explain.js',
  './games/futoshiki/index.js',
  './games/futoshiki/solver.js',
  './games/futoshiki/generator.js',
  './games/futoshiki/screen.js',
  './games/futoshiki/explain.js',
  './games/kenken/index.js',
  './games/kenken/solver.js',
  './games/kenken/generator.js',
  './games/kenken/screen.js',
  './games/kenken/explain.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Page loads: network first (fresh when online), cached shell when offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html', { ignoreSearch: true })),
    );
    return;
  }

  // Everything else: cache first, then network (and cache what we fetch).
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(
      (cached) =>
        cached ||
        fetch(request).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(request, copy));
          }
          return res;
        }),
    ),
  );
});
