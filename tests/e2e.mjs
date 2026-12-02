/**
 * Ende-zu-Ende-Test (Playwright/Chromium) – bedient die App wie ein Mensch.
 *
 * Prüft u. a.: Zahleneingabe mit Komma/Punkt/Minus (−), Einheitenumrechnung,
 * Fehlerhinweise, Auswahl per Tastatur (1–4, Enter), Zuordnen, Sortieren,
 * Freikörperbild, Schritt-Modus, XP/Fortschritt nach Neuladen, Kurspaket,
 * Export/Import zwischen zwei „Geräten“ (Zusammenführen ohne Doppelungen),
 * Offline-Betrieb, Update ohne Datenverlust, Layout in Tablet- und Desktop-Größe.
 *
 * Aufruf: node tests/e2e.mjs   (startet eigene Server auf 8781/8782)
 */
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync, cpSync, rmSync, writeFileSync, appendFileSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = new URL('..', import.meta.url).pathname;
const WORK = process.env.E2E_DIR || join(tmpdir(), 'sq-e2e');
const SHOTS = join(WORK, 'shots');
rmSync(WORK, { recursive: true, force: true });
mkdirSync(SHOTS, { recursive: true });

let failures = 0, passes = 0;
function ok(cond, msg) { if (cond) { passes++; console.log('  ✓ ' + msg); } else { failures++; console.log('  ✗ ' + msg); } }

// Zwei Kopien der App: A für die meisten Tests, B für den Update-Test
const APP_A = join(WORK, 'appA'), APP_B = join(WORK, 'appB');
const copy = (dst) => cpSync(ROOT, dst, { recursive: true, filter: (p) => !p.includes('/.git') && !p.includes('/privat') && !p.includes('/tests/') });
copy(APP_A); copy(APP_B);
const servers = [
  spawn('python3', ['-m', 'http.server', '8781', '--bind', '127.0.0.1'], { cwd: APP_A, stdio: 'ignore' }),
  spawn('python3', ['-m', 'http.server', '8782', '--bind', '127.0.0.1'], { cwd: APP_B, stdio: 'ignore' }),
];
// Server auch bei einem Abbruch beenden – sonst blockieren sie beim nächsten Lauf die Ports
process.on('exit', () => servers.forEach((s) => { try { s.kill(); } catch { /* schon beendet */ } }));
await new Promise((r) => setTimeout(r, 900));
const A = 'http://127.0.0.1:8781/', B = 'http://127.0.0.1:8782/';
const PW = (() => { try { return readFileSync(join(ROOT, 'privat/PASSWORT.txt'), 'utf8').trim(); } catch { return null; } })();
const k1 = JSON.parse(readFileSync(join(ROOT, 'inhalte/kapitel-01.json'), 'utf8'));
const taskById = (id) => k1.aufgaben.find((t) => t.id === id);

const browser = await chromium.launch();
const errors = [];
async function newPage(ctx) {
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push(m.text()); });
  return p;
}
const ready = (p) => p.waitForSelector('html[data-ready="1"]', { timeout: 15000 });
async function go(p, base, hash) { await p.goto(base + hash); await ready(p); await p.waitForTimeout(250); }
const xp = async (p) => Number((await p.locator('#topbar-stats').innerText()).match(/(\d+)\/\d+/)?.[1] ?? NaN);
const fbOk = (p) => p.locator('article.task .feedback.ok').first();

/* ================= Gerät 1 (Tablet hochkant, Touch) ================= */
console.log('Gerät 1: Aufgaben lösen');
const ctx1 = await browser.newContext({ viewport: { width: 800, height: 1280 }, hasTouch: true, acceptDownloads: true });
const p1 = await newPage(ctx1);
await go(p1, A, '#/start');
ok(await p1.locator('h1', { hasText: 'Statik-Quest' }).isVisible(), 'Startseite lädt');

// Zahl mit Komma
await go(p1, A, '#/aufgabe/T1.2b');
await p1.locator('article.task input[inputmode=decimal]').first().fill('5,50');
await p1.keyboard.press('Enter');
await fbOk(p1).waitFor({ timeout: 3000 }).catch(() => {});
ok(await fbOk(p1).isVisible(), 'Zahl mit Komma „5,50“ wird als richtig erkannt (Enter = prüfen)');
await p1.waitForTimeout(300);
ok((await xp(p1)) === 20, `XP steigt nach Lösung (Schwierigkeit 2 → 20 XP), ist ${await xp(p1)}`);

// Zahl mit Punkt + typischer Fehler
await go(p1, A, '#/aufgabe/T1.4a');
const inp = p1.locator('article.task input[inputmode=decimal]').first();
await inp.fill('5.886');
await p1.locator('article.task button', { hasText: 'Prüfen' }).click();
const fbG = p1.locator('article.task .field .fb.err').first();
ok((await fbG.innerText()).replace(/\s+/g, '').includes('g=10') && await fbG.locator('.katex').count() > 0, 'typischer Fehler g = 9,81 wird gezielt erklärt (Formel gesetzt)');
await inp.fill('6.0');
await p1.locator('article.task button', { hasText: 'Prüfen' }).click();
ok(await fbOk(p1).isVisible(), 'Zahl mit Punkt „6.0“ wird als richtig erkannt');

// Vorzeichen-, Einheiten- und Faktorfehler, Minus-Taste
await go(p1, A, '#/aufgabe/T1.2e');
const ins = p1.locator('article.task input[inputmode=decimal]');
await ins.nth(0).fill('0,12'); // in cm erwartet → Einheitenfehler (Faktor 100)
await ins.nth(1).fill('30');    // 0,5 h statt 0,5 t
await ins.nth(2).fill('6,24');
await p1.locator('article.task button', { hasText: 'Prüfen' }).click();
const fbs = await p1.locator('article.task .field .fb').allInnerTexts();
ok(/Faktor 100/.test(fbs[0]), 'Einheitenfehler (Faktor 100) erkannt');
ok(/maßgebend ist hier aber/.test(fbs[1]), 'aufgabenspezifische Fehlantwort erkannt');
ok(/getrennt/.test(fbs[2]), 'zweite typische Fehlantwort erkannt');
await ins.nth(0).fill('12'); await ins.nth(1).fill('18,25'); await ins.nth(2).fill('6,3025');
await p1.locator('article.task button', { hasText: 'Prüfen' }).click();
ok(await fbOk(p1).isVisible(), 'nach Korrektur gelöst (zweiter Versuch)');

// ±-Taste und Vorzeichenfehler bei Generator
await go(p1, A, '#/aufgabe/gen:G1:4242:2');
const gIns = p1.locator('article.task input[inputmode=decimal]');
await gIns.nth(0).fill('12');
await p1.locator('article.task .numrow .pm').first().click();
ok((await gIns.nth(0).inputValue()) === '-12', '±-Taste setzt das Minuszeichen');

// Auswahl per Tastatur
await go(p1, A, '#/aufgabe/T1.1c');
const opts = await p1.locator('article.task .opt').allInnerTexts();
const idx = opts.findIndex((t) => t.includes('Leistungsphasen 1 bis 5'));
await p1.evaluate(() => document.activeElement?.blur());
await p1.keyboard.press(String(idx + 1));
await p1.keyboard.press('Enter');
ok(await fbOk(p1).isVisible(), 'Auswahl mit Taste 1–4 und Enter');

// Zuordnen
await go(p1, A, '#/aufgabe/T1.1a');
for (const pair of taskById('T1.1a').paare) {
  await p1.locator('.match .col').nth(0).locator('.chip', { hasText: pair.links }).click();
  await p1.locator('.match .col').nth(1).locator('.chip', { hasText: pair.rechts }).click();
}
await p1.locator('article.task button', { hasText: 'Prüfen' }).click();
ok(await fbOk(p1).isVisible(), 'Zuordnen per Antippen');

// Sortieren (▲-Tasten)
await go(p1, A, '#/aufgabe/T1.2c');
const target = taskById('T1.2c').elemente;
for (let i = 0; i < target.length; i++) {
  let texts = await p1.locator('.sortitem .txt').allInnerTexts();
  let cur = texts.findIndex((t) => t.trim() === target[i]);
  while (cur > i) { await p1.locator('.sortitem').nth(cur).getByRole('button', { name: 'nach oben' }).click(); cur--; }
}
await p1.locator('article.task button', { hasText: 'Prüfen' }).click();
ok(await fbOk(p1).isVisible(), 'Sortieren mit ▲');

// Freikörperbild
await go(p1, A, '#/aufgabe/T1.3c');
await p1.locator('.fkb-palette .chip', { hasText: /^↗G$/ }).click();
await p1.getByRole('button', { name: 'Punkt Schwerpunkt S' }).click();
await p1.getByRole('button', { name: 'Richtung nach unten' }).click();
await p1.locator('.fkb-palette .chip', { hasText: 'K (Kiste auf Boden)' }).click();
await p1.getByRole('button', { name: 'Punkt Berührpunkt B' }).click();
await p1.getByRole('button', { name: 'Richtung nach unten' }).click();
await p1.locator('article.task button', { hasText: 'Prüfen' }).click();
const fkbMsg = await p1.locator('article.task .feedback').innerText();
ok(/auf den Boden/.test(fkbMsg) && /fehlt/.test(fkbMsg), 'FKB: überzählige Kraft und fehlende Kraft erkannt');
await p1.locator('.fkb-list .item', { hasText: 'Kiste auf Boden' }).getByRole('button', { name: 'Kraft entfernen' }).click();
await p1.locator('.fkb-palette .chip', { hasText: 'N (Boden auf Kiste)' }).click();
await p1.getByRole('button', { name: 'Punkt Berührpunkt B' }).click();
await p1.getByRole('button', { name: 'Richtung nach oben', exact: true }).click();
await p1.locator('article.task button', { hasText: 'Prüfen' }).click();
ok(await fbOk(p1).isVisible(), 'FKB vollständig und richtig');

// Schritt-für-Schritt (mit echtem Minuszeichen U+2212)
await go(p1, A, '#/aufgabe/T1.5e');
const sIn = () => p1.locator('.step:not(.locked) input[inputmode=decimal]');
await sIn().nth(0).fill('12,5'); await sIn().nth(1).fill('21,65');
await p1.locator('article.task > .task-layout button', { hasText: 'Prüfen' }).click();
ok(await p1.locator('.step').nth(0).evaluate((e) => e.classList.contains('done')), 'Schritt 1 geprüft und abgeschlossen');
await p1.locator('.step').nth(1).getByRole('button', { name: 'Schritt-Lösung zeigen' }).click();
const s3 = p1.locator('.step').nth(2).locator('input[inputmode=decimal]');
await s3.nth(0).fill('−12,5'); await s3.nth(1).fill('−21,65');
await p1.locator('article.task > .task-layout button', { hasText: 'Prüfen' }).click();
await p1.locator('.step').nth(3).locator('input[inputmode=decimal]').fill('25');
await p1.locator('article.task > .task-layout button', { hasText: 'Prüfen' }).click();
ok(/Alle Schritte richtig/.test(await p1.locator('article.task .feedback').innerText()), 'Schritt-Modus komplett (Minus als „−“ akzeptiert)');
await p1.waitForTimeout(600);

// Persistenz nach Neuladen
const xpBefore = await xp(p1);
await p1.reload(); await ready(p1);
ok((await xp(p1)) === xpBefore && xpBefore > 0, `Fortschritt bleibt nach Neuladen erhalten (${xpBefore} XP)`);
await go(p1, A, '#/uebersicht');
ok(await p1.locator('.comp.l1, .comp.l2').count() > 0, 'Kompetenzkarte zeigt Beherrschung');
await p1.screenshot({ path: join(SHOTS, 'uebersicht_tablet.png'), fullPage: true });

// Kurspaket entsperren
if (PW) {
  await go(p1, A, '#/einstellungen');
  await p1.locator('input[type=password]').fill('falsch');
  await p1.locator('button', { hasText: 'Entsperren' }).click();
  await p1.waitForTimeout(1500);
  ok(/nicht richtig/.test(await p1.locator('#toast-root').innerText()), 'falsches Kurspaket-Passwort wird abgelehnt');
  await p1.locator('input[type=password]').fill(PW);
  await p1.locator('button', { hasText: 'Entsperren' }).click();
  await p1.waitForSelector('text=/Entsperrt – \\d+ Originalaufgaben/', { timeout: 8000 }).catch(() => {});
  ok(await p1.locator('text=/Entsperrt – \\d+ Originalaufgaben/').count() > 0, 'Kurspaket mit richtigem Passwort entsperrt');
  await go(p1, A, '#/aufgabe/UE-1.1-A2');
  const kIn = p1.locator('article.task input[inputmode=decimal]');
  await kIn.nth(0).fill('16,43');
  await p1.locator('article.task select').nth(1).selectOption('kN');
  await kIn.nth(1).fill('0,0245');
  await p1.locator('article.task button', { hasText: 'Prüfen' }).click();
  ok(await fbOk(p1).isVisible(), 'Originalaufgabe ÜS A.2 lösbar, Einheit umstellbar (N → kN)');
  ok(await p1.locator('.badge.src-uebungsskript', { hasText: 'Übungsskript 1.1 A.2' }).isVisible(), 'Quelle „Übungsskript“ mit Originalnummer sichtbar');
  await p1.reload(); await ready(p1);
  ok(await p1.locator('article.task h2', { hasText: 'A.2' }).count() > 0, 'Kurspaket bleibt nach Neuladen entsperrt');
  // Safari/iPadOS: CryptoKey-Objekte lassen sich dort nicht immer in IndexedDB speichern (DataCloneError)
  const cw = await browser.newContext();
  await cw.addInitScript(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (v, ...r) {
      if (v && v.value instanceof CryptoKey) throw new DOMException('The object can not be cloned.', 'DataCloneError');
      return put.call(this, v, ...r);
    };
  });
  const pw8 = await newPage(cw);
  await go(pw8, A, '#/einstellungen');
  await pw8.locator('input[type=password]').fill(' ' + PW.replace(/-/g, '–') + ' ');
  await pw8.locator('button', { hasText: 'Entsperren' }).click();
  await pw8.waitForSelector('text=/Entsperrt – \\d+ Originalaufgaben/', { timeout: 8000 }).catch(() => {});
  await pw8.reload(); await ready(pw8);
  ok(await pw8.locator('text=/Entsperrt – \\d+ Originalaufgaben/').count() > 0, 'Kurspaket auch mit Safari-Speicherverhalten entsperrt und nach Neuladen gemerkt (Leerzeichen/Gedankenstrich toleriert)');
  await cw.close();
} else ok(false, 'Kurspaket-Passwort nicht gefunden (privat/PASSWORT.txt)');

// Kapiteltest (Boss-Level) durchspielen – Antworten absichtlich teils falsch
await go(p1, A, '#/boss/1');
await p1.locator('button', { hasText: 'Test starten' }).click();
await p1.waitForTimeout(300);
for (let i = 0; i < 8; i++) {
  await p1.waitForSelector('article.task', { timeout: 5000 });
  const t = p1.locator('article.task');
  if (await t.locator('.step').count()) {
    const n = await t.locator('.step').count();
    for (let k = 0; k < n; k++) {
      const st = t.locator('.step').nth(k);
      const ins2 = st.locator('input[inputmode=decimal]');
      for (let j = 0; j < await ins2.count(); j++) await ins2.nth(j).fill('1');
      if (await st.locator('.opt').count()) await st.locator('.opt').first().click();
      await t.locator('button', { hasText: 'Abgeben' }).click();
      if (await t.locator('button', { hasText: /Nächste Aufgabe|Zur Auswertung/ }).isVisible()) break;
    }
  } else {
    const ins2 = t.locator('input[inputmode=decimal]');
    for (let j = 0; j < await ins2.count(); j++) await ins2.nth(j).fill('1');
    if (await t.locator('.opt').count()) await t.locator('.opt').first().click();
    if (await t.locator('button', { hasText: 'Wahr (W)' }).count()) await t.locator('button', { hasText: 'Wahr (W)' }).click();
    const lefts = t.locator('.match .col').nth(0).locator('.chip');
    for (let j = 0; j < await lefts.count(); j++) { await lefts.nth(j).click(); await t.locator('.match .col').nth(1).locator('.chip').nth(j).click(); }
    if (await t.locator('.fkb-palette').count()) {
      await t.locator('.fkb-palette .chip').first().click();
      await t.locator('.fkb-pt').first().click();
      await p1.getByRole('button', { name: 'Richtung nach unten' }).click();
    }
    await t.locator('button', { hasText: 'Abgeben' }).click();
  }
  const next = t.locator('button', { hasText: /Nächste Aufgabe|Zur Auswertung/ });
  await next.waitFor({ timeout: 3000 });
  await next.click();
  await p1.waitForTimeout(250);
}
ok(await p1.locator('h1', { hasText: 'Auswertung Kapiteltest 1' }).isVisible(), 'Kapiteltest bis zur Auswertung durchspielbar');
ok(await p1.locator('details.card').count() === 8, 'Auswertung zeigt alle 8 Aufgaben mit Musterlösung');
await p1.screenshot({ path: join(SHOTS, 'boss_auswertung.png') });

// Export
await go(p1, A, '#/einstellungen');
const [dl] = await Promise.all([p1.waitForEvent('download'), p1.locator('button', { hasText: 'Exportieren' }).click()]);
const exportPath = join(WORK, 'export.json');
await dl.saveAs(exportPath);
const exp = JSON.parse(readFileSync(exportPath, 'utf8'));
ok(exp.format === 'statik-quest-fortschritt' && exp.events.length > 5, `Export enthält ${exp.events.length} Ereignisse`);

/* ================= Gerät 2 (PC) – Import/Zusammenführen ================= */
console.log('Gerät 2: Import und Zusammenführen');
const ctx2 = await browser.newContext({ viewport: { width: 1920, height: 1080 }, acceptDownloads: true });
const p2 = await newPage(ctx2);
await go(p2, A, '#/aufgabe/T1.4a');
await p2.locator('article.task input[inputmode=decimal]').first().fill('6');
await p2.keyboard.press('Enter');
await go(p2, A, '#/einstellungen');
await p2.locator('input[type=file]').setInputFiles(exportPath);
await p2.waitForSelector('.dialog', { timeout: 5000 });
const dtxt = await p2.locator('.dialog').innerText();
ok(new RegExp(`${exp.events.length} neue Lerneinträge`).test(dtxt), `Import übernimmt ${exp.events.length} Einträge`);
await p2.locator('.dialog button').click();
await p2.locator('input[type=file]').setInputFiles(exportPath);
await p2.waitForSelector('.dialog', { timeout: 5000 });
ok(/0 neue Lerneinträge/.test(await p2.locator('.dialog').innerText()), 'zweiter Import erzeugt keine Doppelungen');
await p2.locator('.dialog button').click();
const nEv = await p2.evaluate(() => new Promise((res) => { const r = indexedDB.open('statik-quest'); r.onsuccess = () => { const tx = r.result.transaction('events').objectStore('events').count(); tx.onsuccess = () => res(tx.result); }; }));
ok(nEv === exp.events.length + 1, `Gerät 2 hat eigene + importierte Einträge (${nEv})`);

/* ================= Offline ================= */
console.log('Offline-Betrieb');
await p1.reload(); await ready(p1);
await p1.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => {});
ok(await p1.evaluate(() => !!navigator.serviceWorker.controller), 'Service Worker kontrolliert die Seite');
await ctx1.setOffline(true);
await p1.reload(); await ready(p1);
await go(p1, A, '#/lektion/L1.5');
ok(await p1.locator('h1', { hasText: 'Die Kraft' }).count() > 0 && await p1.locator('#sec-merke').count() > 0, 'Lektion offline verfügbar');
ok(await p1.locator('.katex').count() > 3, 'Formeln (KaTeX) offline gerendert');
ok(await p1.locator('.callout.hm', { hasText: 'Anhang A8' }).count() > 0, 'Lektion zeigt „In der Klausur nachschlagen“ (Hilfsmittel A8)');
await go(p1, A, '#/lektion/L2.3');
ok(await p1.locator('text=wird freigeschaltet, sobald').count() > 0, 'Kapitel 2 ist ohne bestandenen Kapiteltest 1 gesperrt');
await go(p1, A, '#/aufgabe/T2.1b');
await p1.locator('article.task input[inputmode=decimal]').nth(0).fill('16');
await p1.locator('article.task input[inputmode=decimal]').nth(1).fill('12');
await p1.locator('article.task input[inputmode=decimal]').nth(2).fill('20');
await p1.keyboard.press('Enter');
ok(await fbOk(p1).isVisible(), 'Aufgabe offline lösbar');
ok(await p1.locator('.hmref', { hasText: 'Hilfsmittel A8 S. 1' }).count() > 0, 'Aufgabe zeigt Kurzverweis ins Hilfsmittel (über die Kompetenz)');
await ctx1.setOffline(false);

/* ================= Update ohne Datenverlust ================= */
console.log('Update');
const ctx3 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const p3 = await newPage(ctx3);
await go(p3, B, '#/aufgabe/T1.4a');
await p3.locator('article.task input[inputmode=decimal]').first().fill('6');
await p3.keyboard.press('Enter');
await fbOk(p3).waitFor({ timeout: 3000 });
await p3.waitForTimeout(500);
await p3.reload(); await ready(p3);
await p3.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 });
const xp3 = await xp(p3);
const v1 = await p3.evaluate(async () => (await caches.keys()).join(','));
appendFileSync(join(APP_B, 'css/app.css'), '\n/* Update-Test */\n');
execFileSync('node', [join(APP_B, 'tools/release.mjs')]);
await p3.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); });
await p3.waitForSelector('.banner.update', { timeout: 15000 }).catch(() => {});
ok(await p3.locator('.banner.update').isVisible(), 'Hinweis „Neue Version verfügbar“ erscheint');
await Promise.all([p3.waitForEvent('load', { timeout: 15000 }), p3.locator('.banner.update button', { hasText: 'Jetzt aktualisieren' }).click()]);
await ready(p3);
const v2 = await p3.evaluate(async () => (await caches.keys()).join(','));
ok(v1 !== v2, `neue Version aktiv (${v1} → ${v2})`);
ok((await xp(p3)) === xp3 && xp3 > 0, `Fortschritt nach Update erhalten (${xp3} XP)`);

/* ================= Kapitel 3 ================= */
console.log('Kapitel 3');
{
  const c4 = await browser.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: true });
  const p4 = await newPage(c4);
  await go(p4, A, '#/lektion/L3.1');
  ok(await p4.locator('text=wird freigeschaltet, sobald').count() > 0, 'Kapitel 3 ist ohne bestandenen Kapiteltest 2 gesperrt');
  await go(p4, A, '#/einstellungen');
  await p4.locator('label', { hasText: 'Alle Kapitel sofort freischalten' }).click();
  await go(p4, A, '#/lektion/L3.4');
  ok(await p4.locator('h1', { hasText: 'Gleichgewicht' }).count() > 0 && await p4.locator('.viz').count() > 0, 'Lektion L3.4 mit Visualisierung „Kippen“');
  const readout = p4.locator('.viz .callout');
  ok(/liegt sicher/.test(await readout.innerText()), 'Kippen: Ausgangszustand liegt sicher (A = 2,5 kN)');
  await p4.locator('.viz input[type=range]').first().fill('20');
  await p4.waitForTimeout(200);
  ok(/kippt um B/.test(await readout.innerText()), 'Kippen: mit P = 20 kN kippt das Brett');
  ok(await p4.locator('.callout.hm', { hasText: 'Anhang A8' }).count() > 0, 'L3.4 verweist auf Hilfsmittel A8');
  await go(p4, A, '#/aufgabe/T3.4b');
  const i4 = p4.locator('article.task input[inputmode=decimal]');
  await i4.nth(0).fill('7,8'); await i4.nth(1).fill('8,2');
  await p4.keyboard.press('Enter');
  const fb4 = p4.locator('article.task .fb.err').first();
  ok(/Das ist B/.test(await fb4.innerText()) && await fb4.locator('.katex').count() > 0, 'T3.4b: vertauschte Auflagerkräfte erkannt, Hinweis mit gesetzter Formel');
  await i4.nth(0).fill('8,2'); await i4.nth(1).fill('7,8');
  await p4.keyboard.press('Enter');
  ok(await fbOk(p4).isVisible(), 'T3.4b: A = 8,2 kN, B = 7,8 kN richtig');
  await go(p4, A, '#/aufgabe/gen:G6:4242:3');
  ok(await p4.locator('article.task h2', { hasText: 'Kippt das Brett' }).count() > 0 && await p4.locator('article.task svg.sketch').count() > 0, 'Generator G6 (Stufe 3) mit Skizze');
  await go(p4, A, '#/boss/3');
  ok(await p4.locator('button', { hasText: 'Test starten' }).count() > 0, 'Kapiteltest 3 verfügbar');

  /* ---- Kapitel 4 (gleicher Kontext, alle Kapitel frei) ---- */
  console.log('Kapitel 4');
  await go(p4, A, '#/lektion/L4.1');
  const rd = p4.locator('.viz .callout');
  ok(/kippt nach rechts/.test(await rd.innerText()), 'Schwerpunkt-Visualisierung: Finger links von S → kippt nach rechts');
  await p4.locator('.viz input[type=range]').first().fill('8.9');
  await p4.waitForTimeout(200);
  ok(/balanciert/.test(await rd.innerText()), 'Schwerpunkt-Visualisierung: Finger unter S (8,86 cm) → balanciert');
  await go(p4, A, '#/aufgabe/T4.3c');
  const i5 = p4.locator('article.task input[inputmode=decimal]');
  await i5.nth(0).fill('324'); await i5.nth(1).fill('3132'); await i5.nth(2).fill('9,67');
  await p4.keyboard.press('Enter');
  ok(await fbOk(p4).isVisible(), 'T4.3c: T-Querschnitt tabellarisch richtig (z̄_S = 9,67 cm)');
  await go(p4, A, '#/aufgabe/gen:G7:202:2');
  ok(await p4.locator('article.task svg.sketch .loch').count() > 0, 'Generator G7 zeichnet den Ausschnitt als negative Fläche');
  await go(p4, A, '#/boss/4');
  ok(await p4.locator('button', { hasText: 'Test starten' }).count() > 0, 'Kapiteltest 4 verfügbar');

  /* ---- Kapitel 5 ---- */
  console.log('Kapitel 5');
  await go(p4, A, '#/lektion/L5.3');
  await p4.locator('.viz input[type=range]').first().fill('6');
  await p4.waitForTimeout(200);
  const vizSvg = await p4.locator('.viz svg.sketch').textContent();
  ok(/Bz\s*=\s*50 kN/.test(vizSvg) && !/Az\s*=/.test(vizSvg), 'Auflager-Visualisierung: Last über B → B_z = F = 50 kN, A_z = 0');
  await go(p4, A, '#/aufgabe/T5.3a');
  await p4.locator('.fkb-palette .chip', { hasText: /^↗Ax$/ }).click();
  await p4.getByRole('button', { name: 'Punkt Festlager A' }).click();
  await p4.getByRole('button', { name: 'Richtung nach rechts', exact: true }).click();
  await p4.locator('.fkb-palette .chip', { hasText: /^↗Az$/ }).click();
  await p4.getByRole('button', { name: 'Punkt Festlager A' }).click();
  await p4.getByRole('button', { name: 'Richtung nach oben', exact: true }).click();
  await p4.locator('.fkb-palette .chip', { hasText: /^↗Bz$/ }).click();
  await p4.getByRole('button', { name: 'Punkt Loslager B' }).click();
  await p4.getByRole('button', { name: 'Richtung nach oben', exact: true }).click();
  await p4.locator('article.task button', { hasText: 'Prüfen' }).click();
  ok(await fbOk(p4).isVisible(), 'T5.3a: Freikörperbild mit A_x, A_z, B_z richtig');
  await go(p4, A, '#/aufgabe/T5.3b');
  const i6 = p4.locator('article.task input[inputmode=decimal]');
  await i6.nth(0).fill('10'); await i6.nth(1).fill('20');
  await p4.keyboard.press('Enter');
  ok(await fbOk(p4).isVisible(), 'T5.3b: Auflagerkräfte richtig');
  await go(p4, A, '#/aufgabe/gen:G8:13:3');
  ok(await p4.locator('article.task h2', { hasText: 'Kragarm' }).count() > 0 && await p4.locator('article.task svg.sketch').count() > 0, 'Generator G8 (Stufe 3) mit Skizze');
  await go(p4, A, '#/boss/5');
  ok(await p4.locator('button', { hasText: 'Test starten' }).count() > 0, 'Kapiteltest 5 verfügbar');

  /* ---- Kapitel 6 ---- */
  console.log('Kapitel 6');
  await go(p4, A, '#/lektion/L6.5');
  const rz = p4.locator('.viz .callout');
  ok(/Knick/.test(await rz.innerText()) && await p4.locator('.viz svg.sketch .verlauf-linie').count() === 2, 'Zustandslinien-Visualisierung: Einzellast mit V- und M-Linie, Hinweis auf Knick');
  await p4.locator('.viz .seg button', { hasText: 'Einzelmoment' }).click();
  await p4.waitForTimeout(200);
  ok(/springt/.test(await rz.innerText()) && /−5/.test(await p4.locator('.viz svg.sketch').textContent()), 'Zustandslinien-Visualisierung: Einzelmoment → V = −M/l = −5 kN, Sprung in M');
  await go(p4, A, '#/lektion/L6.7');
  ok(/Stützmoment/.test(await p4.locator('.viz .callout').innerText()) && await p4.locator('.callout.hm', { hasText: 'Anhang A4' }).count() > 0, 'L6.7: Kragarm-Visualisierung und Verweis auf Hilfsmittel A4');
  await go(p4, A, '#/aufgabe/T6.4e');
  const karten = p4.locator('article.task .diag-opt');
  ok(await karten.count() === 4, 'T6.4e: vier V-Linien zur Auswahl');
  const richtig6 = await karten.evaluateAll((cs) => cs.findIndex((c) => { const t = [...c.querySelectorAll('svg text')].map((e) => e.textContent.trim()); return t.filter((x) => x === '20').length === 2 && t.filter((x) => x === '−10').length === 2; }));
  await karten.nth(richtig6).click();
  await p4.locator('article.task input[inputmode=decimal]').first().fill('20');
  await p4.locator('article.task button', { hasText: 'Prüfen' }).click();
  ok(richtig6 >= 0 && await fbOk(p4).isVisible(), 'T6.4e: richtige V-Linie und V₁₂ = 20 kN erkannt');
  await go(p4, A, '#/aufgabe/T6.7d');
  const i7 = p4.locator('article.task input[inputmode=decimal]');
  await i7.nth(0).fill('-2,5'); await i7.nth(1).fill('28,75');
  await p4.keyboard.press('Enter');
  ok(/Hilfsmittel A4\.2/.test(await p4.locator('article.task .fb.err').first().innerText()), 'T6.7d: negativer Abstand x̄₀ → Hinweis auf Hilfsmittel A4.2 (Betrag)');
  await go(p4, A, '#/aufgabe/gen:G9:303:3');
  ok(await p4.locator('article.task h2', { hasText: 'Kragarm' }).count() > 0 && await p4.locator('article.task svg.sketch .faser').count() > 0, 'Generator G9 (Stufe 3) mit Bezugsfaser');
  await go(p4, A, '#/aufgabe/gen:G10:13:3');
  ok(await p4.locator('article.task h2', { hasText: 'Längslast' }).count() > 0, 'Generator G10 (Stufe 3): Stütze mit Längslast');
  await go(p4, A, '#/boss/6');
  ok(await p4.locator('button', { hasText: 'Test starten' }).count() > 0, 'Kapiteltest 6 verfügbar');

  /* ---- Kapitel 7 ---- */
  console.log('Kapitel 7');
  await go(p4, A, '#/lektion/L7.4');
  const rd7 = p4.locator('.viz .callout');
  ok(/A_H|q\s*l/.test(await rd7.textContent()) && await p4.locator('.viz svg.sketch .verlauf-linie').count() >= 4, 'Dreigelenk-Visualisierung: Schub und M-Linie an allen Stäben');
  await p4.locator('.viz .seg button', { hasText: 'Gelenk in der Ecke' }).click();
  await p4.waitForTimeout(200);
  ok(/Pendelstab/.test(await rd7.innerText()), 'Dreigelenk-Visualisierung: Gelenk in der Ecke → Pendelstab');
  await go(p4, A, '#/aufgabe/T7.2a');
  const i8 = p4.locator('article.task input[inputmode=decimal]');
  await i8.nth(0).fill('-24'); await i8.nth(1).fill('-15'); await i8.nth(2).fill('15');
  await p4.keyboard.press('Enter');
  ok(/Querkraft/.test(await p4.locator('article.task .fb.err').first().innerText()), 'T7.2a: N₂₃ = N₂₁ als typischer Fehler erkannt');
  await i8.nth(1).fill('6');
  await p4.keyboard.press('Enter');
  ok(await fbOk(p4).isVisible(), 'T7.2a: Eckregel M₂₃ = M₂₁, N₂₃ = V₂₁, V₂₃ = −N₂₁ richtig');
  await go(p4, A, '#/aufgabe/T7.5c');
  const k7 = p4.locator('article.task .diag-opt');
  const r7 = await k7.evaluateAll((cs) => cs.findIndex((c) => { const t = [...c.querySelectorAll('svg text')].map((e) => e.textContent.trim()); return t.includes('−16') && !t.includes('16') && !t.includes('−24'); }));
  await k7.nth(r7).click();
  const i9 = p4.locator('article.task input[inputmode=decimal]');
  await i9.nth(0).fill('8'); await i9.nth(1).fill('-16');
  await p4.locator('article.task button', { hasText: 'Prüfen' }).click();
  ok(r7 >= 0 && await fbOk(p4).isVisible(), 'T7.5c: M-Linie des Dreigelenkrahmens und A_H, M₂ richtig');
  await go(p4, A, '#/aufgabe/gen:G11:5:3');
  ok(await p4.locator('article.task h2', { hasText: 'Stiel' }).count() > 0 && await p4.locator('article.task svg.sketch .faser').count() >= 3, 'Generator G11 (Stufe 3): Rahmen mit Bezugsfasern');
  await go(p4, A, '#/aufgabe/gen:G12:7:3');
  ok(await p4.locator('article.task h2', { hasText: 'ungleichen' }).count() > 0, 'Generator G12 (Stufe 3): Dreigelenkrahmen mit ungleichen Fußpunkten');
  await go(p4, A, '#/boss/7');
  ok(await p4.locator('button', { hasText: 'Test starten' }).count() > 0, 'Kapiteltest 7 verfügbar');

  /* ---- Kapitel 8 ---- */
  console.log('Kapitel 8');
  await go(p4, A, '#/lektion/L8.7');
  const rs8 = p4.locator('.viz .callout');
  ok(/Nulllinie/.test(await rs8.innerText()) && await p4.locator('.viz svg.sketch .verlauf-linie').count() === 1, 'Spannungs-Visualisierung: N + M mit Spannungsverlauf und Nulllinie');
  await p4.locator('.viz .seg button', { hasText: 'Fundament' }).click();
  await p4.waitForTimeout(200);
  await p4.locator('.viz input[type=range]:visible').first().fill('0.6');
  await p4.waitForTimeout(200);
  ok(/Klaffende Fuge/.test(await rs8.innerText()) && /533/.test(await rs8.textContent()), 'Spannungs-Visualisierung: e = 0,6 m → klaffende Fuge, σ₂ = 533 kN/m²');
  await go(p4, A, '#/aufgabe/T8.1a');
  const i81 = p4.locator('article.task input[inputmode=decimal]');
  await i81.nth(0).fill('80');
  await p4.keyboard.press('Enter');
  ok(/negative/.test(await p4.locator('article.task .fb.err').first().innerText()), 'T8.1a: Vorzeichenfehler bei Druckspannung erkannt');
  await i81.nth(0).fill('-80');
  await p4.keyboard.press('Enter');
  ok(await fbOk(p4).isVisible(), 'T8.1a: σ = −80 N/mm² richtig');
  await go(p4, A, '#/aufgabe/T8.2a');
  ok(await p4.locator('article.task select option', { hasText: '‰' }).count() > 0, 'T8.2a: Einheit ‰ für die Dehnung wählbar');
  const i82 = p4.locator('article.task input[inputmode=decimal]');
  await i82.nth(0).fill('0,8'); await i82.nth(1).fill('4,8');
  await p4.keyboard.press('Enter');
  ok(await fbOk(p4).isVisible(), 'T8.2a: ε = 0,8 ‰ und Δl = 4,8 mm richtig');
  await go(p4, A, '#/aufgabe/T8.9b');
  const i89 = p4.locator('article.task input[inputmode=decimal]');
  await i89.nth(0).fill('0,5'); await i89.nth(1).fill('1,5'); await i89.nth(2).fill('500');
  await p4.keyboard.press('Enter');
  ok(/Kern/.test(await p4.locator('article.task .fb.err').first().innerText()), 'T8.9b: Kernformel außerhalb des Kerns als typischer Fehler erkannt');
  await i89.nth(2).fill('533,3');
  await p4.keyboard.press('Enter');
  ok(await fbOk(p4).isVisible(), 'T8.9b: klaffende Fuge σ₂ = 533 kN/m² richtig');
  await go(p4, A, '#/aufgabe/gen:G14:11:3');
  ok(await p4.locator('article.task svg.sketch rect').count() >= 3, 'Generator G14 (Stufe 3): zusammengesetzter Querschnitt mit Skizze');
  await go(p4, A, '#/aufgabe/gen:G18:5:2');
  ok(await p4.locator('article.task svg.sketch').count() > 0, 'Generator G18: Durchbiegung mit Skizze');
  await go(p4, A, '#/boss/8');
  ok(await p4.locator('button', { hasText: 'Test starten' }).count() > 0, 'Kapiteltest 8 verfügbar');
  await c4.close();
}

/* ================= Layout ================= */
console.log('Layout');
for (const [w, h, name] of [[800, 1280, 'tablet-hoch'], [1280, 800, 'tablet-quer'], [1920, 1080, 'desktop'], [640, 900, 'splitscreen']]) {
  const c = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w <= 1280 });
  const p = await newPage(c);
  for (const r of ['#/start', '#/lektion/L2.4', '#/aufgabe/T2.4c', '#/aufgabe/T3.4c', '#/aufgabe/gen:G6:777:2', '#/aufgabe/T4.3c', '#/aufgabe/T5.4c', '#/lektion/L6.4', '#/aufgabe/T6.4e', '#/lektion/L7.5', '#/aufgabe/T7.5c', '#/lektion/L8.7', '#/aufgabe/T8.6c', '#/uebersicht', '#/pfad']) {
    await go(p, A, r);
    const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    ok(over <= 1, `${name}: ${r} ohne horizontales Scrollen`);
    const small = await p.evaluate(() => [...document.querySelectorAll('.btn, .opt, .chip, .icon-btn')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 40).length);
    ok(small === 0, `${name}: ${r} Bedienelemente ≥ 40 px hoch (${small} kleiner)`);
    await p.screenshot({ path: join(SHOTS, `${name}${r.replace(/[#/]/g, '_')}.png`) });
  }
  await c.close();
}
const cd = await browser.newContext({ viewport: { width: 800, height: 1280 }, colorScheme: 'dark' });
const pd = await newPage(cd);
await go(pd, A, '#/aufgabe/T2.4a');
await pd.screenshot({ path: join(SHOTS, 'dunkel_fkb.png') });
ok((await pd.evaluate(() => document.documentElement.dataset.theme)) === 'dunkel', 'Dunkelmodus folgt dem System');

ok(errors.length === 0, `keine JavaScript-Fehler (${errors.length})${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
await browser.close();
servers.forEach((s) => s.kill());
console.log(`\n${passes} bestanden, ${failures} fehlgeschlagen · Bildschirmfotos: ${SHOTS}`);
process.exit(failures ? 1 : 0);
