import { NonogramScreen } from '../nonogram/screen.js';
import { PALETTE } from './pictures.js';

// The Nonogram screen, plus the reveal: once the puzzle is solved, every filled cell takes its colour from the picture.
// puzzle.colors[i] is the colour letter of cell i ('' where the cell stays empty).
export function NonopicScreen(ctx) {
  const controller = NonogramScreen(ctx);
  const { colors } = ctx.puzzle;
  const baseRender = controller.render;

  function paint() {
    const solved = controller.isSolved();
    ctx.boardEl.querySelectorAll('.ng-cell').forEach((el, i) => {
      el.style.background = solved && colors[i] ? PALETTE[colors[i]] : '';
      if (solved) el.classList.remove('peer', 'sel'); // let the finished picture show without highlights
    });
  }

  controller.render = () => {
    baseRender();
    paint();
  };
  return controller;
}
