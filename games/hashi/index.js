import { generateHashi } from './generator.js';
import { solveHashi, countHashi } from './solver.js';
import { HashiScreen } from './screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <path class="gi-line2" d="M15 15h18M15 33h18M15 15v18"/>
  <path class="gi-line2" d="M33 17v14" />
  <circle class="gi-isl" cx="15" cy="15" r="6"/><circle class="gi-isl" cx="33" cy="15" r="6"/>
  <circle class="gi-isl" cx="15" cy="33" r="6"/><circle class="gi-isl" cx="33" cy="33" r="6"/>
  <text class="gi-num2" x="15" y="18">3</text><text class="gi-num2" x="33" y="18">2</text>
  <text class="gi-num2" x="15" y="36">2</text><text class="gi-num2" x="33" y="36">3</text>
</svg>`;

export default {
  id: 'hashi',
  name: 'Hashi',
  icon,

  // puzzle: { level, seed, n, islands[[row, col, number]], links[[a, b]], solution[links] (0, 1 or 2 bridges) }
  generatePuzzle(level, seed = Date.now() >>> 0) {
    let lastError = null;
    for (let k = 0; k < 4; k++) {
      try {
        const s = (seed + k * 0x9e3779b9) >>> 0;
        const { n, islands, links, solution } = generateHashi(level, s);
        if (countHashi(islands, 2) !== 1) throw new Error('Hashi generator produced a non-unique puzzle');
        return { level, seed: s, n, islands, links, solution };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  },

  solve(puzzle) {
    return solveHashi(puzzle.islands);
  },

  GameScreen: HashiScreen,

  strings: {
    en: {
      'hashi.name': 'Hashi',
      'hashi.desc': 'Join the islands with bridges. Each number counts its bridges.',
      'hashi.boardLabel': 'Hashi grid, {n} by {n}',
      'hashi.rules':
        'Join the islands with straight bridges, across or down.\n' +
        'Each island touches exactly as many bridges as its number says.\n' +
        'Two islands can share one or two bridges. Bridges never cross each other or an island.\n' +
        'All the islands must end up connected as one group.\n' +
        'Tap an island, then another island facing it, to add a bridge. Tap again to make it double, and once more to remove it. Every puzzle has exactly one solution.',
    },
    'pt-BR': {
      'hashi.name': 'Hashi',
      'hashi.desc': 'Ligue as ilhas com pontes. Cada número conta suas pontes.',
      'hashi.boardLabel': 'Grade de Hashi, {n} por {n}',
      'hashi.rules':
        'Ligue as ilhas com pontes retas, na horizontal ou na vertical.\n' +
        'Cada ilha toca exatamente tantas pontes quanto o seu número diz.\n' +
        'Duas ilhas podem ter uma ou duas pontes entre si. Pontes nunca se cruzam nem passam por uma ilha.\n' +
        'Todas as ilhas devem ficar conectadas em um único grupo.\n' +
        'Toque em uma ilha e depois em outra que esteja de frente para criar uma ponte. Toque de novo para dobrar e mais uma vez para remover. Todo jogo tem exatamente uma solução.',
    },
  },
};
