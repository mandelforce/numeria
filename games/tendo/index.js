import { init, move, isOver, score, actions, clearedCount } from './engine.js';
import { TendoView } from './view.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <rect class="gi-frame" x="6" y="8" width="16" height="16" rx="4"/>
  <rect class="gi-frame" x="26" y="8" width="16" height="16" rx="4"/>
  <circle class="gi-fill" cx="11" cy="13" r="1.8"/><circle class="gi-fill" cx="17" cy="19" r="1.8"/><circle class="gi-fill" cx="14" cy="16" r="1.8"/>
  <circle class="gi-fill" cx="31" cy="13" r="1.8"/><circle class="gi-fill" cx="37" cy="13" r="1.8"/><circle class="gi-fill" cx="31" cy="19" r="1.8"/><circle class="gi-fill" cx="37" cy="19" r="1.8"/>
  <rect class="gi-hl" x="14" y="28" width="20" height="14" rx="4"/>
  <text class="gi-num" x="24" y="38.5">10</text>
</svg>`;

export default {
  id: 'tendo',
  name: 'Tendo',
  icon,
  kind: 'arcade',
  variants: ['6', '5', '4'],
  init,
  move,
  isOver,
  score,
  actions,
  extra: clearedCount,
  GameView: TendoView,

  strings: {
    en: {
      'tendo.name': 'Tendo',
      'tendo.desc': 'Place dice so touching dice add up to 10.',
      'tendo.hint': 'Pick a die, then tap an empty cell',
      'tendo.rules':
        'Pick a die from the tray, then tap an empty cell to put it there.\nDice that touch in a row or column with the die you place, and add up to exactly 10, are cleared.\nWhen the tray is empty, three new dice arrive and a few extra dice drop onto the board, more as the game goes on. The game ends when the board is full. Emptying the whole board gives a bonus.',
      'tendo.variant.6': '6 × 6',
      'tendo.variant.5': '5 × 5',
      'tendo.variant.4': '4 × 4',
      'tendo.variantDesc.6': 'Roomy, good to learn on',
      'tendo.variantDesc.5': 'A fair challenge',
      'tendo.variantDesc.4': 'Tight and tricky',
      'tendo.extra': 'Dice cleared',
      'tendo.boardLabel': 'Board {n} by {n}. Pick a die from the tray, then tap an empty cell.',
      'tendo.trayLabel': 'Dice to place',
      'tendo.dieLabel': 'Die showing {n}',
      'tendo.dieUsed': 'Used',
    },
    'pt-BR': {
      'tendo.name': 'Tendo',
      'tendo.desc': 'Coloque dados para os que se tocam somarem 10.',
      'tendo.hint': 'Escolha um dado e toque em uma célula vazia',
      'tendo.rules':
        'Escolha um dado na bandeja e toque em uma célula vazia para colocá-lo.\nDados que se tocam em uma linha ou coluna com o dado que você colocou e somam exatamente 10 são removidos.\nQuando a bandeja esvazia, chegam três dados novos e alguns dados extras caem no tabuleiro, mais com o passar do jogo. O jogo termina quando o tabuleiro está cheio. Esvaziar o tabuleiro inteiro dá um bônus.',
      'tendo.variant.6': '6 × 6',
      'tendo.variant.5': '5 × 5',
      'tendo.variant.4': '4 × 4',
      'tendo.variantDesc.6': 'Espaçoso, bom para aprender',
      'tendo.variantDesc.5': 'Um desafio justo',
      'tendo.variantDesc.4': 'Apertado e difícil',
      'tendo.extra': 'Dados removidos',
      'tendo.boardLabel': 'Tabuleiro {n} por {n}. Escolha um dado na bandeja e toque em uma célula vazia.',
      'tendo.trayLabel': 'Dados para colocar',
      'tendo.dieLabel': 'Dado mostrando {n}',
      'tendo.dieUsed': 'Usado',
    },
  },
};
