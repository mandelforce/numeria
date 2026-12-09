// The only place games are listed. To add a game, import its module and register it.
// Order here is the order on the home screen.
import { registerGame } from '../core/registry.js';
import sudoku from './sudoku/index.js';
import kakuro from './kakuro/index.js';
import nonogram from './nonogram/index.js';
import killer from './killer/index.js';
import skyscrapers from './skyscrapers/index.js';
import binairo from './binairo/index.js';
import futoshiki from './futoshiki/index.js';
import kenken from './kenken/index.js';
import hitori from './hitori/index.js';
import lightup from './lightup/index.js';
import tents from './tents/index.js';
import nurikabe from './nurikabe/index.js';
import slitherlink from './slitherlink/index.js';
import minesweeper from './minesweeper/index.js';
import suguru from './suguru/index.js';
import hashi from './hashi/index.js';
import fillomino from './fillomino/index.js';
import crosssums from './crosssums/index.js';
import findnum from './findnum/index.js';
import hidato from './hidato/index.js';
import merge from './merge/index.js';
import tens from './tens/index.js';

registerGame(sudoku);
registerGame(kakuro);
registerGame(nonogram);
registerGame(killer);
registerGame(skyscrapers);
registerGame(binairo);
registerGame(futoshiki);
registerGame(kenken);
registerGame(hitori);
registerGame(lightup);
registerGame(tents);
registerGame(nurikabe);
registerGame(slitherlink);
registerGame(minesweeper);
registerGame(suguru);
registerGame(hashi);
registerGame(fillomino);
registerGame(crosssums);
registerGame(findnum);
registerGame(hidato);
// Arcade games: endless and score-based.
registerGame(merge);
registerGame(tens);
