/**
 * Erzeugt die PNG-Symbole (192, 512, maskierbar 512) aus icons/icon.svg.
 * Aufruf: node tools/icons.mjs   (nutzt das vorinstallierte Playwright/Chromium)
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const svg = readFileSync(new URL('../icons/icon.svg', import.meta.url), 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage();
async function shot(size, file, maskable = false) {
  await page.setViewportSize({ width: size, height: size });
  const inner = maskable
    ? `<div style="width:${size}px;height:${size}px;background:#1e3a5f;display:grid;place-items:center"><div style="width:${size * 0.78}px;height:${size * 0.78}px">${svg.replace('<svg ', '<svg width="100%" height="100%" ')}</div></div>`
    : svg.replace('<svg ', `<svg width="${size}" height="${size}" `);
  await page.setContent(`<html><body style="margin:0;background:transparent">${inner}</body></html>`);
  await page.screenshot({ path: new URL(`../icons/${file}`, import.meta.url).pathname, omitBackground: !maskable, clip: { x: 0, y: 0, width: size, height: size } });
}
await shot(192, 'icon-192.png');
await shot(512, 'icon-512.png');
await shot(512, 'icon-maskable-512.png', true);
await browser.close();
console.log('Symbole erzeugt.');
