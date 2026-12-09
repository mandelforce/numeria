import { generateKakurasu } from './generator.js';
import { solveKakurasu, countKakurasu } from './solver.js';
import { KakurasuScreen } from './screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <rect class="gi-fill" x="9" y="9" width="12" height="12" rx="3"/>
  <rect class="gi-frame" x="27" y="9" width="12" height="12" rx="3"/>
  <rect class="gi-frame" x="9" y="27" width="12" height="12" rx="3"/>
  <rect class="gi-fill" x="27" y="27" width="12" height="12" rx="3"/>
  <text class="gi-num" x="33" y="18" style="fill:var(--paper)">2</text>
  <text class="gi-num" x="15" y="36">1</text>
</svg>`;

export default {
  id: 'kakurasu',
  name: 'Kakurasu',
  icon,

  // puzzle: { level, seed, n, rowClues[n], colClues[n], givens[n*n] (-1 none, 0 empty, 1 shaded),
  //           solution[n*n] (1 = shaded) }
  generatePuzzle(level, seed = Date.now() >>> 0) {
    let lastError = null;
    for (let k = 0; k < 4; k++) {
      try {
        const s = (seed + k * 0x9e3779b9) >>> 0;
        const p = generateKakurasu(level, s);
        if (countKakurasu(p.n, p.rowClues, p.colClues, p.givens, 2) !== 1) throw new Error('Kakurasu generator produced a non-unique puzzle');
        return { level, seed: s, ...p };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  },

  solve(puzzle) {
    return solveKakurasu(puzzle.n, puzzle.rowClues, puzzle.colClues, puzzle.givens);
  },

  GameScreen: KakurasuScreen,

  strings: {
    en: {
      'kakurasu.name': 'Kakurasu',
      'kakurasu.desc': 'Shade cells so each row and column adds up to its clue.',
      'kakurasu.boardLabel': 'Kakurasu grid, {n} by {n}',
      'kakurasu.rowClue': 'Row {r} must add up to {sum}',
      'kakurasu.colClue': 'Column {c} must add up to {sum}',
      'kakurasu.shaded': 'shaded',
      'kakurasu.markedEmpty': 'marked empty',
      'kakurasu.rules':
        'Shade some cells. A shaded cell is worth its column number in its row, and its row number in its column. The numbers 1 to n are shown along the right and bottom edges.\n' +
        'Each clue on the left is the total the shaded cells of that row must make. Each clue on top is the same for its column.\n' +
        'Tap a cell to cycle: shaded, marked empty (a cell you know stays blank), plain. A clue turns green when its line is right.\n' +
        'Every puzzle has exactly one solution.',
    },
    'pt-BR': {
      'kakurasu.name': 'Kakurasu',
      'kakurasu.desc': 'Pinte células para cada linha e coluna somar sua dica.',
      'kakurasu.boardLabel': 'Grade de Kakurasu, {n} por {n}',
      'kakurasu.rowClue': 'A linha {r} deve somar {sum}',
      'kakurasu.colClue': 'A coluna {c} deve somar {sum}',
      'kakurasu.shaded': 'pintada',
      'kakurasu.markedEmpty': 'marcada vazia',
      'kakurasu.rules':
        'Pinte algumas células. Uma célula pintada vale o número da sua coluna na linha e o número da sua linha na coluna. Os números de 1 a n aparecem nas bordas direita e inferior.\n' +
        'Cada dica à esquerda é o total que as células pintadas daquela linha devem fazer. Cada dica no alto vale o mesmo para a coluna.\n' +
        'Toque em uma célula para alternar: pintada, marcada vazia (uma célula que você sabe que fica em branco), normal. A dica fica verde quando a linha está certa.\n' +
        'Cada quebra-cabeça tem exatamente uma solução.',
    },
  },
};
