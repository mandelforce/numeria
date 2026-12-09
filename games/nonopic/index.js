import { h } from '../../utils/dom.js';
import { t } from '../../core/i18n.js';
import { cluesFor, solveNonogram, countNonogramSolutions } from '../nonogram/solver.js';
import { PICTURES } from './pictures.js';
import { NonopicScreen } from './screen.js';
import { collect, collected, totalPictures, pictureSvg } from './gallery.js';

const SIZE = { easy: 5, medium: 8, hard: 10, expert: 12 };

const icon = `<svg viewBox="0 0 48 48" focusable="false">
  <rect class="gi-bg" x="2" y="2" width="44" height="44" rx="10"/>
  <rect x="10" y="10" width="9" height="9" rx="1.5" style="fill:#E5484D"/>
  <rect x="19" y="10" width="9" height="9" rx="1.5" style="fill:#FFD43B"/>
  <rect x="28" y="10" width="9" height="9" rx="1.5" style="fill:#3B82F6"/>
  <rect x="10" y="19" width="9" height="9" rx="1.5" style="fill:#3FB950"/>
  <rect class="gi-fill" x="19" y="19" width="9" height="9" rx="1.5"/>
  <rect x="28" y="19" width="9" height="9" rx="1.5" style="fill:#F472B6"/>
  <rect class="gi-frame" x="10" y="28" width="9" height="9" rx="1.5" stroke-dasharray="3 2"/>
  <rect class="gi-frame" x="19" y="28" width="9" height="9" rx="1.5" stroke-dasharray="3 2"/>
  <rect class="gi-frame" x="28" y="28" width="9" height="9" rx="1.5" stroke-dasharray="3 2"/>
</svg>`;

const hash = (seed) => {
  let x = seed >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  return (x ^ (x >>> 16)) >>> 0;
};

const pictureName = (id) => t(`nonopic.pic.${id}`);

export default {
  id: 'nonopic',
  name: 'Nonogram Pictures',
  icon,

  // puzzle: { level, seed, size, picture (id), mirror, solution[size*size] (1 = filled), colors[size*size] (letter or ''),
  //           clues: { rows, cols } }
  generatePuzzle(level, seed = Date.now() >>> 0) {
    const size = SIZE[level] || SIZE.easy;
    const pool = PICTURES.filter((p) => p.size === size);
    const x = hash(seed);
    const pic = pool[x % pool.length];
    const mirror = ((x >>> 12) & 1) === 1;
    const rows = pic.art.map((row) => (mirror ? [...row].reverse().join('') : row));
    const colors = rows.join('').split('').map((ch) => (ch === '.' ? '' : ch));
    const solution = colors.map((c) => (c ? 1 : 0));
    const clues = cluesFor(solution, size, size);
    if (countNonogramSolutions(clues, size, size, 2) !== 1) throw new Error(`Picture ${pic.id} is not a unique nonogram`);
    return { level, seed, size, picture: pic.id, mirror, solution, colors, clues };
  },

  solve(puzzle) {
    return solveNonogram(puzzle.clues, puzzle.size, puzzle.size);
  },

  GameScreen: NonopicScreen,

  // Called by the play shell when a puzzle is solved: adds the picture to the collection and returns what the win sheet shows.
  onWin(puzzle) {
    const pic = PICTURES.find((p) => p.id === puzzle.picture);
    if (!pic) return null;
    const isNew = collect(pic.id);
    return h('div', { class: 'pic-reveal' },
      h('div', { class: 'pic-art', html: pictureSvg(pic.art, { mirror: puzzle.mirror }) }),
      h('p', { class: 'pic-name' }, pictureName(pic.id)),
      isNew ? h('p', { class: 'v-note v-best' }, t('nonopic.new')) : null);
  },

  // The collection, shown under the levels: revealed pictures in colour, the rest as question marks.
  LevelsExtra() {
    const have = new Set(collected());
    return h('section', { class: 'pic-collection' },
      h('h2', { class: 'section-title' }, t('nonopic.collection')),
      h('p', { class: 'pic-count' }, t('nonopic.collected', { n: have.size, total: totalPictures() })),
      h('ul', { class: 'pic-grid', role: 'list' },
        PICTURES.map((p) =>
          h('li', { class: `pic-item${have.has(p.id) ? ' got' : ''}` },
            have.has(p.id)
              ? [h('div', { class: 'pic-thumb', html: pictureSvg(p.art) }), h('span', { class: 'pic-label' }, pictureName(p.id))]
              : [h('div', { class: 'pic-thumb locked', 'aria-hidden': 'true' }, '?'), h('span', { class: 'pic-label' }, t('nonopic.locked'))]))));
  },

  strings: {
    en: {
      'nonopic.name': 'Nonogram Pictures',
      'nonopic.desc': 'Solve the clues to reveal a colour picture.',
      'nonopic.collection': 'Collection',
      'nonopic.collected': '{n} of {total} pictures revealed',
      'nonopic.locked': 'Not yet',
      'nonopic.new': 'New picture for your collection',
      'nonopic.rules':
        'The numbers next to each row and above each column are the lengths of the filled blocks in that line, in order. Blocks are separated by at least one empty cell.\n' +
        'Tap a cell to fill it. Long-press, or switch to Mark, to put an ✕ in cells you know are empty. Drag to fill or mark a whole stretch at once.\n' +
        'Solve the whole grid and the picture appears in colour, and joins your collection. Every puzzle can be solved line by line, without guessing.',
      'nonopic.pic.heart': 'Heart',
      'nonopic.pic.tree': 'Tree',
      'nonopic.pic.house': 'House',
      'nonopic.pic.star': 'Star',
      'nonopic.pic.flower': 'Flower',
      'nonopic.pic.cup': 'Coffee cup',
      'nonopic.pic.castle': 'Castle',
      'nonopic.pic.fish': 'Fish',
      'nonopic.pic.duck': 'Duck',
      'nonopic.pic.rocket': 'Rocket',
      'nonopic.pic.mushroom': 'Mushroom',
      'nonopic.pic.cat': 'Cat',
      'nonopic.pic.sailboat': 'Sailboat',
      'nonopic.pic.butterfly': 'Butterfly',
      'nonopic.pic.apple': 'Apple',
      'nonopic.pic.cactus': 'Cactus',
      'nonopic.pic.lighthouse': 'Lighthouse',
      'nonopic.pic.bigtree': 'Big tree',
      'nonopic.pic.turtle': 'Turtle',
      'nonopic.pic.moon': 'Moon',
      'nonopic.pic.cherry': 'Cherries',
      'nonopic.pic.ship': 'Ship',
      'nonopic.pic.umbrella': 'Umbrella',
      'nonopic.pic.smile': 'Smiley',
      'nonopic.pic.key': 'Key',
      'nonopic.pic.balloon': 'Balloon',
      'nonopic.pic.pineapple': 'Pineapple',
      'nonopic.pic.ghost': 'Ghost',
      'nonopic.pic.snowman': 'Snowman',
      'nonopic.pic.icecream': 'Ice cream',
      'nonopic.pic.bell': 'Bell',
      'nonopic.pic.owl': 'Owl',
      'nonopic.pic.sun': 'Sun',
      'nonopic.pic.robot': 'Robot',
      'nonopic.pic.palm': 'Palm tree',
      'nonopic.pic.bus': 'Bus',
      'nonopic.pic.penguin': 'Penguin',
      'nonopic.pic.whale': 'Whale',
      'nonopic.pic.bighouse': 'Big house',
      'nonopic.pic.pine': 'Pine tree',
      'nonopic.pic.bigrocket': 'Big rocket',
    },
    'pt-BR': {
      'nonopic.name': 'Nonograma de Imagens',
      'nonopic.desc': 'Resolva as pistas para revelar uma imagem colorida.',
      'nonopic.collection': 'Coleção',
      'nonopic.collected': '{n} de {total} imagens reveladas',
      'nonopic.locked': 'Ainda não',
      'nonopic.new': 'Nova imagem na sua coleção',
      'nonopic.rules':
        'Os números ao lado de cada linha e acima de cada coluna são os tamanhos dos blocos pintados naquela linha, em ordem. Entre blocos há pelo menos uma célula vazia.\n' +
        'Toque em uma célula para pintá-la. Use o toque longo, ou o modo Marcar, para colocar ✕ nas células que você sabe que estão vazias. Arraste para pintar ou marcar um trecho inteiro.\n' +
        'Resolva a grade inteira e a imagem aparece colorida e entra na sua coleção. Todo jogo pode ser resolvido linha por linha, sem chutes.',
      'nonopic.pic.heart': 'Coração',
      'nonopic.pic.tree': 'Árvore',
      'nonopic.pic.house': 'Casa',
      'nonopic.pic.star': 'Estrela',
      'nonopic.pic.flower': 'Flor',
      'nonopic.pic.cup': 'Xícara de café',
      'nonopic.pic.castle': 'Castelo',
      'nonopic.pic.fish': 'Peixe',
      'nonopic.pic.duck': 'Pato',
      'nonopic.pic.rocket': 'Foguete',
      'nonopic.pic.mushroom': 'Cogumelo',
      'nonopic.pic.cat': 'Gato',
      'nonopic.pic.sailboat': 'Veleiro',
      'nonopic.pic.butterfly': 'Borboleta',
      'nonopic.pic.apple': 'Maçã',
      'nonopic.pic.cactus': 'Cacto',
      'nonopic.pic.lighthouse': 'Farol',
      'nonopic.pic.bigtree': 'Árvore grande',
      'nonopic.pic.turtle': 'Tartaruga',
      'nonopic.pic.moon': 'Lua',
      'nonopic.pic.cherry': 'Cerejas',
      'nonopic.pic.ship': 'Navio',
      'nonopic.pic.umbrella': 'Guarda-chuva',
      'nonopic.pic.smile': 'Carinha feliz',
      'nonopic.pic.key': 'Chave',
      'nonopic.pic.balloon': 'Balão',
      'nonopic.pic.pineapple': 'Abacaxi',
      'nonopic.pic.ghost': 'Fantasma',
      'nonopic.pic.snowman': 'Boneco de neve',
      'nonopic.pic.icecream': 'Sorvete',
      'nonopic.pic.bell': 'Sino',
      'nonopic.pic.owl': 'Coruja',
      'nonopic.pic.sun': 'Sol',
      'nonopic.pic.robot': 'Robô',
      'nonopic.pic.palm': 'Palmeira',
      'nonopic.pic.bus': 'Ônibus',
      'nonopic.pic.penguin': 'Pinguim',
      'nonopic.pic.whale': 'Baleia',
      'nonopic.pic.bighouse': 'Casa grande',
      'nonopic.pic.pine': 'Pinheiro',
      'nonopic.pic.bigrocket': 'Foguete grande',
    },
  },
};
