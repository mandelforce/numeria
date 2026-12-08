// Accessibility checks that need no browser: WCAG contrast of the real color tokens in styles/main.css,
// for every theme, contrast and color-blind combination.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync('styles/main.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

// Token blocks: a selector that is only :root or attribute selectors on html / [data-*].
const blocks = [];
for (const m of css.matchAll(/(?<=^|\})\s*([^{}]+)\{([^{}]*)\}/g)) {
  const selector = m[1].trim();
  if (!(selector === ':root' || /^(html)?(\[data-[a-z]+="[a-z]+"\])+$/.test(selector))) continue;
  const attrs = {};
  for (const a of selector.matchAll(/\[data-([a-z]+)="([a-z]+)"\]/g)) attrs[a[1]] = a[2];
  const vars = {};
  for (const v of m[2].matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) vars[v[1]] = v[2].trim();
  if (Object.keys(vars).length) blocks.push({ attrs, vars });
}

function tokens(combo) {
  const out = {};
  for (const { attrs, vars } of blocks) {
    if (Object.entries(attrs).every(([k, v]) => combo[k] === v)) Object.assign(out, vars);
  }
  return out;
}

function parse(value, tokens, under) {
  const v = value.startsWith('var(') ? tokens[value.slice(4, -1)] : value;
  let m = /^#([0-9a-f]{6})$/i.exec(v);
  if (m) return [0, 2, 4].map((k) => parseInt(m[1].slice(k, k + 2), 16));
  m = /^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/.exec(v);
  if (m) {
    const a = Number(m[4]);
    const base = under;
    return [1, 2, 3].map((k, j) => Math.round(Number(m[k]) * a + base[j] * (1 - a)));
  }
  throw new Error(`cannot parse ${value} -> ${v}`);
}

const lum = ([r, g, b]) => {
  const f = (c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// [foreground token, background token, minimum ratio, what it is]
const PAIRS = [
  ['--ink', '--paper', 7, 'main text'],
  ['--ink', '--surface', 7, 'text on cards and cells'],
  ['--ink-2', '--paper', 4.5, 'secondary text'],
  ['--ink-2', '--surface', 4.5, 'secondary text on cells'],
  ['--ink-2', '--surface-2', 4.5, 'secondary text on tinted rows'],
  ['--pen', '--surface', 4.5, 'player digits'],
  ['--pen', '--peer', 4.5, 'player digits on highlighted row and column'],
  ['--on-highlight', '--highlight', 7, 'text on the selected cell'],
  ['--ink', '--highlight-soft', 4.5, 'text on matching numbers'],
  ['--pen', '--highlight-soft', 4.5, 'player digits on matching numbers'],
  ['--error', '--surface', 4.5, 'error text'],
  ['--error', '--error-soft', 4.5, 'error text on error background'],
  ['--success', '--paper', 3, 'success text'],
  ['--ink', '--peer', 7, 'text on highlighted row and column'],
];

for (const theme of ['light', 'dark']) {
  for (const contrast of ['normal', 'high']) {
    for (const cb of ['off', 'on']) {
      const combo = { theme, contrast, cb };
      test(`contrast: theme=${theme} contrast=${contrast} color-blind=${cb}`, () => {
        const tk = tokens(combo);
        const failures = [];
        for (const [fg, bg, min, what] of PAIRS) {
          if (!tk[fg] || !tk[bg]) continue;
          const under = parse('var(--surface)', tk, [255, 255, 255]);
          const r = ratio(parse(`var(${fg})`, tk, under), parse(`var(${bg})`, tk, under));
          if (r < min) failures.push(`${what}: ${fg} on ${bg} is ${r.toFixed(2)}, needs ${min}`);
        }
        assert.deepEqual(failures, []);
      });
    }
  }
}
