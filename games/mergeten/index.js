import { init, move, isOver, score, maxValue, actions } from './engine.js';
import { MergeTenView } from './view.js';


const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <rect class="gi-hl" x="6" y="9" width="16" height="16" rx="3"/>
  <rect class="gi-frame" x="26" y="9" width="16" height="16" rx="3"/>
  <rect class="gi-fill" x="16" y="28" width="16" height="14" rx="3"/>
  <text class="gi-num" x="14" y="21">4</text>
  <text class="gi-num" x="34" y="21">4</text>
  <text class="gi-num" x="24" y="39" style="fill:var(--paper)">5</text>
</svg>`;

export default {
  id: 'mergeten',
  name: 'Merge Ten',
  icon,
  kind: 'arcade',
  variants: ['5', '6', '4', 'timed'],
  timeLimit: (variant) => (variant === 'timed' ? 5 * 60 : 0),
  init,
  move,
  isOver,
  score,
  actions,
  extra: maxValue,
  GameView: MergeTenView,

  strings: {
    en: {
      'mergeten.name': 'Merge Ten',
      'mergeten.desc': 'Tap matching numbers to merge them up to 10.',
      'mergeten.hint': 'Tap a number that touches an equal one',
      'mergeten.rules':
        'Tap a number that touches the same number (up, down, left or right). The whole touching group merges into the tapped cell as the next number up, and the other cells fill with new small numbers.\nMake a 10, then keep going for a higher score. New numbers always leave a move, so the game never ends: stop when you like, your best score is kept.\nBigger groups score more. In the timed game you have 5 minutes.',
      'mergeten.variant.5': '5 × 5',
      'mergeten.variant.6': '6 × 6',
      'mergeten.variant.4': '4 × 4',
      'mergeten.variantDesc.5': 'The classic board',
      'mergeten.variantDesc.6': 'More room to plan',
      'mergeten.variantDesc.4': 'Small and tense',
      'mergeten.variant.timed': '5 minutes',
      'mergeten.variantDesc.timed': '5 × 5 against the clock',
      'mergeten.extra': 'Highest number',
      'mergeten.reached': 'You made a 10! Keep going for a higher score.',
      'mergeten.boardLabel': 'Board {n} by {n}. Tap a number that touches an equal number.',
    },
    'pt-BR': {
      'mergeten.name': 'Junte Dez',
      'mergeten.desc': 'Toque em números iguais para juntá-los até 10.',
      'mergeten.hint': 'Toque em um número que encosta em um igual',
      'mergeten.rules':
        'Toque em um número que encosta no mesmo número (em cima, embaixo, à esquerda ou à direita). O grupo inteiro se junta na célula tocada como o próximo número, e as outras células se enchem de números pequenos novos.\nFaça um 10 e continue para uma pontuação maior. Os números novos sempre deixam uma jogada, então o jogo não termina: pare quando quiser, seu recorde fica guardado.\nGrupos maiores valem mais pontos. No jogo com tempo você tem 5 minutos.',
      'mergeten.variant.5': '5 × 5',
      'mergeten.variant.6': '6 × 6',
      'mergeten.variant.4': '4 × 4',
      'mergeten.variantDesc.5': 'O tabuleiro clássico',
      'mergeten.variantDesc.6': 'Mais espaço para planejar',
      'mergeten.variantDesc.4': 'Pequeno e tenso',
      'mergeten.variant.timed': '5 minutos',
      'mergeten.variantDesc.timed': '5 × 5 contra o relógio',
      'mergeten.extra': 'Maior número',
      'mergeten.reached': 'Você fez um 10! Continue para uma pontuação maior.',
      'mergeten.boardLabel': 'Tabuleiro {n} por {n}. Toque em um número que encosta em um igual.',
    },
  },
};
