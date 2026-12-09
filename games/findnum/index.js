import { generateFindNum, PAGE } from './generator.js';
import { FindNumScreen } from './screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <text class="gi-num" x="13" y="19">4</text>
  <text class="gi-num" x="24" y="19">9</text>
  <text class="gi-num" x="35" y="19">1</text>
  <rect class="gi-hl" x="7" y="24" width="12" height="12" rx="3"/>
  <text class="gi-num" x="13" y="34">2</text>
  <text class="gi-num" x="24" y="34">7</text>
  <text class="gi-num" x="35" y="34">3</text>
</svg>`;

export default {
  id: 'findnum',
  name: 'Find the Number',
  icon,

  // puzzle: { level, seed, total, layout[total] (number shown in each cell), style[total] ({ r, s } clutter),
  //           solution[total] (cell that holds number k + 1) }
  generatePuzzle(level, seed = Date.now() >>> 0) {
    const p = generateFindNum(level, seed);
    return { level, seed, ...p };
  },

  // Rebuilds the order from the layout, and rejects a layout that is not a permutation of 1..total.
  solve(puzzle) {
    const order = new Array(puzzle.total).fill(-1);
    puzzle.layout.forEach((num, i) => {
      if (num >= 1 && num <= puzzle.total && order[num - 1] === -1 && Math.floor((num - 1) / PAGE) === Math.floor(i / PAGE)) order[num - 1] = i;
    });
    return order.includes(-1) ? null : order;
  },

  GameScreen: FindNumScreen,

  strings: {
    en: {
      'findnum.name': 'Find the Number',
      'findnum.desc': 'Tap 1, 2, 3 ... in order, as fast as you can.',
      'findnum.boardLabel': 'Numbers to find, in a 5 by 5 grid',
      'findnum.find': 'Find',
      'findnum.page': 'Page {n} of {of}',
      'findnum.done': 'found',
      'findnum.rules':
        'Find the numbers in order, starting at 1. Tap each one as you spot it.\n' +
        'The numbers come in pages of 25. Finish a page to open the next one.\n' +
        'On harder levels the digits are drawn at different sizes and angles. A wrong tap counts as a mistake.\n' +
        'Every puzzle is solved by finding every number, and there is only one order.',
    },
    'pt-BR': {
      'findnum.name': 'Encontre o Número',
      'findnum.desc': 'Toque em 1, 2, 3 ... em ordem, o mais rápido que puder.',
      'findnum.boardLabel': 'Números para encontrar, em uma grade 5 por 5',
      'findnum.find': 'Ache',
      'findnum.page': 'Página {n} de {of}',
      'findnum.done': 'encontrado',
      'findnum.rules':
        'Encontre os números em ordem, começando pelo 1. Toque em cada um assim que o achar.\n' +
        'Os números vêm em páginas de 25. Termine uma página para abrir a próxima.\n' +
        'Nos níveis difíceis os dígitos aparecem em tamanhos e ângulos diferentes. Um toque errado conta como erro.\n' +
        'O quebra-cabeça termina ao achar todos os números, e só existe uma ordem.',
    },
  },
};
