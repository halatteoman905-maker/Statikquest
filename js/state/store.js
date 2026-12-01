/**
 * Anwendungszustand: hält Lernprotokoll, Einstellungen und Skizzen im Speicher
 * und schreibt jede Änderung sofort in die Datenbank.
 *
 * Ereignis-Typen im Protokoll (alle mit id, t, dev, type):
 *   attempt  – abgeschlossene Aufgabe  {task, gen, comps, diff, src, mode, correct,
 *              fraction, tries, hints, solution, errs:[...], dur}
 *   lesson   – Lektion abgeschlossen   {lesson, chapter}
 *   boss     – Kapiteltest beendet     {chapter, score, passed, n}
 *   study    – Lernzeit-Abschnitt      {min, ctx}
 */
import { getDb, requestPersistence } from './db.js';
import { DEFAULT_SETTINGS } from '../config.js';
import { uid } from '../ui/dom.js';

export const store = {
  ready: false,
  memoryOnly: false,
  deviceId: null,
  events: [],
  settings: { ...DEFAULT_SETTINGS },
  settingsMeta: {},      // key -> updatedAt
  sketches: new Map(),   // taskId -> {taskId, strokes, updatedAt}
  persisted: false,
};

const listeners = new Set();
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit(kind) { for (const fn of listeners) { try { fn(kind); } catch (e) { console.error(e); } } }

let db = null;

export async function initStore() {
  db = await getDb();
  store.memoryOnly = db.memoryOnly;
  // Geräte-ID (für Export/Import und Konfliktauflösung)
  let dev = await db.get('meta', 'deviceId');
  if (!dev) {
    dev = { key: 'deviceId', value: uid().slice(0, 8) };
    await db.put('meta', dev);
  }
  store.deviceId = dev.value;
  store.events = (await db.all('events')).sort((a, b) => a.t - b.t);
  for (const rec of await db.all('kv')) {
    store.settings[rec.key] = rec.value;
    store.settingsMeta[rec.key] = rec.updatedAt || 0;
  }
  for (const sk of await db.all('sketches')) store.sketches.set(sk.taskId, sk);
  store.ready = true;
  requestPersistence().then((p) => { store.persisted = p; emit('persist'); });
  emit('init');
}

/** Ereignis ins Protokoll schreiben */
export async function addEvent(data) {
  const ev = { id: uid(), t: Date.now(), dev: store.deviceId, ...data };
  store.events.push(ev);
  await db.put('events', ev);
  emit('event');
  return ev;
}

/** Mehrere Ereignisse übernehmen (Import) – Duplikate werden übersprungen */
export async function mergeEvents(list) {
  const known = new Set(store.events.map((e) => e.id));
  const fresh = list.filter((e) => e && e.id && typeof e.t === 'number' && !known.has(e.id));
  if (fresh.length) {
    await db.putMany('events', fresh);
    store.events.push(...fresh);
    store.events.sort((a, b) => a.t - b.t);
    emit('event');
  }
  return fresh.length;
}

export async function setSetting(key, value, updatedAt = Date.now()) {
  store.settings[key] = value;
  store.settingsMeta[key] = updatedAt;
  await db.put('kv', { key, value, updatedAt });
  emit('settings');
}

export function getSketch(taskId) { return store.sketches.get(taskId) || null; }

export async function saveSketch(taskId, strokes, updatedAt = Date.now()) {
  const rec = { taskId, strokes, updatedAt };
  store.sketches.set(taskId, rec);
  await db.put('sketches', rec);
  emit('sketch');
}

/** Meta-Werte (z. B. Kurspaket-Schlüssel und -Cache) */
export async function getMeta(key) { const r = await db.get('meta', key); return r ? r.value : null; }
export async function setMeta(key, value) { await db.put('meta', { key, value }); }
export async function delMeta(key) { await db.del('meta', key); }

/** Alles löschen (nur nach ausdrücklicher Bestätigung) */
export async function resetAll() {
  await db.clear('events');
  await db.clear('kv');
  await db.clear('sketches');
  store.events = [];
  store.settings = { ...DEFAULT_SETTINGS };
  store.settingsMeta = {};
  store.sketches.clear();
  emit('reset');
}
