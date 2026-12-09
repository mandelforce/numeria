import { init, move, isOver, score, actions, stagesCleared } from './engine.js';
import { NumberMatchView } from './view.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <rect class="gi-hl" x="6" y="9" width="16" height="16" rx="3"/>
  <rect class="gi-hl" x="26" y="9" width="16" height="16" rx="3"/>
  <rect class="gi-frame" x="6" y="28" width="16" height="13" rx="3"/>
  <rect class="gi-frame" x="26" y="28" width="16" height="13" rx="3"/>
  <text class="gi-num" x="14" y="21">3</text>
  <text class="gi-num" x="34" y="21">7</text>
  <text class="gi-num" x="14" y="38">5</text>
  <text class="gi-num" x="34" y="38">5</text>
  <path class="gi-line" d="M23 17h2" style="stroke-width:2.4"/>
</svg>`;

export default {
  id: 'numbermatch',
  name: 'Number Match',
  icon,
  kind: 'arcade',
  variants: ['7', '9'],
  init,
  move,
  isOver,
  score,
  actions,
  extra: stagesCleared,
  GameView: NumberMatchView,

  strings: {
    en: {
      'numbermatch.name': 'Number Match',
      'numbermatch.desc': 'Take away pairs that match or add up to 10.',
      'numbermatch.hint': 'Tap two numbers that match or add up to 10',
      'numbermatch.rules':
        'Tap two numbers that are equal or add up to 10. They must have nothing left between them: along a row (the end of a row continues on the next one) or down a column.\nA row that empties disappears. Tap Add numbers to copy the numbers still on the board to the end; you only get a few of these each stage.\nClear the whole board to finish the stage and start a bigger one. The game ends when no pair is left and no adds remain.',
      'numbermatch.variant.7': '7 wide',
      'numbermatch.variant.9': '9 wide',
      'numbermatch.variantDesc.7': 'Roomy tiles, easy to tap',
      'numbermatch.variantDesc.9': 'The classic board',
      'numbermatch.extra': 'Stages cleared',
      'numbermatch.add': 'Add numbers',
      'numbermatch.addsLeft': '{n} adds left',
      'numbermatch.noPair': 'No pair is left. Add numbers to continue.',
      'numbermatch.stageCleared': 'Stage cleared! Stage {n} begins.',
      'numbermatch.boardLabel': 'Board, {w} numbers wide. Tap two numbers that match or add up to 10.',
    },
    'pt-BR': {
      'numbermatch.name': 'Pares de Números',
      'numbermatch.desc': 'Remova pares iguais ou que somam 10.',
      'numbermatch.hint': 'Toque em dois números iguais ou que somam 10',
      'numbermatch.rules':
        'Toque em dois números iguais ou que somam 10. Não pode haver nada entre eles: ao longo de uma linha (o fim de uma linha continua na seguinte) ou em uma coluna.\nUma linha que esvazia some. Toque em Adicionar números para copiar os números que restam para o fim; você só tem algumas vezes por fase.\nLimpe o tabuleiro inteiro para terminar a fase e começar uma maior. O jogo termina quando não há mais pares nem adições.',
      'numbermatch.variant.7': '7 de largura',
      'numbermatch.variant.9': '9 de largura',
      'numbermatch.variantDesc.7': 'Peças grandes, fáceis de tocar',
      'numbermatch.variantDesc.9': 'O tabuleiro clássico',
      'numbermatch.extra': 'Fases concluídas',
      'numbermatch.add': 'Adicionar números',
      'numbermatch.addsLeft': '{n} adições restantes',
      'numbermatch.noPair': 'Não há mais pares. Adicione números para continuar.',
      'numbermatch.stageCleared': 'Fase concluída! Começa a fase {n}.',
      'numbermatch.boardLabel': 'Tabuleiro, {w} números de largura. Toque em dois números iguais ou que somam 10.',
    },
  },
};
