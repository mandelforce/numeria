import { init, move, isOver, score, actions, solvedCount } from './engine.js';
import { EquationView } from './view.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <rect x="6" y="9" width="8" height="10" rx="2" style="fill:#3FB950"/><rect class="gi-hl" x="16" y="9" width="8" height="10" rx="2"/>
  <rect class="gi-frame" x="26" y="9" width="8" height="10" rx="2"/><rect x="36" y="9" width="6" height="10" rx="2" style="fill:#3FB950"/>
  <text class="gi-num" x="10" y="17" style="fill:#14203F;font-size:8px">4</text><text class="gi-num" x="20" y="17" style="font-size:8px">+</text>
  <text class="gi-num" x="30" y="17" style="font-size:8px">3</text><text class="gi-num" x="39" y="17" style="fill:#14203F;font-size:8px">=</text>
  <rect class="gi-frame" x="6" y="23" width="8" height="10" rx="2"/><rect class="gi-frame" x="16" y="23" width="8" height="10" rx="2"/>
  <rect class="gi-frame" x="26" y="23" width="8" height="10" rx="2"/><rect class="gi-frame" x="36" y="23" width="6" height="10" rx="2"/>
  <rect class="gi-frame" x="6" y="36" width="8" height="6" rx="2"/><rect class="gi-frame" x="16" y="36" width="8" height="6" rx="2"/>
</svg>`;

export default {
  id: 'equation',
  name: 'Equation Guess',
  icon,
  kind: 'arcade',
  variants: ['8', '6', '10'],
  init,
  move,
  isOver,
  score,
  actions,
  extra: solvedCount,
  GameView: EquationView,

  strings: {
    en: {
      'equation.name': 'Equation Guess',
      'equation.desc': 'Guess the hidden equation in six tries.',
      'equation.hint': 'Type an equation and press Enter',
      'equation.rules':
        'A hidden equation is waiting, like 12+34=46. Guess an equation of the same length. It must be a real one: the left side, worked out with × and ÷ first, equals the whole number on the right.\nAfter each guess every character turns green (right place), gold (in the equation, but somewhere else) or grey (not in it).\nYou have six guesses per equation. Solve it for points, faster is worth more. A miss costs a life, and you have three.',
      'equation.variant.8': '8 characters',
      'equation.variant.6': '6 characters',
      'equation.variant.10': '10 characters',
      'equation.variantDesc.8': 'The classic length',
      'equation.variantDesc.6': 'Short and friendly',
      'equation.variantDesc.10': 'Long, with bigger numbers',
      'equation.extra': 'Equations solved',
      'equation.enter': 'Enter',
      'equation.delete': 'Delete',
      'equation.tooShort': 'The equation needs {len} characters.',
      'equation.notEquation': 'That is not a true equation.',
      'equation.solved': 'Solved in {tries}! A new equation.',
      'equation.failed': 'The answer was {answer}',
      'equation.mark.g': 'right place',
      'equation.mark.y': 'in the equation, elsewhere',
      'equation.mark.x': 'not in the equation',
      'equation.boardLabel': 'Six guesses of {len} characters each',
    },
    'pt-BR': {
      'equation.name': 'Adivinhe a Equação',
      'equation.desc': 'Descubra a equação escondida em seis tentativas.',
      'equation.hint': 'Digite uma equação e toque em Enter',
      'equation.rules':
        'Há uma equação escondida, como 12+34=46. Tente uma equação do mesmo tamanho. Ela precisa ser verdadeira: o lado esquerdo, calculando × e ÷ primeiro, é igual ao número inteiro da direita.\nA cada tentativa, cada caractere fica verde (no lugar certo), dourado (está na equação, mas em outro lugar) ou cinza (não está nela).\nVocê tem seis tentativas por equação. Resolva para ganhar pontos, e mais rápido vale mais. Errar custa uma vida, e você tem três.',
      'equation.variant.8': '8 caracteres',
      'equation.variant.6': '6 caracteres',
      'equation.variant.10': '10 caracteres',
      'equation.variantDesc.8': 'O tamanho clássico',
      'equation.variantDesc.6': 'Curto e amigável',
      'equation.variantDesc.10': 'Longo, com números maiores',
      'equation.extra': 'Equações resolvidas',
      'equation.enter': 'Enter',
      'equation.delete': 'Apagar',
      'equation.tooShort': 'A equação precisa de {len} caracteres.',
      'equation.notEquation': 'Essa não é uma equação verdadeira.',
      'equation.solved': 'Resolvida em {tries}! Nova equação.',
      'equation.failed': 'A resposta era {answer}',
      'equation.mark.g': 'no lugar certo',
      'equation.mark.y': 'na equação, em outro lugar',
      'equation.mark.x': 'não está na equação',
      'equation.boardLabel': 'Seis tentativas de {len} caracteres cada',
    },
  },
};
