// Export and import all saved data (settings, progress, daily streak, saved games).
// Everything lives in Store under the numeria: prefix, so a backup is a JSON map of those keys.

import { Store } from './storage.js';

const FORMAT = 'numeria-backup';

export function createBackup() {
  const data = {};
  for (const key of Store.keys()) {
    if (key.startsWith('__')) continue;
    data[key] = Store.get(key);
  }
  return { format: FORMAT, version: 1, exported: new Date().toISOString(), data };
}

export function backupToText() {
  return JSON.stringify(createBackup());
}

// Throws an Error with a short message if the text is not a valid backup.
export function parseBackup(text) {
  let obj;
  try {
    obj = JSON.parse(String(text).trim());
  } catch {
    throw new Error('not-json');
  }
  if (!obj || obj.format !== FORMAT || typeof obj.data !== 'object' || obj.data === null) throw new Error('not-backup');
  return obj;
}

// Replaces current data with the backup. Returns the number of keys restored.
export function restoreBackup(text) {
  const { data } = parseBackup(text);
  const keys = Object.keys(data).filter((k) => /^[\w:.-]+$/.test(k));
  for (const key of Store.keys()) Store.remove(key);
  for (const key of keys) if (data[key] !== null && data[key] !== undefined) Store.set(key, data[key]);
  return keys.length;
}
