import { engine } from './engine.js';
import { createArithView } from '../../components/arith-view.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <rect class="gi-hl" x="6" y="6" width="36" height="17" rx="4"/>
  <text class="gi-num" x="24" y="19" style="font-size:13px">24</text>
  <rect class="gi-frame" x="6" y="27" width="8" height="8" rx="2"/><rect class="gi-frame" x="16" y="27" width="8" height="8" rx="2"/>
  <rect class="gi-frame" x="26" y="27" width="8" height="8" rx="2"/><rect class="gi-frame" x="36" y="27" width="6" height="8" rx="2"/>
  <text class="gi-num" x="10" y="34" style="font-size:7px">3</text><text class="gi-num" x="20" y="34" style="font-size:7px">3</text>
  <text class="gi-num" x="30" y="34" style="font-size:7px">8</text><text class="gi-num" x="39" y="34" style="font-size:7px">8</text>
  <path class="gi-line" d="M8 41h32" style="stroke-width:2.2"/>
</svg>`;

export default {
  id: 'game24',
  name: '24 Game',
  icon,
  kind: 'arcade',
  variants: ['9', '13'],
  ...engine,
  extra: engine.solvedCount,
  GameView: createArithView(),

  strings: {
    en: {
      'game24.name': '24 Game',
      'game24.desc': 'Make 24 from four numbers with + − × ÷.',
      'game24.hint': 'Tap a number, an operation, then another number',
      'game24.rules':
        'You get four numbers. Use every one of them exactly once, with + − × ÷, to make 24.\nTap a number, tap an operation, then tap a second number: the two are replaced by the result. Fractions along the way are fine, so 8 ÷ (3 − 8 ÷ 3) works.\nReset puts the round back for free. Skip costs a life and shows a solution. Later rounds have fewer ways to 24. The game ends when your three lives are gone.',
      'game24.variant.9': 'Numbers 1 to 9',
      'game24.variant.13': 'Cards 1 to 13',
      'game24.variantDesc.9': 'The friendly set',
      'game24.variantDesc.13': 'Like a deck of cards',
      'game24.extra': 'Rounds solved',
      'game24.boardLabel': 'Four numbers and a target of 24',
    },
    'pt-BR': {
      'game24.name': 'Jogo do 24',
      'game24.desc': 'Faça 24 com quatro números e + − × ÷.',
      'game24.hint': 'Toque em um número, uma operação e outro número',
      'game24.rules':
        'Você recebe quatro números. Use todos, exatamente uma vez, com + − × ÷, para fazer 24.\nToque em um número, em uma operação e depois em um segundo número: os dois são trocados pelo resultado. Frações no caminho são permitidas, então 8 ÷ (3 − 8 ÷ 3) vale.\nRecomeçar volta a rodada sem custo. Pular custa uma vida e mostra uma solução. As rodadas seguintes têm menos caminhos até 24. O jogo termina quando suas três vidas acabam.',
      'game24.variant.9': 'Números de 1 a 9',
      'game24.variant.13': 'Cartas de 1 a 13',
      'game24.variantDesc.9': 'O conjunto amigável',
      'game24.variantDesc.13': 'Como um baralho',
      'game24.extra': 'Rodadas resolvidas',
      'game24.boardLabel': 'Quatro números e a meta 24',
    },
  },
};
