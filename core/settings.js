import { Store } from './storage.js';

export const DEFAULT_SETTINGS = {
  theme: 'system',        // 'system' | 'light' | 'dark'
  language: 'auto',       // 'auto' | 'en' | 'pt-BR'
  fontScale: 1,           // 0.9 | 1 | 1.15 | 1.3
  highContrast: false,
  autoCheck: true,        // mark wrong entries and count mistakes
  highlightArea: true,    // row / column / box of the selected cell
  highlightSame: true,    // other cells with the same number
  autoClearNotes: true,   // placing a number removes it from peer notes
  showTimer: true,
  haptics: true,
  colorBlind: false,      // orange errors plus an underline instead of red only
  leftHanded: false,      // mirror the play toolbar
  unlockAll: false,
};

let settings = { ...DEFAULT_SETTINGS, ...Store.get('settings', {}) };
const listeners = new Set();

export function getSettings() {
  return settings;
}

export function updateSettings(patch) {
  settings = { ...settings, ...patch };
  Store.set('settings', settings);
  listeners.forEach((fn) => fn(settings, patch));
}

export function resetSettings() {
  updateSettings({ ...DEFAULT_SETTINGS });
}

export function onSettingsChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
