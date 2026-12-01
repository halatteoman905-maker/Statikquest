/**
 * Kurspaket ver- und entschlüsseln (Originalaufgaben aus Vorlesungs- und Übungsskript).
 *
 *   node tools/kurspaket.mjs verschluesseln [privat/kurspaket-quelle.json] [--neues-passwort]
 *   node tools/kurspaket.mjs entschluesseln [privat/kurspaket-quelle.json]
 *
 * Passwort: Umgebungsvariable KURSPAKET_PASSWORT oder Datei privat/PASSWORT.txt.
 * Beim Verschlüsseln wird das „Salz“ der bestehenden Datei beibehalten (außer mit
 * --neues-passwort). Dadurch bleibt der auf den Geräten gespeicherte Schlüssel gültig
 * und neue Aufgaben werden nach einem Update ohne erneute Passworteingabe entschlüsselt.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { encryptPackage, decryptPackage, deriveKey } from '../js/content/crypto.js';

const root = new URL('..', import.meta.url);
const ENC = new URL('inhalte/kurspaket.enc.json', root);
const [cmd, file = 'privat/kurspaket-quelle.json', ...flags] = process.argv.slice(2);
const pwFile = new URL('privat/PASSWORT.txt', root);
const password = process.env.KURSPAKET_PASSWORT || (existsSync(pwFile) ? readFileSync(pwFile, 'utf8').trim() : '');
if (!password) { console.error('Kein Passwort: KURSPAKET_PASSWORT setzen oder privat/PASSWORT.txt anlegen.'); process.exit(1); }

if (cmd === 'verschluesseln') {
  const src = JSON.parse(readFileSync(new URL(file, root), 'utf8'));
  let salt = null;
  if (existsSync(ENC) && !flags.includes('--neues-passwort')) {
    const old = JSON.parse(readFileSync(ENC, 'utf8'));
    // Prüfen, dass das Passwort zum bisherigen Paket passt (sonst wären Geräte-Schlüssel ungültig)
    try { await decryptPackage(old, await deriveKey(password, old.kdf.salt, old.kdf.iter)); salt = old.kdf.salt; }
    catch { console.error('Das Passwort passt nicht zum bisherigen Kurspaket. Für ein neues Passwort --neues-passwort angeben.'); process.exit(1); }
  }
  const enc = await encryptPackage(src, password, salt);
  writeFileSync(ENC, JSON.stringify(enc));
  // Gegenprobe
  const back = await decryptPackage(enc, await deriveKey(password, enc.kdf.salt, enc.kdf.iter));
  if (JSON.stringify(back) !== JSON.stringify(src)) { console.error('Gegenprobe fehlgeschlagen!'); process.exit(1); }
  console.log(`Kurspaket verschlüsselt: ${src.aufgaben.length} Aufgaben → inhalte/kurspaket.enc.json (${salt ? 'bisheriges' : 'neues'} Salz, Gegenprobe ok)`);
} else if (cmd === 'entschluesseln') {
  const enc = JSON.parse(readFileSync(ENC, 'utf8'));
  const data = await decryptPackage(enc, await deriveKey(password, enc.kdf.salt, enc.kdf.iter));
  writeFileSync(new URL(file, root), JSON.stringify(data, null, 1));
  console.log(`Entschlüsselt nach ${file}: ${data.aufgaben.length} Aufgaben`);
} else {
  console.log('Aufruf: node tools/kurspaket.mjs verschluesseln|entschluesseln [datei] [--neues-passwort]');
}
