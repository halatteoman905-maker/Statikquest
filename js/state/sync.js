/**
 * Fortschritt zwischen Geräten übertragen (Tablet ↔ PC).
 *
 * Exportdatei (JSON):
 *   { format: 'statik-quest-fortschritt', dataVersion, appVersion, exportedAt,
 *     deviceId, events:[...], settings:[{key,value,updatedAt}], sketches:[...] }
 *
 * Import = ZUSAMMENFÜHREN, niemals überschreiben:
 *   - Ereignisse: Vereinigung über die eindeutige ID (keine Doppelzählung)
 *   - Einstellungen: je Schlüssel gewinnt der neuere Zeitstempel
 *   - Skizzen: je Aufgabe gewinnt die neuere Fassung
 */
import { store, mergeEvents, setSetting, saveSketch } from './store.js';
import { APP_VERSION, DATA_VERSION } from '../config.js';
import { dayKey } from '../ui/format.js';

export const FORMAT = 'statik-quest-fortschritt';
// Diese Einstellungen sind gerätespezifisch und werden nicht übertragen
const LOCAL_ONLY = new Set(['lastLocation', 'penOnly', 'fontScale']);

export function buildExport() {
  return {
    format: FORMAT,
    dataVersion: DATA_VERSION,
    appVersion: APP_VERSION,
    exportedAt: Date.now(),
    deviceId: store.deviceId,
    events: store.events,
    settings: Object.keys(store.settings)
      .filter((k) => !LOCAL_ONLY.has(k))
      .map((k) => ({ key: k, value: store.settings[k], updatedAt: store.settingsMeta[k] || 0 })),
    sketches: [...store.sketches.values()],
  };
}

export function exportFileName() {
  return `statik-quest-fortschritt-${dayKey()}-${store.deviceId}.json`;
}

/** Exportdatei herunterladen bzw. über das Teilen-Menü (Android) weitergeben */
export async function downloadExport({ share = false } = {}) {
  const data = JSON.stringify(buildExport());
  const name = exportFileName();
  const file = new File([data], name, { type: 'application/json' });
  if (share && navigator.canShare && navigator.canShare({ files: [file] })) {
    await navigator.share({ files: [file], title: 'Statik-Quest Fortschritt' });
    return 'shared';
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}

/** Prüft und führt eine Exportdatei zusammen. Gibt eine Zusammenfassung zurück. */
export async function importData(obj) {
  if (!obj || obj.format !== FORMAT) throw new Error('Das ist keine Statik-Quest-Fortschrittsdatei.');
  if (typeof obj.dataVersion !== 'number' || obj.dataVersion > DATA_VERSION) {
    throw new Error('Die Datei stammt von einer neueren App-Version. Bitte zuerst die App aktualisieren.');
  }
  const newEvents = await mergeEvents(Array.isArray(obj.events) ? obj.events : []);
  let newSettings = 0;
  for (const s of obj.settings || []) {
    if (!s || LOCAL_ONLY.has(s.key) || !(s.key in store.settings)) continue;
    if ((s.updatedAt || 0) > (store.settingsMeta[s.key] || 0)) {
      await setSetting(s.key, s.value, s.updatedAt);
      newSettings++;
    }
  }
  let newSketches = 0;
  for (const sk of obj.sketches || []) {
    if (!sk || !sk.taskId) continue;
    const mine = store.sketches.get(sk.taskId);
    if (!mine || (sk.updatedAt || 0) > (mine.updatedAt || 0)) {
      await saveSketch(sk.taskId, sk.strokes || [], sk.updatedAt || Date.now());
      newSketches++;
    }
  }
  return { newEvents, newSettings, newSketches, from: obj.deviceId };
}

export async function importFile(file) {
  const text = await file.text();
  let obj;
  try { obj = JSON.parse(text); } catch { throw new Error('Die Datei ist kein gültiges JSON.'); }
  return importData(obj);
}
