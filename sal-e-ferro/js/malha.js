// Sal e Ferro — abre as malhas comprimidas (.malha) e os fluxos sem perda (.planos). O par que grava está em ferramentas/comprime-malhas.mjs.
/** Devolve { n, index, attrs } com os mesmos Float32Array que o jogo usava antes da compressão. */
export function abrirMalha(buf) {
  const t = new DataView(buf).getUint32(0, true), cab = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, t))), B = new Uint8Array(buf), attrs = {}; let p = 4 + t; const n = cab.n;
  for (const [k, a] of Object.entries(cab.attrs)) {
    const m = n * a.comp, q = new Int32Array(m); for (let c = 0; c < a.comp; c++) { let v = 0; for (let i = 0; i < n; i++) { const j = p + c * n + i; let z = 0; for (let b = 0; b < a.b; b++) z |= B[j + b * m] << (8 * b); z >>>= 0; v += z & 1 ? -((z + 1) / 2) : z / 2; q[i * a.comp + c] = v; } } p += m * a.b;
    const f = attrs[k] = new Float32Array(n * a.d);
    if (a.oct) { const M = (1 << a.oct) - 1; for (let i = 0; i < n; i++) { let x = q[i * 2] / M * 2 - 1, y = q[i * 2 + 1] / M * 2 - 1; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const u = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); y = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); x = u; } const l = 1 / Math.hypot(x, y, z); f[i * 3] = x * l; f[i * 3 + 1] = y * l; f[i * 3 + 2] = z * l; } }
    else for (let i = 0; i < f.length; i++) f[i] = q[i] * a.esc + a.min[i % a.d];
  }
  const index = new Uint32Array(cab.idx); let topo = 0; for (let i = 0; i < cab.idx; i++) { let d = 0, s = 0, b; do { b = B[p++]; d |= (b & 127) << s; s += 7; } while (b & 128); index[i] = topo - d; if (!d) topo++; }
  return { n, index, attrs };
}
/** Junta de volta os planos de byte de um arquivo sem perda. */
export function juntarPlanos(buf) { const p = new Uint8Array(buf), n = p.length / 4, s = new Uint8Array(p.length); for (let k = 0; k < 4; k++) { let a = 0; for (let i = 0; i < n; i++) s[i * 4 + k] = a = a + p[k * n + i] & 255; } return s.buffer; }
/** Baixa e descomprime um .gz servido como arquivo comum. */
export const baixar = async url => { const r = await fetch(url); if (!r.ok) throw Error(`${url}: ${r.status}`); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); };
