import { engine } from './engine.js';
import { createArithView } from '../../components/arith-view.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <rect class="gi-hl" x="6" y="6" width="36" height="17" rx="4"/>
  <text class="gi-num" x="24" y="19" style="font-size:12px">952</text>
  <rect class="gi-frame" x="6" y="27" width="10" height="8" rx="2"/><rect class="gi-frame" x="19" y="27" width="10" height="8" rx="2"/><rect class="gi-frame" x="32" y="27" width="10" height="8" rx="2"/>
  <text class="gi-num" x="11" y="34" style="font-size:6.5px">100</text><text class="gi-num" x="24" y="34" style="font-size:6.5px">75</text><text class="gi-num" x="37" y="34" style="font-size:6.5px">6</text>
  <circle class="gi-fill" cx="14" cy="41" r="1.6"/><circle class="gi-fill" cx="24" cy="41" r="1.6"/><circle class="gi-fill" cx="34" cy="41" r="1.6"/>
</svg>`;

export default {
  id: 'countdown',
  name: 'Countdown',
  icon,
  kind: 'arcade',
  variants: ['6', '5'],
  ...engine,
  extra: engine.solvedCount,
  GameView: createArithView(),

  strings: {
    en: {
      'countdown.name': 'Countdown',
      'countdown.desc': 'Reach a three digit target from a set of numbers.',
      'countdown.hint': 'Tap a number, an operation, then another number',
      'countdown.rules':
        'You get a handful of numbers, some big and some small, and a three digit target. Use + − × ÷ on them, each number at most once, to make the target exactly. You do not have to use every number.\nTap a number, tap an operation, then tap a second number: the two are replaced by the result. Every step must stay a positive whole number.\nReset puts the round back for free. Skip costs a life and shows a solution. Every target can be reached. The game ends when your three lives are gone.',
      'countdown.variant.6': 'Six numbers',
      'countdown.variant.5': 'Five numbers',
      'countdown.variantDesc.6': 'The classic set',
      'countdown.variantDesc.5': 'Quicker rounds',
      'countdown.extra': 'Rounds solved',
      'countdown.boardLabel': 'A set of numbers and a three digit target',
    },
    'pt-BR': {
      'countdown.name': 'Contagem de Números',
      'countdown.desc': 'Chegue a uma meta de três dígitos com um conjunto de números.',
      'countdown.hint': 'Toque em um número, uma operação e outro número',
      'countdown.rules':
        'Você recebe alguns números, grandes e pequenos, e uma meta de três dígitos. Use + − × ÷ neles, cada número no máximo uma vez, para chegar exatamente à meta. Não é preciso usar todos os números.\nToque em um número, em uma operação e depois em um segundo número: os dois são trocados pelo resultado. Cada passo deve continuar sendo um número inteiro positivo.\nRecomeçar volta a rodada sem custo. Pular custa uma vida e mostra uma solução. Toda meta pode ser alcançada. O jogo termina quando suas três vidas acabam.',
      'countdown.variant.6': 'Seis números',
      'countdown.variant.5': 'Cinco números',
      'countdown.variantDesc.6': 'O conjunto clássico',
      'countdown.variantDesc.5': 'Rodadas mais rápidas',
      'countdown.extra': 'Rodadas resolvidas',
      'countdown.boardLabel': 'Um conjunto de números e uma meta de três dígitos',
    },
  },
};
