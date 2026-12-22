// Peleja: real cutting. A plane splits the triangle soup in two, and the open face shows the rings of the wood.
import * as THREE from '../../shared/three.module.js';
import { COLOR } from './ink.js';

// freezes the puppet in its current pose, in world coordinates
export function freeze(F, mats) {
  const n = F.p.length, s = { p: new Float32Array(n), N: new Float32Array(n), S: new Float32Array(n), f: F.f, t: F.t }; for (let i = 0, v = 0; i < n; i += 3, v++) { const e = mats[F.o[v]].elements, x = F.p[i], y = F.p[i + 1], z = F.p[i + 2]; s.p[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; s.p[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; s.p[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; for (const [a, b] of [[F.N, s.N], [F.S, s.S]]) { const u = a[i], w = a[i + 1], q = a[i + 2]; b[i] = e[0] * u + e[4] * w + e[8] * q; b[i + 1] = e[1] * u + e[5] * w + e[9] * q; b[i + 2] = e[2] * u + e[6] * w + e[10] * q; } } return s;
}
const fresh = () => ({ p: [], N: [], S: [], f: [], t: [] });
export function sliceUp(s, n, o, { capColor = COLOR.straw, tomCap = 0 } = {}) {
  const A = fresh(), B = fresh(), P = s.p, nv = P.length / 3, d = new Float32Array(nv), k0 = n.x * o.x + n.y * o.y + n.z * o.z; let pos = 0, neg = 0; for (let i = 0; i < nv; i++) { let q = P[i * 3] * n.x + P[i * 3 + 1] * n.y + P[i * 3 + 2] * n.z - k0; if (Math.abs(q) < 1e-5) q = 1e-5; d[i] = q; q > 0 ? pos++ : neg++; } if (!pos || !neg) return null;
  const copyOf = (D, i) => { for (const [k, c] of [['p', 3], ['N', 3], ['S', 3], ['f', 2], ['t', 3]]) for (let j = 0; j < c; j++) D[k].push(s[k][i * c + j]); }, mid = (D, i, j, t) => { for (const [k, c] of [['p', 3], ['N', 3], ['S', 3], ['f', 2]]) for (let q = 0; q < c; q++) D[k].push(s[k][i * c + q] + (s[k][j * c + q] - s[k][i * c + q]) * t); for (let q = 0; q < 3; q++) D.t.push(s.t[i * 3 + q]); };
  const seg = [], pt = (i, j) => { const t = d[i] / (d[i] - d[j]); return [P[i * 3] + (P[j * 3] - P[i * 3]) * t, P[i * 3 + 1] + (P[j * 3 + 1] - P[i * 3 + 1]) * t, P[i * 3 + 2] + (P[j * 3 + 2] - P[i * 3 + 2]) * t, t]; };
  for (let i = 0; i < nv; i += 3) { const a = d[i] > 0, b = d[i + 1] > 0, c = d[i + 2] > 0; if (a === b && b === c) { const D = a ? A : B; copyOf(D, i); copyOf(D, i + 1); copyOf(D, i + 2); continue; }
    let u = a !== b && a !== c ? i : b !== a && b !== c ? i + 1 : i + 2; const v = i + (u - i + 1) % 3, w = i + (u - i + 2) % 3, um = d[u] > 0 ? A : B, two = d[u] > 0 ? B : A, x = pt(u, v), y = pt(u, w); copyOf(um, u); mid(um, u, v, x[3]); mid(um, u, w, y[3]); mid(two, u, v, x[3]); copyOf(two, v); copyOf(two, w); mid(two, u, v, x[3]); copyOf(two, w); mid(two, u, w, y[3]); d[u] > 0 ? seg.push([x, y]) : seg.push([y, x]); }
  // stitches the segments into loops and caps them
  const ex = new THREE.Vector3(Math.abs(n.y) > .9 ? 1 : 0, Math.abs(n.y) > .9 ? 0 : 1, 0).cross(n).normalize(), ey = new THREE.Vector3().crossVectors(n, ex), ch = p => Math.round(p[0] * 900) + ',' + Math.round(p[1] * 900) + ',' + Math.round(p[2] * 900), ini = new Map(); for (const g of seg) { if (ch(g[0]) === ch(g[1])) continue; const c = ch(g[0]), l = ini.get(c); l ? l.push(g) : ini.set(c, [g]); }
  let area = 0; for (const [, l0] of ini) while (l0.length) { let g = l0.pop(); const L = [g[0]], end = ch(g[0]); let p = g[1]; for (let k = 0; k < 900; k++) { const c = ch(p); if (c === end) break; L.push(p); const q = ini.get(c); if (!q || !q.length) break; p = q.pop()[1]; } if (L.length < 3) continue;
      const Q = L.map(p => new THREE.Vector2(p[0] * ex.x + p[1] * ex.y + p[2] * ex.z, p[0] * ey.x + p[1] * ey.y + p[2] * ey.z)), ar = THREE.ShapeUtils.area(Q); if (Math.abs(ar) < 2e-5) continue; area += Math.abs(ar); if (ar < 0) { Q.reverse(); L.reverse(); } let tr; try { tr = THREE.ShapeUtils.triangulateShape(Q, []); } catch { continue; } const cx = Q.reduce((a, q) => a + q.x, 0) / Q.length, cy = Q.reduce((a, q) => a + q.y, 0) / Q.length;
      const put = (D, i, s1) => { D.p.push(L[i][0], L[i][1], L[i][2]); D.N.push(n.x * s1, n.y * s1, n.z * s1); D.S.push(n.x * s1, n.y * s1, n.z * s1); D.f.push(Q[i].x - cx, Q[i].y - cy); D.t.push(capColor, tomCap, 0); };
      for (const [i, j, k] of tr) { for (const q of [i, j, k]) put(B, q, 1); for (const q of [i, k, j]) put(A, q, -1); } }
  if (!area) return null; return [A, B];
}
// centers the soup and measures it: returns center, half box and support points
export function measureUp(s) {
  const P = s.p; let mi = [1e9, 1e9, 1e9], ma = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { const c = i % 3; if (P[i] < mi[c]) mi[c] = P[i]; if (P[i] > ma[c]) ma[c] = P[i]; } const c = mi.map((v, i) => (v + ma[i]) / 2), h = mi.map((v, i) => (ma[i] - v) / 2); const N = s.p instanceof Float32Array ? s.p : new Float32Array(s.p); for (let i = 0; i < N.length; i += 3) { N[i] -= c[0]; N[i + 1] -= c[1]; N[i + 2] -= c[2]; } s.p = N;
  const D = []; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (Math.abs(x) + Math.abs(y) + Math.abs(z) & 1) D.push([x, y, z]); const m = D.map(() => [-1e9, 0]); for (let i = 0; i < N.length; i += 3) for (let k = 0; k < D.length; k++) { const q = N[i] * D[k][0] + N[i + 1] * D[k][1] + N[i + 2] * D[k][2]; if (q > m[k][0]) { m[k][0] = q; m[k][1] = i; } } const vis = new Set(m.map(q => q[1])); return { c, h, support: [...vis].map(i => new THREE.Vector3(N[i], N[i + 1], N[i + 2])) };
}
