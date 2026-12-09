import { generateMagic } from './generator.js';
import { solveMagic, countMagic, magicSum } from './solver.js';
import { MagicSquareScreen } from './screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <path class="gi-line" d="M16 8v32M32 8v32M8 16h32M8 32h32" style="stroke-width:1.6"/>
  <text class="gi-num" x="12" y="14" style="font-size:9px">8</text><text class="gi-num" x="24" y="14" style="font-size:9px">1</text><text class="gi-num" x="36" y="14" style="font-size:9px">6</text>
  <text class="gi-num" x="12" y="29" style="font-size:9px">3</text><text class="gi-num" x="24" y="29" style="font-size:9px">5</text><text class="gi-num" x="36" y="29" style="font-size:9px">7</text>
  <text class="gi-num" x="12" y="44" style="font-size:9px">4</text><text class="gi-num" x="24" y="44" style="font-size:9px">9</text><text class="gi-num" x="36" y="44" style="font-size:9px">2</text>
</svg>`;

export default {
  id: 'magicsquare',
  name: 'Magic Square',
  icon,

  // puzzle: { level, seed, n, givens[n*n] (0 = empty), solution[n*n] }; the magic sum is n(n²+1)/2
  generatePuzzle(level, seed = Date.now() >>> 0) {
    let lastError = null;
    for (let k = 0; k < 4; k++) {
      try {
        const s = (seed + k * 0x9e3779b9) >>> 0;
        const p = generateMagic(level, s);
        if (countMagic(p.givens, p.n, 2) !== 1) throw new Error('Magic Square generator produced a non-unique puzzle');
        return { level, seed: s, ...p };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  },

  solve(puzzle) {
    return solveMagic(puzzle.givens, puzzle.n);
  },

  magicSum,
  GameScreen: MagicSquareScreen,

  strings: {
    en: {
      'magicsquare.name': 'Magic Square',
      'magicsquare.desc': 'Use each number once so every line adds up the same.',
      'magicsquare.boardLabel': 'Magic square, {n} by {n}. Every line adds up to {sum}.',
      'magicsquare.target': 'Every row, column and diagonal adds up to {sum}',
      'magicsquare.chipsLabel': 'Numbers still to place',
      'magicsquare.allPlaced': 'Every number is placed',
      'magicsquare.lineLabel': '{name}: sum {sum}',
      'magicsquare.row': 'Row {k}',
      'magicsquare.col': 'Column {k}',
      'magicsquare.diag': 'Diagonal from top left',
      'magicsquare.anti': 'Diagonal from top right',
      'magicsquare.hint.forced': '{name} has only one empty cell left, and it needs {need} to reach {sum}. So row {r}, column {c} is {num}.',
      'magicsquare.hint.any': 'Row {r}, column {c} is {num}.',
      'magicsquare.rules':
        'Fill the grid so every number from 1 up to the number of cells is used exactly once.\n' +
        'Every row, every column and both long diagonals must add up to the magic sum shown above the board.\n' +
        'Select an empty cell, then tap a number in the row under the board. The sums beside and below the board turn green when a line is right.\n' +
        'Every puzzle has exactly one solution.',
    },
    'pt-BR': {
      'magicsquare.name': 'Quadrado Mágico',
      'magicsquare.desc': 'Use cada número uma vez para que toda linha some o mesmo.',
      'magicsquare.boardLabel': 'Quadrado mágico, {n} por {n}. Toda linha soma {sum}.',
      'magicsquare.target': 'Toda linha, coluna e diagonal soma {sum}',
      'magicsquare.chipsLabel': 'Números que faltam colocar',
      'magicsquare.allPlaced': 'Todos os números foram colocados',
      'magicsquare.lineLabel': '{name}: soma {sum}',
      'magicsquare.row': 'Linha {k}',
      'magicsquare.col': 'Coluna {k}',
      'magicsquare.diag': 'Diagonal do canto superior esquerdo',
      'magicsquare.anti': 'Diagonal do canto superior direito',
      'magicsquare.hint.forced': '{name} tem só uma célula vazia, e ela precisa de {need} para chegar a {sum}. Então a linha {r}, coluna {c} é {num}.',
      'magicsquare.hint.any': 'A linha {r}, coluna {c} é {num}.',
      'magicsquare.rules':
        'Preencha a grade para que cada número de 1 até o total de células seja usado exatamente uma vez.\n' +
        'Toda linha, toda coluna e as duas diagonais maiores devem somar a soma mágica mostrada acima do tabuleiro.\n' +
        'Selecione uma célula vazia e toque em um número na faixa abaixo do tabuleiro. As somas ao lado e abaixo ficam verdes quando a linha está certa.\n' +
        'Cada quebra-cabeça tem exatamente uma solução.',
    },
  },
};
