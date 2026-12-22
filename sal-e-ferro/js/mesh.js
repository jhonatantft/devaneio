// Sal e Ferro: opens the compressed meshes (.mesh) and the lossless streams (.planes). The writer lives in tools/compress-meshes.mjs.
/** Returns { n, index, attrs } with the same Float32Array the game used before compression. */
export function openMesh(buf) {
  const t = new DataView(buf).getUint32(0, true), cab = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, t))), B = new Uint8Array(buf), attrs = {}; let p = 4 + t; const n = cab.n;
  for (const [k, a] of Object.entries(cab.attrs)) {
    const m = n * a.comp, q = new Int32Array(m); for (let c = 0; c < a.comp; c++) { let v = 0; for (let i = 0; i < n; i++) { const j = p + c * n + i; let z = 0; for (let b = 0; b < a.b; b++) z |= B[j + b * m] << (8 * b); z >>>= 0; v += z & 1 ? -((z + 1) / 2) : z / 2; q[i * a.comp + c] = v; } } p += m * a.b;
    const f = attrs[k] = new Float32Array(n * a.d);
    if (a.oct) { const M = (1 << a.oct) - 1; for (let i = 0; i < n; i++) { let x = q[i * 2] / M * 2 - 1, y = q[i * 2 + 1] / M * 2 - 1; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const u = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); y = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); x = u; } const l = 1 / Math.hypot(x, y, z); f[i * 3] = x * l; f[i * 3 + 1] = y * l; f[i * 3 + 2] = z * l; } }
    else for (let i = 0; i < f.length; i++) f[i] = q[i] * a.esc + a.min[i % a.d];
  }
  const index = new Uint32Array(cab.idx); let top = 0; for (let i = 0; i < cab.idx; i++) { let d = 0, s = 0, b; do { b = B[p++]; d |= (b & 127) << s; s += 7; } while (b & 128); index[i] = top - d; if (!d) top++; }
  return { n, index, attrs };
}
/** Joins the byte planes of a lossless file back together. */
export function joinPlanes(buf) { const p = new Uint8Array(buf), n = p.length / 4, s = new Uint8Array(p.length); for (let k = 0; k < 4; k++) { let a = 0; for (let i = 0; i < n; i++) s[i * 4 + k] = a = a + p[k * n + i] & 255; } return s.buffer; }
/** Downloads and decompresses a .gz served as a plain file. */
export const download = async url => { const r = await fetch(url); if (!r.ok) throw Error(`${url}: ${r.status}`); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); };
