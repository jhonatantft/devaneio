// Ladeira: modeling. Soft parts added into a single mesh, each vertex with color, corner shade and kind of clay.
import * as THREE from '../../shared/three.module.js';
import { PI, TAU, mix } from './base.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4, cache = new Map();
const rgb = c => { if (typeof c !== 'string') return c; let v = cache.get(c); if (!v) { const n = parseInt(c.slice(1), 16); cache.set(c, v = [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]); } return v; };
export const tom = (c, k) => rgb(c).map(v => Math.max(0, Math.min(1, k > 1 ? 1 - (1 - v) * (2 - k) : v * k)));
export const blend = (a, b, t) => { a = rgb(a); b = rgb(b); return a.map((v, i) => mix(v, b[i], t)); };
export const matrix = (x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) => { const m = new M4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')); if (s !== 1) m.scale(new V3(s, s, s)); m.setPosition(x, y, z); return m; };

export class Shape {
  constructor(name = '') { this.name = name; this.p = []; this.n = []; this.c = []; this.e = []; this.u = []; this.i = []; this.m = null; this.pile = []; this.kind = 0; this.emi = 0; this.phase = 0; this.mov = 0; this.groundAO = null; }
  enters(m) { this.pile.push(this.m); this.m = this.m ? this.m.clone().multiply(m) : m; return this; }
  exits() { this.m = this.pile.pop(); return this; }
  clay(kind = 0, emi = 0, phase = 0, mov = 0) { this.kind = kind; this.emi = emi; this.phase = phase; this.mov = mov; return this; }
  get nv() { return this.p.length / 3; }
  v(x, y, z, nx, ny, nz, c, ao = 1, u = 0, w = 0) {
    if (typeof c === 'string') c = rgb(c);
    const m = this.m; if (m) { const e = m.elements, X = x, Y = y, Z = z; x = e[0] * X + e[4] * Y + e[8] * Z + e[12]; y = e[1] * X + e[5] * Y + e[9] * Z + e[13]; z = e[2] * X + e[6] * Y + e[10] * Z + e[14]; const A = nx, B = ny, C = nz; nx = e[0] * A + e[4] * B + e[8] * C; ny = e[1] * A + e[5] * B + e[9] * C; nz = e[2] * A + e[6] * B + e[10] * C; }
    const l = Math.hypot(nx, ny, nz) || 1; this.p.push(x, y, z); this.n.push(nx / l * 127, ny / l * 127, nz / l * 127, 0); this.c.push(c[0] * 255, c[1] * 255, c[2] * 255, ao * 255); this.e.push(this.kind, this.emi, this.phase, this.mov); this.u.push(u, w); return this.p.length / 3 - 1;
  }
  t(a, b, c) { this.i.push(a, b, c); }
  q(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  // box with soft corners: 24 vertices with the face normal, the bevel makes the curve. aoLow = shade underneath
  box(x, y, z, w, h, d, c, r = .12, o = {}) {
    c = rgb(c); const cb = o.cb ? rgb(o.cb) : c, X = w / 2, Y = h / 2, Z = d / 2; r = Math.min(r, X * .95, Y * .95, Z * .95); const b = this.nv, aB = o.aoLow ?? 1, aT = o.aoT ?? 1, tp = o.crest ?? 1, F = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]];
    for (const [k, s] of F) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const P = [0, 0, 0], N = [0, 0, 0]; N[k] = s; const a1 = (k + 1) % 3, a2 = (k + 2) % 3, D = [X, Y, Z]; P[k] = s * D[k]; P[a1] = i * (D[a1] - r); P[a2] = j * (D[a2] - r); const f = P[1] > 0 ? tp : 1, fy = (P[1] + Y) / h; let u = 0, v = 0; if (o.uv) { u = k === 0 ? P[2] : P[0]; v = k === 1 ? P[2] : P[1]; }
      this.v(x + P[0] * f + (P[1] > 0 ? o.sx || 0 : 0), y + P[1], z + P[2] * f + (P[1] > 0 ? o.sz || 0 : 0), N[0], N[1], N[2], fy < .5 ? cb : c, mix(aB, aT, fy), u, v);
    }
    const id = (k, s, i, j) => b + (k * 2 + (s < 0 ? 1 : 0)) * 4 + (j < 0 ? (i < 0 ? 0 : 1) : (i < 0 ? 3 : 2));
    for (const [k, s] of F) { if (o.sem && o.sem.includes(k * 2 + (s < 0 ? 1 : 0))) continue; const q = [id(k, s, -1, -1), id(k, s, 1, -1), id(k, s, 1, 1), id(k, s, -1, 1)]; s > 0 ? this.q(...q) : this.q(q[3], q[2], q[1], q[0]); }
    // edges: between face k (sign s) and the next face (sign t)
    for (let k = 0; k < 3; k++) { const l = (k + 1) % 3; for (const s of [1, -1]) for (const t of [1, -1]) { const A = id(k, s, t, -1), B = id(k, s, t, 1), C = id(l, t, 1, s), D = id(l, t, -1, s); s * t > 0 ? this.q(A, D, C, B) : this.q(B, C, D, A); } }
    for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) { const A = id(0, sx, sy, sz), B = id(1, sy, sz, sx), C = id(2, sz, sx, sy); sx * sy * sz > 0 ? this.t(A, B, C) : this.t(C, B, A); }
    return this;
  }
  // cushion: puffy panel facing +z, 10 triangles (the open normals at the edges make it look round)
  cushion(x, y, z, w, h, d, c, r = .05) {
    c = rgb(c); const X = w / 2, Y = h / 2; r = Math.min(r, X * .7, Y * .7); const t = z - d / 2, f = z + d / 2, b = this.nv, Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [i, j] of Q) this.v(x + i * X, y + j * Y, t, i, j, .15, c, .8); for (const [i, j] of Q) this.v(x + i * (X - r), y + j * (Y - r), f, i * .38, j * .38, 1, c);
    this.q(b + 4, b + 5, b + 6, b + 7); for (let k = 0; k < 4; k++) { const l = (k + 1) % 4; this.q(b + k, b + l, b + 4 + l, b + 4 + k); } return this;
  }
  // block: simple 5-face box with open normals, for what is seen from afar
  block(x, y, z, w, h, d, c) { c = rgb(c); const X = w / 2, Y = h / 2, Z = d / 2; for (const [n, q] of [[[1, 0, 0], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]]], [[-1, 0, 0], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]], [[0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]], [[0, 0, -1], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]], [[0, 1, 0], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]]]) this.q(...q.map(p => this.v(x + p[0] * X, y + p[1] * Y, z + p[2] * Z, n[0] + p[0] * .22, n[1] + p[1] * .1, n[2] + p[2] * .22, c))); return this; }
  // surface of revolution along y: profile [[radius, y, (color)], ...]
  lathe(x, y, z, profile, c, g = 10, o = {}) {
    c = rgb(c); const b = this.nv, n = profile.length, ex = o.ex || 1, ez = o.ez || 1;
    for (let i = 0; i < n; i++) { const [r, h, cc] = profile[i], a = profile[Math.max(0, i - 1)], d = profile[Math.min(n - 1, i + 1)]; let nr = d[1] - a[1], ny = a[0] - d[0]; const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l; const q = cc ? rgb(cc) : c, ao = o.ao ? o.ao(i / (n - 1)) : 1; for (let k = 0; k <= g; k++) { const t = k / g * TAU, s = Math.sin(t), e = Math.cos(t); this.v(x + r * s * ex, y + h, z + r * e * ez, nr * s / ex, ny, nr * e / ez, q, ao, k / g, i / (n - 1)); } }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < g; k++) { const a = b + i * (g + 1) + k; if (profile[i][0] > 1e-5) this.t(a, a + 1, a + g + 2); if (profile[i + 1][0] > 1e-5) this.t(a, a + g + 2, a + g + 1); }
    return this;
  }
  ball(x, y, z, r, c, g = 10, h = 6, o = {}) { const P = []; for (let i = 0; i <= h; i++) { const t = -PI / 2 + PI * i / h; P.push([Math.max(0, Math.cos(t) * r), Math.sin(t) * r * (o.ey || 1)]); } P[0][0] = P[h][0] = 0; return this.lathe(x, y, z, P, c, g, o); }
  // sausage between two points, the radius may vary
  roller(a, b, r0, r1, c, g = 8, o = {}) {
    const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length() || .001, q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.divideScalar(L)), m = new M4().makeRotationFromQuaternion(q); m.setPosition(A); const k = o.k ?? .72; this.enters(m);
    const P = o.straight ? [[0, 0], [r0, 0], [r1, L], [0, L]] : [[0, -r0], [r0 * k, -r0 * .68], [r0, 0], [r1, L], [r1 * k, L + r1 * .68], [0, L + r1]]; this.lathe(0, 0, 0, P, c, g, o); return this.exits();
  }
  // tube that follows points
  thread(pts, r, c, g = 5) {
    c = rgb(c); const P = pts.map(p => new V3(...p)), b = this.nv, n = P.length, T = new V3(), A = new V3(), B = new V3(), up = new V3(0, 1, 0);
    for (let i = 0; i < n; i++) { T.copy(P[Math.min(n - 1, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); if (Math.abs(T.y) > .95) up.set(1, 0, 0); else up.set(0, 1, 0); A.crossVectors(T, up).normalize(); B.crossVectors(A, T); const rr = Array.isArray(r) ? r[i] : r; for (let k = 0; k <= g; k++) { const t = k / g * TAU, s = Math.sin(t), e = Math.cos(t), nx = A.x * e + B.x * s, ny = A.y * e + B.y * s, nz = A.z * e + B.z * s; this.v(P[i].x + nx * rr, P[i].y + ny * rr, P[i].z + nz * rr, nx, ny, nz, c, 1, k / g, i); } }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < g; k++) { const a = b + i * (g + 1) + k; this.q(a + g + 1, a + g + 2, a + 1, a); }
    return this;
  }
  // loose sheet with four corners (glass, cloth, strip): two faces if two-sided
  slab(a, b, c2, d, c, o = {}) {
    c = rgb(c); const A = new V3(...a), n = new V3(...b).sub(A).cross(new V3(...d).sub(A)).normalize(), ao = o.ao || [1, 1, 1, 1], uv = o.uv || [[0, 0], [1, 0], [1, 1], [0, 1]]; const f = s => { const i = [a, b, c2, d].map((p, k) => this.v(p[0], p[1], p[2], n.x * s, n.y * s, n.z * s, c, ao[k], uv[k][0], uv[k][1])); s > 0 ? this.q(...i) : this.q(i[3], i[2], i[1], i[0]); }; f(1); if (o.twoSided) f(-1); return this;
  }
  // polygon on the xy plane with thickness in z and a soft edge
  plate(pts, z, esp, c, r = .04, o = {}) {
    c = rgb(c); const cl = o.side ? rgb(o.side) : c, n = pts.length, sh = pts.map(p => new THREE.Vector2(p[0], p[1])); if (THREE.ShapeUtils.area(sh) < 0) sh.reverse(); const T = THREE.ShapeUtils.triangulateShape(sh, []), nor = sh.map((p, i) => { const a = sh[(i + n - 1) % n], d = sh[(i + 1) % n], x = d.y - a.y, y = a.x - d.x, l = Math.hypot(x, y) || 1; return [x / l, y / l]; });
    const f = this.nv; sh.forEach((p, i) => this.v(p.x - nor[i][0] * r, p.y - nor[i][1] * r, z + esp / 2, 0, 0, 1, c)); const t = this.nv; sh.forEach((p, i) => this.v(p.x - nor[i][0] * r, p.y - nor[i][1] * r, z - esp / 2, 0, 0, -1, c)); for (const [a, b, d] of T) { this.t(f + a, f + b, f + d); this.t(t + d, t + b, t + a); }
    const e = esp / 2 - Math.min(r, esp * .45), l1 = this.nv; sh.forEach((p, i) => this.v(p.x, p.y, z + e, nor[i][0], nor[i][1], .25, cl)); const l2 = this.nv; sh.forEach((p, i) => this.v(p.x, p.y, z - e, nor[i][0], nor[i][1], -.25, cl));
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.q(f + i, l1 + i, l1 + j, f + j); this.q(l1 + i, l2 + i, l2 + j, l1 + j); this.q(l2 + i, t + i, t + j, l2 + j); } return this;
  }
  get emptyF() { return !this.i.length; }
  geo() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.n), 4, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(this.c.map(v => Math.max(0, Math.min(255, v)))), 4, true)); g.setAttribute('ext', new THREE.BufferAttribute(new Uint8Array(this.e), 4, false)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2)); g.setIndex(this.nv > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1)); g.computeBoundingSphere(); this.p = this.n = this.c = this.e = this.u = this.i = []; return g;
  }
}
export { rgb };
