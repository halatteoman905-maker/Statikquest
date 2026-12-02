/**
 * Service Worker von Statik-Quest: macht die App offline nutzbar.
 *
 * - Beim Installieren werden alle App-Dateien in einen versionierten Cache geladen.
 * - Neue Version: Die Seite zeigt „Neue Version verfügbar“; erst nach Bestätigung
 *   übernimmt der neue Service Worker (SKIP_WAITING). Lerndaten liegen in IndexedDB
 *   und werden dabei NIE gelöscht – gelöscht werden nur alte Datei-Caches.
 * - VERSION und ASSETS werden von tools/release.mjs automatisch gesetzt.
 */
const VERSION = '1.6.1-406b32f7ae';
const CACHE = `sq-${VERSION}`;
const ASSETS = /*ASSETS*/[
  "./",
  "css/app.css",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/icon.svg",
  "icons/sprite.svg",
  "index.html",
  "inhalte/kapitel-01.json",
  "inhalte/kapitel-02.json",
  "inhalte/kapitel-03.json",
  "inhalte/kapitel-04.json",
  "inhalte/kapitel-05.json",
  "inhalte/kapitel-06.json",
  "inhalte/kapitel-07.json",
  "inhalte/kapitel-08.json",
  "inhalte/kurs.json",
  "inhalte/kurspaket.enc.json",
  "js/app.js",
  "js/config.js",
  "js/content/course.js",
  "js/content/crypto.js",
  "js/content/schema.js",
  "js/generators/auflager.js",
  "js/generators/einheiten.js",
  "js/generators/index.js",
  "js/generators/kraefte.js",
  "js/generators/momente.js",
  "js/generators/rahmen.js",
  "js/generators/rng.js",
  "js/generators/schnittgroessen.js",
  "js/generators/schwerpunkt.js",
  "js/generators/spannungen.js",
  "js/main.js",
  "js/router.js",
  "js/state/db.js",
  "js/state/progress.js",
  "js/state/store.js",
  "js/state/sync.js",
  "js/statik/balken.js",
  "js/statik/profile.js",
  "js/statik/rahmen.js",
  "js/statik/rahmenzeichnen.js",
  "js/statik/spannung.js",
  "js/statik/spannungzeichnen.js",
  "js/statik/zeichnen.js",
  "js/tasks/check.js",
  "js/tasks/engine.js",
  "js/tasks/types/choice.js",
  "js/tasks/types/diagram.js",
  "js/tasks/types/fkb.js",
  "js/tasks/types/index.js",
  "js/tasks/types/match.js",
  "js/tasks/types/number.js",
  "js/tasks/types/steps.js",
  "js/tasks/units.js",
  "js/ui/bridge.js",
  "js/ui/dom.js",
  "js/ui/format.js",
  "js/ui/numinput.js",
  "js/ui/rich.js",
  "js/ui/scratchpad.js",
  "js/ui/sketch.js",
  "js/ui/sound.js",
  "js/views/boss.js",
  "js/views/common.js",
  "js/views/home.js",
  "js/views/lesson.js",
  "js/views/overview.js",
  "js/views/path.js",
  "js/views/practice.js",
  "js/views/settings.js",
  "js/viz/index.js",
  "manifest.webmanifest",
  "vendor/katex/LICENSE",
  "vendor/katex/fonts/KaTeX_AMS-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Caligraphic-Bold.woff2",
  "vendor/katex/fonts/KaTeX_Caligraphic-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Fraktur-Bold.woff2",
  "vendor/katex/fonts/KaTeX_Fraktur-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Main-Bold.woff2",
  "vendor/katex/fonts/KaTeX_Main-BoldItalic.woff2",
  "vendor/katex/fonts/KaTeX_Main-Italic.woff2",
  "vendor/katex/fonts/KaTeX_Main-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Math-BoldItalic.woff2",
  "vendor/katex/fonts/KaTeX_Math-Italic.woff2",
  "vendor/katex/fonts/KaTeX_SansSerif-Bold.woff2",
  "vendor/katex/fonts/KaTeX_SansSerif-Italic.woff2",
  "vendor/katex/fonts/KaTeX_SansSerif-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Script-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Size1-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Size2-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Size3-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Size4-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Typewriter-Regular.woff2",
  "vendor/katex/katex.min.css",
  "vendor/katex/katex.min.js"
]/*END*/;

self.addEventListener('install', (event) => {
  // cache: 'reload' umgeht den HTTP-Cache des Browsers (Hoster wie GitHub Pages
  // erlauben 10 min Zwischenspeicherung) – sonst könnte ein Update alte Dateien übernehmen.
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('sq-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // keine fremden Server
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // Seitenaufrufe → App-Hülle
    if (req.mode === 'navigate') {
      const shell = await cache.match('index.html');
      if (shell) return shell;
    }
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    } catch (e) {
      const shell = await cache.match('index.html');
      return shell || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })());
});
