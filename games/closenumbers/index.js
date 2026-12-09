import { init, move, isOver, score, actions, roundsSolved } from './engine.js';
import { CloseNumbersView } from './view.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <rect class="gi-hl" x="6" y="9" width="16" height="13" rx="3"/>
  <rect class="gi-hl" x="26" y="9" width="16" height="13" rx="3"/>
  <rect class="gi-frame" x="6" y="26" width="16" height="13" rx="3"/>
  <rect class="gi-frame" x="26" y="26" width="16" height="13" rx="3"/>
  <text class="gi-num" x="14" y="19">3</text>
  <text class="gi-num" x="34" y="19">3</text>
  <text class="gi-num" x="14" y="36">5</text>
  <text class="gi-num" x="34" y="36">5</text>
  <path class="gi-line" d="M23 15.5h2M23 32.5h2" style="stroke-width:2.4"/>
</svg>`;

export default {
  id: 'closenumbers',
  name: 'Close Numbers',
  icon,
  kind: 'arcade',
  variants: ['5', '4', '6'],
  init,
  move,
  isOver,
  score,
  actions,
  extra: roundsSolved,
  GameView: CloseNumbersView,

  strings: {
    en: {
      'closenumbers.name': 'Close Numbers',
      'closenumbers.desc': 'Swap tiles so every number touches an equal one.',
      'closenumbers.hint': 'Tap a tile, then a touching tile to swap them',
      'closenumbers.rules':
        'Tap a tile, then a tile next to it, to swap them. Make every tile touch (up, down, left or right) a tile with the same number. The matching tiles do not have to form one group.\nYou have a limited number of swaps. Solve the board to score, and get a new board that is a bit harder.\nThe game ends when you run out of swaps. Fewer swaps used means a bigger bonus.',
      'closenumbers.variant.5': '5 × 5',
      'closenumbers.variant.4': '4 × 4',
      'closenumbers.variant.6': '6 × 6',
      'closenumbers.variantDesc.5': 'The classic board',
      'closenumbers.variantDesc.4': 'Small and quick',
      'closenumbers.variantDesc.6': 'More tiles, more to untangle',
      'closenumbers.extra': 'Boards solved',
      'closenumbers.round': 'Board',
      'closenumbers.movesLeft': 'Swaps left',
      'closenumbers.solved': 'Solved! Here is the next board.',
      'closenumbers.boardLabel': 'Board {n} by {n}. Tap a tile, then a touching tile, to swap them.',
    },
    'pt-BR': {
      'closenumbers.name': 'Números Juntos',
      'closenumbers.desc': 'Troque peças para cada número tocar um igual.',
      'closenumbers.hint': 'Toque em uma peça e depois em uma vizinha para trocá-las',
      'closenumbers.rules':
        'Toque em uma peça e depois em uma peça ao lado para trocá-las. Faça cada peça tocar (em cima, embaixo, à esquerda ou à direita) uma peça com o mesmo número. As peças iguais não precisam formar um só grupo.\nVocê tem um número limitado de trocas. Resolva o tabuleiro para pontuar e ganhe um novo, um pouco mais difícil.\nO jogo termina quando as trocas acabam. Quanto menos trocas usar, maior o bônus.',
      'closenumbers.variant.5': '5 × 5',
      'closenumbers.variant.4': '4 × 4',
      'closenumbers.variant.6': '6 × 6',
      'closenumbers.variantDesc.5': 'O tabuleiro clássico',
      'closenumbers.variantDesc.4': 'Pequeno e rápido',
      'closenumbers.variantDesc.6': 'Mais peças para desembaraçar',
      'closenumbers.extra': 'Tabuleiros resolvidos',
      'closenumbers.round': 'Tabuleiro',
      'closenumbers.movesLeft': 'Trocas restantes',
      'closenumbers.solved': 'Resolvido! Aqui vem o próximo tabuleiro.',
      'closenumbers.boardLabel': 'Tabuleiro {n} por {n}. Toque em uma peça e depois em uma vizinha para trocá-las.',
    },
  },
};
