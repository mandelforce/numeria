import { generateMinesweeper } from './generator.js';
import { solveMines, logicSolveMines } from './solver.js';
import { MinesweeperScreen } from './screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <circle class="gi-fill" cx="24" cy="25" r="9"/>
  <path class="gi-loop" d="M24 11v6M24 33v6M10 25h6M32 25h6M14 15l4 4M30 31l4 4M34 15l-4 4M18 31l-4 4"/>
</svg>`;

export default {
  id: 'minesweeper',
  name: 'Minesweeper',
  icon,

  // puzzle: { level, seed, n, count, mines..., start[] (cells open at the start), solution[n*n] (1 = mine) }
  // Every board can be finished by logic alone, from the opened cells. No guessing.
  generatePuzzle(level, seed = Date.now() >>> 0) {
    let lastError = null;
    for (let k = 0; k < 4; k++) {
      try {
        const s = (seed + k * 0x9e3779b9) >>> 0;
        const { n, count, mines, start } = generateMinesweeper(level, s);
        if (!logicSolveMines(mines, n, start, true).solved) throw new Error('Minesweeper generator produced a board that needs guessing');
        return { level, seed: s, n, count, start, solution: mines };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  },

  solve(puzzle) {
    return solveMines(puzzle);
  },

  GameScreen: MinesweeperScreen,

  strings: {
    en: {
      'minesweeper.name': 'Minesweeper',
      'minesweeper.desc': 'Clear the board without guessing. Every number is a clue.',
      'minesweeper.boardLabel': 'Minesweeper grid, {n} by {n}',
      'minesweeper.flagMode': 'Flag',
      'minesweeper.hidden': 'hidden',
      'minesweeper.flag': 'flag',
      'minesweeper.mine': 'mine',
      'minesweeper.near': '{k} mines nearby',
      'minesweeper.left': 'Mines left: {k}',
      'minesweeper.rules':
        'Open every cell that is not a mine.\n' +
        'A number says how many of the 8 cells around it are mines.\n' +
        'Every board can be solved by logic alone, starting from the opened area. You never need to guess.\n' +
        'Tap a cell to open it. Press and hold, or turn on Flag, to mark a mine. Tap a number that already has all its flags to open the rest around it.\n' +
        'Stepping on a mine counts as a mistake, and you can undo it.',
    },
    'pt-BR': {
      'minesweeper.name': 'Campo Minado',
      'minesweeper.desc': 'Limpe o campo sem chutar. Cada número é uma pista.',
      'minesweeper.boardLabel': 'Grade de Campo Minado, {n} por {n}',
      'minesweeper.flagMode': 'Bandeira',
      'minesweeper.hidden': 'fechada',
      'minesweeper.flag': 'bandeira',
      'minesweeper.mine': 'mina',
      'minesweeper.near': '{k} minas por perto',
      'minesweeper.left': 'Minas restantes: {k}',
      'minesweeper.rules':
        'Abra todas as células que não são minas.\n' +
        'Um número diz quantas das 8 células ao redor são minas.\n' +
        'Todo campo pode ser resolvido só com lógica, a partir da área aberta. Você nunca precisa chutar.\n' +
        'Toque em uma célula para abri-la. Segure, ou ative Bandeira, para marcar uma mina. Toque em um número que já tem todas as bandeiras para abrir o resto ao redor.\n' +
        'Pisar em uma mina conta como erro, e você pode desfazer.',
    },
  },
};
