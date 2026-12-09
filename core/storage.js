// Storage layer.
// AsyncStorage: same promise API as React Native's AsyncStorage
//   (getItem, setItem, removeItem, getAllKeys, multiRemove, clear),
//   backed by localStorage in the browser.
// Store: synchronous JSON helpers used for hot paths like auto-save on
//   'pagehide', where an async write might not finish before the page dies.
// Falls back to in-memory storage if localStorage is blocked.

const PREFIX = 'numeria:';
const memory = new Map();

function detectBackend() {
  try {
    const probe = PREFIX + '__probe';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return null;
  }
}

const backend = typeof localStorage !== 'undefined' ? detectBackend() : null;

function rawGet(key) {
  if (backend) return backend.getItem(PREFIX + key);
  return memory.has(key) ? memory.get(key) : null;
}

function rawSet(key, value) {
  try {
    if (backend) backend.setItem(PREFIX + key, value);
    else memory.set(key, value);
    return true;
  } catch (err) {
    console.warn('[storage] write failed, keeping in memory', err);
    memory.set(key, value);
    return false;
  }
}

function rawRemove(key) {
  if (backend) backend.removeItem(PREFIX + key);
  memory.delete(key);
}

function ownKeys() {
  if (!backend) return [...memory.keys()];
  const keys = [];
  for (let i = 0; i < backend.length; i++) {
    const k = backend.key(i);
    if (k && k.startsWith(PREFIX)) keys.push(k.slice(PREFIX.length));
  }
  return keys;
}

export const AsyncStorage = {
  async getItem(key) { return rawGet(key); },
  async setItem(key, value) { rawSet(key, String(value)); },
  async removeItem(key) { rawRemove(key); },
  async getAllKeys() { return ownKeys(); },
  async multiRemove(keys) { keys.forEach(rawRemove); },
  async clear() { ownKeys().forEach(rawRemove); },
};

// A stored value of the wrong shape (a JSON null, or an array where an object belongs,
// e.g. from a hand-edited backup) must not reach callers that spread or index it.
function sameShape(value, fallback) {
  if (value === null || value === undefined) return false;
  if (fallback === null || fallback === undefined) return true;
  if (Array.isArray(fallback)) return Array.isArray(value);
  if (typeof fallback === 'object') return typeof value === 'object' && !Array.isArray(value);
  return typeof value === typeof fallback;
}

export const Store = {
  get(key, fallback = null) {
    const raw = rawGet(key);
    if (raw === null || raw === undefined) return fallback;
    let value;
    try {
      value = JSON.parse(raw);
    } catch {
      return fallback;
    }
    return sameShape(value, fallback) ? value : fallback;
  },
  set(key, value) {
    return rawSet(key, JSON.stringify(value));
  },
  remove(key) {
    rawRemove(key);
  },
  keys() {
    return ownKeys();
  },
  isPersistent() {
    return !!backend;
  },
};

// Ask the browser not to evict our data under storage pressure (best effort).
export async function requestPersistence() {
  try {
    if (navigator.storage && navigator.storage.persist) {
      const already = await navigator.storage.persisted();
      if (!already) await navigator.storage.persist();
    }
  } catch {
    /* not supported */
  }
}
