/**
 * Reproduzierbarer Zufall (gleicher Startwert → gleiche Aufgabe).
 * mulberry32: klein, schnell, ausreichend für Aufgabenwerte.
 */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rnd() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hilfen für „gut rechenbare“ Werte */
export const pick = (rnd, arr) => arr[Math.floor(rnd() * arr.length)];
export const int = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));
export const step = (rnd, a, b, s) => a + s * Math.floor(rnd() * (Math.floor((b - a) / s) + 1));
export const newSeed = () => Math.floor(Math.random() * 2 ** 31);

export const RAD = Math.PI / 180;
export const sind = (d) => Math.sin(d * RAD);
export const cosd = (d) => Math.cos(d * RAD);
export const atand = (x) => Math.atan(x) / RAD;
export const atan2d = (y, x) => Math.atan2(y, x) / RAD;
