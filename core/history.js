// Undo / redo stack.
// A move is { p: [{ i, before, after }] }: a list of cell patches.
// Cells are treated as immutable objects, so 'before' and 'after' are
// complete cell snapshots and a move can be replayed in either direction.
// The stack is plain JSON so it can be saved with the game session.

export class History {
  constructor(limit = 400, saved = null) {
    this.limit = limit;
    this.past = saved?.past ? saved.past.slice() : [];
    this.future = saved?.future ? saved.future.slice() : [];
  }

  push(move) {
    this.past.push(move);
    if (this.past.length > this.limit) this.past.shift();
    this.future = [];
  }

  undo() {
    const move = this.past.pop();
    if (!move) return null;
    this.future.push(move);
    return move;
  }

  redo() {
    const move = this.future.pop();
    if (!move) return null;
    this.past.push(move);
    return move;
  }

  clearRedo() {
    this.future = [];
  }

  get canUndo() {
    return this.past.length > 0;
  }

  get canRedo() {
    return this.future.length > 0;
  }

  clear() {
    this.past = [];
    this.future = [];
  }

  toJSON() {
    return { past: this.past, future: this.future };
  }
}
