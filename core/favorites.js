// Favorite games: an ordered list of game ids kept in Store.
// Order is the order the player starred them in.

import { Store } from './storage.js';

const KEY = 'favorites';

export function getFavorites() {
  const raw = Store.get(KEY, []);
  return Array.isArray(raw) ? raw.filter((id) => typeof id === 'string') : [];
}

export function isFavorite(id) {
  return getFavorites().includes(id);
}

// Returns true when the game is now a favorite.
export function toggleFavorite(id) {
  const list = getFavorites();
  const i = list.indexOf(id);
  if (i >= 0) list.splice(i, 1);
  else list.push(id);
  Store.set(KEY, list);
  return i < 0;
}
