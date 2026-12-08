import { generateSkyscrapers } from './generator.js';
import { solveSkyscrapers, countSkyscraperSolutions } from './solver.js';
import { SkyscrapersScreen } from './screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <rect class="gi-fill" x="11" y="26" width="7" height="13" rx="1"/>
  <rect class="gi-hl" x="20" y="13" width="8" height="26" rx="1"/>
  <rect class="gi-fill" x="30" y="20" width="7" height="19" rx="1"/>
  <path class="gi-line" d="M8 39.5h32"/>
  <text class="gi-num" x="14.5" y="21">3</text>
  <text class="gi-num" x="33.5" y="15">1</text>
</svg>`;

export default {
  id: 'skyscrapers',
  name: 'Skyscrapers',
  icon,

  // puzzle: { level, seed, n, solution[n*n], givens[n*n], clues: { top, bottom, left, right } (0 = no clue) }
  generatePuzzle(level, seed = Date.now() >>> 0) {
    let lastError = null;
    for (let k = 0; k < 4; k++) {
      try {
        const s = (seed + k * 0x9e3779b9) >>> 0;
        const { n, solution, clues, givens } = generateSkyscrapers(level, s);
        if (countSkyscraperSolutions(clues, n, givens, 2) !== 1) throw new Error('Skyscrapers generator produced a non-unique puzzle');
        return { level, seed: s, n, solution, clues, givens };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  },

  solve(puzzle) {
    return solveSkyscrapers(puzzle.clues, puzzle.n, puzzle.givens);
  },

  GameScreen: SkyscrapersScreen,

  strings: {
    en: {
      'skyscrapers.name': 'Skyscrapers',
      'skyscrapers.desc': 'Place towers so each clue counts the ones you can see.',
      'skyscrapers.boardLabel': 'Skyscrapers grid, {n} by {n}',
      'skyscrapers.top': 'Column {k}, from the top: {v} visible',
      'skyscrapers.bottom': 'Column {k}, from the bottom: {v} visible',
      'skyscrapers.left': 'Row {k}, from the left: {v} visible',
      'skyscrapers.right': 'Row {k}, from the right: {v} visible',
      'skyscrapers.rules':
        'Each cell holds a tower of height 1 to N, and every height appears once in each row and column.\n' +
        'A number outside the grid tells how many towers you see from that side, looking along the row or column. Taller towers hide shorter ones behind them.\n' +
        'A clue of 1 means the tallest tower is right next to it. A clue of N means the towers rise 1, 2, 3… in order. Clues fade when their line is right.',
    },
    'pt-BR': {
      'skyscrapers.name': 'Arranha-céus',
      'skyscrapers.desc': 'Posicione as torres para que cada pista conte as que se veem.',
      'skyscrapers.boardLabel': 'Grade de arranha-céus, {n} por {n}',
      'skyscrapers.top': 'Coluna {k}, vista de cima: {v} visíveis',
      'skyscrapers.bottom': 'Coluna {k}, vista de baixo: {v} visíveis',
      'skyscrapers.left': 'Linha {k}, vista da esquerda: {v} visíveis',
      'skyscrapers.right': 'Linha {k}, vista da direita: {v} visíveis',
      'skyscrapers.rules':
        'Cada célula tem uma torre de altura 1 a N, e cada altura aparece uma vez em cada linha e coluna.\n' +
        'Um número fora da grade diz quantas torres se veem daquele lado, olhando ao longo da linha ou coluna. Torres mais altas escondem as mais baixas atrás delas.\n' +
        'Uma pista 1 significa que a torre mais alta está logo ao lado. Uma pista N significa que as torres sobem 1, 2, 3… em ordem. As pistas ficam apagadas quando a linha está certa.',
    },
  },
};
