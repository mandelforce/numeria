import { h } from '../utils/dom.js';
import { t, LANGUAGES } from '../core/i18n.js';
import { getSettings, updateSettings } from '../core/settings.js';
import { resetProgress } from '../core/progress.js';
import { Store } from '../core/storage.js';
import { APP_VERSION } from '../core/version.js';
import { navigate } from '../app/router.js';
import { topBar, segmented, toggleRow, confirmDialog, toast } from '../components/ui.js';

export function SettingsScreen(root) {
  const s = getSettings();
  const screen = h('main', { class: 'screen settings' });
  screen.append(topBar({ title: t('settings.title'), onBack: () => navigate('') }));

  const section = (title, ...rows) =>
    h('section', { class: 'settings-section' }, h('h2', { class: 'section-title' }, title), h('div', { class: 'settings-group' }, rows));

  screen.append(
    section(
      t('settings.appearance'),
      segmented({
        label: t('settings.theme'),
        value: s.theme,
        options: [
          { value: 'system', label: t('theme.system') },
          { value: 'light', label: t('theme.light') },
          { value: 'dark', label: t('theme.dark') },
        ],
        onChange: (theme) => updateSettings({ theme }),
      }),
      segmented({
        label: t('settings.textSize'),
        value: s.fontScale,
        options: [
          { value: 0.9, label: t('size.s') },
          { value: 1, label: t('size.m') },
          { value: 1.15, label: t('size.l') },
          { value: 1.3, label: t('size.xl') },
        ],
        onChange: (fontScale) => updateSettings({ fontScale: Number(fontScale) }),
      }),
      toggleRow({
        label: t('settings.highContrast'),
        description: t('settings.highContrastDesc'),
        value: s.highContrast,
        onChange: (highContrast) => updateSettings({ highContrast }),
      }),
    ),

    section(
      t('settings.language'),
      segmented({
        label: t('settings.language'),
        value: s.language,
        options: [{ value: 'auto', label: t('lang.auto') }, ...LANGUAGES.map((l) => ({ value: l.id, label: l.label }))],
        onChange: (language) => updateSettings({ language }),
      }),
    ),

    section(
      t('settings.gameplay'),
      toggleRow({
        label: t('settings.autoCheck'),
        description: t('settings.autoCheckDesc'),
        value: s.autoCheck,
        onChange: (autoCheck) => updateSettings({ autoCheck }),
      }),
      toggleRow({
        label: t('settings.highlightArea'),
        value: s.highlightArea,
        onChange: (highlightArea) => updateSettings({ highlightArea }),
      }),
      toggleRow({
        label: t('settings.highlightSame'),
        value: s.highlightSame,
        onChange: (highlightSame) => updateSettings({ highlightSame }),
      }),
      toggleRow({
        label: t('settings.autoClearNotes'),
        description: t('settings.autoClearNotesDesc'),
        value: s.autoClearNotes,
        onChange: (autoClearNotes) => updateSettings({ autoClearNotes }),
      }),
      toggleRow({
        label: t('settings.showTimer'),
        value: s.showTimer,
        onChange: (showTimer) => updateSettings({ showTimer }),
      }),
      toggleRow({
        label: t('settings.haptics'),
        description: t('settings.hapticsDesc'),
        value: s.haptics,
        onChange: (haptics) => updateSettings({ haptics }),
      }),
    ),

    section(
      t('settings.progress'),
      toggleRow({
        label: t('settings.unlockAll'),
        description: t('settings.unlockAllDesc'),
        value: s.unlockAll,
        onChange: (unlockAll) => updateSettings({ unlockAll }),
      }),
      h(
        'div',
        { class: 'setting' },
        h(
          'button',
          {
            type: 'button',
            class: 'btn btn-danger btn-block',
            onClick: async () => {
              const ok = await confirmDialog({
                title: t('settings.reset'),
                body: t('settings.resetConfirm'),
                confirmLabel: t('common.reset'),
                danger: true,
              });
              if (!ok) return;
              resetProgress();
              toast(t('settings.resetDone'));
            },
          },
          t('settings.reset'),
        ),
      ),
    ),
  );

  const offline =
    'serviceWorker' in navigator && navigator.serviceWorker.controller
      ? t('settings.offlineReady')
      : t('settings.offlinePending');

  screen.append(
    section(
      t('settings.about'),
      h(
        'div',
        { class: 'setting about' },
        h('p', {}, t('settings.version', { v: APP_VERSION })),
        h('p', { class: 'setting-desc' }, offline),
        Store.isPersistent() ? null : h('p', { class: 'setting-desc warn' }, t('settings.storageWarning')),
      ),
    ),
  );

  root.append(screen);
}
