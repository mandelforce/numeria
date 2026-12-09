import { init, move, isOver, score, actions, solvedCount } from './engine.js';
import { BullsCowsView } from './view.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <rect class="gi-frame" x="6" y="8" width="8" height="10" rx="2"/><rect class="gi-frame" x="16" y="8" width="8" height="10" rx="2"/>
  <rect class="gi-frame" x="26" y="8" width="8" height="10" rx="2"/><rect class="gi-frame" x="36" y="8" width="6" height="10" rx="2"/>
  <text class="gi-num" x="10" y="16" style="font-size:8px">7</text><text class="gi-num" x="20" y="16" style="font-size:8px">3</text>
  <text class="gi-num" x="30" y="16" style="font-size:8px">0</text><text class="gi-num" x="39" y="16" style="font-size:8px">5</text>
  <circle class="gi-fill" cx="12" cy="30" r="3.2"/><circle class="gi-fill" cx="21" cy="30" r="3.2"/>
  <circle class="gi-frame" cx="30" cy="30" r="3" style="stroke-width:1.8"/><circle class="gi-frame" cx="39" cy="30" r="3" style="stroke-width:1.8"/>
  <circle class="gi-fill" cx="12" cy="40" r="3.2"/>
  <circle class="gi-frame" cx="21" cy="40" r="3" style="stroke-width:1.8"/>
</svg>`;

export default {
  id: 'bullscows',
  name: 'Bulls and Cows',
  icon,
  kind: 'arcade',
  variants: ['4', '3', '5'],
  init,
  move,
  isOver,
  score,
  actions,
  extra: solvedCount,
  GameView: BullsCowsView,

  strings: {
    en: {
      'bullscows.name': 'Bulls and Cows',
      'bullscows.desc': 'Crack the secret code from bull and cow clues.',
      'bullscows.hint': 'Type a code of different digits and press Enter',
      'bullscows.rules':
        'A secret code of different digits is hidden, such as 7305. Guess a code of the same length, using each digit at most once.\nEach guess gets clues: a filled dot for every digit that is right and in the right place (a bull), and a hollow dot for every digit that is in the code but in the wrong place (a cow). The dots do not say which digits they belong to.\nCrack the code within the guess limit for points, faster is worth more. A miss costs a life, and you have three.',
      'bullscows.variant.4': '4 digits',
      'bullscows.variant.3': '3 digits',
      'bullscows.variant.5': '5 digits',
      'bullscows.variantDesc.4': 'The classic code',
      'bullscows.variantDesc.3': 'Short and quick',
      'bullscows.variantDesc.5': 'A long code to untangle',
      'bullscows.extra': 'Codes cracked',
      'bullscows.guess': 'Guess',
      'bullscows.enter': 'Enter',
      'bullscows.delete': 'Delete',
      'bullscows.tooShort': 'The code needs {len} digits.',
      'bullscows.repeat': 'Use each digit only once.',
      'bullscows.result': '{bulls} bulls, {cows} cows',
      'bullscows.solved': 'Cracked in {tries}! A new code.',
      'bullscows.failed': 'The code was {answer}',
      'bullscows.boardLabel': 'Your guesses so far, with clues. The code has {len} different digits.',
    },
    'pt-BR': {
      'bullscows.name': 'Touros e Vacas',
      'bullscows.desc': 'Descubra o código secreto com as dicas de touros e vacas.',
      'bullscows.hint': 'Digite um código de dígitos diferentes e toque em Enter',
      'bullscows.rules':
        'Há um código secreto de dígitos diferentes, como 7305. Tente um código do mesmo tamanho, usando cada dígito no máximo uma vez.\nCada tentativa recebe dicas: um ponto cheio para cada dígito certo no lugar certo (um touro) e um ponto vazio para cada dígito que está no código, mas no lugar errado (uma vaca). Os pontos não dizem a que dígitos pertencem.\nDescubra o código dentro do limite de tentativas para ganhar pontos, e mais rápido vale mais. Errar custa uma vida, e você tem três.',
      'bullscows.variant.4': '4 dígitos',
      'bullscows.variant.3': '3 dígitos',
      'bullscows.variant.5': '5 dígitos',
      'bullscows.variantDesc.4': 'O código clássico',
      'bullscows.variantDesc.3': 'Curto e rápido',
      'bullscows.variantDesc.5': 'Um código longo para desembaraçar',
      'bullscows.extra': 'Códigos descobertos',
      'bullscows.guess': 'Tentativa',
      'bullscows.enter': 'Enter',
      'bullscows.delete': 'Apagar',
      'bullscows.tooShort': 'O código precisa de {len} dígitos.',
      'bullscows.repeat': 'Use cada dígito só uma vez.',
      'bullscows.result': '{bulls} touros, {cows} vacas',
      'bullscows.solved': 'Descoberto em {tries}! Novo código.',
      'bullscows.failed': 'O código era {answer}',
      'bullscows.boardLabel': 'Suas tentativas até agora, com as dicas. O código tem {len} dígitos diferentes.',
    },
  },
};
