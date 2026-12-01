/**
 * Tresor: verschlüsselte Sicherung der privaten Arbeitsdateien im (öffentlichen) Repository.
 *
 * Enthält: docs/analyse.md, privat/kurspaket-quelle.json, privat/autor/**, privat/notizen/**
 * Nicht enthalten: privat/PASSWORT.txt (nie!) und PDFs (zu groß; Quellen liegen beim Nutzer).
 *
 *   node tools/tresor.mjs sichern            → tresor/privat.enc.json schreiben
 *   node tools/tresor.mjs wiederherstellen   → Dateien wiederherstellen (vorhandene bleiben, außer --ueberschreiben)
 *   node tools/tresor.mjs liste              → Inhalt anzeigen
 *
 * Passwort: Umgebungsvariable KURSPAKET_PASSWORT oder Datei privat/PASSWORT.txt (dasselbe wie beim Kurspaket).
 * Verschlüsselung wie beim Kurspaket: AES-GCM-256, Schlüssel per PBKDF2-SHA256.
 * Der Ordner tresor/ wird NICHT in den Offline-Cache der App aufgenommen (tools/release.mjs).
 */
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { encryptPackage, decryptPackage, deriveKey, sha256 } from '../js/content/crypto.js';

const root = new URL('..', import.meta.url).pathname;
const ENC = join(root, 'tresor/privat.enc.json');
const INCLUDE = ['docs/analyse.md', 'privat/kurspaket-quelle.json', 'privat/autor', 'privat/notizen'];
const SKIP = /(PASSWORT\.txt|\.pdf|\.png|\.jpg)$/i;

const [cmd, ...flags] = process.argv.slice(2);
const pwFile = join(root, 'privat/PASSWORT.txt');
const password = process.env.KURSPAKET_PASSWORT || (existsSync(pwFile) ? readFileSync(pwFile, 'utf8').trim() : '');
if (!password) { console.error('Kein Passwort: KURSPAKET_PASSWORT setzen oder privat/PASSWORT.txt anlegen.'); process.exit(1); }

function collect(p, out) {
  const abs = join(root, p);
  if (!existsSync(abs)) return;
  if (statSync(abs).isDirectory()) { for (const n of readdirSync(abs)) collect(join(p, n), out); return; }
  if (SKIP.test(p)) return;
  out[relative(root, abs).replace(/\\/g, '/')] = readFileSync(abs, 'utf8');
}

async function open() {
  const enc = JSON.parse(readFileSync(ENC, 'utf8'));
  return decryptPackage(enc, await deriveKey(password, enc.kdf.salt, enc.kdf.iter));
}

if (cmd === 'sichern') {
  const files = {};
  for (const p of INCLUDE) collect(p, files);
  const data = { art: 'tresor', stand: new Date().toISOString(), dateien: files };
  // Unverändert? Dann nicht neu schreiben (vermeidet unnötige Commits)
  if (existsSync(ENC)) {
    try {
      const old = await open();
      if (await sha256(JSON.stringify(old.dateien)) === await sha256(JSON.stringify(files))) { console.log('Tresor unverändert.'); process.exit(0); }
    } catch { console.error('Bestehender Tresor passt nicht zum Passwort – wird neu angelegt.'); }
  }
  const enc = await encryptPackage(data, password);
  mkdirSync(dirname(ENC), { recursive: true });
  writeFileSync(ENC, JSON.stringify(enc));
  const back = await open();
  if (JSON.stringify(back.dateien) !== JSON.stringify(files)) { console.error('Gegenprobe fehlgeschlagen!'); process.exit(1); }
  console.log(`Tresor gesichert: ${Object.keys(files).length} Dateien → tresor/privat.enc.json (Gegenprobe ok)`);
} else if (cmd === 'wiederherstellen') {
  const data = await open();
  let n = 0, skipped = 0;
  for (const [p, text] of Object.entries(data.dateien)) {
    const abs = join(root, p);
    if (existsSync(abs) && !flags.includes('--ueberschreiben')) { skipped++; continue; }
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, text);
    n++;
  }
  console.log(`Tresor (Stand ${data.stand}): ${n} Dateien wiederhergestellt, ${skipped} vorhandene übersprungen.`);
} else if (cmd === 'liste') {
  const data = await open();
  console.log(`Stand ${data.stand}`);
  for (const [p, t] of Object.entries(data.dateien)) console.log(`  ${p} (${t.length} Zeichen)`);
} else {
  console.log('Aufruf: node tools/tresor.mjs sichern | wiederherstellen [--ueberschreiben] | liste');
}
