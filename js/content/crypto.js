/**
 * Verschlüsselung des Kurspakets (Originalaufgaben aus Vorlesungs- und Übungsskript).
 * PBKDF2-SHA-256 (Passwort → Schlüssel) + AES-GCM-256. Läuft im Browser (WebCrypto)
 * und in Node ≥ 20 (globalThis.crypto), damit tools/kurspaket.mjs denselben Code nutzt.
 */
export const KP_FORMAT = 'statik-quest-kurspaket';
const ITER = 250000;

const enc = new TextEncoder();
const dec = new TextDecoder();

export function b64(buf) {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
export function unb64(str) {
  const s = atob(str);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

/** WebCrypto vorhanden? (fehlt in unsicheren Kontexten und sehr alten Browsern) */
export const cryptoOk = () => !!(globalThis.crypto && globalThis.crypto.subtle);

/** Schlüssel aus Passwort ableiten (standardmäßig nicht exportierbar) */
export async function deriveKey(password, saltB64, iter = ITER, extractable = false) {
  const base = await crypto.subtle.importKey('raw', enc.encode(password.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: unb64(saltB64), iterations: iter },
    base, { name: 'AES-GCM', length: 256 }, extractable, ['encrypt', 'decrypt'],
  );
}

/**
 * Schlüssel als Rohbytes (Uint8Array) – zum Speichern auf dem Gerät.
 * Safari/WebKit kann CryptoKey-Objekte nicht in jeder Umgebung in IndexedDB ablegen
 * (Home-Bildschirm-App, Chrome/Edge auf iOS: „DataCloneError“); Bytes gehen überall.
 */
export async function exportRawKey(key) { return new Uint8Array(await crypto.subtle.exportKey('raw', key)); }
export async function importRawKey(bytes) { return crypto.subtle.importKey('raw', bytes, { name: 'AES-GCM' }, false, ['decrypt']); }

/** Eingabe vereinheitlichen: Leerzeichen am Rand weg, typografische Bindestriche (iOS-Tastatur, Kopieren) → „-“ */
export function normPassword(pw) { return String(pw ?? '').trim().replace(/[\u2010-\u2015\u2212]/g, '-'); }

/** Paket entschlüsseln → Objekt (wirft bei falschem Schlüssel) */
export async function decryptPackage(file, key) {
  if (!file || file.format !== KP_FORMAT) throw new Error('Unbekanntes Kurspaket-Format');
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(file.iv) }, key, unb64(file.ct));
  return JSON.parse(dec.decode(plain));
}

/** Paket verschlüsseln (nur im Werkzeug genutzt) */
export async function encryptPackage(obj, password, saltB64 = null) {
  const salt = saltB64 || b64(crypto.getRandomValues(new Uint8Array(16)));
  const key = await deriveKey(password, salt);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj)));
  return { format: KP_FORMAT, v: 1, kdf: { name: 'PBKDF2', hash: 'SHA-256', iter: ITER, salt }, iv: b64(iv), ct: b64(ct) };
}

export async function sha256(text) {
  const h = await crypto.subtle.digest('SHA-256', enc.encode(text));
  return b64(h);
}
