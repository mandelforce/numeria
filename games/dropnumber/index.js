import { init, move, isOver, score, actions, maxBlock } from './engine.js';
import { DropNumberView } from './view.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <rect class="gi-hl" x="17" y="5" width="14" height="14" rx="3"/>
  <text class="gi-num" x="24" y="15.5">8</text>
  <path class="gi-line" d="M24 21v5M20.5 23.5l3.5 3.5 3.5-3.5" style="stroke-width:2.2"/>
  <rect class="gi-frame" x="6" y="30" width="12" height="12" rx="3"/>
  <rect class="gi-fill" x="18" y="30" width="12" height="12" rx="3"/>
  <rect class="gi-frame" x="30" y="30" width="12" height="12" rx="3"/>
  <text class="gi-num" x="12" y="39.5">2</text>
  <text class="gi-num" x="24" y="39.5" style="fill:var(--paper)">8</text>
  <text class="gi-num" x="36" y="39.5">4</text>
</svg>`;

export default {
  id: 'dropnumber',
  name: 'Drop the Number',
  icon,
  kind: 'arcade',
  variants: ['5', '4', '6'],
  init,
  move,
  isOver,
  score,
  actions,
  extra: maxBlock,
  GameView: DropNumberView,

  strings: {
    en: {
      'dropnumber.name': 'Drop the Number',
      'dropnumber.desc': 'Drop blocks into columns and merge equal ones.',
      'dropnumber.hint': 'Tap a column to drop the next block',
      'dropnumber.rules':
        'The next block is shown above the board. Tap a column to drop it; it falls to the lowest free cell.\nBlocks with the same number that touch (up, down, left or right) merge into one bigger block. Two make double, and three or four make four times the number. Blocks above then fall into the gap, which can set off a chain that scores more at every step.\nThe game ends when every column is full.',
      'dropnumber.variant.5': '5 columns',
      'dropnumber.variant.4': '4 columns',
      'dropnumber.variant.6': '6 columns',
      'dropnumber.variantDesc.5': 'The classic board',
      'dropnumber.variantDesc.4': 'Tight and fast',
      'dropnumber.variantDesc.6': 'More room for long chains',
      'dropnumber.extra': 'Biggest block',
      'dropnumber.next': 'Next',
      'dropnumber.nextIs': 'Next block: {n}',
      'dropnumber.chain': 'Chain × {n}!',
      'dropnumber.colLabel': 'Column {c}, {state}',
      'dropnumber.full': 'full',
      'dropnumber.free': 'has room',
      'dropnumber.boardLabel': 'Board, {w} columns. Tap a column to drop the next block.',
    },
    'pt-BR': {
      'dropnumber.name': 'Solte o Número',
      'dropnumber.desc': 'Solte blocos nas colunas e junte os iguais.',
      'dropnumber.hint': 'Toque em uma coluna para soltar o próximo bloco',
      'dropnumber.rules':
        'O próximo bloco aparece acima do tabuleiro. Toque em uma coluna para soltá-lo; ele cai até a célula livre mais baixa.\nBlocos com o mesmo número que se tocam (em cima, embaixo, à esquerda ou à direita) se juntam em um bloco maior. Dois valem o dobro, e três ou quatro valem quatro vezes o número. Os blocos de cima caem no vazio, o que pode causar uma sequência que pontua mais a cada passo.\nO jogo termina quando todas as colunas estão cheias.',
      'dropnumber.variant.5': '5 colunas',
      'dropnumber.variant.4': '4 colunas',
      'dropnumber.variant.6': '6 colunas',
      'dropnumber.variantDesc.5': 'O tabuleiro clássico',
      'dropnumber.variantDesc.4': 'Apertado e rápido',
      'dropnumber.variantDesc.6': 'Mais espaço para sequências longas',
      'dropnumber.extra': 'Maior bloco',
      'dropnumber.next': 'Próximo',
      'dropnumber.nextIs': 'Próximo bloco: {n}',
      'dropnumber.chain': 'Sequência × {n}!',
      'dropnumber.colLabel': 'Coluna {c}, {state}',
      'dropnumber.full': 'cheia',
      'dropnumber.free': 'com espaço',
      'dropnumber.boardLabel': 'Tabuleiro, {w} colunas. Toque em uma coluna para soltar o próximo bloco.',
    },
  },
};
