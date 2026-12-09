import { generateHitori } from './generator.js';
import { solveHitori, countHitori } from './solver.js';
import { HitoriScreen } from './screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <rect class="gi-fill" x="8" y="8" width="13" height="13" rx="2"/>
  <rect class="gi-frame" x="27" y="8" width="13" height="13" rx="2"/>
  <rect class="gi-frame" x="8" y="27" width="13" height="13" rx="2"/>
  <rect class="gi-fill" x="27" y="27" width="13" height="13" rx="2"/>
  <text class="gi-num" x="33.5" y="18.5">3</text>
  <text class="gi-num" x="14.5" y="37.5">5</text>
</svg>`;

export default {
  id: 'hitori',
  name: 'Hitori',
  icon,

  // puzzle: { level, seed, n, numbers[n*n], solution[n*n] }  (solution: 1 = shaded)
  generatePuzzle(level, seed = Date.now() >>> 0) {
    let lastError = null;
    for (let k = 0; k < 4; k++) {
      try {
        const s = (seed + k * 0x9e3779b9) >>> 0;
        const { n, numbers, solution } = generateHitori(level, s);
        if (countHitori(numbers, n, 2) !== 1) throw new Error('Hitori generator produced a non-unique puzzle');
        return { level, seed: s, n, numbers, solution };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  },

  solve(puzzle) {
    return solveHitori(puzzle.numbers, puzzle.n);
  },

  GameScreen: HitoriScreen,

  strings: {
    en: {
      'hitori.name': 'Hitori',
      'hitori.desc': 'Shade cells until no number repeats in any row or column.',
      'hitori.boardLabel': 'Hitori grid, {n} by {n}',
      'hitori.shaded': 'shaded',
      'hitori.circled': 'circled',
      'hitori.rules':
        'Shade some cells so that no number appears twice among the unshaded cells of any row or column.\n' +
        'Shaded cells never touch each other across or down.\n' +
        'All unshaded cells must stay connected in one area.\n' +
        'Tap a cell to cycle: shaded, circled (a cell you know stays), empty. Every puzzle has exactly one solution.',
    },
    'pt-BR': {
      'hitori.name': 'Hitori',
      'hitori.desc': 'Pinte células até nenhum número se repetir em linha ou coluna.',
      'hitori.boardLabel': 'Grade de Hitori, {n} por {n}',
      'hitori.shaded': 'pintada',
      'hitori.circled': 'circulada',
      'hitori.rules':
        'Pinte algumas células para que nenhum número apareça duas vezes entre as células não pintadas de qualquer linha ou coluna.\n' +
        'Células pintadas nunca se tocam na horizontal ou na vertical.\n' +
        'Todas as células não pintadas devem formar uma única área conectada.\n' +
        'Toque em uma célula para alternar: pintada, circulada (uma célula que você sabe que fica) e vazia. Todo jogo tem exatamente uma solução.',
    },
  },
};
