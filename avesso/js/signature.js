// Avesso: the boat builder's signature, drawn stroke by stroke with a pen that presses on the way down.
// Letters live on a baseline at y = 0, small letters are 10 tall. Each stroke is a smooth curve through its points.
const LETTERS = {
  j: { w: 10.6, s: [[[-9, 2.2], [-5, 3], [0, 6], [5.4, 11.4]], [[5.4, 11.4], [4.6, 5], [3.2, -4], [.6, -11], [-3.6, -13.6], [-6, -11.2], [-3.4, -7], [2.6, -2.4], [10.6, 3]], [[7.0, 17.2], [7.3, 16.6], [7.5, 16.0]]] },
  h: { w: 13.4, s: [[[0, 3], [4.4, 9.5], [8, 18], [8.3, 23.4], [6.3, 24.4], [4.5, 20], [3.2, 11], [2, 0]], [[2, 0], [3.2, 5], [6, 9.2], [8.6, 9.8], [9.1, 6.6], [8.5, 2.6], [9.6, .1], [13.4, 3]]] },
  o: { w: 11.6, s: [[[0, 3], [3, 7.4], [6.6, 9.9]], [[6.6, 9.9], [3, 8.8], [1.2, 4.6], [2.6, .6], [6, .4], [8.8, 4.2], [8.6, 8.6], [6.6, 9.9], [6.4, 8.2], [8.6, 7.2], [11.6, 8.4]]] },
  n: { w: 13, s: [[[0, 8.4], [1.6, 9.5], [2.4, 8.4], [1.9, 4.4], [1.3, 0]], [[1.3, 0], [2.7, 5], [5.6, 9.2], [8.2, 9.8], [8.7, 6.6], [8.1, 2.6], [9.2, .1], [13, 3]]] },
  // n after a letter that ends low
  N: { w: 14, s: [[[0, 3], [1.6, 6.4], [3.2, 9.3], [3.7, 7.4], [2.9, 3.6], [2.3, 0]], [[2.3, 0], [3.7, 5], [6.6, 9.2], [9.2, 9.8], [9.7, 6.6], [9.1, 2.6], [10.2, .1], [14, 3]]] },
  // the n that ends the first name, and the space after it
  M: { w: 14, s: [[[0, 3], [1.6, 6.4], [3.2, 9.3], [3.7, 7.4], [2.9, 3.6], [2.3, 0]], [[2.3, 0], [3.7, 5], [6.6, 9.2], [9.2, 9.8], [9.7, 6.6], [9.1, 2.6], [10.4, .1], [13.6, 1.6], [16.4, 4.6]]] },
  ' ': { w: 10, s: [] },
  a: { w: 12.6, s: [[[0, 3], [3.4, 7.8], [7.6, 9.6]], [[8.6, 8.6], [6, 10], [2.8, 8], [1.2, 4], [2.4, .4], [5.4, 1.2], [8, 5.4], [9, 9.6]], [[9, 9.6], [8, 4.6], [7.8, 1.2], [9.2, .1], [12.6, 3]]] },
  t: { w: 8.6, s: [[[0, 3], [3.4, 9], [6, 17.4]], [[6, 17.4], [4.6, 9], [3.6, 2.6], [5, .1], [8.6, 3]], [[.4, 12.1], [4.6, 12.7], [9.4, 13.4]]] },
  // t that shares the long bar of the last one
  u: { w: 8.6, s: [[[-.6, 2.6], [3.2, 9], [6, 17.4]], [[6, 17.4], [4.6, 9], [3.6, 2.6], [5, .1], [8.6, 3]]] },
  f: { w: 10.6, s: [[[0, 3], [5.6, 9.6], [9.8, 18.4], [9.8, 23.6], [7.6, 24], [6, 19], [4.4, 9], [2.4, -4], [.4, -11.6], [-1.6, -12], [-.6, -6.4], [3, -.6], [6.8, .6], [10.6, 3]]] },
  // the last letter closes with one long stroke that comes back under the name
  T: { w: 9, s: [[[0, 3], [3.4, 9], [6, 17.4]], [[6, 17.4], [4.6, 9], [3.6, 2.6], [5, .1], [9.4, 1.6], [15, 5], [19, 9]], [[-19, 11.6], [-14, 12.9], [-5, 12.9], [6, 12.8], [17, 14.6], [26, 19.6]]] },
};
const smooth = (p, step = .16) => { const out = [], at = i => p[i] || (i < 0 ? [2 * p[0][0] - p[1][0], 2 * p[0][1] - p[1][1]] : [2 * p[p.length - 1][0] - p[p.length - 2][0], 2 * p[p.length - 1][1] - p[p.length - 2][1]]); for (let i = 0; i < p.length - 1; i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step)), k = (u, v) => Math.max(1e-3, Math.sqrt(Math.hypot(v[0] - u[0], v[1] - u[1]))), t1 = k(a, b), t2 = t1 + k(b, c), t3 = t2 + k(c, d); for (let j = 0; j < n; j++) { const t = t1 + (t2 - t1) * j / n, L = (u, v, s, e) => [0, 1].map(q => (u[q] * (e - t) + v[q] * (t - s)) / (e - s)), A = L(a, b, 0, t1), B = L(b, c, t1, t2), C = L(c, d, t2, t3); out.push(L(L(A, B, 0, t2), L(B, C, t1, t3), t1, t2)); } } out.push(p[p.length - 1]); return out; };

export function signature(name = 'jhonataM ufT', color = '#160603', scale = 7, weight = 1.35) {
  const pad = 14, slant = .24; let x = pad, w = pad * 2 + 16; for (const c of name) w += LETTERS[c].w; const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = Math.ceil(w * scale); cv.height = Math.ceil(48 * scale); g.fillStyle = color;
  const dot = (X, Y, r) => { g.beginPath(); g.arc((X + Y * slant) * scale, (29 - Y) * scale, r * scale, 0, 7); g.fill(); };
  for (const c of name) { for (const s of LETTERS[c].s) { const raw = smooth(s), m = Math.min(9, raw.length >> 2), p = raw.map((_, i) => { const k = Math.min(m, i, raw.length - 1 - i); let a = 0, b = 0; for (let j = -k; j <= k; j++) { a += raw[i + j][0]; b += raw[i + j][1]; } return [a / (2 * k + 1), b / (2 * k + 1)]; }); let r = .3; p.forEach(([px, py], i) => { const q = p[Math.min(p.length - 1, i + 1)], o = p[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1, down = Math.max(0, -dy / l), taper = Math.min(1, (i + 4) / 14, (p.length - i + 3) / 12), to = (.27 + .72 * down ** 1.7) * (.45 + .55 * taper); r += (to - r) * .09; dot(x + px, py, r * weight); }); } x += LETTERS[c].w; } return cv;
}
