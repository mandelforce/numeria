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
  addEventListener(type, fn) { (this.listeners ||= {})[type] = fn; }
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

// Like mount(), but keeps the elements and records undo, so a test can tap the real keypad and board.
function mountWithUi(game, level = 'easy') {
  const puzzle = game.generatePuzzle(level, 20240229);
  const settings = { ...DEFAULT_SETTINGS };
  const boardEl = new FakeEl('div');
  const controlsEl = new FakeEl('div');
  const history = [];
  let controller = null;
  const api = {
    commit(patches) {
      const applied = patches.filter((p) => !(controller.state.cells[p.i].fixed || controller.state.cells[p.i].locked));
      for (const p of applied) controller.state.cells[p.i] = { ...p.after };
      history.push(applied);
      controller.render();
    },
    undo() {
      for (const p of history.pop()) controller.state.cells[p.i] = { ...p.before };
      controller.render();
    },
    settings: () => settings,
    haptic() {},
    t,
    toast() {},
  };
  controller = game.GameScreen({ puzzle, savedState: null, level, api, boardEl, toolsEl: new FakeEl('div'), controlsEl });
  controller.render();
  const find = (el, test) => (test(el) ? [el] : (el.children || []).flatMap((c) => find(c, test)));
  const keypad = find(controlsEl, (e) => e.className === 'keypad' || e.className === 'hd-chips')[0];
  // Chips are rebuilt on render, so look the keys up fresh each time.
  const keys = () => find(keypad, (e) => /^(key|hd-chip)/.test(e.className || '') && e.listeners?.click);
  return {
    puzzle, controller, api,
    pressKey: (d) => keys().find((k) => k.getAttribute('aria-label') === String(d)).listeners.click(),
    keyOn: (d) => keys().find((k) => k.getAttribute('aria-label') === String(d)).classList.contains('active'),
    tapCell: (i) => find(boardEl, (e) => e.listeners?.pointerdown)[0].listeners.pointerdown({ target: { closest: () => ({ dataset: { i: String(i) } }) }, preventDefault() {} }),
  };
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


// Digit-first input: a keypad digit stays active and every tapped cell receives it.
for (const id of ['sudoku', 'killer', 'futoshiki', 'kenken', 'skyscrapers', 'kakuro', 'suguru', 'fillomino']) {
  test(`${id}: digit-first input places, switches, undoes and deactivates`, () => {
    const game = listGames().find((g) => g.id === id);
    const ui = mountWithUi(game);
    const cells = ui.controller.state.cells;
    const empty = cells.map((c, i) => (!c.v && !c.fixed && !c.locked && ui.puzzle.solution[i] ? i : -1)).filter((i) => i >= 0);
    const [a, b, c] = empty;
    const dA = ui.puzzle.solution[a];
    const dB = ui.puzzle.solution[b];

    // Cell first, then digit: the digit is entered and becomes active.
    ui.tapCell(a);
    ui.pressKey(dA);
    assert.equal(cells[a].v, dA);
    assert.ok(ui.keyOn(dA), 'key is marked active');

    // Active digit: tapping another cell enters it there (use a digit that fits b, if it differs, by switching first).
    ui.pressKey(dB); // switch: must not overwrite the selected cell
    assert.equal(cells[a].v, dA, 'switching keys leaves the selected cell alone');
    assert.ok(ui.keyOn(dB) && !ui.keyOn(dA));
    ui.tapCell(b);
    assert.equal(cells[b].v, dB, 'tapped cell receives the active digit');
    ui.tapCell(b);
    assert.equal(cells[b].v, 0, 'tapping a cell that already holds the digit clears it');

    // A filled cell is not overwritten by a different digit.
    ui.tapCell(a);
    assert.equal(cells[a].v, dA, 'filled cell keeps its digit when a different digit is active');

    // Undo restores the previous cell state.
    ui.tapCell(b);
    assert.equal(cells[b].v, dB);
    ui.api.undo();
    assert.equal(cells[b].v, 0, 'undo works for digit-first placement');

    // Same key again deactivates: tapping cells only selects them.
    ui.pressKey(dB);
    assert.ok(!ui.keyOn(dB));
    ui.tapCell(c);
    assert.equal(cells[c].v, 0, 'nothing is placed once the digit is deactivated');
  });
}

for (const id of ['sudoku', 'killer', 'futoshiki', 'kenken', 'skyscrapers', 'kakuro', 'suguru', 'fillomino']) {
  test(`${id}: digit-first input toggles notes in notes mode`, () => {
    const ui = mountWithUi(listGames().find((g) => g.id === id));
    const cells = ui.controller.state.cells;
    const [a, b] = cells.map((c, i) => (!c.v && !c.fixed && !c.locked && ui.puzzle.solution[i] ? i : -1)).filter((i) => i >= 0);
    ui.controller.onKey(key('n')); // notes mode on
    ui.tapCell(a);
    ui.pressKey(3); // activates 3 and notes it in the selected cell
    assert.equal(cells[a].n, 1 << 3);
    assert.equal(cells[a].v, 0);
    ui.tapCell(b);
    assert.equal(cells[b].n, 1 << 3, 'tapped cell gets the note');
    ui.tapCell(b);
    assert.equal(cells[b].n, 0, 'tapping again removes the note');
    ui.api.undo();
    assert.equal(cells[b].n, 1 << 3, 'undo restores the note');
    ui.pressKey(3); // deactivate: taps no longer add notes
    ui.tapCell(b);
    assert.equal(cells[b].n, 1 << 3, 'nothing changes once deactivated');
  });
}

// Hidato and Sujiko use each number once, so an active number moves to the tapped cell.
for (const id of ['hidato', 'sujiko', 'magicsquare']) {
  test(`${id}: digit-first input places, moves, protects filled cells, undoes and deactivates`, () => {
    const ui = mountWithUi(listGames().find((g) => g.id === id));
    const cells = ui.controller.state.cells;
    const [a, b, c, d] = cells.map((cell, i) => (!cell.v && !cell.fixed ? i : -1)).filter((i) => i >= 0);
    const missing = [...new Set(ui.puzzle.solution)].filter((v) => !cells.some((cell) => cell.v === v)).sort((x, y) => x - y);
    const [v1, v2] = missing;

    ui.tapCell(a);
    ui.pressKey(v1); // cell first, then number: placed and active
    assert.equal(cells[a].v, v1);
    assert.ok(ui.keyOn(v1), 'chip stays active after its number is placed');

    ui.tapCell(b); // active number moves to the tapped empty cell
    assert.equal(cells[b].v, v1);
    assert.equal(cells[a].v, 0, 'old cell is emptied');
    ui.api.undo();
    assert.equal(cells[a].v, v1, 'undo puts it back in one step');
    assert.equal(cells[b].v, 0);

    ui.pressKey(v2); // switch number: selected cell untouched
    assert.equal(cells[a].v, v1);
    ui.tapCell(a); // filled with a different number: not overwritten
    assert.equal(cells[a].v, v1);
    ui.tapCell(c);
    assert.equal(cells[c].v, v2);

    ui.tapCell(c); // holds the active number: cleared
    assert.equal(cells[c].v, 0);

    ui.pressKey(v2); // deactivate
    assert.ok(!ui.keyOn(v2));
    ui.tapCell(d);
    assert.equal(cells[d].v, 0, 'nothing is placed once deactivated');
  });
}
