import { generateSuguru } from './generator.js';
import { solveSuguru, countSuguru } from './solver.js';
import { SuguruScreen } from './screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <path class="gi-frame" d="M8 8h32v32H8zM8 24h16v16M24 8v16h16"/>
  <text class="gi-num" x="16" y="19">1</text>
  <text class="gi-num" x="32" y="19">3</text>
  <text class="gi-num" x="16" y="36">2</text>
  <text class="gi-num" x="32" y="36">1</text>
</svg>`;

export default {
  id: 'suguru',
  name: 'Suguru',
  icon,

  // puzzle: { level, seed, n, regions[n*n] (region id), givens[n*n], solution[n*n] }
  generatePuzzle(level, seed = Date.now() >>> 0) {
    let lastError = null;
    for (let k = 0; k < 4; k++) {
      try {
        const s = (seed + k * 0x9e3779b9) >>> 0;
        const { n, regions, givens, solution } = generateSuguru(level, s);
        if (countSuguru(regions, n, givens, 2) !== 1) throw new Error('Suguru generator produced a non-unique puzzle');
        return { level, seed: s, n, regions, givens, solution };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  },

  solve(puzzle) {
    return solveSuguru(puzzle.regions, puzzle.n, puzzle.givens);
  },

  GameScreen: SuguruScreen,

  strings: {
    en: {
      'suguru.name': 'Suguru',
      'suguru.desc': 'Fill each region with 1 to its size. Touching cells never match.',
      'suguru.boardLabel': 'Suguru grid, {n} by {n}',
      'suguru.rules':
        'The thick lines cut the grid into regions.\n' +
        'A region with k cells holds each number from 1 to k exactly once.\n' +
        'Two cells that touch, even diagonally, never hold the same number.\n' +
        'Tap a cell, then a number. Use Notes to pencil in candidates. Every puzzle has exactly one solution and can be solved by logic alone.',
    },
    'pt-BR': {
      'suguru.name': 'Suguru',
      'suguru.desc': 'Preencha cada região de 1 até seu tamanho. Células vizinhas nunca repetem.',
      'suguru.boardLabel': 'Grade de Suguru, {n} por {n}',
      'suguru.rules':
        'As linhas grossas dividem a grade em regiões.\n' +
        'Uma região com k células tem cada número de 1 a k exatamente uma vez.\n' +
        'Duas células que se tocam, mesmo na diagonal, nunca têm o mesmo número.\n' +
        'Toque em uma célula e depois em um número. Use Notas para anotar candidatos. Todo jogo tem exatamente uma solução e pode ser resolvido só com lógica.',
    },
  },
};
