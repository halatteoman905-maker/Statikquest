/**
 * Rauchtest: alle Ansichten öffnen, Konsolenfehler sammeln, Bildschirmfotos erzeugen.
 * Aufruf: node tests/smoke.mjs [basisURL]
 * Ohne basisURL startet der Test einen eigenen Server (Port 8783) im Projektordner.
 */
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
let server = null;
if (!process.argv[2]) {
  server = spawn('python3', ['-m', 'http.server', '8783', '--bind', '127.0.0.1'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
  process.on('exit', () => { try { server.kill(); } catch { /* schon beendet */ } });
  await new Promise((r) => setTimeout(r, 900));
}
const BASE = process.argv[2] || 'http://127.0.0.1:8783/';
const OUT = process.env.SHOTS || '/tmp/shots';
import { mkdirSync } from 'node:fs';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(`[console] ${m.text()}`); });
page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
await page.goto(BASE + '#/start');
await page.waitForSelector('html[data-ready="1"]', { timeout: 15000 });
const routes = ['#/start', '#/pfad', '#/kapitel/1', '#/kapitel/2', '#/kapitel/3', '#/lektion/L1.1', '#/lektion/L1.2', '#/lektion/L1.3', '#/lektion/L1.4', '#/lektion/L1.5', '#/ueben', '#/ueben/kapitel/1', '#/ueben/kompetenz/K1.6', '#/uebersicht', '#/einstellungen', '#/boss/1', '#/wiederholung'];
for (const r of routes) {
  await page.goto(BASE + r);
  await page.waitForTimeout(400);
  const name = r.replace(/[#/]/g, '_');
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: false });
}
console.log(errors.length ? errors.join('\n') : 'Keine Konsolenfehler');
await browser.close();
process.exit(errors.length ? 1 : 0);
