import { init, move, isOver, score, actions, clearedCount } from './engine.js';
import { Match4View } from './view.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <rect class="gi-hl" x="6" y="6" width="16" height="16" rx="3"/>
  <rect class="gi-hl" x="26" y="6" width="16" height="16" rx="3"/>
  <rect class="gi-hl" x="6" y="26" width="16" height="16" rx="3"/>
  <rect class="gi-frame" x="26" y="26" width="16" height="16" rx="3" stroke-dasharray="4 3"/>
  <text class="gi-num" x="14" y="18">4</text>
  <text class="gi-num" x="34" y="18">4</text>
  <text class="gi-num" x="14" y="38">4</text>
</svg>`;

export default {
  id: 'match4',
  name: 'Match 4',
  icon,
  kind: 'arcade',
  variants: ['7', '6', '5'],
  init,
  move,
  isOver,
  score,
  actions,
  extra: clearedCount,
  GameView: Match4View,

  strings: {
    en: {
      'match4.name': 'Match 4',
      'match4.desc': 'Move numbers to connect four of a kind.',
      'match4.hint': 'Tap a number, then an empty cell it can reach',
      'match4.rules':
        'Tap a number to pick it up, then tap an empty cell it can reach through empty cells. Tap it again to put it down.\nFour or more equal numbers that touch are cleared. A move that clears nothing lets new numbers appear.\nThe game ends when the board is full. Bigger groups score more.',
      'match4.variant.7': '7 × 7',
      'match4.variant.6': '6 × 6',
      'match4.variant.5': '5 × 5',
      'match4.variantDesc.7': 'Roomy, good to learn on',
      'match4.variantDesc.6': 'A fair challenge',
      'match4.variantDesc.5': 'Tight and tricky',
      'match4.extra': 'Numbers cleared',
      'match4.boardLabel': 'Board {n} by {n}. Tap a number, then an empty cell it can reach.',
    },
    'pt-BR': {
      'match4.name': 'Junte 4',
      'match4.desc': 'Mova números para ligar quatro iguais.',
      'match4.hint': 'Toque em um número e depois em uma célula vazia que ele alcance',
      'match4.rules':
        'Toque em um número para pegá-lo e depois em uma célula vazia que ele alcance passando por células vazias. Toque nele de novo para soltá-lo.\nQuatro ou mais números iguais que se tocam são removidos. Um movimento que não remove nada deixa surgirem números novos.\nO jogo termina quando o tabuleiro está cheio. Grupos maiores valem mais pontos.',
      'match4.variant.7': '7 × 7',
      'match4.variant.6': '6 × 6',
      'match4.variant.5': '5 × 5',
      'match4.variantDesc.7': 'Espaçoso, bom para aprender',
      'match4.variantDesc.6': 'Um desafio justo',
      'match4.variantDesc.5': 'Apertado e difícil',
      'match4.extra': 'Números removidos',
      'match4.boardLabel': 'Tabuleiro {n} por {n}. Toque em um número e depois em uma célula vazia que ele alcance.',
    },
  },
};
