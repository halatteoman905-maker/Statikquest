/**
 * Dezente Töne über Web Audio (keine Audiodateien). In den Einstellungen abschaltbar.
 */
import { store } from '../state/store.js';

let ac = null;
function ctx() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

function tone(freq, start, dur, type = 'sine', vol = 0.06) {
  const c = ctx(); if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type; o.frequency.value = freq;
  const t0 = c.currentTime + start;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

export function play(kind) {
  if (!store.settings.sound) return;
  try {
    if (kind === 'ok') { tone(660, 0, 0.12); tone(880, 0.09, 0.16); }
    else if (kind === 'err') { tone(220, 0, 0.18, 'triangle', 0.05); }
    else if (kind === 'level') { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.09, 0.2)); }
    else if (kind === 'tap') { tone(440, 0, 0.05, 'sine', 0.03); }
  } catch { /* Audio nicht verfügbar */ }
}
