import { generateLightUp } from './generator.js';
import { solveLightUp, countLightUp } from './solver.js';
import { LightUpScreen } from './screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <rect class="gi-fill" x="27" y="8" width="13" height="13" rx="2"/>
  <rect class="gi-hl" x="8" y="27" width="32" height="13" rx="2"/>
  <rect class="gi-hl" x="8" y="8" width="13" height="19" rx="2"/>
  <circle class="gi-fill" cx="14.5" cy="33.5" r="4.2"/>
  <text class="gi-clue" x="33.5" y="18">1</text>
</svg>`;

export default {
  id: 'lightup',
  name: 'Light Up',
  icon,

  // puzzle: { level, seed, n, grid[n*n] (-1 white, 0..4 numbered black, 5 plain black), solution[n*n] (1 = bulb) }
  generatePuzzle(level, seed = Date.now() >>> 0) {
    let lastError = null;
    for (let k = 0; k < 4; k++) {
      try {
        const s = (seed + k * 0x9e3779b9) >>> 0;
        const { n, grid, solution } = generateLightUp(level, s);
        if (countLightUp(grid, n, 2) !== 1) throw new Error('Light Up generator produced a non-unique puzzle');
        return { level, seed: s, n, grid, solution };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  },

  solve(puzzle) {
    return solveLightUp(puzzle.grid, puzzle.n);
  },

  GameScreen: LightUpScreen,

  strings: {
    en: {
      'lightup.name': 'Light Up',
      'lightup.desc': 'Place bulbs so every cell is lit and no two bulbs see each other.',
      'lightup.boardLabel': 'Light Up grid, {n} by {n}',
      'lightup.bulb': 'bulb',
      'lightup.dot': 'no bulb',
      'lightup.lit': 'lit',
      'lightup.wall': 'black cell, {k} bulbs around it',
      'lightup.wallPlain': 'black cell',
      'lightup.rules':
        'Place light bulbs on the white cells so that every white cell is lit.\n' +
        'A bulb lights its whole row and column until it reaches a black cell.\n' +
        'No bulb may light another bulb.\n' +
        'A number in a black cell says how many bulbs touch it, above, below and on both sides.\n' +
        'Tap a cell to cycle: bulb, dot (no bulb here), empty. Every puzzle has exactly one solution.',
    },
    'pt-BR': {
      'lightup.name': 'Light Up',
      'lightup.desc': 'Coloque lâmpadas para iluminar todas as células sem que duas se vejam.',
      'lightup.boardLabel': 'Grade de Light Up, {n} por {n}',
      'lightup.bulb': 'lâmpada',
      'lightup.dot': 'sem lâmpada',
      'lightup.lit': 'iluminada',
      'lightup.wall': 'célula preta, {k} lâmpadas ao redor',
      'lightup.wallPlain': 'célula preta',
      'lightup.rules':
        'Coloque lâmpadas nas células brancas para que todas fiquem iluminadas.\n' +
        'Uma lâmpada ilumina toda a sua linha e coluna até chegar a uma célula preta.\n' +
        'Nenhuma lâmpada pode iluminar outra lâmpada.\n' +
        'Um número em uma célula preta diz quantas lâmpadas a tocam: acima, abaixo e dos lados.\n' +
        'Toque em uma célula para alternar: lâmpada, ponto (sem lâmpada aqui) e vazia. Todo jogo tem exatamente uma solução.',
    },
  },
};
