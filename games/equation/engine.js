// Equation Guess, as pure functions. A hidden equation such as "12+34=46" (digits, + - * / and one =). Guess an
// equation of the same length; each character comes back green (right place), gold (in the equation, elsewhere) or grey
// (not in it). Six guesses per round. Solve it to score and get a new one; a miss costs a life. Three lives.
// A guess must be a real equation: the left side, worked out with × and ÷ first, must equal the whole number on the right.
// An action is the guess as a string. State: { len, secret, guesses[{ text, marks }], index, solved, lives, score, moves, seed, last }
import { frac, apply, eq } from '../../utils/arith.js';
import { moveRng } from '../../utils/slide.js';

export const CHARS = '0123456789+-*/=';
export const MAX_GUESSES = 6;
export const LIVES = 3;
const ROUND_POINTS = 100;
const TRY_POINTS = 25;

// Value of one side of an equation as an exact fraction, or null when it is not well formed.
export function evalSide(text) {
  if (!/^\d+([+\-*/]\d+)*$/.test(text)) return null;
  const parts = text.match(/\d+|[+\-*/]/g);
  if (parts.some((p) => /^\d+$/.test(p) && p.length > 1 && p[0] === '0')) return null; // no leading zeros
  const terms = [frac(Number(parts[0]))];
  const ops = [];
  for (let k = 1; k < parts.length; k += 2) {
    const op = parts[k];
    const value = frac(Number(parts[k + 1]));
    if (op === '*' || op === '/') {
      const r = apply(terms[terms.length - 1], value, op);
      if (!r) return null; // dividing by zero
      terms[terms.length - 1] = r;
    } else {
      ops.push(op);
      terms.push(value);
    }
  }
  let total = terms[0];
  ops.forEach((op, k) => {
    total = apply(total, terms[k + 1], op);
  });
  return total;
}

export function validEquation(text, len) {
  if (typeof text !== 'string' || text.length !== len || [...text].some((ch) => !CHARS.includes(ch))) return false;
  const sides = text.split('=');
  if (sides.length !== 2 || !/^(0|[1-9]\d*)$/.test(sides[1])) return false; // the right side is one whole number
  const left = evalSide(sides[0]);
  return !!left && eq(left, frac(Number(sides[1])));
}

// Wordle-style feedback: 'g' right place, 'y' elsewhere in the answer, 'x' not there (each character counted once).
export function mark(secret, guess) {
  const marks = new Array(guess.length).fill('x');
  const left = {};
  for (let i = 0; i < guess.length; i++) {
    if (guess[i] === secret[i]) marks[i] = 'g';
    else left[secret[i]] = (left[secret[i]] || 0) + 1;
  }
  for (let i = 0; i < guess.length; i++) {
    if (marks[i] === 'g') continue;
    if (left[guess[i]] > 0) {
      marks[i] = 'y';
      left[guess[i]]--;
    }
  }
  return marks.join('');
}

// A new secret of the right length. Early rounds use one operation; later ones may use two (on longer lengths).
export function makeSecret(len, seed, index, level) {
  const rng = moveRng(seed, 150000 + index);
  const ops = ['+', '-', '*', '/'];
  for (let attempt = 0; attempt < 30000; attempt++) {
    const count = len >= 8 && level >= 2 && rng() < 0.6 ? 3 : 2;
    const digits = () => 1 + Math.floor(rng() * Math.min(3, len - 4));
    const nums = Array.from({ length: count }, () => 1 + Math.floor(rng() * 10 ** digits()));
    const picked = Array.from({ length: count - 1 }, () => ops[Math.floor(rng() * 4)]);
    const left = nums.map((x, k) => (k ? picked[k - 1] : '') + x).join('');
    const value = evalSide(left);
    if (!value || value[1] !== 1 || value[0] < 0) continue;
    const text = `${left}=${value[0]}`;
    if (text.length === len && validEquation(text, len)) return text;
  }
  // Never reached in practice: a valid equation of each length.
  return { 6: '9*7=63', 8: '12+34=46', 10: '12+34+5=51' }[len] || '9*7=63';
}

export function init(variant, seed) {
  const len = Number(variant);
  return { len, secret: makeSecret(len, seed, 0, 0), guesses: [], index: 0, solved: 0, lives: LIVES, score: 0, moves: 0, seed, last: { kind: 'start' } };
}

export function move(state, text) {
  if (state.lives <= 0 || state.guesses.length >= MAX_GUESSES || !validEquation(text, state.len)) return null;
  const guess = { text, marks: mark(state.secret, text) };
  const guesses = [...state.guesses, guess];
  const base = { ...state, moves: state.moves + 1 };
  if (text === state.secret) {
    const tries = guesses.length;
    return {
      ...base, guesses: [], secret: makeSecret(state.len, state.seed, state.index + 1, state.solved + 1), index: state.index + 1,
      solved: state.solved + 1, score: state.score + ROUND_POINTS + TRY_POINTS * (MAX_GUESSES - tries), last: { kind: 'solved', tries, answer: state.secret, guess },
    };
  }
  if (guesses.length >= MAX_GUESSES) {
    const lives = state.lives - 1;
    const next = lives > 0 ? { guesses: [], secret: makeSecret(state.len, state.seed, state.index + 1, state.solved), index: state.index + 1 } : { guesses };
    return { ...base, ...next, lives, last: { kind: 'failed', answer: state.secret, guess } };
  }
  return { ...base, guesses, last: { kind: 'guess', guess } };
}

export const isOver = (state) => state.lives <= 0;

// For tests and bots: the winning guess.
export function actions(state) {
  return state.lives > 0 ? [state.secret] : [];
}

export const score = (state) => state.score;
export const solvedCount = (state) => state.solved;
