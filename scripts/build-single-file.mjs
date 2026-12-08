// Builds dist/numeria.html: the whole app in one self-contained file
// (no service worker, no external files). Used for the Claude artifact.
// Usage: npm install && npm run build:single
import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const result = await build({
  entryPoints: ['app/main.js'],
  bundle: true,
  format: 'iife',
  target: ['safari15', 'chrome100'],
  minify: true,
  write: false,
});
const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = await readFile('styles/main.css', 'utf8');
let html = await readFile('index.html', 'utf8');

// Function replacements insert text literally. A plain string would treat
// "$&", "$'" and similar sequences inside the minified bundle as patterns.
html = html
  .replace(/\s*<link rel="(manifest|apple-touch-icon|icon|stylesheet)"[^>]*>/g, '')
  .replace(/\s*<script type="module"[^>]*><\/script>/, '')
  .replace('</head>', () => `  <style>\n${css}\n  </style>\n</head>`)
  .replace('</body>', () => `  <script>window.NUMERIA_EMBEDDED = true;</script>\n  <script>\n${js}\n  </script>\n</body>`);

await mkdir('dist', { recursive: true });
await writeFile('dist/numeria.html', html);
console.log(`dist/numeria.html written (${(html.length / 1024).toFixed(0)} KB)`);
