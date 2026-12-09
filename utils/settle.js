// Tap-to-cycle cells pass through a wrong state on the way to the right one
// (Binairo: empty → dark → light; Light Up: empty → bulb → dot). Counting that step as a
// mistake would punish every cell whose answer is the second state, so such a step is only
// counted if the player leaves the cell on it: taps another cell, or stops for a moment.
//
//   const settle = createSettle({ api, cells: () => state.cells, isWrong: (i) => ... });
//   mistake flag for a cycling step:  settle.step(i, wrong, nextIsRight)
//   when another cell is tapped:      settle.flush()
//   in destroy():                     settle.destroy()

export function createSettle({ api, cells, isWrong, delay = 1500 }) {
  let pending = -1;
  let timer = null;

  function flush() {
    clearTimeout(timer);
    timer = null;
    const i = pending;
    pending = -1;
    if (i < 0 || !isWrong(i)) return;
    // The cell was left on a wrong state: count it now, without a board change or an undo step.
    const cell = cells()[i];
    api.commit([{ i, before: cell, after: { ...cell } }], { mistake: true, record: false });
  }

  // Returns the mistake flag to pass to api.commit for a step to a new state.
  function step(i, wrong, nextIsRight) {
    if (pending >= 0 && pending !== i) flush();
    clearTimeout(timer);
    timer = null;
    pending = -1;
    if (!wrong) return false;
    if (!nextIsRight) return true;
    pending = i;
    timer = setTimeout(flush, delay);
    return false;
  }

  return {
    step,
    flush,
    destroy() {
      clearTimeout(timer);
    },
  };
}
