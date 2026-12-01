/**
 * Lokale Datenbank (IndexedDB) mit Versionierung.
 *
 * Stores:
 *   events   – Lernprotokoll (nur anhängen; Schlüssel = Ereignis-ID)
 *   kv       – Einstellungen {key, value, updatedAt}
 *   sketches – Skizzenblock je Aufgabe {taskId, strokes, updatedAt}
 *   meta     – Geräte-ID, Datenversion, Sicherungen, Kurspaket-Schlüssel
 *
 * Strukturänderungen laufen über onupgradeneeded (DB_SCHEMA),
 * inhaltliche Umstellungen über MIGRATIONS (DATA_VERSION in config.js).
 * Vor jeder Migration wird automatisch eine Sicherung in meta abgelegt.
 * Updates der App löschen niemals Daten.
 */
import { DATA_VERSION } from '../config.js';

const DB_NAME = 'statik-quest';
const DB_SCHEMA = 1; // IndexedDB-Strukturversion

/** Inhaltliche Migrationen: { zielVersion: async (api) => {...} } */
const MIGRATIONS = {
  // Beispiel für die Zukunft:
  // 2: async (api) => { const evs = await api.all('events'); ... }
};

let dbp = null;
let memory = null; // Ersatzspeicher, falls IndexedDB nicht verfügbar ist

function req2p(req) {
  return new Promise((res, rej) => {
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}

function openDb() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in globalThis)) { reject(new Error('IndexedDB fehlt')); return; }
    const r = indexedDB.open(DB_NAME, DB_SCHEMA);
    r.onupgradeneeded = (e) => {
      const db = r.result;
      // Version 1: Grundstruktur
      if (e.oldVersion < 1) {
        const ev = db.createObjectStore('events', { keyPath: 'id' });
        ev.createIndex('t', 't');
        db.createObjectStore('kv', { keyPath: 'key' });
        db.createObjectStore('sketches', { keyPath: 'taskId' });
        db.createObjectStore('meta', { keyPath: 'key' });
      }
      // spätere Strukturversionen hier ergänzen: if (e.oldVersion < 2) {...}
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.onblocked = () => reject(new Error('Datenbank blockiert – bitte andere Tabs der App schließen'));
  });
}

/** Einheitliche Schnittstelle für IndexedDB und Ersatzspeicher */
function makeApi(db) {
  if (!db) {
    return {
      memoryOnly: true,
      async get(store, key) { return memory[store].get(key); },
      async all(store) { return [...memory[store].values()]; },
      async put(store, val) { const k = store === 'events' ? val.id : store === 'sketches' ? val.taskId : val.key; memory[store].set(k, structuredClone(val)); },
      async putMany(store, vals) { for (const v of vals) await this.put(store, v); },
      async del(store, key) { memory[store].delete(key); },
      async clear(store) { memory[store].clear(); },
    };
  }
  return {
    memoryOnly: false,
    async get(store, key) { return req2p(db.transaction(store).objectStore(store).get(key)); },
    async all(store) { return req2p(db.transaction(store).objectStore(store).getAll()); },
    async put(store, val) {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).put(val);
      return new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); });
    },
    async putMany(store, vals) {
      const tx = db.transaction(store, 'readwrite');
      const os = tx.objectStore(store);
      for (const v of vals) os.put(v);
      return new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); });
    },
    async del(store, key) {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).delete(key);
      return new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); });
    },
    async clear(store) {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).clear();
      return new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); });
    },
  };
}

let api = null;

/** Datenbank öffnen, Migrationen ausführen. Gibt die Schnittstelle zurück. */
export async function getDb() {
  if (api) return api;
  if (!dbp) {
    dbp = openDb().catch((err) => {
      console.warn('IndexedDB nicht verfügbar, nutze Ersatzspeicher:', err);
      memory = { events: new Map(), kv: new Map(), sketches: new Map(), meta: new Map() };
      return null;
    });
  }
  const db = await dbp;
  api = makeApi(db);
  await runMigrations(api);
  return api;
}

async function runMigrations(a) {
  const rec = await a.get('meta', 'dataVersion');
  const current = rec ? rec.value : 0;
  if (current === 0) {
    // Neue Installation oder Version 1 ohne Eintrag
    await a.put('meta', { key: 'dataVersion', value: DATA_VERSION });
    return;
  }
  if (current > DATA_VERSION) {
    // Daten stammen von einer neueren App-Version: nichts verändern
    console.warn('Daten sind neuer als diese App-Version – keine Migration.');
    return;
  }
  for (let v = current + 1; v <= DATA_VERSION; v++) {
    const fn = MIGRATIONS[v];
    if (!fn) continue;
    // Sicherung vor der Migration
    const backup = {
      events: await a.all('events'), kv: await a.all('kv'), sketches: await a.all('sketches'),
    };
    await a.put('meta', { key: `backup-v${v - 1}`, value: backup, t: Date.now() });
    await fn(a);
    await a.put('meta', { key: 'dataVersion', value: v });
  }
  await a.put('meta', { key: 'dataVersion', value: DATA_VERSION });
}

/** Browser bitten, die Daten nicht automatisch zu löschen (wichtig auf Android) */
export async function requestPersistence() {
  try {
    if (navigator.storage?.persisted && await navigator.storage.persisted()) return true;
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch { /* ignorieren */ }
  return false;
}
