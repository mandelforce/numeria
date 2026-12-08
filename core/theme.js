// Applies theme, contrast and text size to <html>.
// Colors live in styles/main.css as tokens keyed off data-theme / data-contrast.

const THEME_COLORS = { light: '#F5F7FB', dark: '#0F1730' };
const media = typeof matchMedia !== 'undefined' ? matchMedia('(prefers-color-scheme: dark)') : null;
let current = null;

export function resolveTheme(pref) {
  if (pref === 'light' || pref === 'dark') return pref;
  return media && media.matches ? 'dark' : 'light';
}

export function applyTheme(settings) {
  current = settings;
  const root = document.documentElement;
  const theme = resolveTheme(settings.theme);
  root.dataset.theme = theme;
  root.dataset.cb = settings.colorBlind ? 'on' : 'off';
  root.dataset.hand = settings.leftHanded ? 'left' : 'right';
  root.dataset.contrast = settings.highContrast ? 'high' : 'normal';
  root.style.setProperty('--font-scale', String(settings.fontScale || 1));

  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.append(meta);
  }
  meta.content = THEME_COLORS[theme];
}

if (media) {
  const onChange = () => {
    if (current && current.theme === 'system') applyTheme(current);
  };
  if (media.addEventListener) media.addEventListener('change', onChange);
  else if (media.addListener) media.addListener(onChange);
}
