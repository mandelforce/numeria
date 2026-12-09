// Bulls and Cows, as pure functions. A secret code of different digits (such as 7305). Guess a code of the same length;
// you are told how many digits are in the right place (bulls) and how many are in the code but in the wrong place (cows).
// Crack it within the guess limit to score and get a new code; a miss costs a life. Three lives.
// An action is the guess as a string of different digits. State:
// { len, secret, guesses[{ text, bulls, cows }], index, solved, lives, score, moves, seed, last }
import { moveRng } from '../../utils/slide.js';

export const LIVES = 3;
export const MAX_GUESSES = { 3: 9, 4: 10, 5: 10 };
const ROUND_POINTS = 100;
const TRY_POINTS = 25;

export function score_(secret, guess) {
  let bulls = 0;
  let common = 0;
  for (let i = 0; i < guess.length; i++) {
    if (guess[i] === secret[i]) bulls++;
    if (secret.includes(guess[i])) common++;
  }
  return { bulls, cows: common - bulls };
}

export function validGuess(text, len) {
  return typeof text === 'string' && text.length === len && /^\d+$/.test(text) && new Set(text).size === len;
}

export function makeSecret(len, seed, index) {
  const rng = moveRng(seed, 170000 + index);
  const digits = '0123456789'.split('');
  let out = '';
  for (let k = 0; k < len; k++) out += digits.splice(Math.floor(rng() * digits.length), 1)[0];
  return out;
}

export function init(variant, seed) {
  const len = Number(variant);
  return { len, secret: makeSecret(len, seed, 0), guesses: [], index: 0, solved: 0, lives: LIVES, score: 0, moves: 0, seed, last: { kind: 'start' } };
}

export function move(state, text) {
  const max = MAX_GUESSES[state.len];
  if (state.lives <= 0 || state.guesses.length >= max || !validGuess(text, state.len)) return null;
  const guess = { text, ...score_(state.secret, text) };
  const guesses = [...state.guesses, guess];
  const base = { ...state, moves: state.moves + 1 };
  if (text === state.secret) {
    const tries = guesses.length;
    return {
      ...base, guesses: [], secret: makeSecret(state.len, state.seed, state.index + 1), index: state.index + 1,
      solved: state.solved + 1, score: state.score + ROUND_POINTS + TRY_POINTS * (max - tries), last: { kind: 'solved', tries, answer: state.secret },
    };
  }
  if (guesses.length >= max) {
    const lives = state.lives - 1;
    const next = lives > 0 ? { guesses: [], secret: makeSecret(state.len, state.seed, state.index + 1), index: state.index + 1 } : { guesses };
    return { ...base, ...next, lives, last: { kind: 'failed', answer: state.secret } };
  }
  return { ...base, guesses, last: { kind: 'guess' } };
}

export const isOver = (state) => state.lives <= 0;

// For tests and bots: the winning guess.
export const actions = (state) => (state.lives > 0 ? [state.secret] : []);

export const score = (state) => state.score;
export const solvedCount = (state) => state.solved;
