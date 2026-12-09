import { generateTents } from './generator.js';
import { solveTents, countTents } from './solver.js';
import { TentsScreen } from './screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <path class="gi-fill" d="M15 9l-7 11h4l-4 6h14l-4-6h4z"/>
  <path class="gi-fill" d="M33 20L24 37h18z"/>
  <path class="gi-door" d="M33 28l-2.6 9h5.2z"/>
</svg>`;

export default {
  id: 'tents',
  name: 'Tents',
  icon,

  // puzzle: { level, seed, n, grid[n*n] (1 = tree), rowClues[n], colClues[n], solution[n*n] (1 = tent) }
  generatePuzzle(level, seed = Date.now() >>> 0) {
    let lastError = null;
    for (let k = 0; k < 4; k++) {
      try {
        const s = (seed + k * 0x9e3779b9) >>> 0;
        const { n, grid, rowClues, colClues, solution } = generateTents(level, s);
        if (countTents(grid, n, rowClues, colClues, 2) !== 1) throw new Error('Tents generator produced a non-unique puzzle');
        return { level, seed: s, n, grid, rowClues, colClues, solution };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  },

  solve(puzzle) {
    return solveTents(puzzle.grid, puzzle.n, puzzle.rowClues, puzzle.colClues);
  },

  GameScreen: TentsScreen,

  strings: {
    en: {
      'tents.name': 'Tents',
      'tents.desc': 'Pitch one tent beside every tree. Tents never touch.',
      'tents.boardLabel': 'Tents grid, {n} by {n}',
      'tents.tree': 'tree',
      'tents.tent': 'tent',
      'tents.grass': 'grass, no tent',
      'tents.rowClue': 'Row {k}: {v} tents',
      'tents.colClue': 'Column {k}: {v} tents',
      'tents.rules':
        'Every tree has exactly one tent, right next to it: above, below, left or right.\n' +
        'Tents never touch each other, not even diagonally.\n' +
        'The numbers at the edges say how many tents each row and column holds.\n' +
        'Tap a cell to cycle: tent, grass (no tent here), empty. Every puzzle has exactly one solution.',
    },
    'pt-BR': {
      'tents.name': 'Tendas',
      'tents.desc': 'Arme uma tenda ao lado de cada árvore. Tendas nunca se tocam.',
      'tents.boardLabel': 'Grade de Tendas, {n} por {n}',
      'tents.tree': 'árvore',
      'tents.tent': 'tenda',
      'tents.grass': 'grama, sem tenda',
      'tents.rowClue': 'Linha {k}: {v} tendas',
      'tents.colClue': 'Coluna {k}: {v} tendas',
      'tents.rules':
        'Cada árvore tem exatamente uma tenda bem ao lado: acima, abaixo, à esquerda ou à direita.\n' +
        'Tendas nunca se tocam, nem na diagonal.\n' +
        'Os números nas bordas dizem quantas tendas cada linha e coluna tem.\n' +
        'Toque em uma célula para alternar: tenda, grama (sem tenda aqui) e vazia. Todo jogo tem exatamente uma solução.',
    },
  },
};
