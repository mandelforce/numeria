// The collection of pictures a player has revealed. Stored under 'gallery': { nonopic: [pictureId, ...] }.
import { Store } from '../../core/storage.js';
import { PICTURES, PALETTE } from './pictures.js';

export function collected() {
  const list = Store.get('gallery', {}).nonopic;
  return Array.isArray(list) ? list : [];
}

// Returns true when the picture is new to the collection.
export function collect(id) {
  const all = Store.get('gallery', {});
  const list = Array.isArray(all.nonopic) ? all.nonopic : [];
  if (list.includes(id)) return false;
  Store.set('gallery', { ...all, nonopic: [...list, id] });
  return true;
}

export const totalPictures = () => PICTURES.length;

// A picture as an inline SVG string. `art` is the rows of the drawing; mirror flips it left to right.
export function pictureSvg(art, { mirror = false } = {}) {
  const n = art.length;
  const rects = [];
  art.forEach((row, r) => {
    const cells = mirror ? [...row].reverse() : [...row];
    cells.forEach((ch, c) => {
      if (ch !== '.') rects.push(`<rect x="${c}" y="${r}" width="1.02" height="1.02" fill="${PALETTE[ch]}"/>`);
    });
  });
  return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" focusable="false" aria-hidden="true">${rects.join('')}</svg>`;
}
