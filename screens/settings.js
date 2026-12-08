import { h } from '../utils/dom.js';
import { t, LANGUAGES } from '../core/i18n.js';
import { getSettings, updateSettings } from '../core/settings.js';
import { resetProgress } from '../core/progress.js';
import { Store } from '../core/storage.js';
import { backupToText, restoreBackup } from '../core/backup.js';
import { APP_VERSION } from '../core/version.js';
import { navigate } from '../app/router.js';
import { topBar, segmented, toggleRow, confirmDialog, showSheet, toast } from '../components/ui.js';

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
        label: t('settings.colorBlind'),
        description: t('settings.colorBlindDesc'),
        value: s.colorBlind,
        onChange: (colorBlind) => updateSettings({ colorBlind }),
      }),
      toggleRow({
        label: t('settings.leftHanded'),
        description: t('settings.leftHandedDesc'),
        value: s.leftHanded,
        onChange: (leftHanded) => updateSettings({ leftHanded }),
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

  const actionRow = (...buttons) => h('div', { class: 'setting' }, h('div', { class: 'btn-pair' }, buttons));
  const fileInput = h('input', {
    type: 'file',
    accept: 'application/json,.json,.txt',
    hidden: true,
    onChange: async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (file) importText(await file.text());
    },
  });

  async function importText(text) {
    try {
      const ok = await confirmDialog({
        title: t('backup.import'),
        body: t('backup.importConfirm'),
        confirmLabel: t('backup.importDo'),
        danger: true,
      });
      if (!ok) return;
      restoreBackup(text);
      toast(t('backup.imported'));
      setTimeout(() => location.reload(), 600);
    } catch {
      toast(t('backup.invalid'));
    }
  }

  function exportBackup() {
    const text = backupToText();
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = h('a', { href: url, download: `numeria-backup-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    navigator.clipboard?.writeText(text).then(() => toast(t('backup.copied')), () => {});
  }

  function pasteBackup() {
    const area = h('textarea', { class: 'text-input', rows: '5', 'aria-label': t('backup.pasteLabel'), spellcheck: 'false' });
    showSheet({
      title: t('backup.paste'),
      body: h('div', {}, h('p', {}, t('backup.pasteBody')), area),
      actions: [
        { label: t('backup.import'), variant: 'primary', onClick: () => { setTimeout(() => importText(area.value), 0); } },
        { label: t('common.cancel'), variant: 'secondary' },
      ],
    });
  }

  screen.append(
    section(
      t('backup.title'),
      h('div', { class: 'setting' }, h('p', { class: 'setting-desc' }, t('backup.desc'))),
      actionRow(
        h('button', { type: 'button', class: 'btn btn-secondary', onClick: exportBackup }, t('backup.export')),
        h('button', { type: 'button', class: 'btn btn-secondary', onClick: () => fileInput.click() }, t('backup.import')),
      ),
      actionRow(h('button', { type: 'button', class: 'btn btn-ghost', onClick: pasteBackup }, t('backup.paste'))),
      fileInput,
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
