import { init, move, isOver, score, clearedCount } from './engine.js';
import { TensView } from './view.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <rect class="gi-hl" x="6" y="17" width="11" height="14" rx="3"/>
  <rect class="gi-frame" x="18.5" y="17" width="11" height="14" rx="3"/>
  <rect class="gi-fill" x="31" y="17" width="11" height="14" rx="3"/>
  <text class="gi-num" x="11.5" y="27.5">3</text>
  <text class="gi-num" x="24" y="27.5">2</text>
  <text class="gi-num" x="36.5" y="27.5" style="fill:var(--paper)">5</text>
</svg>`;

export default {
  id: 'tens',
  name: 'Tens',
  icon,
  kind: 'arcade',
  variants: ['7', '6', '5'],
  init,
  move,
  isOver,
  score,
  extra: clearedCount,
  GameView: TensView,

  strings: {
    en: {
      'tens.name': 'Tens',
      'tens.desc': 'Slide blocks and make 10 to clear them.',
      'tens.rules':
        'Swipe to slide every block to one side. Blocks that touch in a row or column and add up to exactly 10 are cleared.\nAfter every swipe a new block appears. The game ends when the board is full.\nClear as many blocks as you can. Emptying the whole board gives a bonus.',
      'tens.variant.7': '7 × 7',
      'tens.variant.6': '6 × 6',
      'tens.variant.5': '5 × 5',
      'tens.variantDesc.7': 'Roomy, good to learn on',
      'tens.variantDesc.6': 'A fair challenge',
      'tens.variantDesc.5': 'Tight and tricky',
      'tens.extra': 'Blocks cleared',
      'tens.boardLabel': 'Board {n} by {n}. Swipe or use the arrow keys to slide the blocks.',
    },
    'pt-BR': {
      'tens.name': 'Tens',
      'tens.desc': 'Deslize blocos e faça 10 para limpá-los.',
      'tens.rules':
        'Deslize para mover todos os blocos para um lado. Blocos que se tocam em uma linha ou coluna e somam exatamente 10 são removidos.\nA cada movimento surge um novo bloco. O jogo termina quando o tabuleiro está cheio.\nRemova o máximo de blocos que puder. Esvaziar o tabuleiro dá um bônus.',
      'tens.variant.7': '7 × 7',
      'tens.variant.6': '6 × 6',
      'tens.variant.5': '5 × 5',
      'tens.variantDesc.7': 'Espaçoso, bom para aprender',
      'tens.variantDesc.6': 'Um desafio justo',
      'tens.variantDesc.5': 'Apertado e difícil',
      'tens.extra': 'Blocos removidos',
      'tens.boardLabel': 'Tabuleiro {n} por {n}. Deslize ou use as setas para mover os blocos.',
    },
  },
};
