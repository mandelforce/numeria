import { generateSlitherlink } from './generator.js';
import { solveSlitherlink, countSlitherlink } from './solver.js';
import { SlitherlinkScreen } from './screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <path class="gi-loop" d="M12 14h14v8h10v14H20v-8h-8z"/>
  <circle class="gi-fill" cx="12" cy="14" r="2"/><circle class="gi-fill" cx="26" cy="14" r="2"/>
  <circle class="gi-fill" cx="36" cy="22" r="2"/><circle class="gi-fill" cx="36" cy="36" r="2"/>
  <circle class="gi-fill" cx="20" cy="36" r="2"/><circle class="gi-fill" cx="12" cy="28" r="2"/>
</svg>`;

export default {
  id: 'slitherlink',
  name: 'Slitherlink',
  icon,

  // puzzle: { level, seed, n, clues[n*n] (-1 blank, else 0..3), solution[edges] (1 = part of the loop) }
  generatePuzzle(level, seed = Date.now() >>> 0) {
    let lastError = null;
    for (let k = 0; k < 4; k++) {
      try {
        const s = (seed + k * 0x9e3779b9) >>> 0;
        const { n, clues, solution } = generateSlitherlink(level, s);
        if (countSlitherlink(clues, n, 2) !== 1) throw new Error('Slitherlink generator produced a non-unique puzzle');
        return { level, seed: s, n, clues, solution };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  },

  solve(puzzle) {
    return solveSlitherlink(puzzle.clues, puzzle.n);
  },

  GameScreen: SlitherlinkScreen,

  strings: {
    en: {
      'slitherlink.name': 'Slitherlink',
      'slitherlink.desc': 'Draw one closed loop. Numbers count the sides of their cell.',
      'slitherlink.boardLabel': 'Slitherlink grid, {n} by {n}',
      'slitherlink.side.top': 'top',
      'slitherlink.side.bottom': 'bottom',
      'slitherlink.side.left': 'left',
      'slitherlink.side.right': 'right',
      'slitherlink.rules':
        'Connect the dots with lines to form a single closed loop.\n' +
        'The loop never crosses itself and never branches.\n' +
        'A number says how many of the four sides of its cell are part of the loop. Cells without a number can have any count.\n' +
        'Tap beside an edge to cycle: line, cross (no line here), empty. Every puzzle has exactly one solution.',
    },
    'pt-BR': {
      'slitherlink.name': 'Slitherlink',
      'slitherlink.desc': 'Desenhe um único laço fechado. Os números contam os lados da célula.',
      'slitherlink.boardLabel': 'Grade de Slitherlink, {n} por {n}',
      'slitherlink.side.top': 'superior',
      'slitherlink.side.bottom': 'inferior',
      'slitherlink.side.left': 'esquerdo',
      'slitherlink.side.right': 'direito',
      'slitherlink.rules':
        'Ligue os pontos com linhas para formar um único laço fechado.\n' +
        'O laço nunca se cruza e nunca se ramifica.\n' +
        'Um número diz quantos dos quatro lados da sua célula fazem parte do laço. Células sem número podem ter qualquer quantidade.\n' +
        'Toque ao lado de uma aresta para alternar: linha, cruz (sem linha aqui) e vazia. Todo jogo tem exatamente uma solução.',
    },
  },
};
