// Ladeira: the layout. The track is a set of ribbons (the street and three shortcuts).
// A point is "inside" if it fits in any ribbon: the shortcut mouths open by themselves.
import { lim, mix, soft, strip, ramp, angle, PI } from './base.js';

// stretch: [length, bend in degrees (+ right), drop, half width, paving]
const STONE = 1, CEMENT = 10, SAND = 3, PLANK = 5, STAIR_STEP = 11, ROOF_TILE = 2;
export const PAVING = { STONE, CEMENT, SAND, PLANK, STAIR_STEP, ROOF_TILE };
const STREET = [
  ['lookout', 75, 0, .055, 5.8, STONE],
  ['church', 40, -35, .10, 5.0, STONE], ['church', 40, 0, .11, 4.8, STONE], ['church', 55, 75, .095, 5.4, STONE], ['church', 30, 0, .09, 4.9, STONE], ['church', 45, -60, .09, 5.2, STONE], ['church', 30, 0, .10, 4.9, STONE],
  ['stairway', 35, 60, .09, 5.3, STONE], ['stairway', 22, 0, .08, 5.0, STONE], ['stairway', 62, -120, .085, 5.8, STONE], ['stairway', 22, 0, .08, 5.0, STONE], ['stairway', 35, 60, .09, 5.3, STONE],
  ['tram', 40, 0, .095, 5.0, CEMENT], ['tram', 50, 90, .085, 5.6, CEMENT], ['tram', 60, 0, .08, 5.2, CEMENT], ['tram', 80, -160, .085, 6.2, CEMENT],
  ['market', 100, 0, .075, 5.6, CEMENT], ['market', 45, 75, .085, 5.6, CEMENT],
  ['viaduct', 70, 0, .125, 5.2, CEMENT], ['viaduct', 40, 30, .09, 5.3, CEMENT],
  ['roofs', 35, -60, .09, 5.3, CEMENT], ['roofs', 25, 0, .085, 5.0, CEMENT], ['roofs', 62, 120, .09, 5.8, CEMENT], ['roofs', 25, 0, .085, 5.0, CEMENT], ['roofs', 35, -60, .09, 5.3, CEMENT],
  ['bananaGrove', 50, -75, .09, 5.4, STONE], ['bananaGrove', 25, 0, .09, 5.0, STONE], ['bananaGrove', 80, 140, .085, 6.2, STONE], ['bananaGrove', 30, 0, .085, 5.2, STONE], ['bananaGrove', 60, -95, .085, 5.8, STONE],
  ['party', 30, 55, .085, 5.2, STONE], ['party', 20, 0, .08, 5.0, STONE], ['party', 56, -110, .085, 5.8, STONE], ['party', 20, 0, .08, 5.0, STONE], ['party', 30, 55, .085, 5.2, STONE],
  ['party', 100, 15, .075, 5.3, STONE],
  ['shore', 60, 0, .06, 6.0, CEMENT], ['beach', 60, 0, .075, 8.5, SAND], ['beach', 60, 0, .055, 9.5, SAND], ['beach', 70, 0, .012, 10, SAND],
];

// smooths a list with a moving average (two passes = soft entry and exit)
function smoothOut(v, r) {
  for (let k = 0; k < 2; k++) {
    const s = new Float64Array(v.length + 1); for (let i = 0; i < v.length; i++) s[i + 1] = s[i] + v[i];
    v = v.map((_, i) => { const a = Math.max(0, i - r), b = Math.min(v.length, i + r + 1); return (s[b] - s[a]) / (b - a); });
  }
  return v;
}

export function createTrack() {
  // ---------- the street, sampled every meter ----------
  const bend = [], fall = [], wid = [], paving = [], name = [];
  for (const [n, L, g, q, w, p] of STREET) for (let i = 0; i < L; i++) { bend.push(g * PI / 180 / L); fall.push(n === 'beach' || n === 'shore' ? q : q * 1.38); wid.push(w); paving.push(p); name.push(n); }
  const N = bend.length, k = smoothOut(bend, 6), q = smoothOut(fall, 10), w = smoothOut(wid, 7);
  const street = ribbon('street', N); let x = 0, z = 0, y = 0, th = 0;
  for (let i = 0; i < N; i++) {
    street.x[i] = x; street.z[i] = z; street.y[i] = y; street.th[i] = th; street.w[i] = w[i]; street.k[i] = k[i]; street.paving[i] = paving[i];
    street.inc[i] = lim(-k[i] * 2.6, -.10, .10);                              // banking: the curve holds the kart
    th += k[i] / 2; x += Math.sin(th); z -= Math.cos(th); th += k[i] / 2; y -= q[i];
  }
  const y0 = -street.y[N - 1] + 1.0; for (let i = 0; i < N; i++) street.y[i] += y0;
  street.name = name;
  const START_LINE = 22, FINISH_LINE = N - 72;

  // ---------- ramps: [s, length, height, d0, d1] ----------
  const RAMPS = [];
  const rampAt = (s, L, h, d0, d1, kind) => RAMPS.push({ s, L, h, d0, d1, kind });
  const ini = n => name.indexOf(n), end = n => name.lastIndexOf(n);
  rampAt(ini('viaduct') + 30, 7, 1.45, -3.6, 3.6, 'plank');
  rampAt(ini('church') + 62, 5, .85, -4.2, -.6, 'plank');
  rampAt(ini('market') + 58, 5, .95, .4, 4.4, 'plank');
  rampAt(ini('bananaGrove') + 60, 5, 1.0, -3.4, 1.4, 'plank');
  rampAt(ini('party') + 208, 6, 1.1, -2.6, 2.6, 'plank');
  rampAt(end('shore') - 7, 7, 1.7, -5.2, 5.2, 'lowWall');
  const rampAlt = (s, d, edge = .35) => {
    let h = 0;
    for (const r of RAMPS) { const t = (s - r.s) / r.L; if (t > 0 && t < 1 && d > r.d0 - edge && d < r.d1 + edge) { const side = Math.min(1, (d - r.d0 + edge) / edge, (r.d1 + edge - d) / edge); h = Math.max(h, r.h * (t * t * .35 + t * .65) * side); } }
    return h;
  };

  // ---------- height of a ribbon at (s, d) ----------
  function ribbon(id, N) {
    return { id, N, x: new Float32Array(N), y: new Float32Array(N), z: new Float32Array(N), th: new Float32Array(N), w: new Float32Array(N), k: new Float32Array(N), inc: new Float32Array(N), paving: new Uint8Array(N) };
  }
  const em = (f, s, d, o = {}) => {
    s = lim(s, 0, f.N - 1.001); const i = s | 0, t = s - i, th = f.th[i] + angle(f.th[i + 1] - f.th[i]) * t, c = Math.cos(th), n = Math.sin(th);
    o.x = mix(f.x[i], f.x[i + 1], t) + c * d; o.z = mix(f.z[i], f.z[i + 1], t) + n * d; o.th = th; o.w = mix(f.w[i], f.w[i + 1], t);
    o.y = mix(f.y[i], f.y[i + 1], t) - mix(f.inc[i], f.inc[i + 1], t) * d; o.k = f.k[i]; o.paving = f.paving[i]; o.s = s; o.d = d;
    return o;
  };
  const height = (f, s, d) => { s = lim(s, 0, f.N - 1.001); const i = s | 0, t = s - i; let y = mix(f.y[i], f.y[i + 1], t) - mix(f.inc[i], f.inc[i + 1], t) * d; if (f === street) y += rampAlt(s, d); else if (f.span) for (const v of f.span) if (s > v[0] && s < v[1]) { const u = (s - v[0]) / (v[1] - v[0]); y -= v[2] * Math.sin(u * PI); } return y; };
  // projects (x, z) near a guess; without a guess it searches the whole ribbon
  const proj = { s: 0, d: 0, dist: 0 };
  const projectOn = (f, x, z, guess, reach = 14, o = proj) => {
    let a = 0, b = f.N - 1, step = 1; if (guess !== undefined) { a = Math.max(0, Math.floor(guess - reach)); b = Math.min(f.N - 1, Math.ceil(guess + reach)); } else step = 4;
    let m = 1e9, im = a; for (let i = a; i <= b; i += step) { const dx = x - f.x[i], dz = z - f.z[i], q = dx * dx + dz * dz; if (q < m) { m = q; im = i; } }
    if (step > 1) for (let i = Math.max(0, im - 4); i <= Math.min(f.N - 1, im + 4); i++) { const dx = x - f.x[i], dz = z - f.z[i], q = dx * dx + dz * dz; if (q < m) { m = q; im = i; } }
    const dx = x - f.x[im], dz = z - f.z[im], sn = Math.sin(f.th[im]), cs = Math.cos(f.th[im]); let ds = dx * sn - dz * cs; const d = dx * cs + dz * sn;
    ds /= Math.max(.4, 1 - f.k[im] * d); o.outside = (im === 0 && ds < 0) || (im === f.N - 1 && ds > 0) ? Math.abs(ds) : 0; o.s = lim(im + ds, 0, f.N - 1.001); o.d = d; o.dist = Math.sqrt(m); return o;
  };

  // ---------- shortcuts: they leave the street, cut straight across the belly of the curve and come back ----------
  const ribbons = [street], shortcuts = [];
  function shortcut(id, sa, da, sb, db, halved, paving, op = {}) {
    const A = em(street, sa, da, {}), B = em(street, sb, db, {}), D = Math.hypot(B.x - A.x, B.z - A.z), t0 = D * (op.t0 ?? .36), t1 = D * (op.t1 ?? .36), P = [];
    const n0 = 400; for (let i = 0; i <= n0; i++) { const t = i / n0, h1 = 2 * t ** 3 - 3 * t * t + 1, h2 = t ** 3 - 2 * t * t + t, h3 = 1 - h1, h4 = t ** 3 - t * t; P.push([h1 * A.x + h2 * Math.sin(A.th) * t0 * 3 + h3 * B.x + h4 * Math.sin(B.th) * t1 * 3, h1 * A.z - h2 * Math.cos(A.th) * t0 * 3 + h3 * B.z - h4 * Math.cos(B.th) * t1 * 3]); }
    const L = [0]; for (let i = 1; i <= n0; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const T = Math.floor(L[n0]), N = T + 1, f = ribbon(id, N); let j = 0;
    for (let i = 0; i < N; i++) { const s = i / T * L[n0]; while (j < n0 - 1 && L[j + 1] < s) j++; const t = (s - L[j]) / (L[j + 1] - L[j]); f.x[i] = mix(P[j][0], P[j + 1][0], t); f.z[i] = mix(P[j][1], P[j + 1][1], t); }
    for (let i = 0; i < N; i++) { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1); f.th[i] = Math.atan2(f.x[b] - f.x[a], -(f.z[b] - f.z[a])); }
    for (let i = 0; i < N; i++) { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1); f.k[i] = angle(f.th[b] - f.th[a]) / Math.max(1, b - a); f.w[i] = halved; f.paving[i] = paving; }
    // while over the street it follows its height; then it goes down between the two ends
    const onStreet = i => { const p = projectOn(street, f.x[i], f.z[i], undefined, 0, {}); return Math.abs(p.d) < em(street, p.s, 0).w - .4 ? p : null; };
    let a = 0, b = N - 1; while (a < N && onStreet(a)) a++; while (b > 0 && onStreet(b)) b--;
    const alt = i => { const p = projectOn(street, f.x[i], f.z[i], undefined, 0, {}); return em(street, p.s, p.d).y; }, ya = alt(Math.max(0, a - 1)), yb = alt(Math.min(N - 1, b + 1));
    for (let i = 0; i < N; i++) { if (i < a || i > b) { f.y[i] = alt(i); f.over = f.over || []; } else { const t = (i - a) / Math.max(1, b - a); f.y[i] = mix(ya, yb, op.profile ? op.profile(t) : t); } }
    f.a = a; f.b = b; f.sa = projectOn(street, f.x[0], f.z[0], undefined, 0, {}).s; f.sb = projectOn(street, f.x[N - 1], f.z[N - 1], undefined, 0, {}).s; f.span = op.span?.(a, b); f.shortcut = true; f.inside = [a, b];
    ribbons.push(f); shortcuts.push(f); return f;
  }
  const eEsc = ini('stairway'), eTel = ini('roofs'), eFes = ini('party');
  shortcut('stairway', eEsc - 4, -2.6, eEsc + 180, -2.6, 2.3, STAIR_STEP, { t0: .3, t1: .3 });
  // rooftops: a plank climbs to the flat roofs, two gaps between the houses, and back down
  shortcut('roofs', eTel - 6, 2.6, eTel + 188, 2.6, 2.5, CEMENT, { t0: .3, t1: .3, profile: t => t < .10 ? -.20 * soft(t / .10) : t < .86 ? mix(-.20, .60, (t - .10) / .76) : mix(.60, 1, soft((t - .86) / .14)), span: (a, b) => [[mix(a, b, .34), mix(a, b, .34) + 5.5, 2.6], [mix(a, b, .63), mix(a, b, .63) + 5.5, 2.6]] });
  shortcut('alley', eFes - 4, -2.4, eFes + 160, -2.4, 2.1, CEMENT, { t0: .3, t1: .3 });

  // ---------- ground query ----------
  // each kart keeps its own guess per ribbon (m), so the search stays short
  const p2 = { s: 0, d: 0, dist: 0 };
  function query(x, y, z, m, o, slack = .45) {
    const before = o.f; o.y = -1e9; o.f = null; o.inside = false; let bestPen = 1e9, bestF = null, mS = 0, mD = 0;
    for (let i = 0; i < ribbons.length; i++) {
      const f = ribbons[i], g = m[i]; if (i && (m[0] < f.sa - 30 || m[0] > f.sb + 30)) { m[i] = undefined; continue; }
      projectOn(f, x, z, g, 14, p2); if (g !== undefined && p2.dist > 30) projectOn(f, x, z, undefined, 0, p2); m[i] = p2.s;
      const w = mix(f.w[p2.s | 0], f.w[Math.min(f.N - 1, (p2.s | 0) + 1)], p2.s % 1), h = height(f, p2.s, p2.d);
      if (h > y + 1.1 && i) continue;                                      // flat roof too high for someone below
      const pen = Math.max(Math.abs(p2.d) - (w - slack), p2.outside * 1.5);
      if (pen <= 0) { if (h > o.y) { o.y = h; o.f = f; o.s = p2.s; o.d = p2.d; o.w = w; } o.inside = true; }
      if (pen < bestPen && (!i || h > y - (f === before ? 14 : 3))) { bestPen = pen; bestF = f; mS = p2.s; mD = p2.d; }
    }
    o.pen = Math.max(0, bestPen); if (!o.inside) { o.f = bestF || street; o.s = mS; o.d = mD; o.w = em(o.f, mS, 0, tmp).w; o.y = height(o.f, mS, lim(mD, -o.w, o.w)); }
    o.sStreet = m[0]; const f = o.f, i = Math.min(f.N - 2, o.s | 0), e = .5; o.th = f.th[i]; o.k = f.k[i]; o.paving = f.paving[i];
    const h1 = height(f, o.s + e, o.d), h0 = height(f, o.s - e, o.d); o.ds = (h1 - h0) / (2 * e); o.dd = (height(f, o.s, o.d + .3) - height(f, o.s, o.d - .3)) / .6;
    o.onRamp = f === street && rampAlt(o.s, o.d) > .02; if (o.onRamp) o.paving = PLANK; return o;
  }
  const tmp = {};

  // continuous progress on the street (also valid inside a shortcut)
  const progress = (f, s) => f === street ? s : mix(f.sa, f.sb, s / (f.N - 1));

  // ---------- terrain: goes down together with the street ----------
  const CEL = 12, minimap = new Map(), keyName = (i, j) => i * 4096 + j;
  for (const f of ribbons) for (let i = 0; i < f.N; i += 3) { const c = keyName(Math.floor(f.x[i] / CEL) + 2000, Math.floor(f.z[i] / CEL) + 2000); let l = minimap.get(c); if (!l) minimap.set(c, l = []); l.push(f, i); }
  // the closest track to a point (up to ~r m)
  const nearby = (x, z, r = 40, so) => { const n = Math.ceil(r / CEL), ci = Math.floor(x / CEL) + 2000, cj = Math.floor(z / CEL) + 2000; let m = r * r, F = null, I = 0; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const l = minimap.get(keyName(ci + i, cj + j)); if (l) for (let k = 0; k < l.length; k += 2) { const f = l[k], q = l[k + 1]; if (so && !so(f, q)) continue; const dx = x - f.x[q], dz = z - f.z[q], d = dx * dx + dz * dz; if (d < m) { m = d; F = f; I = q; } } } return F ? { f: F, i: I, dist: Math.sqrt(m) } : null; };
  // slope: at each (x, z), average of the street heights weighted by distance
  const zEnd = street.z[N - 1], zSea = street.z[FINISH_LINE] - 62;
  const sampleCount = []; for (let i = 0; i < N; i += 10) sampleCount.push(street.x[i], street.y[i], street.z[i]);
  const slope = (x, z) => { let s = 0, p = 0; for (let i = 0; i < sampleCount.length; i += 3) { const dx = x - sampleCount[i], dz = z - sampleCount[i + 2], q = dx * dx + dz * dz + 30, k = 1 / (q * q); s += k; p += k * sampleCount[i + 1]; } return p / s; };

  return { street, ribbons, shortcuts, N, START_LINE, FINISH_LINE, RAMPS, name, ini, end, em, height, projectOn, query, progress, nearby, slope, rampAlt, zSea, stretchOf: s => name[lim(s | 0, 0, N - 1)] };
}
