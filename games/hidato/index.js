import { generateHidato } from './generator.js';
import { solveHidato, countHidato } from './solver.js';
import { HidatoScreen } from './screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <path class="gi-line" d="M13 35L24 24L35 13M13 13L24 24" style="stroke-width:2"/>
  <rect class="gi-hl" x="6" y="28" width="14" height="14" rx="3"/>
  <text class="gi-num" x="13" y="38.5">1</text>
  <text class="gi-num" x="24" y="28">2</text>
  <text class="gi-num" x="35" y="18">3</text>
  <text class="gi-num" x="13" y="18">5</text>
</svg>`;

export default {
  id: 'hidato',
  name: 'Hidato',
  icon,

  // puzzle: { level, seed, n, givens[n*n] (0 = empty), solution[n*n] (the number in each cell) }
  generatePuzzle(level, seed = Date.now() >>> 0) {
    let lastError = null;
    for (let k = 0; k < 4; k++) {
      try {
        const s = (seed + k * 0x9e3779b9) >>> 0;
        const p = generateHidato(level, s);
        if (countHidato(p.givens, p.n, 2) !== 1) throw new Error('Hidato generator produced a non-unique puzzle');
        return { level, seed: s, ...p };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  },

  solve(puzzle) {
    return solveHidato(puzzle.givens, puzzle.n);
  },

  GameScreen: HidatoScreen,

  strings: {
    en: {
      'hidato.name': 'Hidato',
      'hidato.desc': 'Link 1 to the last number in a chain of neighbors.',
      'hidato.boardLabel': 'Hidato grid, {n} by {n}',
      'hidato.chipsLabel': 'Numbers still to place',
      'hidato.allPlaced': 'Every number is placed',
      'hidato.rules':
        'Fill the grid with the numbers from 1 to the last one. Each number must touch the next one, sideways or diagonally.\n' +
        'Some numbers are already given. Select an empty cell, then tap a number in the row under the board.\n' +
        'The row shows only the numbers that are not on the board yet. Highlighted numbers continue a chain next to the selected cell.\n' +
        'Every puzzle has exactly one solution.',
    },
    'pt-BR': {
      'hidato.name': 'Hidato',
      'hidato.desc': 'Ligue o 1 ao último número em uma cadeia de vizinhos.',
      'hidato.boardLabel': 'Grade de Hidato, {n} por {n}',
      'hidato.chipsLabel': 'Números que faltam colocar',
      'hidato.allPlaced': 'Todos os números foram colocados',
      'hidato.rules':
        'Preencha a grade com os números de 1 até o último. Cada número deve tocar o seguinte, de lado ou na diagonal.\n' +
        'Alguns números já estão dados. Selecione uma célula vazia e toque em um número na faixa abaixo do tabuleiro.\n' +
        'A faixa mostra só os números que ainda não estão no tabuleiro. Os destacados continuam uma cadeia ao lado da célula selecionada.\n' +
        'Cada quebra-cabeça tem exatamente uma solução.',
    },
  },
};
