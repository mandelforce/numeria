// Haptic feedback.
// Android (Chrome): navigator.vibrate.
// iOS Safari has no vibrate API. Safari 18+ plays a system haptic when a
// native <input type="checkbox" switch> toggles, so we toggle a hidden one.
// It only works inside a user gesture; on older iOS it silently does nothing.

let enabled = true;
let iosSwitch = null;

const PATTERNS = {
  tap: 8,
  select: 5,
  toggle: 12,
  error: [35, 45, 35],
  success: [20, 40, 20, 40, 70],
};

const isIOS =
  typeof navigator !== 'undefined' &&
  (/iP(hone|ad|od)/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

export function setHapticsEnabled(value) {
  enabled = !!value;
}

function iosTick() {
  try {
    if (!iosSwitch) {
      const label = document.createElement('label');
      label.setAttribute('aria-hidden', 'true');
      label.style.cssText =
        'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none;';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.setAttribute('switch', '');
      input.tabIndex = -1;
      label.append(input);
      document.body.append(label);
      iosSwitch = label;
    }
    iosSwitch.click();
  } catch {
    /* ignore */
  }
}

export function haptic(kind = 'tap') {
  if (!enabled) return;
  const pattern = PATTERNS[kind] ?? 10;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
      return;
    } catch {
      /* fall through */
    }
  }
  if (isIOS) {
    iosTick();
    if (kind === 'error' || kind === 'success') setTimeout(iosTick, 110);
  }
}
