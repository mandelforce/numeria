// Hash router. Hash URLs work on GitHub Pages without server rewrites.
// A screen is a function (root, params) -> { destroy() } | void.

const routes = [];
let root = null;
let current = null;
let currentPath = null;

export function route(pattern, screen) {
  const parts = pattern.split('/').filter(Boolean);
  routes.push({ parts, screen });
}

function currentHashPath() {
  return location.hash.replace(/^#\/?/, '').replace(/\/+$/, '');
}

// A malformed escape such as %E0%A4%A makes decodeURIComponent throw; keep the raw text
// so the screen rejects it like any other unknown value.
function safeDecode(seg) {
  try {
    return decodeURIComponent(seg);
  } catch {
    return seg;
  }
}

function match(path) {
  const segs = path.split('/').filter(Boolean);
  for (const r of routes) {
    if (r.parts.length !== segs.length) continue;
    const params = {};
    let ok = true;
    for (let i = 0; i < segs.length; i++) {
      const p = r.parts[i];
      if (p.startsWith(':')) params[p.slice(1)] = safeDecode(segs[i]);
      else if (p !== segs[i]) {
        ok = false;
        break;
      }
    }
    if (ok) return { screen: r.screen, params };
  }
  return null;
}

function render() {
  const path = currentHashPath();
  const found = match(path) || match('');
  if (current && current.destroy) current.destroy();
  current = null;
  root.replaceChildren();
  currentPath = path;
  window.scrollTo(0, 0);
  current = found.screen(root, found.params) || null;
}

export function navigate(path, { replace = false } = {}) {
  const clean = path.replace(/^\/+/, '');
  if (clean === currentHashPath()) {
    render();
    return;
  }
  const hash = '#/' + clean;
  if (replace) location.replace(hash);
  else location.hash = hash;
}

// Change the URL without re-rendering (used after a new puzzle is generated,
// so reloading the page resumes it instead of generating another).
export function replaceQuiet(path) {
  const clean = path.replace(/^\/+/, '');
  history.replaceState(history.state, '', '#/' + clean);
  currentPath = clean;
}

export function refresh() {
  render();
}

export function getPath() {
  return currentPath;
}

export function startRouter(rootEl) {
  root = rootEl;
  window.addEventListener('hashchange', render);
  render();
}
