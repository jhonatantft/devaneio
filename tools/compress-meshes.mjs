// Compresses the meshes exported by Blender (raw float32) into the .mesh format used by Sal e Ferro.
// node tools/compress-meshes.mjs <folder-with-the-bins> <output-folder>
// Format: JSON header + integer streams (zigzag delta, one plane per byte), all inside a gzip the browser opens by itself.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
import { openMesh } from '../sal-e-ferro/js/mesh.js';

const [input, outlet] = process.argv.slice(2);
if (!input || !outlet) { console.error('usage: compress-meshes.mjs <input> <outlet>'); process.exit(1); }
const STEP = { rock: 4e-4, far: 2e-3, small: 2e-4, ground: 2e-4, bone: 2e-4, ship: 4e-4, cloth: 4e-4 }, DEFAULT_ADVANCE = 4e-5; // meters
const zig = v => v < 0 ? -v * 2 - 1 : v * 2;

function planes(integers, comp) {                              // delta against the previous vertex, split into byte planes
  const n = integers.length / comp, z = new Uint32Array(integers.length); let larger = 0;
  for (let c = 0; c < comp; c++) { let a = 0; for (let i = 0; i < n; i++) { const v = integers[i * comp + c], d = zig(v - a); a = v; z[c * n + i] = d; if (d > larger) larger = d; } }
  const b = larger < 256 ? 1 : larger < 65536 ? 2 : larger < 16777216 ? 3 : 4, s = new Uint8Array(z.length * b);
  for (let k = 0; k < b; k++) for (let i = 0; i < z.length; i++) s[k * z.length + i] = z[i] >>> (8 * k) & 255;
  return [s, b];
}
function octa(n, bits) { const m = (1 << bits) - 1, s = new Int32Array(n.length / 3 * 2); for (let i = 0; i < n.length / 3; i++) { let x = n[i * 3], y = n[i * 3 + 1], z = n[i * 3 + 2]; const l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= l; y /= l; z /= l; if (z < 0) { const a = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1), b = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); x = a; y = b; } s[i * 2] = Math.round((x * .5 + .5) * m); s[i * 2 + 1] = Math.round((y * .5 + .5) * m); } return s; }

export function pack(cab, buf, step) {
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length), idx = new Uint32Array(ab, cab.index[0], cab.index[1]), n0 = cab.n;
  const isNew = new Int32Array(n0).fill(-1), order = []; for (const v of idx) if (isNew[v] < 0) { isNew[v] = order.length; order.push(v); }   // vertices in the order the triangles ask for them
  const n = order.length, parts_ = [], attrs = {}; let top = 0; const cod = []; for (const v of idx) { const w = isNew[v]; let d = top - w; if (w === top) top++; while (d > 127) { cod.push(d & 127 | 128); d >>>= 7; } cod.push(d); }
  for (const [k, [o, d]] of Object.entries(cab.attrs)) {
    const f = new Float32Array(ab, o, n0 * d), v = new Float32Array(n * d); for (let i = 0; i < n; i++) for (let c = 0; c < d; c++) v[i * d + c] = f[order[i] * d + c];
    let q, a = { d };
    if (k === 'normal') { q = octa(v, 11); a.oct = 11; a.comp = 2; }
    else if (k === 'skinWeight') { q = Int32Array.from(v, x => Math.round(x * 4095)); a.esc = 1 / 4095; a.min = [0, 0, 0, 0]; a.comp = 4; }
    else { const mn = Array(d).fill(1e9); for (let i = 0; i < v.length; i++) mn[i % d] = Math.min(mn[i % d], v[i]); const whole = v.every(x => Number.isInteger(x)); a.esc = whole ? 1 : k === 'position' ? step : k === 'uv' ? 1 / 32768 : 1 / 16384; a.min = whole ? mn.map(() => 0) : mn; a.comp = d; q = Int32Array.from(v, (x, i) => Math.round((x - a.min[i % d]) / a.esc)); }
    const [s, b] = planes(q, a.comp); a.b = b; attrs[k] = a; parts_.push(s);
  }
  parts_.push(Uint8Array.from(cod)); const j = Buffer.from(JSON.stringify({ n, idx: idx.length, cod: cod.length, attrs })), t = Buffer.alloc(4); t.writeUInt32LE(j.length);
  return { data: zlib.gzipSync(Buffer.concat([t, j, ...parts_]), { level: 9 }), order };
}

fs.mkdirSync(outlet, { recursive: true }); let de = 0, halt = 0;
for (const f of fs.readdirSync(input).filter(f => f.endsWith('.bin'))) {
  const name = f.slice(0, -4), arq = path.join(input, name + '.json'), cab = fs.existsSync(arq) ? JSON.parse(fs.readFileSync(arq)) : {}, buf = fs.readFileSync(path.join(input, f)); let z, note = '';
  if (cab.attrs) {
    const step = STEP[name] ?? DEFAULT_ADVANCE, r = pack(cab, buf, step); z = r.data; fs.writeFileSync(path.join(outlet, name + '.mesh'), z);
    const raw = zlib.gunzipSync(z), m = openMesh(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length), idx = new Uint32Array(ab, cab.index[0], cab.index[1]); const error = {};
    for (let i = 0; i < idx.length; i++) if (r.order[m.index[i]] !== idx[i]) throw Error(name + ': swapped triangle');
    for (const [k, [o, d]] of Object.entries(cab.attrs)) { const a = new Float32Array(ab, o, cab.n * d), b = m.attrs[k]; let e = 0; for (let i = 0; i < r.order.length; i++) { if (k === 'normal') { const p = r.order[i] * 3, l = Math.hypot(a[p], a[p + 1], a[p + 2]) || 1; e = Math.max(e, Math.acos(Math.min(1, (a[p] * b[i * 3] + a[p + 1] * b[i * 3 + 1] + a[p + 2] * b[i * 3 + 2]) / l)) * 57.3); } else for (let c = 0; c < d; c++) e = Math.max(e, Math.abs(a[r.order[i] * d + c] - b[i * d + c])); } error[k] = +e.toPrecision(2); }
    note = JSON.stringify(error);
  } else {                                                      // sky and height: lossless, only byte planes + gzip
    const p = new Uint8Array(buf.length), n = buf.length / 4; for (let k = 0; k < 4; k++) { let a = 0; for (let i = 0; i < n; i++) { const v = buf[i * 4 + k]; p[k * n + i] = v - a & 255; a = v; } } z = zlib.gzipSync(p, { level: 9 }); fs.writeFileSync(path.join(outlet, name + '.planes'), z); note = 'lossless';
  }
  de += buf.length; halt += z.length; console.log(name.padEnd(13), (buf.length / 1e6).toFixed(2).padStart(6), '->', (z.length / 1e6).toFixed(2).padStart(6), 'MB', note);
}
console.log('total', (de / 1e6).toFixed(1), '->', (halt / 1e6).toFixed(1), 'MB');
