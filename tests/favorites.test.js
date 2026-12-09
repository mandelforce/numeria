import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getFavorites, isFavorite, toggleFavorite } from '../core/favorites.js';

test('favorites toggle on and off and keep the order they were starred', () => {
  assert.deepEqual(getFavorites(), []);
  assert.equal(toggleFavorite('hashi'), true);
  assert.equal(toggleFavorite('sudoku'), true);
  assert.deepEqual(getFavorites(), ['hashi', 'sudoku']);
  assert.equal(isFavorite('hashi'), true);
  assert.equal(toggleFavorite('hashi'), false);
  assert.deepEqual(getFavorites(), ['sudoku']);
});
