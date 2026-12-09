// The picture library for Nonogram Pictures. Each picture is a square pixel drawing: '.' is empty, a letter is a
// filled cell and names its colour (see PALETTE). Solving the nonogram reveals the colours.
// Every picture must give a nonogram with exactly one solution: tests/nonopic.test.js checks all of them.

export const PALETTE = {
  r: '#E5484D', // red
  o: '#F5832A', // orange
  y: '#FFD43B', // yellow
  g: '#3FB950', // green
  l: '#A3D95B', // lime
  b: '#3B82F6', // blue
  c: '#38BDF8', // cyan
  p: '#8B5CF6', // purple
  m: '#F472B6', // pink
  n: '#A16207', // brown
  k: '#1B2A4E', // navy
  e: '#9AA5BD', // grey
};

export const PICTURES = [
  // ---------- 5 x 5 ----------
  { id: 'heart', size: 5, art: ['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'] },
  { id: 'tree', size: 5, art: ['..g..', '.ggg.', 'ggggg', '..n..', '..n..'] },
  { id: 'house', size: 5, art: ['..r..', '.rrr.', 'yyyyy', 'yynyy', 'yynyy'] },
  { id: 'star', size: 5, art: ['..y..', 'yyyyy', '.yyy.', '.y.y.', 'y...y'] },
  { id: 'flower', size: 5, art: ['.m.m.', '..y..', 'm.m.m', '..g..', '.ggg.'] },
  { id: 'cup', size: 5, art: ['nnnn.', 'nnnnn', 'nnnnn', '.nnn.', 'nnnnn'] },
  { id: 'moon', size: 5, art: ['.yyyy', 'yy...', 'yy...', 'yy...', '.yyyy'] },
  { id: 'cherry', size: 5, art: ['..g..', '.g.g.', 'g...g', 'rr.rr', 'rr.rr'] },
  { id: 'ship', size: 5, art: ['..n..', '.nnn.', 'nnnnn', 'bbbbb', '.bbb.'] },
  { id: 'umbrella', size: 5, art: ['.mmm.', 'mmmmm', '..n..', '..n..', '.nn..'] },
  { id: 'smile', size: 5, art: ['yyyyy', 'y.y.y', 'yyyyy', 'y...y', '.yyy.'] },
  { id: 'key', size: 5, art: ['yyy..', 'y.y..', 'yyyyy', '..y.y', '..y.y'] },
  // ---------- 8 x 8 ----------
  { id: 'castle', size: 8, art: ['e.e..e.e', 'eeeeeeee', '.eeeeee.', '.ee..ee.', '.ee..ee.', '.eeeeee.', '.eenneee', '.eenneee'] },
  { id: 'fish', size: 8, art: ['..bbbb.b', '.bbbbbbb', 'bbbbbbbb', 'bb.bbbbb', 'bbbbbbbb', 'bbbbbbbb', '.bbbbbbb', '..bbbb.b'] },
  { id: 'duck', size: 8, art: ['..yyy...', '.yyyyy..', '.yy.yoo.', '.yyyyy..', 'yyyyyyy.', 'yyyyyyyy', '.yyyyyy.', '..yyyy..'] },
  { id: 'rocket', size: 8, art: ['...rr...', '..rrrr..', '..rkkr..', '..rrrr..', '..rrrr..', '.rrrrrr.', 'rr.rr.rr', '...oo...'] },
  { id: 'mushroom', size: 8, art: ['..rrrr..', '.rrrrrr.', 'rrr.rrrr', 'rrrrrrrr', '..yyyy..', '..yyyy..', '..yyyy..', '.yyyyyy.'] },
  { id: 'cat', size: 8, art: ['kk....kk', 'kk....kk', 'kkkkkkkk', 'kk.kk.kk', 'kkkkkkkk', 'kkk..kkk', '.kkkkkk.', '..kkkk..'] },
  { id: 'balloon', size: 8, art: ['..rrrr..', '.rrrrrr.', 'rrrrrrrr', 'rrrrrrrr', '.rrrrrr.', '..rrrr..', '...rr...', '...k....'] },
  { id: 'pineapple', size: 8, art: ['..g.g.g.', '...ggg..', '..oooo..', '.oooooo.', 'oooooooo', 'oooooooo', '.oooooo.', '..oooo..'] },
  { id: 'ghost', size: 8, art: ['..eeee..', '.eeeeee.', 'eeeeeeee', 'ee.ee.ee', 'eeeeeeee', 'eeeeeeee', 'eeeeeeee', 'e.ee.ee.'] },
  { id: 'snowman', size: 8, art: ['..eeee..', '.eeeeee.', '..eeee..', '.eeeeee.', 'eeeeeeee', 'eeeeeeee', 'eeeeeeee', '.eeeeee.'] },
  { id: 'icecream', size: 8, art: ['..mmmm..', '.mmmmmm.', 'mmmmmmmm', '.yyyyyy.', '..yyyy..', '...yy...', '...yy...', '....y...'] },
  { id: 'bell', size: 8, art: ['...yy...', '..yyyy..', '.yyyyyy.', '.yyyyyy.', '.yyyyyy.', 'yyyyyyyy', 'yyyyyyyy', '...oo...'] },
  // ---------- 10 x 10 ----------
  { id: 'sailboat', size: 10, art: ['.....n....', '....nyy...', '....nyyy..', '....nyyyy.', '....nyyyyy', '....nyyy..', '....n.....', 'bbbbbbbbbb', '.bbbbbbbb.', '..bbbbbb..'] },
  { id: 'butterfly', size: 10, art: ['mm..kk..mm', 'mm..kk..mm', 'mmm.kk.mmm', 'mmmmkkmmmm', 'mmmmkkmmmm', '.mmmkkmmm.', '..mmkkmm..', '.mmmkkmmm.', '.mm.kk.mm.', '..m.kk.m..'] },
  { id: 'apple', size: 10, art: ['.....nl...', '....nll...', '.rrr.n.rr.', 'rrrrrrrrrr', 'rrrrrrrrrr', 'rrrrrrrrrr', 'rrrrrrrrrr', '.rrrrrrrr.', '.rrrrrrrr.', '..rr..rr..'] },
  { id: 'cactus', size: 10, art: ['....gg....', '....gg....', '.g..gg..g.', '.g..gg..g.', '.gg.gg.gg.', '..gggggg..', '....gg....', '....gg....', '.nnnnnnnn.', 'nnnnnnnnnn'] },
  { id: 'owl', size: 10, art: ['nn......nn', 'nnn....nnn', 'nnnnnnnnnn', 'nn.nnnn.nn', 'nnnnoonnnn', 'nnnnnnnnnn', '.nnnnnnnn.', '.nnnnnnnn.', '..nnnnnn..', '..oo..oo..'] },
  { id: 'sun', size: 10, art: ['....oo....', '.oo.oo.oo.', '..oyyyyo..', '..yyyyyy..', 'ooyyyyyyoo', 'ooyyyyyyoo', '..yyyyyy..', '..oyyyyo..', '.o..oo..o.', '....oo....'] },
  { id: 'robot', size: 10, art: ['....kk....', '....kk....', '.eeeeeeee.', '.ee.ee.ee.', '.eeeeeeee.', 'eeeeeeeeee', 'e.eeeeee.e', 'e.eeeeee.e', '..ee..ee..', '.eee..eee.'] },
  { id: 'palm', size: 10, art: ['.gg....gg.', 'gggg..gggg', '.gggggggg.', '...gggg...', '....nn....', '...nn.....', '....nn....', '....nn....', 'yyyyyyyyyy', '.yyyyyyyy.'] },
  { id: 'bus', size: 10, art: ['yyyyyyyyyy', 'y.yy.yy.yy', 'y.yy.yy.yy', 'yyyyyyyyyy', 'yyyyyyyyyy', 'yyyyyyyyyy', 'yyyyyyyyyy', 'yyyyyyyyyy', '.kk....kk.', '.kk....kk.'] },
  // ---------- 12 x 12 ----------
  { id: 'lighthouse', size: 12, art: ['.....rr.....', '....rrrr....', '...yyyyyy...', '...yy..yy...', '....rrrr....', '....eeee....', '....rrrr....', '...eeeeee...', '...rrrrrr...', '..eeeeeeee..', '.rrrrrrrrrr.', 'bbbbbbbbbbbb'] },
  { id: 'bigtree', size: 12, art: ['.....gg.....', '...gggggg...', '..gggggggg..', '.gggggggggg.', '..gggggggg..', '.gggggggggg.', 'gggggggggggg', '.gggggggggg.', '.....nn.....', '.....nn.....', '.....nn.....', '...nnnnnn...'] },
  { id: 'turtle', size: 12, art: ['....gggg....', '..gggggggg..', '.gg.gggg.gg.', 'gggggggggggg', 'gg.gg..gg.gg', 'gggggggggggg', '.gg.gggg.gg.', '..gggggggg..', 'lll.gggg.lll', '.ll......ll.', '..ll....ll..', '..ll....ll..'] },
  { id: 'penguin', size: 12, art: ['....kkkk....', '...kkkkkk...', '...k.kk.k...', '...kkookk...', '..kkeeeekk..', '.kkeeeeeekk.', 'kkeeeeeeeekk', 'kkeeeeeeeekk', '..kkeeeekk..', '..kkkkkkkk..', '..oo....oo..', '.ooo....ooo.'] },
  { id: 'whale', size: 12, art: ['.....c.c....', '......c.....', '..bbbbbbbb..', '.bbbbbbbbbb.', 'bbbbbbbbbbbb', 'bbb.bbbbbbbb', 'bbbbbbbbbbbb', '.bbbbbbbbbbb', '..bbbbbb..bb', '...bbbbb...b', '....bbb.....', '.....bb.....'] },
  { id: 'bighouse', size: 12, art: ['.....rr.....', '....rrrr....', '...rrrrrr...', '..rrrrrrrr..', '.rrrrrrrrrr.', 'rrrrrrrrrrrr', '.y..yyyy..y.', '.y..yyyy..y.', '.yyyyyyyyyy.', '.yyyynnyyyy.', '.yyyynnyyyy.', '.yyyynnyyyy.'] },
  { id: 'pine', size: 12, art: ['.....yy.....', '.....gg.....', '....gggg....', '...gggggg...', '....gggg....', '...gggggg...', '..gggggggg..', '...gggggg...', '..gggggggg..', 'gggggggggggg', '.....nn.....', '....nnnn....'] },
  { id: 'bigrocket', size: 12, art: ['.....rr.....', '....rrrr....', '....rrrr....', '...rrkkrr...', '...rrkkrr...', '...rrrrrr...', '...rrrrrr...', '..rrrrrrrr..', '.rrrrrrrrrr.', 'rr..rrrr..rr', '.....oo.....', '.....o......'] },
];
