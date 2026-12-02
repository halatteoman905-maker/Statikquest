/**
 * Ebene, statisch bestimmte Stabtragwerke (Rahmen, geknickte Träger, Dreigelenkrahmen), Theorie I. Ordnung. DOM-frei.
 *
 * Koordinaten wie im Skript: x nach rechts, z nach unten; Knoten { K1: [x, z], … } in m.
 * Stäbe [{ id, von, bis, faser }]: lokale x-Achse von → bis. Bezugsfaser rechts der Laufrichtung (Standard; wer den
 *   Rahmen im Uhrzeigersinn umläuft, hat die Faser innen) oder faser: 'links'.
 * Lager [{ knoten, art: 'fest' | 'los' | 'ein', richtung: 'z' | 'x' (Loslager: Richtung der Reaktion), name: 'A' }]
 *   Reaktionen wie Tab. 5-2: _x → positiv, _z ↑ positiv, Einspannmoment ↷ positiv.
 * Gelenke [{ stab, ende: 'von' | 'bis', art: 'M' | 'N' | 'V' }]: Nebenbedingung „Schnittgröße am Stabende = 0“.
 * Lasten: { typ: 'F', knoten | (stab, s), Fx (→ +), Fz (↓ +) } · { typ: 'M', knoten | (stab, s), M (↷ +) }
 *         { typ: 'q', stab, a = 0, b = L, q0, q1 = q0, richtung: 'z' | 'x' | 'lokal' } (je Meter Stablänge;
 *         'z' ↓ positiv, 'x' → positiv, 'lokal' zur Faserseite positiv)
 *
 * Schnittgrößen am positiven Schnittufer (Teilsystem auf der Seite des Knotens „von“): N Zug +, V in Richtung der
 * Faserseite +, M positiv bei Zug an der Bezugsfaser – wie in Kap. 6, nur entlang des gedrehten Stabes.
 */
const EPS = 1e-9;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
/** Moment der Kraft F in p um c, ↷ positiv (x rechts, z unten) */
const mom = (p, F, c) => (p[0] - c[0]) * F[1] - (p[1] - c[1]) * F[0];

function gauss(A, b) {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-10) throw new Error('System ist kinematisch (Gleichungssystem singulär)');
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((r, i) => r[n] / r[i]);
}

export function stabGeometrie(sys, st) {
  const P0 = sys.knoten[st.von], P1 = sys.knoten[st.bis];
  const d = sub(P1, P0);
  const L = Math.hypot(d[0], d[1]);
  const ex = [d[0] / L, d[1] / L];
  const s = st.faser === 'links' ? -1 : 1;
  const ez = [-ex[1] * s, ex[0] * s];
  return { P0, P1, L, ex, ez, punkt: (t) => [P0[0] + ex[0] * t, P0[1] + ex[1] * t] };
}

export function analysiereRahmen(sys) {
  const staebe = Object.fromEntries(sys.staebe.map((st) => [st.id, { ...st, ...stabGeometrie(sys, st) }]));
  const lasten = sys.lasten || [];
  const gelenke = sys.gelenke || [];

  // Unbekannte Auflagerreaktionen
  const unb = [];
  (sys.lager || []).forEach((l, i) => {
    const n = l.name || String.fromCharCode(65 + i);
    if (l.art === 'fest' || l.art === 'ein') {
      unb.push({ name: `${n}_x`, knoten: l.knoten, F: [1, 0] });
      unb.push({ name: `${n}_z`, knoten: l.knoten, F: [0, -1] });
      if (l.art === 'ein') unb.push({ name: `M_${n}`, knoten: l.knoten, M: 1 });
    } else if (l.art === 'los') {
      unb.push(l.richtung === 'x' ? { name: `${n}_x`, knoten: l.knoten, F: [1, 0] } : { name: `${n}_z`, knoten: l.knoten, F: [0, -1] });
    } else throw new Error(`Lagerart ${l.art} unbekannt`);
  });

  // Teilsystem auf der Seite des Knotens „von“ des Stabes m (ohne m)
  const teilCache = new Map();
  function teil(mid) {
    if (teilCache.has(mid)) return teilCache.get(mid);
    const m = staebe[mid];
    const knoten = new Set([m.von]);
    const st = new Set();
    let neu = true;
    while (neu) {
      neu = false;
      for (const s of Object.values(staebe)) {
        if (s.id === mid || st.has(s.id)) continue;
        if (knoten.has(s.von) || knoten.has(s.bis)) { st.add(s.id); knoten.add(s.von); knoten.add(s.bis); neu = true; }
      }
    }
    if (knoten.has(m.bis)) throw new Error('Geschlossener Ring – nicht statisch bestimmt auswertbar');
    const t = { knoten, staebe: st };
    teilCache.set(mid, t);
    return t;
  }

  /** Kraft- und Momentensumme einer Streckenlast auf Stab st über [a, e] um Punkt c */
  function qWirkung(l, st, e, c) {
    const a = l.a ?? 0, b = l.b ?? st.L;
    const q0 = l.q0, q1 = l.q1 ?? l.q0;
    const ee = Math.min(e, b);
    if (ee <= a) return { F: [0, 0], M: 0 };
    const k = (q1 - q0) / (b - a);
    const len = ee - a;
    const Q = q0 * len + (k * len * len) / 2; // ∫ q dt
    const S = q0 * len * (a + len / 2) + k * (len * len * len / 3 + (a * len * len) / 2); // ∫ q t dt  (q = q0 + k (t − a))
    const dir = l.richtung === 'x' ? [1, 0] : l.richtung === 'lokal' ? st.ez : [0, 1];
    const F = [dir[0] * Q, dir[1] * Q];
    // Moment um c: ∫ (P0 + ex t − c) × dir q dt
    const r0 = sub(st.P0, c);
    const M = mom(r0, F, [0, 0]) + (st.ex[0] * dir[1] - st.ex[1] * dir[0]) * S;
    return { F, M };
  }

  /** Summe aller äußeren Wirkungen (Lasten + Reaktionen r) auf einen Bereich um Punkt c */
  function summe({ knoten, staebe: sts, stab, s, seite }, r, c) {
    let F = [0, 0], M = 0;
    const add = (f, p) => { F = [F[0] + f[0], F[1] + f[1]]; M += mom(p, f, c); };
    for (const l of lasten) {
      if (l.typ === 'F' || l.typ === 'M') {
        let p = null;
        if (l.knoten !== undefined) { if (knoten === null || knoten.has(l.knoten)) p = sys.knoten[l.knoten]; }
        else {
          const st = staebe[l.stab];
          const drin = knoten === null || sts.has(l.stab) || (l.stab === stab && (seite < 0 ? l.s < s - EPS : l.s < s + EPS));
          if (drin) p = st.punkt(l.s);
        }
        if (!p) continue;
        if (l.typ === 'F') add([l.Fx || 0, l.Fz || 0], p); else M += l.M;
      } else if (l.typ === 'q') {
        const st = staebe[l.stab];
        let e = null;
        if (knoten === null || sts.has(l.stab)) e = st.L;
        else if (l.stab === stab) e = s;
        if (e === null) continue;
        const w = qWirkung(l, st, e, c);
        F = [F[0] + w.F[0], F[1] + w.F[1]]; M += w.M;
      }
    }
    unb.forEach((u, k) => {
      if (knoten !== null && !knoten.has(u.knoten)) return;
      if (u.M) M += r[k]; else add([u.F[0] * r[k], u.F[1] * r[k]], sys.knoten[u.knoten]);
    });
    return { F, M };
  }

  /** Schnittgrößen am Stab mid an der Stelle s (seite −1 links, +1 rechts der Stelle) für Reaktionen r */
  function schnitt(mid, s, seite, r) {
    const st = staebe[mid];
    const t = teil(mid);
    const c = st.punkt(s);
    const w = summe({ knoten: t.knoten, staebe: t.staebe, stab: mid, s, seite }, r, c);
    return { N: -(w.F[0] * st.ex[0] + w.F[1] * st.ex[1]), V: -(w.F[0] * st.ez[0] + w.F[1] * st.ez[1]), M: w.M };
  }

  // Gleichungen: Gleichgewicht am Gesamtsystem + Gelenkbedingungen (alle linear in r)
  const nU = unb.length;
  const nG = 3 + gelenke.length;
  if (nU !== nG) throw new Error(`${nU} Auflagerreaktionen, ${nG} Gleichungen – System ist ${nU > nG ? `${nU - nG}-fach statisch unbestimmt` : 'kinematisch'}`);
  const gleichungen = (r) => {
    const g = summe({ knoten: null }, r, [0, 0]);
    const out = [g.F[0], g.F[1], g.M];
    for (const gl of gelenke) {
      const st = staebe[gl.stab];
      const w = gl.ende === 'von' ? schnitt(gl.stab, 0, 1, r) : schnitt(gl.stab, st.L, -1, r);
      out.push(w[gl.art]);
    }
    return out;
  };
  const null0 = new Array(nU).fill(0);
  const b0 = gleichungen(null0);
  const A = b0.map(() => new Array(nU).fill(0));
  for (let k = 0; k < nU; k++) {
    const e = null0.slice(); e[k] = 1;
    const bk = gleichungen(e);
    for (let i = 0; i < nG; i++) A[i][k] = bk[i] - b0[i];
  }
  const r = gauss(A, b0.map((v) => -v));
  const R = Object.fromEntries(unb.map((u, k) => [u.name, Math.abs(r[k]) < 1e-12 ? 0 : r[k]]));

  const werte = (mid, s, seite = 1) => schnitt(mid, s, seite, r);

  // Unstetigkeitsstellen und Querkraftnullstellen je Stab
  const stellen = {}, nullstellen = {};
  for (const st of Object.values(staebe)) {
    const set = new Set([0, st.L]);
    for (const l of lasten) {
      if (l.stab !== st.id) continue;
      if (l.typ === 'q') { set.add(l.a ?? 0); set.add(l.b ?? st.L); } else set.add(l.s);
    }
    const sl = [...set].map((v) => Math.round(v * 1e6) / 1e6).filter((v) => v >= 0 && v <= st.L + 1e-9).sort((a, b) => a - b);
    stellen[st.id] = sl;
    const ns = [];
    for (let i = 0; i + 1 < sl.length; i++) {
      const a = sl[i], b = sl[i + 1];
      const va = werte(st.id, a, 1).V, vb = werte(st.id, b, -1).V;
      if (va * vb < 0) {
        let lo = a, hi = b;
        for (let it = 0; it < 60; it++) { const m = (lo + hi) / 2; if (werte(st.id, m).V * va > 0) lo = m; else hi = m; }
        ns.push((lo + hi) / 2);
      }
    }
    nullstellen[st.id] = ns;
  }
  return { sys, staebe, R, werte, stellen, nullstellen, unbekannte: unb.map((u) => u.name) };
}

/** Grad der statischen Unbestimmtheit n = a − (3 + g): a Auflagerreaktionen, g Nebenbedingungen aus Gelenken */
export function unbestimmtheit(sys) {
  let a = 0;
  for (const l of sys.lager || []) a += l.art === 'fest' ? 2 : l.art === 'ein' ? 3 : 1;
  return a - 3 - (sys.gelenke || []).length;
}

/** Stützpunkte eines Verlaufs je Stab: [[s, wert], …] mit Sprüngen als doppelte s-Werte */
export function rahmenVerlauf(res, mid, groesse = 'M', proBereich = 20) {
  const pts = [];
  const sl = res.stellen[mid];
  for (let i = 0; i + 1 < sl.length; i++) {
    const a = sl[i], b = sl[i + 1];
    for (let k = 0; k <= proBereich; k++) {
      const s = a + ((b - a) * k) / proBereich;
      pts.push([s, res.werte(mid, s, k === proBereich ? -1 : 1)[groesse]]);
    }
  }
  return pts;
}
