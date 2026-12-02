/**
 * Einstellungen: Darstellung, Ton, Freischaltung, Tagesziel, Kurspaket,
 * Fortschritt exportieren/importieren (zusammenführen), Daten zurücksetzen.
 */
import { h, icon, toast, dialog } from '../ui/dom.js';
import { store, setSetting, resetAll } from '../state/store.js';
import { downloadExport, importFile } from '../state/sync.js';
import { course, unlockKurspaket, lockKurspaket, loadCourse } from '../content/course.js';
import { applySettings } from '../main.js';
import { page } from './common.js';
import { APP_VERSION, DATA_VERSION } from '../config.js';
import { render } from '../router.js';

function switchRow(label, key, help) {
  const input = h('input', { type: 'checkbox', checked: !!store.settings[key], onchange: (e) => { setSetting(key, e.target.checked); applySettings(); } });
  return h('div', {}, h('label', { class: 'switch' }, h('span', {}, label), input), help ? h('p', { class: 'small muted', style: { margin: '-6px 0 6px' } }, help) : null);
}

export function settingsView() {
  const S = store.settings;
  const theme = h('div', { class: 'seg' }, [['auto', 'Automatisch'], ['hell', 'Hell'], ['dunkel', 'Dunkel']].map(([v, l]) =>
    h('button', { class: S.theme === v ? 'on' : '', onclick: () => { setSetting('theme', v); applySettings(); render(); } }, l)));
  const fsVal = h('span', { class: 'small muted' }, `${Math.round(S.fontScale * 100)} %`);
  const fs = h('input', { type: 'range', min: 0.9, max: 1.4, step: 0.05, value: S.fontScale, 'aria-label': 'Schriftgröße', style: { width: '220px' },
    oninput: (e) => { fsVal.textContent = `${Math.round(e.target.value * 100)} %`; document.documentElement.style.setProperty('--fs', e.target.value); },
    onchange: (e) => setSetting('fontScale', Number(e.target.value)) });

  // Tagesziel
  const goalType = h('div', { class: 'seg' }, [['xp', 'XP'], ['min', 'Minuten']].map(([v, l]) =>
    h('button', { class: S.dailyGoalType === v ? 'on' : '', onclick: () => { setSetting('dailyGoalType', v); render(); } }, l)));
  const goalInput = h('input', { type: 'number', min: 5, max: 500, step: 5, value: S.dailyGoalType === 'xp' ? S.dailyGoalXp : S.dailyGoalMin, style: { width: '110px' },
    onchange: (e) => { const v = Math.max(5, Number(e.target.value) || 0); setSetting(S.dailyGoalType === 'xp' ? 'dailyGoalXp' : 'dailyGoalMin', v); toast('Tagesziel gespeichert'); } });

  // Kurspaket
  const pw = h('input', { type: 'password', autocomplete: 'current-password', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', placeholder: 'Kurspaket-Passwort', style: { flex: '1 1 220px' } });
  const zeigen = h('label', { class: 'small muted', style: { display: 'flex', alignItems: 'center', gap: '6px', minHeight: '40px' } },
    h('input', { type: 'checkbox', onchange: (e) => { pw.type = e.target.checked ? 'text' : 'password'; } }), 'Passwort anzeigen');
  const kpStatus = { missing: 'Kein Kurspaket vorhanden.', locked: 'Gesperrt – Originalaufgaben aus Vorlesungs- und Übungsskript sind verschlüsselt.', unlocked: `Entsperrt – ${course.kp.count} Originalaufgaben verfügbar.` }[course.kp.state];
  const kpBox = h('section', { class: 'card' },
    h('h2', 'Kurspaket (Originalaufgaben)'),
    h('p', {}, kpStatus),
    h('p', { class: 'small muted' }, 'Die Aufgaben aus deinem Skript liegen verschlüsselt neben der App, damit sie nicht öffentlich lesbar sind. Das Passwort wird nur einmal je Gerät gebraucht; danach werden auch Updates automatisch entschlüsselt.'),
    course.kp.state === 'locked' ? h('form', { class: 'row', onsubmit: async (e) => {
      e.preventDefault();
      try {
        const n = await unlockKurspaket(pw.value);
        toast(course.kp.gemerkt ? `Kurspaket entsperrt: ${n} Aufgaben` : `Kurspaket entsperrt: ${n} Aufgaben – dieses Gerät kann den Schlüssel nicht speichern, beim nächsten Start bitte erneut eingeben.`);
        render();
      } catch (err) { toast(err.message); }
    } }, pw, h('button', { class: 'btn primary', type: 'submit' }, 'Entsperren'), zeigen) : null,
    course.kp.state === 'locked' && course.kp.error === 'nocrypto' ? h('p', { class: 'small' }, 'Hinweis: Dieser Browser bietet keine Entschlüsselung (WebCrypto). Öffne die App über die https-Adresse in Safari bzw. Chrome.') : null,
    course.kp.state === 'unlocked' ? h('button', { class: 'btn ghost small', onclick: async () => {
      if (await dialog('Kurspaket sperren?', 'Der gespeicherte Schlüssel wird von diesem Gerät entfernt. Dein Fortschritt bleibt erhalten.', [{ label: 'Abbrechen', value: false }, { label: 'Sperren', value: true, primary: true }])) {
        await lockKurspaket(); await loadCourse(); render();
      }
    } }, 'Auf diesem Gerät wieder sperren') : null);

  // Export / Import
  const file = h('input', { type: 'file', accept: 'application/json,.json', class: 'hidden', onchange: async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const r = await importFile(f);
      await dialog('Fortschritt zusammengeführt', `${r.newEvents} neue Lerneinträge, ${r.newSettings} Einstellungen und ${r.newSketches} Skizzen übernommen (Gerät ${r.from}). Vorhandene Einträge wurden nicht überschrieben.`);
      render();
    } catch (err) { await dialog('Import nicht möglich', err.message); }
    e.target.value = '';
  } });
  const canShare = !!(navigator.canShare && navigator.canShare({ files: [new File(['{}'], 'x.json', { type: 'application/json' })] }));

  return page(
    h('h1', 'Einstellungen'),
    h('section', { class: 'card' },
      h('h2', 'Darstellung'),
      h('div', { class: 'row between' }, h('span', {}, 'Farbschema'), theme),
      h('div', { class: 'row between', style: { marginTop: '10px' } }, h('span', {}, 'Schriftgröße'), h('span', { class: 'row' }, fs, fsVal)),
      switchRow('Animationen', 'animations', 'Dezente Bewegungen (XP-Anzeige, Wackeln bei Fehlern).'),
      switchRow('Töne', 'sound', 'Kurze, leise Töne bei richtig/falsch.')),
    h('section', { class: 'card' },
      h('h2', 'Lernen'),
      h('div', { class: 'row between' }, h('span', {}, 'Tagesziel'), h('span', { class: 'row' }, goalType, goalInput)),
      switchRow('Alle Kapitel sofort freischalten', 'unlockAll', 'Normalerweise wird ein Kapitel erst nach bestandenem Kapiteltest (≥ 80 %) des vorherigen freigeschaltet.'),
      switchRow('Skizzenblock: nur Stift zeichnet', 'penOnly', 'Verhindert Striche durch den aufliegenden Handballen (S Pen).')),
    kpBox,
    h('section', { class: 'card' },
      h('h2', 'Fortschritt übertragen (Tablet ↔ PC)'),
      h('p', { class: 'small muted' }, 'Exportiere eine Fortschrittsdatei und importiere sie auf dem anderen Gerät. Beim Import wird zusammengeführt, nicht überschrieben – du kannst also in beide Richtungen übertragen.'),
      h('div', { class: 'row' },
        h('button', { class: 'btn primary', onclick: () => downloadExport().then(() => toast('Fortschrittsdatei gespeichert')) }, 'Exportieren'),
        canShare ? h('button', { class: 'btn', onclick: () => downloadExport({ share: true }).catch(() => {}) }, 'Teilen …') : null,
        h('button', { class: 'btn', onclick: () => file.click() }, 'Importieren …'), file)),
    h('section', { class: 'card' },
      h('h2', 'Über die App'),
      h('p', { class: 'small' }, `Version ${APP_VERSION} · Datenformat ${DATA_VERSION} · Gerät ${store.deviceId}`),
      h('p', { class: 'small' }, store.memoryOnly ? '⚠ Kein dauerhafter Speicher verfügbar.' : store.persisted ? 'Speicher ist als dauerhaft markiert (der Browser löscht ihn nicht automatisch).' : 'Hinweis: Der Browser hat dauerhaften Speicher noch nicht bestätigt. Installiere die App auf dem Startbildschirm, dann bleibt der Speicher sicher erhalten.'),
      h('p', { class: 'small muted' }, 'Inhalte nach dem Vorlesungsskript „Baustatik 1“ (GB-S1), Rev. 02. Nur für den persönlichen Gebrauch. Formelsatz: KaTeX (MIT-Lizenz).'),
      course.warnings.length ? h('details', {}, h('summary', { class: 'small' }, `${course.warnings.length} Inhaltswarnungen`), h('pre', { class: 'small', style: { whiteSpace: 'pre-wrap' } }, course.warnings.join('\n'))) : null,
      h('div', { class: 'row' },
        h('button', { class: 'btn ghost small', onclick: async () => {
          const r = await navigator.serviceWorker?.getRegistration(); await r?.update(); toast(r ? 'Nach Updates gesucht' : 'Kein Service Worker aktiv');
        } }, icon('refresh', 18), 'Nach Update suchen'),
        h('button', { class: 'btn ghost small', style: { color: 'var(--err)' }, onclick: async () => {
          const ok = await dialog('Alle Lerndaten löschen?', 'Dein gesamter Fortschritt, Skizzen und Einstellungen auf diesem Gerät werden gelöscht. Exportiere vorher eine Sicherung!', [{ label: 'Abbrechen', value: false }, { label: 'Endgültig löschen', value: true, primary: true }]);
          if (ok) { await resetAll(); applySettings(); toast('Daten gelöscht'); location.hash = '#/start'; }
        } }, icon('trash', 18), 'Daten zurücksetzen'))),
  );
}
