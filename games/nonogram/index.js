import { generateNonogram } from './generator.js';
import { solveNonogram, countNonogramSolutions } from './solver.js';
import { NonogramScreen } from './screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <text class="gi-num" x="24" y="10.5">3</text>
  <text class="gi-num" x="33" y="10.5">1</text>
  <text class="gi-num" x="9" y="22">2</text>
  <text class="gi-num" x="9" y="32">4</text>
  <rect class="gi-fill" x="15" y="15" width="8" height="8" rx="1.2"/>
  <rect class="gi-fill" x="23" y="15" width="8" height="8" rx="1.2"/>
  <rect class="gi-hl" x="15" y="25" width="25" height="8" rx="1.2"/>
  <rect class="gi-fill" x="23" y="35" width="8" height="5" rx="1.2"/>
  <path class="gi-x" d="M34 17l4 4M38 17l-4 4"/>
  <rect class="gi-frame" x="14" y="14" width="27" height="27" rx="3"/>
</svg>`;

export default {
  id: 'nonogram',
  name: 'Nonogram',
  icon,

  // puzzle: { level, seed, size, solution[size*size] (1 = filled), clues: { rows, cols } }
  generatePuzzle(level, seed = Date.now() >>> 0) {
    let lastError = null;
    for (let k = 0; k < 6; k++) {
      try {
        const s = (seed + k * 0x9e3779b9) >>> 0;
        const { size, solution, clues } = generateNonogram(level, s);
        if (countNonogramSolutions(clues, size, size, 2) !== 1) throw new Error('Nonogram generator produced a non-unique puzzle');
        return { level, seed: s, size, solution, clues };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  },

  solve(puzzle) {
    return solveNonogram(puzzle.clues, puzzle.size, puzzle.size);
  },

  GameScreen: NonogramScreen,

  strings: {
    en: {
      'nonogram.name': 'Nonogram',
      'nonogram.desc': 'Fill cells from the number clues to reveal a picture.',
      'nonogram.boardLabel': 'Nonogram grid, {n} by {n}',
      'nonogram.rowClue': 'Row {r} clue: {list}',
      'nonogram.colClue': 'Column {c} clue: {list}',
      'nonogram.fill': 'Fill',
      'nonogram.mark': 'Mark ✕',
      'nonogram.modeLabel': 'Tap mode',
      'nonogram.tip': 'Long-press to mark ✕. Drag along a row or column to fill several cells.',
      'nonogram.filled': 'filled',
      'nonogram.marked': 'marked empty',
      'nonogram.rules':
        'The numbers next to each row and above each column are the lengths of the filled blocks in that line, in order. Blocks are separated by at least one empty cell.\n' +
        'Tap a cell to fill it. Long-press, or switch to Mark, to put an ✕ in cells you know are empty. Drag to fill or mark a whole stretch at once.\n' +
        'A clue fades when its line matches. Every puzzle can be solved line by line, without guessing.',
    },
    'pt-BR': {
      'nonogram.name': 'Nonograma',
      'nonogram.desc': 'Pinte as células seguindo as pistas e revele uma imagem.',
      'nonogram.boardLabel': 'Grade de nonograma, {n} por {n}',
      'nonogram.rowClue': 'Pista da linha {r}: {list}',
      'nonogram.colClue': 'Pista da coluna {c}: {list}',
      'nonogram.fill': 'Pintar',
      'nonogram.mark': 'Marcar ✕',
      'nonogram.modeLabel': 'Modo de toque',
      'nonogram.tip': 'Toque longo marca ✕. Arraste por uma linha ou coluna para pintar várias células.',
      'nonogram.filled': 'pintada',
      'nonogram.marked': 'marcada como vazia',
      'nonogram.rules':
        'Os números ao lado de cada linha e acima de cada coluna são os tamanhos dos blocos pintados naquela linha, em ordem. Entre blocos há pelo menos uma célula vazia.\n' +
        'Toque em uma célula para pintá-la. Use o toque longo, ou o modo Marcar, para colocar ✕ nas células que você sabe que estão vazias. Arraste para pintar ou marcar um trecho inteiro.\n' +
        'Uma pista fica apagada quando a linha está correta. Todo jogo pode ser resolvido linha por linha, sem chutes.',
    },
  },
};
