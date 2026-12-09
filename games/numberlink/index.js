import { generateNumberLink } from './generator.js';
import { solveNumberLink, countNumberLink } from './solver.js';
import { NumberLinkScreen } from './screen.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <path d="M12 13h14v10" fill="none" stroke="#E5484D" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M12 35h24V25" fill="none" stroke="#3B82F6" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="12" cy="13" r="5.5" fill="#E5484D"/><circle cx="26" cy="23" r="5.5" fill="#E5484D"/>
  <circle cx="12" cy="35" r="5.5" fill="#3B82F6"/><circle cx="36" cy="25" r="5.5" fill="#3B82F6"/>
  <text class="gi-num" x="12" y="16" style="fill:#fff">1</text><text class="gi-num" x="26" y="26" style="fill:#fff">1</text>
  <text class="gi-num" x="12" y="38" style="fill:#fff">2</text><text class="gi-num" x="36" y="28" style="fill:#fff">2</text>
</svg>`;

export default {
  id: 'numberlink',
  name: 'Number Link',
  icon,

  // puzzle: { level, seed, n, ends[[a, b], ...] (the two cells of colour k + 1), solution[n*n] (the colour of every cell) }
  generatePuzzle(level, seed = Date.now() >>> 0) {
    let lastError = null;
    for (let k = 0; k < 4; k++) {
      try {
        const s = (seed + k * 0x9e3779b9) >>> 0;
        const p = generateNumberLink(level, s);
        if (countNumberLink(p.n, p.ends, 2) !== 1) throw new Error('Number Link generator produced a non-unique puzzle');
        return { level, seed: s, ...p };
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  },

  solve(puzzle) {
    return solveNumberLink(puzzle.n, puzzle.ends);
  },

  GameScreen: NumberLinkScreen,

  strings: {
    en: {
      'numberlink.name': 'Number Link',
      'numberlink.desc': 'Join each pair of equal numbers, filling every cell.',
      'numberlink.boardLabel': 'Number Link grid, {n} by {n}',
      'numberlink.end': 'end of path {n}',
      'numberlink.pathOf': 'path {n}',
      'numberlink.rules':
        'Join every pair of equal numbers with a path of touching cells. Paths may not cross or share a cell, and every cell must be used.\n' +
        'Press a numbered end and drag through the cells to draw. Drag back over your path to shorten it, or across another path to cut it. Tap a path to wipe it.\n' +
        'Every puzzle has exactly one solution.',
    },
    'pt-BR': {
      'numberlink.name': 'Ligar Números',
      'numberlink.desc': 'Ligue cada par de números iguais, preenchendo todas as células.',
      'numberlink.boardLabel': 'Grade de Ligar Números, {n} por {n}',
      'numberlink.end': 'ponta do caminho {n}',
      'numberlink.pathOf': 'caminho {n}',
      'numberlink.rules':
        'Ligue cada par de números iguais com um caminho de células vizinhas. Os caminhos não podem se cruzar nem dividir uma célula, e todas as células devem ser usadas.\n' +
        'Pressione uma ponta numerada e arraste pelas células para desenhar. Arraste de volta sobre o caminho para encurtá-lo, ou por cima de outro caminho para cortá-lo. Toque em um caminho para apagá-lo.\n' +
        'Cada quebra-cabeça tem exatamente uma solução.',
    },
  },
};
