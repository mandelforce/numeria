import { generateDominosa } from './generator.js';
import { solveDominosa, countDominosa } from './solver.js';
import { DominosaScreen } from './screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <rect class="gi-hl" x="6" y="8" width="25" height="13" rx="4"/>
  <rect class="gi-frame" x="6" y="25" width="13" height="17" rx="4"/>
  <rect class="gi-frame" x="22" y="25" width="20" height="17" rx="4" style="stroke-width:0"/>
  <rect class="gi-fill" x="33" y="8" width="9" height="13" rx="3"/>
  <path class="gi-line" d="M18.5 8v13M19 25v17M32 25v17" style="stroke-width:1.6"/>
  <text class="gi-num" x="12" y="18">3</text><text class="gi-num" x="25" y="18">1</text>
  <text class="gi-num" x="12.5" y="38">2</text><text class="gi-num" x="25.5" y="38">0</text><text class="gi-num" x="37" y="38">4</text>
</svg>`;

export default {
  id: 'dominosa',
  name: 'Dominosa',
  icon,

  // puzzle: { level, seed, n, rows, cols, numbers[rows*cols], solution[rows*cols] (the cell each cell is joined to) }
  generatePuzzle(level, seed = Date.now() >>> 0) {
    let lastError = null;
    for (let k = 0; k < 4; k++) {
      try {
        const s = (seed + k * 0x9e3779b9) >>> 0;
        const p = generateDominosa(level, s);
        if (countDominosa(p.numbers, p.n, 2) !== 1) throw new Error('Dominosa generator produced a non-unique puzzle');
        return { level, seed: s, ...p };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  },

  solve(puzzle) {
    return solveDominosa(puzzle.numbers, puzzle.n);
  },

  GameScreen: DominosaScreen,

  strings: {
    en: {
      'dominosa.name': 'Dominosa',
      'dominosa.desc': 'Cover the grid with dominoes, each pairing used once.',
      'dominosa.boardLabel': 'Dominosa grid, {rows} rows by {cols} columns',
      'dominosa.pairsLabel': 'Dominoes to place',
      'dominosa.joined': 'joined to row {r}, column {c}',
      'dominosa.rules':
        'The grid is covered by a full set of dominoes, but the dominoes are hidden. Every pairing of two numbers, including a number with itself, is used exactly once.\n' +
        'Tap a cell, then a touching cell, to place a domino there. Tap a placed domino to take it back.\n' +
        'The strip under the board lists every pairing and dims the ones you have placed. Every puzzle has exactly one solution.',
    },
    'pt-BR': {
      'dominosa.name': 'Dominosa',
      'dominosa.desc': 'Cubra a grade com dominós, cada par usado uma vez.',
      'dominosa.boardLabel': 'Grade de Dominosa, {rows} linhas por {cols} colunas',
      'dominosa.pairsLabel': 'Dominós para colocar',
      'dominosa.joined': 'ligada à linha {r}, coluna {c}',
      'dominosa.rules':
        'A grade é coberta por um conjunto completo de dominós, mas os dominós estão escondidos. Cada par de dois números, inclusive um número com ele mesmo, é usado exatamente uma vez.\n' +
        'Toque em uma célula e depois em uma célula vizinha para colocar um dominó ali. Toque em um dominó colocado para retirá-lo.\n' +
        'A faixa abaixo do tabuleiro lista todos os pares e apaga os que você já colocou. Cada quebra-cabeça tem exatamente uma solução.',
    },
  },
};
