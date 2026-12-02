/**
 * Skizzen-Bibliothek: erzeugt einheitliche SVG-Skizzen aus einer
 * JSON-Beschreibung (siehe inhalte/SCHEMA.md, Abschnitt „Skizzen“).
 *
 * Koordinaten in SVG-Einheiten, y nach unten (wie z im Skript).
 * Richtungswinkel von Pfeilen (Bildschirm-Konvention):
 *   0° = nach rechts (+x), 90° = nach unten (+z), 180° = nach links, 270° = nach oben.
 *
 * Fester Farbcode (CSS-Klassen, Hell/Dunkel-tauglich):
 *   art 'last'    eingeprägte Lasten          (blau)
 *   art 'reakt'   Lagerreaktionen              (orange)
 *   art 'schnitt' Schnittgrößen                (grün)
 *   art 'res'     Resultierende                (magenta)
 *   art 'neutral' sonstige Kräfte/Pfeile       (Textfarbe)
 *
 * Lagersymbole wie im Skript (Tab. 5-2): Festlager = Gelenkkreis + Dreieck +
 * schraffierte Bodenlinie; Loslager = Gelenkkreis + Dreieck + abgesetzte
 * Doppellinie; Einspannung = Wandlinie mit Schraffur.
 */
import { s } from './dom.js';

const RAD = Math.PI / 180;
const dirv = (deg) => [Math.cos(deg * RAD), Math.sin(deg * RAD)];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const len = (a) => Math.hypot(a[0], a[1]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
const perp = (a) => [-a[1], a[0]];
const rot = (p, c, deg) => {
  const [cx, cy] = c; const r = deg * RAD;
  const x = p[0] - cx, y = p[1] - cy;
  return [cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)];
};
const pt = (p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`;

const ART = { last: 'last', reakt: 'reakt', schnitt: 'schnitt', res: 'resultierende', neutral: 'neutral', hilf: 'neutral' };
const LBL = { last: 'lbl-last', reakt: 'lbl-reakt', schnitt: 'lbl-schnitt', res: 'lbl-res', neutral: '', hilf: '' };

/**
 * Beschriftung mit Indizes: "F_1", "A_z", "l_eff" bzw. "F_{Ed}" (Klammern für Sonderzeichen), Hochzahl "m^2".
 */
export function label(text, x, y, opts = {}) {
  const t = s('text', {
    x, y, 'text-anchor': opts.anker || 'middle', 'dominant-baseline': 'middle',
    class: [opts.klasse || '', opts.groesse ? opts.groesse : ''].join(' ').trim() || null,
  });
  const re = /([_^])(\{([^}]*)\}|([A-Za-z0-9]+))/g; // F_1, l_eff, F_{Ed}, m^2
  let last = 0, m;
  const str = String(text);
  while ((m = re.exec(str))) {
    if (m.index > last) t.appendChild(s('tspan', {}, str.slice(last, m.index)));
    const body = m[3] !== undefined ? m[3] : m[4];
    const isSub = m[1] === '_';
    t.appendChild(s('tspan', { 'baseline-shift': isSub ? 'sub' : 'super', 'font-size': '72%' }, body));
    // nach dem Index wieder auf Grundlinie
    t.appendChild(s('tspan', { 'baseline-shift': 'baseline' }, ' '));
    last = re.lastIndex;
  }
  if (last < str.length) t.appendChild(s('tspan', {}, str.slice(last)));
  return t;
}

function arrowHead(tip, d, size = 13, width = 5.2, cls = '') {
  const base = sub(tip, mul(d, size));
  const n = perp(d);
  return s('polygon', { points: [tip, add(base, mul(n, width)), add(base, mul(n, -width))].map(pt).join(' '), class: cls });
}

function hatch(g, p, q, outward, step = 7, l = 9) {
  const t = norm(sub(q, p));
  const hd = norm(add(norm(outward), mul(t, -0.85)));
  const L = len(sub(q, p));
  for (let a = 3; a <= L - 1; a += step) {
    const b = add(p, mul(t, a));
    g.appendChild(s('line', { x1: b[0], y1: b[1], x2: b[0] + hd[0] * l, y2: b[1] + hd[1] * l, class: 'schraff' }));
  }
}

/* ---------- Einzelne Elemente ---------- */
const EL = {
  /** Stab (dicke Linie) */
  stab(e) { return s('line', { x1: e.von[0], y1: e.von[1], x2: e.nach[0], y2: e.nach[1], class: 'stab' }); },

  /** Bezugsfaser (gestrichelt), versetzt um `abstand` (+ = rechts der Laufrichtung) */
  faser(e) {
    const d = norm(sub(e.nach, e.von)); const n = perp(d);
    const o = e.abstand ?? 6;
    const a = add(e.von, mul(n, o)), b = add(e.nach, mul(n, o));
    return s('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: 'faser' });
  },

  /** Allgemeine Linie: stil 'duenn' | 'hilf' | 'strichpunkt' | 'stab' */
  linie(e) {
    return s('line', { x1: e.von[0], y1: e.von[1], x2: e.nach[0], y2: e.nach[1], class: e.stil || 'duenn' });
  },

  /** Polylinie */
  pfad(e) {
    return s('polyline', { points: e.punkte.map(pt).join(' '), class: e.stil || 'duenn', fill: 'none' });
  },

  /** Seil (dünne Linie) */
  /** Gefüllte Fläche (z. B. Zustandslinie an senkrechten Stäben): klasse 'verlauf-pos' | 'verlauf-neg' | 'koerper' */
  flaeche(e) { return s('polygon', { points: e.punkte.map(pt).join(' '), class: e.klasse || 'koerper' }); },
  seil(e) { return s('line', { x1: e.von[0], y1: e.von[1], x2: e.nach[0], y2: e.nach[1], class: 'duenn', 'stroke-width': 1.8 }); },

  /** Gelenk */
  gelenk(e) { return s('circle', { cx: e.bei[0], cy: e.bei[1], r: e.r || 5.5, class: 'knoten' }); },

  /** Punkt (Angriffspunkt) */
  punkt(e) {
    const g = s('g');
    g.appendChild(s('circle', { cx: e.bei[0], cy: e.bei[1], r: e.r || 3.8, class: e.offen ? 'knoten' : 'geo-fill' }));
    if (e.label) g.appendChild(label(e.label, e.bei[0] + (e.lpos?.[0] ?? 0), e.bei[1] + (e.lpos?.[1] ?? -14)));
    return g;
  },

  /** Knotennummer „(1)“ */
  knoten(e) {
    return label(`(${e.nr})`, e.bei[0] + (e.dx ?? 0), e.bei[1] + (e.dy ?? -16), { klasse: 'klein' });
  },

  /** Festlager: Gelenk, Dreieck, schraffierter Boden. dreh = Drehung um das Gelenk */
  festlager(e) {
    const g = s('g', { transform: `rotate(${e.dreh || 0} ${e.bei[0]} ${e.bei[1]})` });
    const [x, y] = e.bei;
    g.appendChild(s('polygon', { points: [[x, y], [x - 14, y + 22], [x + 14, y + 22]].map(pt).join(' '), class: 'geo', 'stroke-width': 1.8, fill: 'none' }));
    g.appendChild(s('line', { x1: x - 20, y1: y + 22, x2: x + 20, y2: y + 22, class: 'geo', 'stroke-width': 2.2 }));
    hatch(g, [x - 20, y + 22], [x + 20, y + 22], [0, 1]);
    g.appendChild(s('circle', { cx: x, cy: y, r: 5.5, class: 'knoten' }));
    return g;
  },

  /** Loslager: Gelenk, Dreieck, abgesetzte Linie */
  loslager(e) {
    const g = s('g', { transform: `rotate(${e.dreh || 0} ${e.bei[0]} ${e.bei[1]})` });
    const [x, y] = e.bei;
    g.appendChild(s('polygon', { points: [[x, y], [x - 14, y + 22], [x + 14, y + 22]].map(pt).join(' '), class: 'geo', 'stroke-width': 1.8, fill: 'none' }));
    g.appendChild(s('line', { x1: x - 19, y1: y + 28, x2: x + 19, y2: y + 28, class: 'geo', 'stroke-width': 2 }));
    g.appendChild(s('circle', { cx: x, cy: y, r: 5.5, class: 'knoten' }));
    return g;
  },

  /** Einspannung: Wandlinie mit Schraffur; richtung = Richtung der Schraffur (Wandinneres), Grad */
  einspannung(e) {
    const g = s('g');
    const r = e.richtung ?? 180;
    const n = dirv(r); const t = perp(n);
    const hlen = e.laenge ?? 44;
    const a = add(e.bei, mul(t, -hlen / 2)), b = add(e.bei, mul(t, hlen / 2));
    g.appendChild(s('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: 'geo', 'stroke-width': 2.6 }));
    hatch(g, a, b, n);
    return g;
  },

  /** Wand/Boden/Decke mit Schraffur (richtung = Schraffurseite) */
  wand(e) {
    const g = s('g');
    g.appendChild(s('line', { x1: e.von[0], y1: e.von[1], x2: e.nach[0], y2: e.nach[1], class: 'geo', 'stroke-width': 2.2 }));
    hatch(g, e.von, e.nach, dirv(e.richtung ?? 90));
    return g;
  },

  /** Rechteckiger Körper */
  rechteck(e) {
    // loch: Ausschnitt (Hintergrundfarbe, gestrichelter Rand) – über eine gefüllte Fläche gelegt
    return s('rect', { x: e.x, y: e.y, width: e.b, height: e.h, class: e.loch ? 'loch' : e.leer ? 'geo' : 'koerper', 'stroke-width': 1.5, rx: e.rx || 0 });
  },

  /** Polygon-Körper */
  koerper(e) { return s('polygon', { points: e.punkte.map(pt).join(' '), class: e.loch ? 'loch' : e.leer ? 'geo' : 'koerper' }); },

  kreis(e) { return s('circle', { cx: e.bei[0], cy: e.bei[1], r: e.r, class: e.loch ? 'loch' : e.leer ? 'geo' : 'koerper' }); },

  /** Schraube in einer Wand (Kraftangriff am Kopf: bei) */
  schraube(e) {
    const g = s('g');
    const [x, y] = e.bei;
    const wx = x - 16; // Wandlinie
    g.appendChild(s('rect', { x: wx - 78, y: y - 9, width: 78, height: 18, class: 'koerper' }));
    for (let i = 0; i < 9; i++) g.appendChild(s('line', { x1: wx - 70 + i * 7, y1: y - 9, x2: wx - 74 + i * 7, y2: y + 9, class: 'duenn', 'stroke-width': 0.8 }));
    g.appendChild(s('rect', { x: wx, y: y - 20, width: 16, height: 40, rx: 3, class: 'koerper' }));
    g.appendChild(s('line', { x1: wx, y1: y - 64, x2: wx, y2: y - 22, class: 'geo', 'stroke-width': 2.2 }));
    g.appendChild(s('line', { x1: wx, y1: y + 22, x2: wx, y2: y + 64, class: 'geo', 'stroke-width': 2.2 }));
    hatch(g, [wx, y - 64], [wx, y - 22], [-1, 0]);
    hatch(g, [wx, y + 22], [wx, y + 64], [-1, 0]);
    g.appendChild(s('circle', { cx: x, cy: y, r: 3, class: 'geo-fill' }));
    return g;
  },

  /** Kraftpfeil. modus 'zu' = Spitze am Punkt `an`, 'weg' = Pfeil beginnt am Punkt */
  kraft(e) {
    const art = ART[e.art || 'last'];
    const g = s('g', { class: art });
    const d = dirv(e.winkel ?? 90);
    const L = e.laenge ?? 70;
    const mode = e.modus || 'zu';
    const tip = mode === 'zu' ? e.an : add(e.an, mul(d, L));
    const tail = mode === 'zu' ? sub(e.an, mul(d, L)) : e.an;
    const base = sub(tip, mul(d, 12));
    g.appendChild(s('line', { x1: tail[0], y1: tail[1], x2: base[0], y2: base[1], class: 'pfeil-schaft', stroke: 'currentColor', 'stroke-dasharray': e.gestrichelt ? '6 4' : null }));
    g.appendChild(arrowHead(tip, d));
    if (e.label) {
      let lp;
      if (e.lpos) lp = e.lpos;
      else {
        const along = e.lan === 'spitze' ? tip : e.lan === 'mitte' ? mul(add(tip, tail), 0.5) : tail;
        const side = e.lseite === 'andere' ? -1 : 1; // 'andere' = gegenüberliegende Seite
        lp = add(add(along, mul(perp(d), -16 * side)), mul(d, e.lan === 'spitze' ? 10 : -6));
      }
      g.appendChild(label(e.label, lp[0], lp[1], { klasse: LBL[e.art || 'last'], anker: e.lanker || 'middle' }));
    }
    return g;
  },

  /** Einzelmoment als Drehpfeil. drehsinn 'uhr' | 'gegen' */
  moment(e) {
    const art = ART[e.art || 'last'];
    const g = s('g', { class: art });
    const r = e.r ?? 20;
    const [cx, cy] = e.bei;
    const cw = (e.drehsinn || 'uhr') === 'uhr';
    const a0 = cw ? 160 : 20, a1 = cw ? 380 : -200; // über den oberen Bogen
    const p0 = [cx + r * Math.cos(a0 * RAD), cy + r * Math.sin(a0 * RAD)];
    const p1 = [cx + r * Math.cos(a1 * RAD), cy + r * Math.sin(a1 * RAD)];
    g.appendChild(s('path', { d: `M ${pt(p0)} A ${r} ${r} 0 1 ${cw ? 1 : 0} ${pt(p1)}`, class: 'pfeil-schaft', stroke: 'currentColor' }));
    const tan = cw ? [-Math.sin(a1 * RAD), Math.cos(a1 * RAD)] : [Math.sin(a1 * RAD), -Math.cos(a1 * RAD)];
    g.appendChild(arrowHead(add(p1, mul(tan, 6)), tan, 11, 4.6));
    if (e.label) g.appendChild(label(e.label, cx + (e.lpos?.[0] ?? 0), cy + (e.lpos?.[1] ?? -r - 14), { klasse: LBL[e.art || 'last'] }));
    return g;
  },

  /** Streckenlast. hoehe: Zahl oder [anfang, ende]; seite +1/-1 relativ zur Stabrichtung */
  streckenlast(e) {
    const g = s('g', { class: ART[e.art || 'last'] });
    const d = norm(sub(e.nach, e.von));
    let n = perp(d); // links der Laufrichtung (bei Laufrichtung → ist das oben)
    if ((e.seite ?? 1) < 0) n = mul(n, -1);
    n = mul(n, -1); // n zeigt vom Stab zum Lastband
    const h0 = Array.isArray(e.hoehe) ? e.hoehe[0] : (e.hoehe ?? 26);
    const h1 = Array.isArray(e.hoehe) ? e.hoehe[1] : (e.hoehe ?? 26);
    const gap = e.abstand ?? 4;
    const a = add(e.von, mul(n, gap)), b = add(e.nach, mul(n, gap));
    const A = add(a, mul(n, h0)), B = add(b, mul(n, h1));
    g.appendChild(s('polygon', { points: [a, A, B, b].map(pt).join(' '), fill: 'none', stroke: 'currentColor', 'stroke-width': 1.2 }));
    const L = len(sub(b, a));
    const cnt = Math.max(2, Math.round(L / (e.teilung ?? 26)));
    for (let i = 0; i <= cnt; i++) {
      const f = i / cnt;
      const base = add(a, mul(sub(b, a), f));
      const hh = h0 + (h1 - h0) * f;
      if (hh < 6) continue;
      const top = add(base, mul(n, hh));
      const dd = mul(n, -1);
      const tipb = sub(base, mul(dd, 7));
      g.appendChild(s('line', { x1: top[0], y1: top[1], x2: tipb[0], y2: tipb[1], stroke: 'currentColor', 'stroke-width': 1.4 }));
      g.appendChild(arrowHead(base, dd, 8, 3.6));
    }
    if (e.label) {
      const mid = add(mul(add(A, B), 0.5), mul(n, 14));
      const lp = e.lpos || mid;
      g.appendChild(label(e.label, lp[0], lp[1], { klasse: LBL[e.art || 'last'], anker: e.lanker || 'middle' }));
    }
    return g;
  },

  /** Bemaßung zwischen zwei Punkten, versetzt um `abstand` (+ = links der Laufrichtung) */
  mass(e) {
    const g = s('g');
    const d = norm(sub(e.nach, e.von)); const n = mul(perp(d), -1);
    const o = e.abstand ?? 24;
    const a = add(e.von, mul(n, o)), b = add(e.nach, mul(n, o));
    // Hilfslinien
    if (e.hilfslinien !== false) {
      g.appendChild(s('line', { x1: e.von[0] + n[0] * 4, y1: e.von[1] + n[1] * 4, x2: a[0] + n[0] * 5, y2: a[1] + n[1] * 5, class: 'mass' }));
      g.appendChild(s('line', { x1: e.nach[0] + n[0] * 4, y1: e.nach[1] + n[1] * 4, x2: b[0] + n[0] * 5, y2: b[1] + n[1] * 5, class: 'mass' }));
    }
    g.appendChild(s('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: 'mass' }));
    // Schrägstriche als Begrenzung (wie im Skript)
    const tk = norm(add(d, n));
    for (const p of [a, b]) g.appendChild(s('line', { x1: p[0] - tk[0] * 6, y1: p[1] - tk[1] * 6, x2: p[0] + tk[0] * 6, y2: p[1] + tk[1] * 6, class: 'mass', 'stroke-width': 1.6 }));
    const m = add(mul(add(a, b), 0.5), mul(n, e.textseite === 'innen' ? -10 : 10));
    const ang = Math.atan2(d[1], d[0]) / RAD;
    const up = ang > 90 || ang < -90 ? ang + 180 : ang;
    const t = label(e.text, 0, 0, { klasse: 'mass-text' });
    t.setAttribute('transform', `translate(${m[0].toFixed(2)} ${m[1].toFixed(2)}) rotate(${up.toFixed(2)})`);
    g.appendChild(t);
    return g;
  },

  /** Winkelbogen um `bei` von Winkel `von` bis `bis` (Bildschirmgrad) */
  winkel(e) {
    const g = s('g');
    const r = e.r ?? 40;
    let a0 = e.von, a1 = e.bis;
    const p0 = [e.bei[0] + r * Math.cos(a0 * RAD), e.bei[1] + r * Math.sin(a0 * RAD)];
    const p1 = [e.bei[0] + r * Math.cos(a1 * RAD), e.bei[1] + r * Math.sin(a1 * RAD)];
    const sweep = a1 > a0 ? 1 : 0;
    const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
    g.appendChild(s('path', { d: `M ${pt(p0)} A ${r} ${r} 0 ${large} ${sweep} ${pt(p1)}`, class: 'mass', 'stroke-width': 1.3 }));
    if (e.pfeile !== false) {
      const t0 = sweep ? [Math.sin(a0 * RAD), -Math.cos(a0 * RAD)] : [-Math.sin(a0 * RAD), Math.cos(a0 * RAD)];
      const t1 = sweep ? [-Math.sin(a1 * RAD), Math.cos(a1 * RAD)] : [Math.sin(a1 * RAD), -Math.cos(a1 * RAD)];
      g.appendChild(arrowHead(p0, t0, 7, 3, 'geo-fill'));
      g.appendChild(arrowHead(p1, t1, 7, 3, 'geo-fill'));
    }
    if (e.text) {
      const am = (a0 + a1) / 2;
      const rr = r + (e.textabstand ?? 15);
      const lp = e.lpos || [e.bei[0] + rr * Math.cos(am * RAD), e.bei[1] + rr * Math.sin(am * RAD)];
      g.appendChild(label(e.text, lp[0], lp[1], { klasse: 'klein' }));
    }
    return g;
  },

  /** Text */
  text(e) {
    return label(e.text, e.bei[0], e.bei[1], { anker: e.anker || 'middle', klasse: [e.klasse, e.groesse].filter(Boolean).join(' ') });
  },

  /** Koordinatensystem wie im Skript: x →, z ↓, φ-Pfeil, y aus der Ebene (⊙) */
  ks(e) {
    const g = s('g', { class: 'neutral' });
    const [x, y] = e.bei;
    const L = e.laenge ?? 42;
    const lang = !!e.lang;
    g.appendChild(s('line', { x1: x, y1: y, x2: x + L - 8, y2: y, stroke: 'currentColor', 'stroke-width': 1.8 }));
    g.appendChild(arrowHead([x + L, y], [1, 0], 10, 4));
    g.appendChild(s('line', { x1: x, y1: y, x2: x, y2: y + L - 8, stroke: 'currentColor', 'stroke-width': 1.8 }));
    g.appendChild(arrowHead([x, y + L], [0, 1], 10, 4));
    g.appendChild(label(lang ? 'x, u_x' : 'x', x + L + (lang ? 22 : 10), y, { anker: 'middle' }));
    g.appendChild(label(lang ? 'z, u_z' : 'z', x + (lang ? 22 : 12), y + L + 6));
    if (e.phi !== false) {
      // Drehpfeil gegen den Uhrzeigersinn (wie Abb. 3-4) mit ⊙ für y
      const r = 13;
      const a0 = 130, a1 = -40;
      const p0 = [x + r * Math.cos(a0 * RAD), y + r * Math.sin(a0 * RAD)];
      const p1 = [x + r * Math.cos(a1 * RAD), y + r * Math.sin(a1 * RAD)];
      g.appendChild(s('path', { d: `M ${pt(p0)} A ${r} ${r} 0 0 0 ${pt(p1)}`, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.4 }));
      const tan = [Math.sin(a1 * RAD), -Math.cos(a1 * RAD)];
      g.appendChild(arrowHead(add(p1, mul(tan, 5)), tan, 7, 3));
      g.appendChild(label('φ', x + 22, y - 18, { klasse: 'klein' }));
      g.appendChild(s('circle', { cx: x - 16, cy: y - 14, r: 5.5, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.2 }));
      g.appendChild(s('circle', { cx: x - 16, cy: y - 14, r: 1.6, fill: 'currentColor', stroke: 'none' }));
      g.appendChild(label('y', x - 28, y - 22, { klasse: 'klein' }));
    }
    return g;
  },

  /** Zustandslinie: Werte über einer Bezugslinie (positiv auf Seite der Bezugsfaser = unten) */
  verlauf(e) {
    const g = s('g');
    const [x0, y0] = e.start;
    const L = e.laenge;
    const k = e.skala ?? 1; // px je Einheit
    const sign = e.positivOben ? -1 : 1;
    const P = e.werte.map(([f, v]) => [x0 + f * L, y0 + sign * v * k]);
    // Füllung je Vorzeichenbereich (Nulldurchgänge interpoliert): ⊕ und ⊖ getrennt eingefärbt
    let teil = [], vz = 0;
    const schliessen = () => {
      if (teil.length > 1 && vz) {
        const poly = [[teil[0][0], y0], ...teil, [teil[teil.length - 1][0], y0]];
        g.appendChild(s('polygon', { points: poly.map(pt).join(' '), class: vz > 0 ? 'verlauf-pos' : 'verlauf-neg', stroke: 'none' }));
      }
    };
    e.werte.forEach(([, v], i) => {
      const p = P[i];
      const sg = Math.abs(v) < 1e-9 ? 0 : Math.sign(v);
      if (i > 0 && sg && vz && sg !== vz) {
        const [pa, va] = [P[i - 1], e.werte[i - 1][1]];
        const t = va / (va - v);
        const z = [pa[0] + (p[0] - pa[0]) * t, y0];
        teil.push(z); schliessen(); teil = [z]; vz = sg;
      } else if (sg && !vz) vz = sg;
      teil.push(p);
      if (!sg && vz && i > 0) { schliessen(); teil = [p]; vz = 0; }
    });
    schliessen();
    g.appendChild(s('polyline', { points: P.map(pt).join(' '), class: 'verlauf-linie' }));
    g.appendChild(s('line', { x1: x0, y1: y0, x2: x0 + L, y2: y0, class: 'geo', 'stroke-width': 1.6 }));
    for (const m of e.marken || []) {
      const [f, text, dy] = m;
      const v = interp(e.werte, f);
      g.appendChild(label(text, x0 + f * L, y0 + sign * v * k + (dy ?? (v * sign >= 0 ? 14 : -12)), { klasse: 'klein' }));
    }
    if (e.titel) g.appendChild(label(e.titel, x0 - 8, y0, { anker: 'end', klasse: 'klein' }));
    return g;
  },
};

function interp(werte, f) {
  for (let i = 0; i < werte.length - 1; i++) {
    const [a, va] = werte[i], [b, vb] = werte[i + 1];
    if (f >= a && f <= b) return b === a ? vb : va + ((vb - va) * (f - a)) / (b - a);
  }
  return werte[werte.length - 1][1];
}

/** Skizze rendern */
export function renderSketch(spec, opts = {}) {
  const w = spec.breite || 400, hgt = spec.hoehe || 240;
  const root = s('svg', {
    viewBox: `0 0 ${w} ${hgt}`, class: 'sketch', role: 'img',
    'aria-label': spec.titel || 'Skizze', preserveAspectRatio: 'xMidYMid meet',
  });
  if (spec.titel) root.appendChild(s('title', {}, spec.titel));
  for (const e of spec.elemente || []) {
    const fn = EL[e.t];
    if (!fn) { console.warn('Unbekanntes Skizzenelement', e.t); continue; }
    root.appendChild(fn(e));
  }
  if (opts.extra) opts.extra(root);
  return root;
}

/** Legende des Farbcodes für die vorkommenden Arten */
export function sketchLegend(spec) {
  const arts = new Set((spec.elemente || []).filter((e) => ['kraft', 'moment', 'streckenlast'].includes(e.t)).map((e) => e.art || 'last'));
  const items = [
    ['last', 'eingeprägte Last', 'var(--sk-last)'],
    ['reakt', 'Lagerreaktion', 'var(--sk-reakt)'],
    ['schnitt', 'Schnittgröße', 'var(--sk-schnitt)'],
    ['res', 'Resultierende', '#be185d'],
  ].filter(([a]) => arts.has(a));
  if (items.length < 2 && !arts.has('reakt') && !arts.has('schnitt') && !arts.has('res')) return null;
  const div = document.createElement('div');
  div.className = 'sketch-legend';
  for (const [, name, col] of items) {
    const sp = document.createElement('span');
    sp.innerHTML = `<i style="background:${col}"></i>${name}`;
    div.appendChild(sp);
  }
  return div;
}

export const geom = { dirv, add, sub, mul, len, norm, perp, rot };
