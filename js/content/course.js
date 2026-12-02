/**
 * Kursinhalte laden: inhalte/kurs.json + kapitel-NN.json (öffentlich)
 * und optional das verschlüsselte Kurspaket (Originalaufgaben).
 * Inhalte sind strikt vom Code getrennt (Schema: inhalte/SCHEMA.md).
 */
import { getMeta, setMeta, delMeta } from '../state/store.js';
import { deriveKey, decryptPackage, sha256, exportRawKey, importRawKey, normPassword, cryptoOk } from './crypto.js';
import { GENERATORS, instantiate } from '../generators/index.js';
import { validateTask } from './schema.js';

export const course = {
  meta: null,
  chapters: [],            // [{nr, titel, seiten, datei, competences:[id], lessons:[id], available, boss}]
  competences: new Map(),  // id -> {id, titel, kapitel}
  lessons: new Map(),      // id -> Lektion
  tasks: new Map(),        // id -> Aufgabe (ohne Generator-Instanzen)
  kp: { state: 'missing', count: 0, error: null }, // Kurspaket: missing | locked | unlocked
  warnings: [],
};

async function fetchJson(url) {
  const r = await fetch(url, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
}

function addTask(t, origin) {
  const errs = validateTask(t);
  if (errs.length) { course.warnings.push(`${t.id || '?'} (${origin}): ${errs.join('; ')}`); return; }
  course.tasks.set(t.id, t);
}

export async function loadCourse() {
  course.chapters = []; course.competences.clear(); course.lessons.clear(); course.tasks.clear(); course.warnings = [];
  const kurs = await fetchJson('inhalte/kurs.json');
  course.meta = kurs;
  const files = await Promise.all(kurs.kapitel.map((k) => (k.datei ? fetchJson('inhalte/' + k.datei).catch((e) => { course.warnings.push(String(e)); return null; }) : null)));
  kurs.kapitel.forEach((k, i) => {
    for (const c of k.kompetenzen) course.competences.set(c.id, { ...c, kapitel: k.nr });
    const data = files[i];
    const ch = {
      nr: k.nr, titel: k.titel, seiten: k.seiten, kurz: k.kurz || k.titel,
      competences: k.kompetenzen.map((c) => c.id), lessons: [], available: !!data, boss: data?.boss || null,
    };
    if (data) {
      for (const l of data.lektionen) { course.lessons.set(l.id, { ...l, kapitel: k.nr }); ch.lessons.push(l.id); }
      for (const t of data.aufgaben) addTask({ ...t, kapitel: t.kapitel ?? k.nr }, k.datei);
    }
    course.chapters.push(ch);
  });
  await loadKurspaket();
  return course;
}

/* ---------- Kurspaket ---------- */
let kpFile = null;
let kpText = '';

async function loadKurspaket() {
  course.kp = { state: 'missing', count: 0, error: null };
  let text;
  try {
    const r = await fetch('inhalte/kurspaket.enc.json', { cache: 'no-cache' });
    if (!r.ok) return;
    text = await r.text();
    kpFile = JSON.parse(text);
    kpText = text;
  } catch { return; }
  course.kp.state = 'locked';
  if (!cryptoOk()) { course.kp.error = 'nocrypto'; return; }
  const hash = await sha256(text);
  const cache = await safeGet('kpCache');
  if (cache && cache.hash === hash) { applyKurspaket(cache.data); return; }
  const salt = await safeGet('kpSalt');
  if (salt !== kpFile.kdf.salt) return;
  // gespeicherter Schlüssel: Rohbytes (alle Browser) oder älteres CryptoKey-Objekt (Chrome/Android bis 1.6.0)
  let key = null;
  const raw = await safeGet('kpKeyRaw');
  if (raw) { try { key = await importRawKey(raw); } catch { key = null; } }
  if (!key) key = await safeGet('kpKey');
  if (!key) return;
  try {
    const data = await decryptPackage(kpFile, key);
    await safeSet('kpCache', { hash, data });
    applyKurspaket(data);
  } catch { /* Passwort geändert → erneut fragen */ }
}

async function safeGet(k) { try { return await getMeta(k); } catch { return null; } }
async function safeSet(k, v) { try { await setMeta(k, v); return true; } catch (e) { console.warn('Speichern fehlgeschlagen:', k, e); return false; } }

function applyKurspaket(data) {
  let n = 0;
  for (const t of data.aufgaben || []) { addTask(t, 'Kurspaket'); n++; }
  course.kp = { state: 'unlocked', count: n, error: null, version: data.version };
}

/** Kurspaket mit Passwort entsperren; Schlüssel bleibt auf dem Gerät gespeichert */
export async function unlockKurspaket(password) {
  if (!kpFile) throw new Error('Kein Kurspaket gefunden.');
  if (!cryptoOk()) throw new Error('Dieser Browser kann das Kurspaket nicht entschlüsseln (WebCrypto fehlt). Bitte die Seite über https in Safari öffnen.');
  const pw = normPassword(password);
  if (!pw) throw new Error('Bitte das Passwort eingeben.');
  let key;
  try { key = await deriveKey(pw, kpFile.kdf.salt, kpFile.kdf.iter, true); }
  catch (e) { throw new Error(`Schlüssel konnte nicht berechnet werden (${e?.name || e}).`); }
  let data;
  try { data = await decryptPackage(kpFile, key); } catch { throw new Error('Das Passwort ist nicht richtig.'); }
  applyKurspaket(data);
  // Auf dem Gerät merken – Rohbytes statt CryptoKey-Objekt (funktioniert auch in Safari/iPadOS)
  let gemerkt = false;
  try { gemerkt = await safeSet('kpKeyRaw', await exportRawKey(key)); } catch { gemerkt = false; }
  if (gemerkt) {
    await safeSet('kpSalt', kpFile.kdf.salt);
    await safeDel('kpKey');
  }
  const cacheOk = await safeSet('kpCache', { hash: await sha256(kpText), data });
  course.kp.gemerkt = gemerkt || cacheOk;
  return course.kp.count;
}

async function safeDel(k) { try { await delMeta(k); } catch { /* ignorieren */ } }

export async function lockKurspaket() {
  await safeDel('kpKey'); await safeDel('kpKeyRaw'); await safeDel('kpSalt'); await safeDel('kpCache');
}

/* ---------- Abfragen ---------- */
export function getChapter(nr) { return course.chapters.find((c) => c.nr === Number(nr)); }

/** Aufgabe nach ID; Generator-Instanzen haben die ID gen:<Gx>:<seed>:<diff> */
export function getTask(id) {
  if (id.startsWith('gen:')) {
    const [, gid, seed, diff] = id.split(':');
    return instantiate(gid, Number(seed), Number(diff) || undefined);
  }
  return course.tasks.get(id) || null;
}

export function tasksOfChapter(nr) { return [...course.tasks.values()].filter((t) => t.kapitel === Number(nr)); }
/**
 * Verweise ins Klausur-Hilfsmittel: eigene Angabe (Aufgabe/Lektion) oder – falls keine –
 * die Verweise der beteiligten Kompetenzen (gilt so auch für Generator- und Kurspaket-Aufgaben).
 * @returns {Array<{anhang, seite, inhalt, titel}>} ohne Doppelungen
 */
export function hilfsmittelRefs(item) {
  let refs = item?.hilfsmittel;
  if (!refs) refs = (item?.kompetenzen || []).flatMap((c) => course.competences.get(c)?.hilfsmittel || []);
  const names = course.meta?.hilfsmittel?.anhaenge || {};
  const seen = new Set();
  return refs.filter((r) => { const k = `${r.anhang}|${r.seite}`; if (seen.has(k)) return false; seen.add(k); return true; })
    .map((r) => ({ ...r, titel: names[r.anhang] || '' }));
}

export function tasksOfCompetence(cid) { return [...course.tasks.values()].filter((t) => t.kompetenzen.includes(cid)); }
export function generatorsOfChapter(nr) { return Object.values(GENERATORS).filter((g) => g.kapitel === Number(nr)); }
export function generatorsOfCompetence(cid) { return Object.values(GENERATORS).filter((g) => g.kompetenzen.includes(cid)); }

/** Ist die Aufgabe im (gesperrten) Kurspaket? Lektionen zeigen dann einen Hinweis. */
export function isKurspaketRef(id) {
  return /^(UE|VS)-/.test(id) && !course.tasks.has(id);
}
