/**
 * Release-Werkzeug: trägt alle App-Dateien und eine neue Version in sw.js ein.
 * Die Version ergibt sich aus dem Inhalt aller Dateien (ändert sich bei jeder Änderung),
 * dadurch erkennt die installierte App zuverlässig, dass ein Update vorliegt.
 *
 * Aufruf: node tools/release.mjs
 */
import { readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';

const root = new URL('..', import.meta.url).pathname;
const EXCLUDE_DIRS = new Set(['.git', 'tools', 'tests', 'docs', 'node_modules', 'privat', 'tresor', '.github']);
const EXCLUDE_FILES = /(^|\/)(\.gitignore|\.nojekyll|package(-lock)?\.json|README\.md|.*\.md|sw\.js|CNAME)$/;

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const rel = relative(root, p).replace(/\\/g, '/');
    if (statSync(p).isDirectory()) { if (!EXCLUDE_DIRS.has(name)) walk(p, out); }
    else if (!EXCLUDE_FILES.test(rel)) out.push(rel);
  }
  return out;
}

const files = walk(root).sort();
const hash = createHash('sha256');
for (const f of files) { hash.update(f); hash.update(readFileSync(join(root, f))); }
const appVersion = /APP_VERSION = '([^']+)'/.exec(readFileSync(join(root, 'js/config.js'), 'utf8'))[1];
const version = `${appVersion}-${hash.digest('hex').slice(0, 10)}`;
const assets = ['./', ...files];

let sw = readFileSync(join(root, 'sw.js'), 'utf8');
sw = sw.replace(/const VERSION = '[^']*';/, `const VERSION = '${version}';`);
sw = sw.replace(/\/\*ASSETS\*\/[\s\S]*?\/\*END\*\//, `/*ASSETS*/${JSON.stringify(assets, null, 2)}/*END*/`);
writeFileSync(join(root, 'sw.js'), sw);
console.log(`sw.js: Version ${version}, ${assets.length} Dateien im Offline-Cache`);
