// Smoke test for every game screen, without a browser: mounts the screen on a tiny fake DOM,
// types the correct digit into the first empty cell, then plays the whole puzzle with hints.
// It exists because a missing helper in a screen only fails when a digit is entered, which no other test does.
import { test } from 'node:test';
import assert from 'node:assert/strict';

// ---------- minimal fake DOM (just what the screens touch) ----------
class FakeNode {}
class FakeText extends FakeNode {
  constructor(text) { super(); this.textContent = text; }
}
class FakeEl extends FakeNode {
  constructor(tag) {
    super();
    this.tagName = tag;
    this.children = [];
    this.attributes = {};
    this.dataset = {};
    this.className = '';
    this.innerHTML = '';
    this.textContent = '';
    this.disabled = false;
    this.hidden = false;
    this.style = { setProperty() {} };
    const self = this;
    this.classList = {
      add(c) { if (!self.className.split(' ').includes(c)) self.className = (self.className + ' ' + c).trim(); },
      remove(c) { self.className = self.className.split(' ').filter((x) => x && x !== c).join(' '); },
      contains(c) { return self.className.split(' ').includes(c); },
      toggle(c, on) { (on === undefined ? !this.contains(c) : on) ? this.add(c) : this.remove(c); },
    };
  }
  get firstChild() { return this.children[0] || null; }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  getAttribute(k) { return k in this.attributes ? this.attributes[k] : null; }
  removeAttribute(k) { delete this.attributes[k]; }
  append(...nodes) { this.children.push(...nodes); }
  appendChild(n) { this.children.push(n); return n; }
  replaceChildren(...nodes) { this.children = nodes; }
  remove() {}
  addEventListener() {}
  removeEventListener() {}
  insertAdjacentHTML() {}
  closest() { return null; }
  focus() {}
  contains() { return false; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 0, height: 0 }; }
  querySelector() { return new FakeEl('span'); }
  querySelectorAll() { return []; }
}
globalThis.Node = FakeNode;
globalThis.document = {
  createElement: (tag) => new FakeEl(tag),
  createElementNS: (ns, tag) => new FakeEl(tag),
  createTextNode: (text) => new FakeText(text),
  documentElement: new FakeEl('html'),
  querySelector: () => null,
  querySelectorAll: () => [],
  addEventListener() {},
  removeEventListener() {},
  head: new FakeEl('head'),
  body: new FakeEl('body'),
};
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.requestAnimationFrame = (fn) => fn();
globalThis.ResizeObserver = class { observe() {} disconnect() {} };

const { listPuzzleGames: listGames } = await import('../games/index.js').then(() => import('../core/registry.js'));
const { DEFAULT_SETTINGS } = await import('../core/settings.js');
const { t } = await import('../core/i18n.js');

function mount(game, level, settingsPatch = {}) {
  const puzzle = game.generatePuzzle(level, 20240229);
  const settings = { ...DEFAULT_SETTINGS, ...settingsPatch };
  let controller = null;
  const api = {
    commit(patches) {
      for (const p of patches) {
        const cell = controller.state.cells[p.i];
        if (cell && (cell.fixed || cell.locked)) continue;
        controller.state.cells[p.i] = { ...p.after };
      }
      controller.render();
    },
    settings: () => settings,
    haptic() {},
    t,
    toast() {},
  };
  controller = game.GameScreen({
    puzzle, savedState: null, level, api,
    boardEl: new FakeEl('div'), toolsEl: new FakeEl('div'), controlsEl: new FakeEl('div'),
  });
  controller.render();
  return { puzzle, controller, api };
}

// Games where a cell is marked by tapping, not by typing the answer: the cursor is not placed on a solution cell.
const TAP_GAMES = new Set(['nonogram', 'hitori', 'lightup', 'tents', 'nurikabe', 'slitherlink', 'minesweeper', 'hashi', 'crosssums', 'findnum', 'hidato', 'sujiko', 'magicsquare', 'kakurasu', 'nonopic', 'dominosa', 'numberlink']);

const key = (k) => ({ key: k, preventDefault() {}, target: null });

for (const game of listGames()) {
  for (const settingsPatch of [{}, { autoClearNotes: false, autoCheck: false }]) {
    const label = `${game.id}: correct digit is accepted and hints solve the puzzle (${JSON.stringify(settingsPatch) === '{}' ? 'default settings' : 'auto-clear and checking off'})`;
    test(label, () => {
      const { puzzle, controller } = mount(game, 'easy', settingsPatch);
      const cells = controller.state.cells;
      const first = cells.findIndex((c, i) => !c.v && !c.fixed && puzzle.solution[i]);

      // Typing the correct value for the first empty cell must put it on the board.
      if (!TAP_GAMES.has(game.id)) {
        const digit = puzzle.solution[first];
        assert.ok(controller.onKey(key(String(digit))), 'key was handled');
        assert.equal(controller.state.cells[first].v, digit, 'the correct digit was dropped');
      }
      for (const k of ['ArrowRight', 'ArrowDown', 'n', 'Backspace']) controller.onKey(key(k));
      controller.render();

      // Hints, applied the way the play shell does, must be able to finish the puzzle.
      for (let step = 0; step < 400 && !controller.isSolved(); step++) {
        const patches = controller.hint();
        if (!patches || !patches.length) break;
        for (const p of patches) controller.state.cells[p.i] = { ...p.after };
        controller.render();
      }
      assert.ok(controller.isSolved(), 'hints could not finish the puzzle');
    });
  }
}
