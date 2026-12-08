import { h, icon } from '../utils/dom.js';
import { ICONS } from './icons.js';
import { t } from '../core/i18n.js';
import { haptic } from '../core/haptics.js';

let idCounter = 0;
const uid = (prefix) => `${prefix}-${++idCounter}`;

export function iconButton({ svg, label, onClick, className = '' }) {
  return h(
    'button',
    { type: 'button', class: `icon-btn ${className}`, 'aria-label': label, title: label, onClick },
    icon(svg),
  );
}

// Top bar: [back] [title / subtitle] [actions]
export function topBar({ title, subtitle, onBack, actions = [] }) {
  return h(
    'header',
    { class: 'topbar' },
    h('div', { class: 'topbar-side' },
      onBack ? iconButton({ svg: ICONS.back, label: t('nav.back'), onClick: onBack }) : null),
    h('div', { class: 'topbar-title' },
      h('h1', {}, title),
      subtitle ? h('p', { class: 'topbar-sub' }, subtitle) : null),
    h('div', { class: 'topbar-side topbar-actions' }, actions),
  );
}

// Toolbar button: icon above a short label. Use setPressed() for toggles.
export function toolButton({ svg, label, onClick, toggle = false, badge = null }) {
  const badgeEl = badge !== null ? h('span', { class: 'tool-badge' }, badge) : null;
  const btn = h(
    'button',
    {
      type: 'button',
      class: 'tool-btn',
      'aria-pressed': toggle ? 'false' : null,
      onClick,
    },
    h('span', { class: 'tool-icon' }, icon(svg), badgeEl),
    h('span', { class: 'tool-label' }, label),
  );
  btn.setPressed = (on) => btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  btn.setBadge = (value) => {
    if (badgeEl) badgeEl.textContent = value;
  };
  return btn;
}

// Bottom sheet dialog, reachable with one thumb.
// actions: [{ label, onClick, variant: 'primary'|'secondary'|'danger', svg }]
// An action's onClick may return false to keep the sheet open.
export function showSheet({ title, body = null, actions = [], dismissible = true, onClose = null, className = '' }) {
  const titleId = uid('sheet-title');
  const previousFocus = document.activeElement;
  let closed = false;

  const actionEls = actions.map((a) =>
    h(
      'button',
      {
        type: 'button',
        class: `btn btn-${a.variant || 'secondary'}`,
        onClick: async () => {
          haptic('tap');
          const keep = a.onClick ? await a.onClick() : undefined;
          if (keep !== false) close('action');
        },
      },
      a.svg ? icon(a.svg) : null,
      h('span', {}, a.label),
    ),
  );

  const panel = h(
    'div',
    { class: `sheet ${className}`, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId },
    h('div', { class: 'sheet-grip', 'aria-hidden': 'true' }),
    h('h2', { class: 'sheet-title', id: titleId }, title),
    body ? h('div', { class: 'sheet-body' }, body) : null,
    actionEls.length ? h('div', { class: 'sheet-actions' }, actionEls) : null,
  );
  const backdrop = h('div', { class: 'sheet-backdrop' }, panel);

  function onKey(e) {
    if (e.key === 'Escape' && dismissible) {
      e.stopPropagation();
      close('dismiss');
    }
  }

  function close(reason = 'dismiss') {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKey, true);
    backdrop.classList.remove('open');
    const remove = () => backdrop.remove();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) remove();
    else setTimeout(remove, 220);
    if (previousFocus && previousFocus.focus) previousFocus.focus({ preventScroll: true });
    if (onClose) onClose(reason);
  }

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop && dismissible) close('dismiss');
  });
  document.addEventListener('keydown', onKey, true);
  document.body.append(backdrop);
  requestAnimationFrame(() => {
    backdrop.classList.add('open');
    const first = panel.querySelector('.btn-primary') || panel.querySelector('button');
    if (first) first.focus({ preventScroll: true });
  });

  return { close, el: panel };
}

export function confirmDialog({ title, body, confirmLabel, danger = false }) {
  return new Promise((resolve) => {
    let answered = false;
    showSheet({
      title,
      body: body ? h('p', {}, body) : null,
      actions: [
        {
          label: confirmLabel,
          variant: danger ? 'danger' : 'primary',
          onClick: () => {
            answered = true;
            resolve(true);
          },
        },
        { label: t('common.cancel'), variant: 'secondary' },
      ],
      onClose: () => {
        if (!answered) resolve(false);
      },
    });
  });
}

let toastTimer = null;
export function toast(message, { action = null, duration = 2600 } = {}) {
  document.querySelector('.toast')?.remove();
  clearTimeout(toastTimer);
  const el = h(
    'div',
    { class: 'toast', role: 'status', 'aria-live': 'polite' },
    h('span', {}, message),
    action
      ? h('button', { type: 'button', class: 'toast-action', onClick: () => { action.onClick(); el.remove(); } }, action.label)
      : null,
  );
  document.body.append(el);
  requestAnimationFrame(() => el.classList.add('show'));
  toastTimer = setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 250);
  }, action ? Math.max(duration, 6000) : duration);
}

// Settings controls
export function segmented({ label, options, value, onChange }) {
  const name = uid('seg');
  const group = h('div', { class: 'segmented', role: 'radiogroup', 'aria-label': label });
  for (const opt of options) {
    const id = uid('opt');
    const input = h('input', {
      type: 'radio',
      name,
      id,
      value: String(opt.value),
      checked: String(opt.value) === String(value),
      onChange: () => {
        haptic('select');
        onChange(opt.value);
      },
    });
    group.append(input, h('label', { for: id }, opt.label));
  }
  return h('div', { class: 'setting' }, h('div', { class: 'setting-text' }, h('span', { class: 'setting-label' }, label)), group);
}

export function toggleRow({ label, description, value, onChange }) {
  const id = uid('tg');
  const input = h('input', {
    type: 'checkbox',
    role: 'switch',
    id,
    class: 'switch',
    checked: !!value,
    onChange: (e) => {
      haptic('toggle');
      onChange(e.target.checked);
    },
  });
  return h(
    'div',
    { class: 'setting setting-toggle' },
    h('label', { class: 'setting-text', for: id },
      h('span', { class: 'setting-label' }, label),
      description ? h('span', { class: 'setting-desc' }, description) : null),
    input,
  );
}
