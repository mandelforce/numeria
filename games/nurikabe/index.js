import { generateNurikabe } from './generator.js';
import { solveNurikabe, countNurikabe } from './solver.js';
import { NurikabeScreen } from './screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <path class="gi-fill" d="M8 8h32v10H18v8h22v14H8V30h10v-4H8z" opacity="0.9"/>
  <rect class="gi-hl" x="8" y="18" width="10" height="8" rx="2"/>
  <text class="gi-num" x="13" y="25">3</text>
</svg>`;

export default {
  id: 'nurikabe',
  name: 'Nurikabe',
  icon,

  // puzzle: { level, seed, n, clues[n*n] (island size on a clue cell, else 0), solution[n*n] (1 = sea) }
  generatePuzzle(level, seed = Date.now() >>> 0) {
    let lastError = null;
    for (let k = 0; k < 4; k++) {
      try {
        const s = (seed + k * 0x9e3779b9) >>> 0;
        const { n, clues, solution } = generateNurikabe(level, s);
        if (countNurikabe(clues, n, 2) !== 1) throw new Error('Nurikabe generator produced a non-unique puzzle');
        return { level, seed: s, n, clues, solution };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  },

  solve(puzzle) {
    return solveNurikabe(puzzle.clues, puzzle.n);
  },

  GameScreen: NurikabeScreen,

  strings: {
    en: {
      'nurikabe.name': 'Nurikabe',
      'nurikabe.desc': 'Build islands of the right size in one connected sea.',
      'nurikabe.boardLabel': 'Nurikabe grid, {n} by {n}',
      'nurikabe.sea': 'sea',
      'nurikabe.land': 'land',
      'nurikabe.clue': 'island of {k}',
      'nurikabe.rules':
        'Shade the sea so that every number sits on an island of exactly that many cells.\n' +
        'Each island has one number and islands never touch across or down.\n' +
        'All the sea is one connected area.\n' +
        'The sea never fills a 2×2 block.\n' +
        'Tap a cell to cycle: sea, land (a cell you know is land), empty. Every puzzle has exactly one solution.',
    },
    'pt-BR': {
      'nurikabe.name': 'Nurikabe',
      'nurikabe.desc': 'Monte ilhas do tamanho certo em um único mar conectado.',
      'nurikabe.boardLabel': 'Grade de Nurikabe, {n} por {n}',
      'nurikabe.sea': 'mar',
      'nurikabe.land': 'terra',
      'nurikabe.clue': 'ilha de {k}',
      'nurikabe.rules':
        'Pinte o mar para que cada número fique em uma ilha com exatamente essa quantidade de células.\n' +
        'Cada ilha tem um único número e as ilhas nunca se tocam na horizontal ou na vertical.\n' +
        'Todo o mar forma uma única área conectada.\n' +
        'O mar nunca preenche um bloco de 2×2.\n' +
        'Toque em uma célula para alternar: mar, terra (uma célula que você sabe que é terra) e vazia. Todo jogo tem exatamente uma solução.',
    },
  },
};
