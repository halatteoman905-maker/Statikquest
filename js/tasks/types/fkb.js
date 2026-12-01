/**
 * Freikörperbild-Baukasten.
 * Ablauf: Kraft aus der Palette wählen → Angriffspunkt antippen → Richtung wählen.
 * Prüfung: Vollständigkeit (fehlende Kräfte), Richtung (z. B. Seil zieht nur),
 * Beschriftung und überzählige Kräfte – jeweils mit gezieltem Hinweis.
 *
 * Aufgabenfelder (Auszug):
 *   szene      Skizze (ohne die gesuchten Kräfte)
 *   punkte     [{id, bei:[x,y], name}]
 *   palette    [{id, label, art:'last'|'reakt'|'neutral', modus:'zu'|'weg'}]
 *   richtungen zusätzliche wählbare Richtungen in Grad (Bildschirm: 0 rechts, 90 unten)
 *   erwartet   [{punkt, labels:[id], winkel, achse:false, hinweis, richtungText}]
 *   achse=true: Richtungssinn frei wählbar (unbekannte Reaktion, Vorzeichen folgt aus Rechnung)
 */
import { h, s, icon } from '../../ui/dom.js';
import { renderSketch, geom } from '../../ui/sketch.js';

const BASE_DIRS = [270, 315, 0, 45, 90, 135, 180, 225];
const angDiff = (a, b) => { const d = ((a - b) % 360 + 540) % 360 - 180; return Math.abs(d); };

export function createFkb(task) {
  const placed = []; // {id, punkt, label, winkel}
  let selLabel = task.palette[0]?.id ?? null;
  let selPoint = null;
  let locked = false;
  let nextId = 1;

  const svg = renderSketch(task.szene);
  const layer = s('g', { class: 'fkb-layer' });
  const ptsLayer = s('g');
  svg.appendChild(layer);
  svg.appendChild(ptsLayer);
  const stage = h('div', { class: 'fkb-stage' }, svg);
  const pal = h('div', { class: 'fkb-palette', role: 'radiogroup', 'aria-label': 'Kräfte' });
  const dirBox = h('div', { class: 'card flat hidden' });
  const listBox = h('div', { class: 'fkb-list' });
  const palDef = (id) => task.palette.find((p) => p.id === id);
  const ptDef = (id) => task.punkte.find((p) => p.id === id);

  // Palette
  const palBtns = task.palette.map((p) => {
    const b = h('button', { class: ['chip', p.id === selLabel && 'sel'], type: 'button', role: 'radio', onclick: () => {
      if (locked) return;
      selLabel = p.id;
      palBtns.forEach((x) => x.classList.toggle('sel', x === b));
      if (selPoint) showDirs();
    } }, h('span', { class: 'tag', style: { background: `var(--sk-${p.art === 'reakt' ? 'reakt' : p.art === 'schnitt' ? 'schnitt' : p.art === 'neutral' ? 'geo' : 'last'})` } }, '↗'), labelText(p.label));
    pal.appendChild(b);
    return b;
  });

  // Angriffspunkte
  for (const p of task.punkte) {
    const g = s('g', { class: 'fkb-pt', tabindex: 0, role: 'button', 'aria-label': `Punkt ${p.name || p.id}` });
    g.appendChild(s('circle', { class: 'hit', cx: p.bei[0], cy: p.bei[1], r: 24 }));
    g.appendChild(s('circle', { class: 'vis', cx: p.bei[0], cy: p.bei[1], r: 8 }));
    const pick = () => { if (locked) return; selPoint = p.id; paintPoints(); showDirs(); };
    g.addEventListener('click', pick);
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    ptsLayer.appendChild(g);
  }
  function paintPoints() {
    [...ptsLayer.children].forEach((g, i) => g.classList.toggle('active', task.punkte[i].id === selPoint));
  }

  function showDirs() {
    if (!selPoint || !selLabel) return;
    const dirs = [...new Set([...BASE_DIRS, ...(task.richtungen || [])])];
    const p = ptDef(selPoint);
    dirBox.classList.remove('hidden');
    dirBox.replaceChildren(
      h('p', { class: 'small', style: { margin: '0 0 8px' } }, 'Richtung für ', h('strong', labelText(palDef(selLabel).label)), ` am Punkt „${p.name || p.id}“ wählen:`),
      h('div', { class: 'row' }, dirs.map((d) => h('button', {
        class: 'btn', type: 'button', style: { minWidth: '56px' }, title: `${d}°`, 'aria-label': `Richtung ${dirName(d)}`,
        onclick: () => addArrow(selPoint, selLabel, d),
      }, h('span', { style: { display: 'inline-block', transform: `rotate(${d}deg)`, fontSize: '1.3rem' } }, '→')))),
      h('button', { class: 'btn ghost small', type: 'button', style: { marginTop: '8px' }, onclick: () => { selPoint = null; paintPoints(); dirBox.classList.add('hidden'); } }, 'Abbrechen'),
    );
  }

  function addArrow(punkt, label, winkel) {
    placed.push({ id: nextId++, punkt, label, winkel });
    selPoint = null; paintPoints(); dirBox.classList.add('hidden');
    paintArrows();
  }
  function removeArrow(id) {
    if (locked) return;
    const i = placed.findIndex((p) => p.id === id);
    if (i >= 0) placed.splice(i, 1);
    paintArrows();
  }

  function paintArrows(marks = {}) {
    layer.replaceChildren();
    // Mehrere Pfeile am selben Punkt leicht staffeln
    for (const a of placed) {
      const p = ptDef(a.punkt); const pd = palDef(a.label);
      const spec = { t: 'kraft', an: p.bei, winkel: a.winkel, laenge: 62, art: pd.art || 'last', modus: pd.modus || 'zu', label: pd.label, lan: (pd.modus || 'zu') === 'weg' ? 'spitze' : 'start' };
      const el = renderSketch({ breite: 10, hoehe: 10, elemente: [spec] }).firstElementChild;
      if (marks[a.id]) el.setAttribute('opacity', marks[a.id] === 'err' ? '0.55' : '1');
      layer.appendChild(el);
    }
    listBox.replaceChildren(...placed.map((a) => h('div', { class: ['item', marks[a.id]] },
      h('span', { class: ['badge', marks[a.id] === 'ok' && 'lvl3', marks[a.id] === 'err' && 'src-uebungsskript'] }, labelText(palDef(a.label).label)),
      h('span', { class: 'small' }, `an „${ptDef(a.punkt).name || a.punkt}“, Richtung ${dirName(a.winkel)}`),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Kraft entfernen', onclick: () => removeArrow(a.id), disabled: locked }, icon('close', 18)))));
    if (!placed.length) listBox.appendChild(h('p', { class: 'small muted' }, 'Noch keine Kräfte eingetragen.'));
  }
  paintArrows();

  const el = h('div', { class: 'fkb' },
    h('p', { class: 'small muted' }, '1. Kraft wählen · 2. Angriffspunkt in der Skizze antippen · 3. Richtung wählen'),
    pal, stage, dirBox, listBox);

  return {
    el,
    ownFigure: true, // die Skizze ist Teil der Interaktion
    check() {
      if (!placed.length) return { status: 'incomplete', msg: 'Bitte zuerst Kräfte in das Freikörperbild eintragen.' };
      const used = new Set(); const marks = {}; const msgs = []; const errs = [];
      let matched = 0;
      for (const e of task.erwartet) {
        const cands = placed.filter((p) => p.punkt === e.punkt && !used.has(p.id) && (!e.labels || e.labels.includes(p.label)));
        const hit = cands.find((p) => angDiff(p.winkel, e.winkel) <= 10 || (e.achse && angDiff(p.winkel, e.winkel + 180) <= 10));
        if (hit) { used.add(hit.id); marks[hit.id] = 'ok'; matched++; continue; }
        const opp = cands.find((p) => angDiff(p.winkel, e.winkel + 180) <= 10);
        if (opp) { used.add(opp.id); marks[opp.id] = 'err'; errs.push('fkb_richtung'); msgs.push(e.richtungText || `Die Richtung von ${labelText(palDef(opp.label).label)} stimmt nicht.`); continue; }
        if (cands.length) { const c = cands[0]; used.add(c.id); marks[c.id] = 'err'; errs.push('fkb_richtung'); msgs.push(e.richtungText || `Die Wirkungslinie von ${labelText(palDef(c.label).label)} stimmt noch nicht.`); continue; }
        errs.push('fkb_fehlend');
        msgs.push(e.hinweis || `Am Punkt „${ptDef(e.punkt).name || e.punkt}“ fehlt noch eine Kraft.`);
      }
      const extras = placed.filter((p) => !used.has(p.id));
      for (const x of extras) {
        marks[x.id] = 'err'; errs.push('fkb_extra');
        msgs.push(task.extraText || `${labelText(palDef(x.label).label)} an „${ptDef(x.punkt).name || x.punkt}“ gehört so nicht in dieses Freikörperbild.`);
      }
      paintArrows(marks);
      const total = task.erwartet.length + extras.length;
      if (matched === task.erwartet.length && !extras.length) return { status: 'ok', fraction: 1, errs: [], msg: 'Das Freikörperbild ist vollständig und richtig.' };
      return { status: 'err', fraction: matched / total, errs: [...new Set(errs)], msg: msgs.join(' ') };
    },
    reveal() {
      placed.length = 0;
      for (const e of task.erwartet) placed.push({ id: nextId++, punkt: e.punkt, label: (e.labels || [task.palette[0].id])[0], winkel: e.winkel });
      paintArrows(Object.fromEntries(placed.map((p) => [p.id, 'ok'])));
    },
    lock() { locked = true; palBtns.forEach((b) => { b.disabled = true; }); dirBox.classList.add('hidden'); paintArrows(); },
  };
}

function labelText(l) { return String(l).replace(/_\{?([^}\s]*)\}?/g, '$1'); }

function dirName(d) {
  const n = ((d % 360) + 360) % 360;
  const names = { 0: 'nach rechts', 45: 'nach rechts unten', 90: 'nach unten', 135: 'nach links unten', 180: 'nach links', 225: 'nach links oben', 270: 'nach oben', 315: 'nach rechts oben' };
  return names[n] || `${n}°`;
}

export { geom };
