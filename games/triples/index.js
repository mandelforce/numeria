import { init, move, isOver, score, maxTile } from './engine.js';
import { TriplesView } from './view.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <rect x="6" y="16" width="11" height="16" rx="3" style="fill:#7FA8F0"/>
  <rect x="18.5" y="16" width="11" height="16" rx="3" style="fill:#F08A8F"/>
  <rect class="gi-hl" x="31" y="16" width="11" height="16" rx="3"/>
  <text class="gi-num" x="11.5" y="28" style="fill:#14203F">1</text>
  <text class="gi-num" x="24" y="28" style="fill:#14203F">2</text>
  <text class="gi-num" x="36.5" y="28">3</text>
</svg>`;

export default {
  id: 'triples',
  name: 'Triples',
  icon,
  kind: 'arcade',
  variants: ['4', '5'],
  init,
  move,
  isOver,
  score,
  extra: maxTile,
  GameView: TriplesView,

  strings: {
    en: {
      'triples.name': 'Triples',
      'triples.desc': 'Slide tiles one step. 1 and 2 make 3, then double.',
      'triples.hint': 'Swipe to move every tile one step',
      'triples.rules':
        'Swipe to move every tile one step. A 1 and a 2 that meet make a 3. Two equal tiles of 3 or more make their double: 3 and 3 make 6.\nAfter each move a new tile slides in from the opposite edge. The tile coming next is shown above the board.\nTiles of 3 and up are worth more the bigger they get. The game ends when nothing can move.',
      'triples.variant.4': '4 × 4',
      'triples.variant.5': '5 × 5',
      'triples.variantDesc.4': 'The classic board',
      'triples.variantDesc.5': 'More room to plan',
      'triples.extra': 'Best tile',
      'triples.next': 'Next',
      'triples.nextIs': 'Next tile: {n}',
      'triples.boardLabel': 'Board {n} by {n}. Swipe or use the arrow keys to move every tile one step.',
    },
    'pt-BR': {
      'triples.name': 'Triplas',
      'triples.desc': 'Deslize as peças um passo. 1 e 2 viram 3, depois dobram.',
      'triples.hint': 'Deslize para mover cada peça um passo',
      'triples.rules':
        'Deslize para mover cada peça um passo. Um 1 e um 2 que se encontram viram um 3. Duas peças iguais de 3 ou mais viram o dobro: 3 e 3 viram 6.\nDepois de cada movimento, uma peça nova entra pela borda oposta. A próxima peça aparece acima do tabuleiro.\nPeças de 3 para cima valem mais quanto maiores. O jogo termina quando nada mais se move.',
      'triples.variant.4': '4 × 4',
      'triples.variant.5': '5 × 5',
      'triples.variantDesc.4': 'O tabuleiro clássico',
      'triples.variantDesc.5': 'Mais espaço para planejar',
      'triples.extra': 'Maior peça',
      'triples.next': 'Próxima',
      'triples.nextIs': 'Próxima peça: {n}',
      'triples.boardLabel': 'Tabuleiro {n} por {n}. Deslize ou use as setas para mover cada peça um passo.',
    },
  },
};
