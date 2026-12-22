// Ladeira: small math everyone uses.
export const PI = Math.PI, TAU = PI * 2;
export const lim = (x, a, b) => x < a ? a : x > b ? b : x;
export const mix = (a, b, t) => a + (b - a) * t;
export const soft = t => { t = lim(t, 0, 1); return t * t * (3 - 2 * t); };
export const strip = (x, a, b) => lim((x - a) / (b - a), 0, 1);
export const ramp = (x, a, b) => soft(strip(x, a, b));
// moves x toward y with constant k (independent of the frame rate)
export const pulls = (x, y, k, dt) => x + (y - x) * (1 - Math.exp(-k * dt));
export const angle = a => { a = (a + PI) % TAU; return a < 0 ? a + PI : a - PI; };
export const hz = m => 440 * 2 ** ((m - 69) / 12);

// seeded random: the town is always born the same
export function datum(seedNum = 1) {
  let s = seedNum >>> 0;
  const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.em = (a, b) => a + r() * (b - a);
  r.int = (a, b) => Math.floor(r.em(a, b + 1));
  r.um = l => l[Math.floor(r() * l.length)];
  r.chance = p => r() < p;
  return r;
}

import { lang } from '../../shared/lang.js';
export const timeText = t => {
  const m = Math.floor(t / 60), s = Math.floor(t % 60), c = Math.floor((t * 100) % 100);
  return `${m}:${String(s).padStart(2, '0')}${lang === 'pt' ? ',' : '.'}${String(c).padStart(2, '0')}`;
};
