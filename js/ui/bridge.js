/**
 * Fortschrittsmotiv: Eine Brücke mit acht Feldern – je Kapitel ein Feld.
 * Der Überbau wächst mit der Beherrschung des Kapitels; mit bestandenem
 * Kapiteltest erhält das Feld seinen Bogen und färbt sich.
 */
import { s } from './dom.js';

export function bridgeSvg(chapters) {
  const n = chapters.length;
  const W = 640, H = 170, x0 = 20, span = (W - 40) / n, deckY = 92;
  const svg = s('svg', { viewBox: `0 30 ${W} ${H - 30}`, role: 'img', 'aria-label': 'Brücke als Fortschrittsanzeige' });
  // Gelände und Wasser
  svg.appendChild(s('path', { d: `M0 ${H} L0 120 Q ${W / 2} 150 ${W} 120 L${W} ${H} Z`, fill: 'var(--surface-2)' }));
  svg.appendChild(s('path', { d: `M0 140 Q ${W / 2} 160 ${W} 140`, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 1.2, opacity: 0.4 }));
  chapters.forEach((c, i) => {
    const a = x0 + i * span, b = a + span;
    const m = Math.max(0, Math.min(1, c.mastery || 0));
    // Pfeiler
    svg.appendChild(s('rect', { x: a - 4, y: deckY, width: 8, height: 52, fill: 'var(--line)' }));
    if (i === n - 1) svg.appendChild(s('rect', { x: b - 4, y: deckY, width: 8, height: 52, fill: 'var(--line)' }));
    // geplanter Überbau (gestrichelt)
    svg.appendChild(s('line', { x1: a, y1: deckY, x2: b, y2: deckY, stroke: 'var(--line)', 'stroke-width': 6, 'stroke-dasharray': '6 5' }));
    // gebauter Anteil
    if (m > 0) svg.appendChild(s('line', { x1: a, y1: deckY, x2: a + span * m, y2: deckY, stroke: c.bossPassed ? 'var(--ok)' : 'var(--accent)', 'stroke-width': 6, 'stroke-linecap': 'round' }));
    // Bogen bei bestandenem Kapiteltest
    if (c.bossPassed) {
      svg.appendChild(s('path', { d: `M${a + 3} ${deckY} Q ${(a + b) / 2} ${deckY - 52} ${b - 3} ${deckY}`, fill: 'none', stroke: 'var(--gold)', 'stroke-width': 3.5 }));
      for (let k = 1; k < 4; k++) {
        const x = a + (span * k) / 4;
        const t = k / 4; const y = deckY - 52 * 2 * t * (1 - t) * 1;
        svg.appendChild(s('line', { x1: x, y1: deckY, x2: x, y2: y + 2, stroke: 'var(--gold)', 'stroke-width': 1.6 }));
      }
    }
    const lbl = s('text', { x: (a + b) / 2, y: deckY + 24, 'text-anchor': 'middle', 'font-size': 13, fill: 'var(--muted)' }, String(c.nr));
    svg.appendChild(lbl);
  });
  return svg;
}

/** Ringanzeige 0…1 */
export function gaugeSvg(value, label = '') {
  const r = 58, c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return s('svg', { viewBox: '0 0 140 140', role: 'img', 'aria-label': `${label} ${Math.round(v * 100)} %` },
    s('circle', { cx: 70, cy: 70, r, fill: 'none', stroke: 'var(--surface-2)', 'stroke-width': 14 }),
    s('circle', { cx: 70, cy: 70, r, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 14, 'stroke-linecap': 'round',
      'stroke-dasharray': `${c * v} ${c}`, transform: 'rotate(-90 70 70)' }));
}
