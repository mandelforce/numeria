import { generateKenKen } from './generator.js';
import { solveKenKen, countKenKen } from './solver.js';
import { KenKenScreen } from './screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <path class="gi-line" d="M8 24h32M24 8v32"/>
  <rect class="gi-hl" x="9" y="9" width="14" height="14" rx="2"/>
  <path class="gi-frame" d="M8 8h16v16H8zM24 24h16v16H24z"/>
  <text class="gi-num gi-dark" x="16" y="19.5">6×</text>
  <text class="gi-num" x="32" y="35.5">3</text>
</svg>`;

export default {
  id: 'kenken',
  name: 'KenKen',
  icon,

  // puzzle: { level, seed, n, cages: [{ cells, op: '=' | '+' | '−' | '×' | '÷', target }], solution[n*n] }
  generatePuzzle(level, seed = Date.now() >>> 0) {
    let lastError = null;
    for (let k = 0; k < 4; k++) {
      try {
        const s = (seed + k * 0x9e3779b9) >>> 0;
        const { n, cages, solution } = generateKenKen(level, s);
        if (countKenKen(cages, n, 2) !== 1) throw new Error('KenKen generator produced a non-unique puzzle');
        return { level, seed: s, n, cages, solution };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  },

  solve(puzzle) {
    return solveKenKen(puzzle.cages, puzzle.n);
  },

  GameScreen: KenKenScreen,

  strings: {
    en: {
      'kenken.name': 'KenKen',
      'kenken.desc': 'Fill the grid so every cage reaches its target.',
      'kenken.boardLabel': 'KenKen grid, {n} by {n}',
      'kenken.cageAria': 'cage {target}, {op}',
      'kenken.op.+': 'add',
      'kenken.op.−': 'subtract',
      'kenken.op.×': 'multiply',
      'kenken.op.÷': 'divide',
      'kenken.op.=': 'given',
      'kenken.rules':
        'Place the numbers 1 to N so that every row and every column contains each number exactly once.\n' +
        'The heavy lines mark cages. The small label in a cage gives a target and an operation: the numbers in the cage must add (+), multiply (×), subtract (−) or divide (÷) to reach it. Subtraction and division cages have two cells, and you subtract or divide the smaller from the larger.\n' +
        'A number can repeat inside a cage only when its cells are not in the same row or column. A cage with just a number is already filled in.\n' +
        'Tap a cell, then a number. Use Notes to pencil in candidates. Every puzzle has exactly one solution and can be solved by logic alone.',
    },
    'pt-BR': {
      'kenken.name': 'KenKen',
      'kenken.desc': 'Preencha a grade para que cada bloco alcance seu alvo.',
      'kenken.boardLabel': 'Grade de KenKen, {n} por {n}',
      'kenken.cageAria': 'bloco {target}, {op}',
      'kenken.op.+': 'somar',
      'kenken.op.−': 'subtrair',
      'kenken.op.×': 'multiplicar',
      'kenken.op.÷': 'dividir',
      'kenken.op.=': 'dado',
      'kenken.rules':
        'Coloque os números de 1 a N de modo que cada linha e cada coluna tenha todos os números exatamente uma vez.\n' +
        'As linhas grossas marcam os blocos. O pequeno rótulo de um bloco dá um alvo e uma operação: os números do bloco devem somar (+), multiplicar (×), subtrair (−) ou dividir (÷) para chegar a ele. Blocos de subtração e divisão têm duas células, e você subtrai ou divide o menor do maior.\n' +
        'Um número só pode se repetir dentro de um bloco quando suas células não estão na mesma linha ou coluna. Um bloco só com um número já vem preenchido.\n' +
        'Toque em uma célula e depois em um número. Use Notas para anotar candidatos. Todo jogo tem exatamente uma solução e pode ser resolvido só com lógica.',
    },
  },
};
