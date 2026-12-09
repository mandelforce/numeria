// Swipe detection with pointer events. Calls onDir('up' | 'down' | 'left' | 'right') once per gesture,
// as soon as the finger has moved far enough, so a game reacts without waiting for the finger to lift.

export function attachSwipe(el, onDir, { threshold = 24 } = {}) {
  let start = null;

  const down = (e) => {
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };
  const move = (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return;
    const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    start = null;
    onDir(dir);
  };
  const end = () => {
    start = null;
  };

  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  return () => {
    el.removeEventListener('pointerdown', down);
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', end);
    el.removeEventListener('pointercancel', end);
  };
}

export const ARROW_DIRS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
