import { init, move, isOver, score, maxTile } from './engine.js';
import { MergeView } from './view.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <rect class="gi-hl" x="7" y="7" width="15" height="15" rx="3"/>
  <rect class="gi-frame" x="26" y="7" width="15" height="15" rx="3"/>
  <rect class="gi-frame" x="7" y="26" width="15" height="15" rx="3"/>
  <rect class="gi-fill" x="26" y="26" width="15" height="15" rx="3"/>
  <text class="gi-num" x="14.5" y="18">4</text>
  <text class="gi-num gi-dark" x="33.5" y="37" style="fill:var(--paper)">2</text>
</svg>`;

export default {
  id: 'merge',
  name: '2048',
  icon,
  kind: 'arcade',
  variants: ['4', '5', '6'],
  init,
  move,
  isOver,
  score,
  extra: maxTile,
  GameView: MergeView,

  strings: {
    en: {
      'merge.name': '2048',
      'merge.desc': 'Slide tiles and merge equal numbers.',
      'merge.rules':
        'Swipe to slide every tile. Two tiles with the same number that touch merge into one tile with their sum.\nAfter every swipe a new 2 or 4 appears. The game ends when the board is full and nothing can merge.\nMake a 2048 tile, then keep going for a higher score.',
      'merge.variant.4': '4 × 4',
      'merge.variant.5': '5 × 5',
      'merge.variant.6': '6 × 6',
      'merge.variantDesc.4': 'The classic board',
      'merge.variantDesc.5': 'More room, higher tiles',
      'merge.variantDesc.6': 'Relaxed, for long runs',
      'merge.extra': 'Best tile',
      'merge.reached': 'You made 2048! Keep going for a higher score.',
      'merge.boardLabel': 'Board {n} by {n}. Swipe or use the arrow keys to slide the tiles.',
    },
    'pt-BR': {
      'merge.name': '2048',
      'merge.desc': 'Deslize as peças e junte números iguais.',
      'merge.rules':
        'Deslize para mover todas as peças. Duas peças com o mesmo número que se tocam viram uma só, com a soma.\nA cada movimento surge um novo 2 ou 4. O jogo termina quando o tabuleiro está cheio e nada pode se juntar.\nFaça uma peça 2048 e continue para uma pontuação maior.',
      'merge.variant.4': '4 × 4',
      'merge.variant.5': '5 × 5',
      'merge.variant.6': '6 × 6',
      'merge.variantDesc.4': 'O tabuleiro clássico',
      'merge.variantDesc.5': 'Mais espaço, peças maiores',
      'merge.variantDesc.6': 'Tranquilo, para partidas longas',
      'merge.extra': 'Maior peça',
      'merge.reached': 'Você fez 2048! Continue para uma pontuação maior.',
      'merge.boardLabel': 'Tabuleiro {n} por {n}. Deslize ou use as setas para mover as peças.',
    },
  },
};
