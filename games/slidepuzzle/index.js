import { init, move, isOver, score, actions } from './engine.js';
import { SlidePuzzleView } from './view.js';

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <rect class="gi-hl" x="7" y="7" width="12" height="12" rx="2.5"/>
  <rect class="gi-frame" x="21" y="7" width="12" height="12" rx="2.5"/>
  <rect class="gi-frame" x="35" y="7" width="7" height="12" rx="2.5"/>
  <rect class="gi-frame" x="7" y="21" width="12" height="12" rx="2.5"/>
  <rect class="gi-fill" x="21" y="21" width="12" height="12" rx="2.5"/>
  <rect class="gi-frame" x="7" y="35" width="12" height="7" rx="2.5"/>
  <text class="gi-num" x="13" y="16.5">1</text><text class="gi-num" x="27" y="16.5">2</text>
  <text class="gi-num" x="13" y="30.5">4</text>
  <text class="gi-num" x="27" y="30.5" style="fill:var(--paper)">5</text>
</svg>`;

export default {
  id: 'slidepuzzle',
  name: 'Slide Puzzle',
  icon,
  kind: 'arcade',
  variants: ['4', '3', '5'],
  init,
  move,
  isOver,
  score,
  actions,
  extra: (state) => state.moves,
  extraLow: true, // fewer moves is better
  overKey: 'slidepuzzle.solved',
  GameView: SlidePuzzleView,

  strings: {
    en: {
      'slidepuzzle.name': 'Slide Puzzle',
      'slidepuzzle.desc': 'Slide the tiles into order, gap last.',
      'slidepuzzle.hint': 'Tap a tile next to the gap to slide it',
      'slidepuzzle.rules':
        'Put the numbers in order, 1 first, with the gap in the last square. Tap a tile in the same row or column as the gap to slide it into the gap; tiles in between slide too.\nTiles that are on their home square are outlined. Your score shows how close you got to the fewest possible moves: 1000 means you used the minimum.\nEvery puzzle is a scramble of the finished board, so it can always be solved.',
      'slidepuzzle.variant.4': '4 × 4 (the 15-puzzle)',
      'slidepuzzle.variant.3': '3 × 3',
      'slidepuzzle.variant.5': '5 × 5',
      'slidepuzzle.variantDesc.4': 'The classic',
      'slidepuzzle.variantDesc.3': 'Quick and gentle',
      'slidepuzzle.variantDesc.5': 'A long one',
      'slidepuzzle.solved': 'Solved',
      'slidepuzzle.extra': 'Moves used',
      'slidepuzzle.moves': 'Moves',
      'slidepuzzle.atLeast': 'At least',
      'slidepuzzle.boardLabel': 'Sliding puzzle, {n} by {n}. Tap a tile next to the gap to slide it.',
    },
    'pt-BR': {
      'slidepuzzle.name': 'Quebra-Cabeça Deslizante',
      'slidepuzzle.desc': 'Deslize as peças em ordem, com o vazio por último.',
      'slidepuzzle.hint': 'Toque em uma peça ao lado do vazio para deslizá-la',
      'slidepuzzle.rules':
        'Coloque os números em ordem, o 1 primeiro, com o vazio na última casa. Toque em uma peça na mesma linha ou coluna do vazio para deslizá-la; as peças do meio deslizam juntas.\nPeças na casa certa ficam contornadas. A pontuação mostra o quão perto você chegou do menor número possível de movimentos: 1000 significa que usou o mínimo.\nCada quebra-cabeça é uma mistura do tabuleiro pronto, então sempre dá para resolver.',
      'slidepuzzle.variant.4': '4 × 4 (o jogo dos 15)',
      'slidepuzzle.variant.3': '3 × 3',
      'slidepuzzle.variant.5': '5 × 5',
      'slidepuzzle.variantDesc.4': 'O clássico',
      'slidepuzzle.variantDesc.3': 'Rápido e tranquilo',
      'slidepuzzle.variantDesc.5': 'Um bem longo',
      'slidepuzzle.solved': 'Resolvido',
      'slidepuzzle.extra': 'Movimentos usados',
      'slidepuzzle.moves': 'Movimentos',
      'slidepuzzle.atLeast': 'No mínimo',
      'slidepuzzle.boardLabel': 'Quebra-cabeça deslizante, {n} por {n}. Toque em uma peça ao lado do vazio para deslizá-la.',
    },
  },
};
