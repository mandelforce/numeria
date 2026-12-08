import en from '../locales/en.js';
import ptBR from '../locales/pt-BR.js';

const dictionaries = {
  en: { ...en },
  'pt-BR': { ...ptBR },
};

export const LANGUAGES = [
  { id: 'en', label: 'English' },
  { id: 'pt-BR', label: 'Português (Brasil)' },
];

let language = 'en';

// Game modules add their own strings: { en: {...}, 'pt-BR': {...} }
export function addStrings(map = {}) {
  for (const [lang, strings] of Object.entries(map)) {
    dictionaries[lang] = { ...(dictionaries[lang] || {}), ...strings };
  }
}

export function resolveLanguage(pref) {
  if (pref && pref !== 'auto' && dictionaries[pref]) return pref;
  const nav = (typeof navigator !== 'undefined' && (navigator.languages?.[0] || navigator.language)) || 'en';
  return nav.toLowerCase().startsWith('pt') ? 'pt-BR' : 'en';
}

export function setLanguage(pref) {
  language = resolveLanguage(pref);
  if (typeof document !== 'undefined') document.documentElement.lang = language;
}

export function getLanguage() {
  return language;
}

export function has(key) {
  return key in (dictionaries[language] || {}) || key in dictionaries.en;
}

export function t(key, params) {
  let str = dictionaries[language]?.[key] ?? dictionaries.en[key] ?? key;
  if (params) {
    str = str.replace(/\{(\w+)\}/g, (match, name) =>
      params[name] !== undefined ? String(params[name]) : match,
    );
  }
  return str;
}
