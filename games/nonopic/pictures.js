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
  // ---------- 8 x 8 ----------
  { id: 'castle', size: 8, art: ['e.e..e.e', 'eeeeeeee', '.eeeeee.', '.ee..ee.', '.ee..ee.', '.eeeeee.', '.eenneee', '.eenneee'] },
  { id: 'fish', size: 8, art: ['..bbbb.b', '.bbbbbbb', 'bbbbbbbb', 'bb.bbbbb', 'bbbbbbbb', 'bbbbbbbb', '.bbbbbbb', '..bbbb.b'] },
  { id: 'duck', size: 8, art: ['..yyy...', '.yyyyy..', '.yy.yoo.', '.yyyyy..', 'yyyyyyy.', 'yyyyyyyy', '.yyyyyy.', '..yyyy..'] },
  { id: 'rocket', size: 8, art: ['...rr...', '..rrrr..', '..rkkr..', '..rrrr..', '..rrrr..', '.rrrrrr.', 'rr.rr.rr', '...oo...'] },
  { id: 'mushroom', size: 8, art: ['..rrrr..', '.rrrrrr.', 'rrr.rrrr', 'rrrrrrrr', '..yyyy..', '..yyyy..', '..yyyy..', '.yyyyyy.'] },
  { id: 'cat', size: 8, art: ['kk....kk', 'kk....kk', 'kkkkkkkk', 'kk.kk.kk', 'kkkkkkkk', 'kkk..kkk', '.kkkkkk.', '..kkkk..'] },
  // ---------- 10 x 10 ----------
  { id: 'sailboat', size: 10, art: ['.....n....', '....nyy...', '....nyyy..', '....nyyyy.', '....nyyyyy', '....nyyy..', '....n.....', 'bbbbbbbbbb', '.bbbbbbbb.', '..bbbbbb..'] },
  { id: 'butterfly', size: 10, art: ['mm..kk..mm', 'mm..kk..mm', 'mmm.kk.mmm', 'mmmmkkmmmm', 'mmmmkkmmmm', '.mmmkkmmm.', '..mmkkmm..', '.mmmkkmmm.', '.mm.kk.mm.', '..m.kk.m..'] },
  { id: 'apple', size: 10, art: ['.....nl...', '....nll...', '.rrr.n.rr.', 'rrrrrrrrrr', 'rrrrrrrrrr', 'rrrrrrrrrr', 'rrrrrrrrrr', '.rrrrrrrr.', '.rrrrrrrr.', '..rr..rr..'] },
  { id: 'cactus', size: 10, art: ['....gg....', '....gg....', '.g..gg..g.', '.g..gg..g.', '.gg.gg.gg.', '..gggggg..', '....gg....', '....gg....', '.nnnnnnnn.', 'nnnnnnnnnn'] },
  // ---------- 12 x 12 ----------
  { id: 'lighthouse', size: 12, art: ['.....rr.....', '....rrrr....', '...yyyyyy...', '...yy..yy...', '....rrrr....', '....eeee....', '....rrrr....', '...eeeeee...', '...rrrrrr...', '..eeeeeeee..', '.rrrrrrrrrr.', 'bbbbbbbbbbbb'] },
  { id: 'bigtree', size: 12, art: ['.....gg.....', '...gggggg...', '..gggggggg..', '.gggggggggg.', '..gggggggg..', '.gggggggggg.', 'gggggggggggg', '.gggggggggg.', '.....nn.....', '.....nn.....', '.....nn.....', '...nnnnnn...'] },
  { id: 'turtle', size: 12, art: ['....gggg....', '..gggggggg..', '.gg.gggg.gg.', 'gggggggggggg', 'gg.gg..gg.gg', 'gggggggggggg', '.gg.gggg.gg.', '..gggggggg..', 'lll.gggg.lll', '.ll......ll.', '..ll....ll..', '..ll....ll..'] },
];
