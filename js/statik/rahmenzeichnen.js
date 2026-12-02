/**
 * Skizzen für Rahmen: System (Stäbe, Bezugsfaser, Ecken, Gelenke, Lager, Lasten, Maße) und Zustandslinien entlang
 * der Stäbe (positive Werte auf der Faserseite, ⊕/⊖, Werte an den Stabenden und Unstetigkeitsstellen).
 */
import { fmt } from '../ui/format.js';
import { analysiereRahmen, stabGeometrie, rahmenVerlauf } from './rahmen.js';

const zahl = (v) => fmt(v, 2).replace('-', '−');
const f1 = (x) => { const r = Math.round(x * 100) / 100; return (Number.isInteger(r) ? r.toFixed(1) : String(r)).replace('.', ','); };
const RAD = Math.PI / 180;

/** Abbildung Meter → Bildpunkte für ein Feld der Größe W × H mit Ursprung (ox, oy) */
export function rahmenLayout(sys, { W = 220, H = 170, ox = 70, oy = 60 } = {}) {
  const pts = Object.values(sys.knoten);
  const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const k = Math.min(W / Math.max(x1 - x0, 1e-9), H / Math.max(z1 - z0, 1e-9));
  const dx = (W - (x1 - x0) * k) / 2, dz = (H - (z1 - z0) * k) / 2;
  const T = (p) => [ox + dx + (p[0] - x0) * k, oy + dz + (p[1] - z0) * k];
  return { T, k, x0, x1, z0, z1, mitte: [(x0 + x1) / 2, (z0 + z1) / 2] };
}

function gelenkeAn(sys, knotenId) {
  return (sys.gelenke || []).filter((g) => {
    const st = sys.staebe.find((s) => s.id === g.stab);
    return st && (g.ende === 'von' ? st.von : st.bis) === knotenId;
  });
}

/** Systemelemente (ohne Rahmen um die Skizze) */
export function systemElemente(sys, L, opts = {}) {
  const { T, mitte } = L;
  const el = [];
  const geo = Object.fromEntries(sys.staebe.map((s) => [s.id, stabGeometrie(sys, s)]));
  // Streckenlasten zuerst
  const qs = (sys.lasten || []).filter((l) => l.typ === 'q');
  const qmax = Math.max(1e-9, ...qs.map((l) => Math.max(Math.abs(l.q0), Math.abs(l.q1 ?? l.q0))));
  if (!opts.ohneLasten) for (const l of qs) {
    const g = geo[l.stab];
    const a = g.punkt(l.a ?? 0), b = g.punkt(l.b ?? g.L);
    const dir = l.richtung === 'x' ? [Math.sign(l.q0) || 1, 0] : l.richtung === 'lokal' ? g.ez : [0, Math.sign(l.q0) || 1];
    const perp = [-g.ex[1], g.ex[0]];
    const seite = perp[0] * dir[0] + perp[1] * dir[1] > 0 ? 1 : -1;
    const h0 = 8 + 22 * Math.abs(l.q0) / qmax, h1 = 8 + 22 * Math.abs(l.q1 ?? l.q0) / qmax;
    el.push({ t: 'streckenlast', von: T(a), nach: T(b), seite, hoehe: [l.q0 === 0 ? 0 : h0, (l.q1 ?? l.q0) === 0 ? 0 : h1], label: l.label, lpos: l.lpos });
  }
  for (const s of sys.staebe) {
    const g = geo[s.id];
    el.push({ t: 'stab', von: T(g.P0), nach: T(g.P1) });
    if (opts.faser !== false) el.push({ t: 'faser', von: T(g.P0), nach: T(g.P1), abstand: s.faser === 'links' ? -7 : 7 });
  }
  // biegesteife Ecken: kleines Dreieck zwischen zwei nicht fluchtenden Stäben ohne Momentengelenk
  for (const [id, p] of Object.entries(sys.knoten)) {
    const an = sys.staebe.filter((s) => s.von === id || s.bis === id);
    if (an.length < 2 || gelenkeAn(sys, id).some((g) => g.art === 'M')) continue;
    const dirs = an.map((s) => { const g = geo[s.id]; return s.von === id ? g.ex : [-g.ex[0], -g.ex[1]]; });
    for (let i = 0; i < dirs.length; i++) for (let j = i + 1; j < dirs.length; j++) {
      const c = dirs[i][0] * dirs[j][0] + dirs[i][1] * dirs[j][1];
      if (Math.abs(c) > 0.2) continue;
      const P = T(p);
      el.push({ t: 'koerper', punkte: [P, [P[0] + 10 * dirs[i][0], P[1] + 10 * dirs[i][1]], [P[0] + 10 * dirs[j][0], P[1] + 10 * dirs[j][1]]] });
    }
  }
  // Gelenke
  for (const gl of sys.gelenke || []) {
    const s = sys.staebe.find((x) => x.id === gl.stab);
    const g = geo[gl.stab];
    const P = T(gl.ende === 'von' ? g.P0 : g.P1);
    const u = gl.ende === 'von' ? g.ex : [-g.ex[0], -g.ex[1]]; // in den Stab hinein
    const n = [-g.ex[1], g.ex[0]];
    if (gl.art === 'M') el.push({ t: 'gelenk', bei: P });
    else if (gl.art === 'V') {
      const m = [P[0] + 7 * u[0], P[1] + 7 * u[1]];
      for (const d of [-3, 3]) el.push({ t: 'linie', von: [m[0] + d * u[0] - 9 * n[0], m[1] + d * u[1] - 9 * n[1]], nach: [m[0] + d * u[0] + 9 * n[0], m[1] + d * u[1] + 9 * n[1]], stil: 'stab' });
    } else if (gl.art === 'N') {
      const m = [P[0] + 12 * u[0], P[1] + 12 * u[1]];
      const q = (a, b) => [m[0] + a * u[0] + b * n[0], m[1] + a * u[1] + b * n[1]];
      el.push({ t: 'pfad', punkte: [q(-12, -4), q(0, -4), q(0, -9), q(10, -9)], stil: 'stab' });
      el.push({ t: 'pfad', punkte: [q(-6, 4), q(6, 4), q(6, 0), q(14, 0)], stil: 'stab' });
    }
    void s;
  }
  // Lager
  for (const l of sys.lager || []) {
    const p = sys.knoten[l.knoten], P = T(p);
    const links = p[0] < mitte[0];
    if (l.art === 'fest') el.push({ t: 'festlager', bei: P, dreh: l.dreh ?? 0 });
    else if (l.art === 'los') el.push({ t: 'loslager', bei: P, dreh: l.dreh ?? (l.richtung === 'x' ? (links ? 90 : -90) : 0) });
    else el.push({ t: 'einspannung', bei: P, richtung: l.richtung ?? 90, laenge: 50 });
  }
  // Einzellasten und Momente
  if (!opts.ohneLasten) for (const l of sys.lasten || []) {
    if (l.typ === 'q') continue;
    const p = l.knoten !== undefined ? sys.knoten[l.knoten] : geo[l.stab].punkt(l.s);
    const P = T(p);
    if (l.typ === 'F') {
      const w = Math.round(Math.atan2(l.Fz || 0, l.Fx || 0) / RAD);
      const len = l.len || 44;
      const v = l.versatz || [0, 0];
      const tip = [P[0] + v[0], P[1] + v[1]];
      const c = Math.cos(w * RAD), sn = Math.sin(w * RAD);
      const tail = [tip[0] - c * len, tip[1] - sn * len];
      const waag = Math.abs(c) > 0.7;
      // waagerecht: Beschriftung hinter dem Pfeilende (vom Knoten weg); senkrecht: neben dem Pfeilende
      const li = l.lseite === 'links';
      const lp = l.lpos || (waag ? [tail[0] - Math.sign(c) * 6, tail[1] - 2] : [tail[0] + (li ? -8 : 8), tail[1] + 2]);
      const anker = l.lpos ? (l.lanker || 'middle') : waag ? (c > 0 ? 'end' : 'start') : li ? 'end' : 'start';
      el.push({ t: 'kraft', an: tip, winkel: ((w % 360) + 360) % 360, laenge: len, modus: 'zu', label: l.label, lpos: lp, lanker: anker });
    } else el.push({ t: 'moment', bei: P, r: 18, drehsinn: l.M >= 0 ? 'uhr' : 'gegen', label: l.label, lpos: l.lpos });
  }
  // Knotennummern
  for (const [id, p] of Object.entries(sys.knoten)) {
    const lab = opts.labels?.[id];
    if (lab === null) continue;
    const text = lab?.text ?? `(${id.replace(/^K/, '')})`;
    const P = T(p);
    const off = lab?.off ?? [p[0] < mitte[0] ? -16 : 16, p[1] <= mitte[1] ? -12 : 14];
    el.push({ t: 'text', bei: [P[0] + off[0], P[1] + off[1]], text, klasse: 'klein' });
  }
  return el;
}

/** Maßketten unten (x) und rechts (z) */
function massElemente(sys, L, opts = {}) {
  const { T } = L;
  const el = [];
  const pts = Object.values(sys.knoten);
  const xs = [...new Set(pts.map((p) => Math.round(p[0] * 1000) / 1000))].sort((a, b) => a - b);
  const zs = [...new Set(pts.map((p) => Math.round(p[1] * 1000) / 1000))].sort((a, b) => a - b);
  const yb = T([0, L.z1])[1] + (opts.untenAbstand ?? 46);
  for (let i = 0; i + 1 < xs.length; i++) el.push({ t: 'mass', von: [T([xs[i], 0])[0], yb], nach: [T([xs[i + 1], 0])[0], yb], abstand: 0, text: f1(xs[i + 1] - xs[i]), hilfslinien: false });
  const lastRechts = (sys.lasten || []).some((l) => l.typ === 'F' && (l.Fx || 0) < 0 && l.knoten !== undefined && Math.abs(sys.knoten[l.knoten][0] - L.x1) < 1e-9);
  const xr = T([L.x1, 0])[0] + (opts.rechtsAbstand ?? (lastRechts ? 120 : 52));
  for (let i = 0; i + 1 < zs.length; i++) el.push({ t: 'mass', von: [xr, T([0, zs[i]])[1]], nach: [xr, T([0, zs[i + 1]])[1]], abstand: 0, text: f1(zs[i + 1] - zs[i]), hilfslinien: false });
  el.push({ t: 'text', bei: [xr + 14, yb + 4], text: '[m]', klasse: 'klein' });
  return el;
}

/** Systemskizze eines Rahmens */
export function rahmenSkizze(sys, opts = {}) {
  const W = opts.W ?? 240, H = opts.H ?? 170;
  const L = rahmenLayout(sys, { W, H, ox: opts.ox ?? 110, oy: opts.oy ?? 70 });
  const el = systemElemente(sys, L, opts);
  if (opts.mass !== false) el.push(...massElemente(sys, L, opts));
  if (opts.ks !== false) el.push({ t: 'ks', bei: [26, (opts.oy ?? 70) + H + 20], laenge: 28 });
  return { breite: opts.breite ?? 500, hoehe: opts.hoehe ?? (opts.oy ?? 70) + H + 100, titel: opts.titel, elemente: el };
}

/** Zustandslinie (N, V oder M) entlang aller Stäbe in die Elementliste zeichnen */
export function linieElemente(res, g, L, { hoehe = 32 } = {}) {
  const { T } = L;
  const el = [];
  const alle = Object.keys(res.staebe).flatMap((mid) => rahmenVerlauf(res, mid, g).map(([, v]) => Math.abs(v)));
  const maxAbs = Math.max(1e-9, ...alle);
  const k = hoehe / maxAbs;
  const gesetzt = [];
  const setze = (P, text) => {
    if (gesetzt.some(([x, y, t]) => Math.abs(x - P[0]) < 26 && Math.abs(y - P[1]) < 12 && (t === text || Math.abs(x - P[0]) < 18))) return;
    gesetzt.push([P[0], P[1], text]);
    el.push({ t: 'text', bei: P, text, klasse: 'klein' });
  };
  for (const [mid, st] of Object.entries(res.staebe)) {
    const pts = rahmenVerlauf(res, mid, g);
    const B = (s) => T(st.punkt(s));
    const Q = (s, v) => { const b = B(s); return [b[0] + st.ez[0] * v * k, b[1] + st.ez[1] * v * k]; };
    el.push({ t: 'linie', von: B(0), nach: B(st.L), stil: 'duenn' });
    if (maxAbs < 1e-6 || pts.every(([, v]) => Math.abs(v) < 1e-6 * maxAbs)) continue;
    // Flächen getrennt nach Vorzeichen
    let teil = [], vz = 0;
    const schliessen = () => {
      if (teil.length > 1 && vz) el.push({ t: 'flaeche', punkte: [B(teil[0][0]), ...teil.map(([s, v]) => Q(s, v)), B(teil[teil.length - 1][0])], klasse: vz > 0 ? 'verlauf-pos' : 'verlauf-neg' });
    };
    pts.forEach(([s, v], i) => {
      const sg = Math.abs(v) < 1e-9 * maxAbs ? 0 : Math.sign(v);
      if (i > 0 && sg && vz && sg !== vz) {
        const [sa, va] = pts[i - 1];
        const s0 = sa + ((s - sa) * va) / (va - v);
        teil.push([s0, 0]); schliessen(); teil = [[s0, 0]]; vz = sg;
      } else if (sg && !vz) vz = sg;
      teil.push([s, v]);
      if (!sg && vz && i > 0) { schliessen(); teil = [[s, v]]; vz = 0; }
    });
    schliessen();
    el.push({ t: 'pfad', punkte: pts.map(([s, v]) => Q(s, v)), stil: 'verlauf-linie' });
    // Werte an Stabenden und Unstetigkeitsstellen
    for (const s of res.stellen[mid]) {
      for (const seite of s === 0 ? [1] : s >= st.L - 1e-9 ? [-1] : [-1, 1]) {
        const v = res.werte(mid, s, seite)[g];
        if (Math.abs(v) < 1e-6 * maxAbs) continue;
        const q = Q(s, v + Math.sign(v) * 13 / k);
        const sh = s === 0 || s >= st.L - 1e-9 ? 0 : seite * 12;
        setze([q[0] + st.ex[0] * sh, q[1] + st.ex[1] * sh + 4], zahl(v));
      }
    }
    if (g === 'M') for (const s0 of res.nullstellen[mid]) { const v = res.werte(mid, s0).M; const q = Q(s0, v + Math.sign(v) * 13 / k); setze([q[0], q[1] + 4], zahl(v)); }
    // Vorzeichen in der Mitte des Stabes (wenn dort ausreichend Fläche)
    const sm = st.L / 2, vm = res.werte(mid, sm)[g];
    if (Math.abs(vm) * k > 16) { const q = Q(sm, vm / 2); el.push({ t: 'text', bei: [q[0], q[1] + 4], text: vm > 0 ? '⊕' : '⊖', klasse: 'klein' }); }
  }
  return el;
}

/** System und N-, V-, M-Linie im 2 × 2-Raster */
export function rahmenZustandslinien(sys, opts = {}) {
  const res = opts.res || analysiereRahmen(sys);
  const pw = 270, ph = 250;
  const el = [];
  const feld = (ix, iy, titel) => {
    const L = rahmenLayout(sys, { W: 150, H: 115, ox: ix * pw + 64, oy: iy * ph + 84 });
    el.push({ t: 'text', bei: [ix * pw + 12, iy * ph + 20], text: titel, anker: 'start', klasse: 'klein' });
    return L;
  };
  const L0 = feld(0, 0, opts.titelSystem || 'System');
  el.push(...systemElemente(sys, L0, { labels: opts.labels }));
  [['N', 'N [kN]', 1, 0], ['V', 'V [kN]', 0, 1], ['M', 'M [kNm]', 1, 1]].forEach(([g, t, ix, iy]) => {
    const L = feld(ix, iy, t);
    el.push(...systemElemente(sys, L, { ohneLasten: true, faser: false, labels: opts.labels }).filter((e) => e.t !== 'stab' && e.t !== 'koerper'));
    el.push(...linieElemente(res, g, L));
  });
  el.push({ t: 'linie', von: [pw, 10], nach: [pw, 2 * ph - 10], stil: 'hilf' }, { t: 'linie', von: [10, ph], nach: [2 * pw - 10, ph], stil: 'hilf' });
  return { breite: 2 * pw, hoehe: 2 * ph, titel: opts.titel || 'Zustandslinien', elemente: el };
}

/** Einzelne Zustandslinie am Rahmen (Kandidat für Diagramm-Aufgaben) */
export function rahmenLinienSkizze(res, g, opts = {}) {
  const L = rahmenLayout(res.sys, { W: 160, H: 120, ox: 80, oy: 46 });
  const el = [{ t: 'text', bei: [14, 22], text: `${g} [${g === 'M' ? 'kNm' : 'kN'}]`, anker: 'start', klasse: 'klein' }];
  el.push(...systemElemente(res.sys, L, { ohneLasten: true, faser: false, labels: opts.labels }).filter((e) => e.t !== 'stab' && e.t !== 'koerper'));
  el.push(...linieElemente(res, g, L));
  return { breite: 320, hoehe: 220, titel: opts.titel, elemente: el };
}

/** Ergebnis mit veränderten Werten (falsche Kandidaten): f(werte, stabId, s, seite) */
export function rahmenVeraendert(res, f) {
  return { ...res, werte: (mid, s, seite = 1) => f(res.werte(mid, s, seite), mid, s, seite) };
}
