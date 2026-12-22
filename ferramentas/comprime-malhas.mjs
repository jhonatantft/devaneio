// Comprime as malhas que o Blender exporta (float32 cru) para o formato .malha do Sal e Ferro.
// node ferramentas/comprime-malhas.mjs <pasta-com-os-bin> <pasta-de-saida>
// Formato: cabeçalho JSON + fluxos inteiros (delta em zigue-zague, um plano por byte), tudo dentro de um gzip que o navegador abre sozinho.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
import { abrirMalha } from '../sal-e-ferro/js/malha.js';

const [entrada, saida] = process.argv.slice(2);
if (!entrada || !saida) { console.error('uso: comprime-malhas.mjs <entrada> <saida>'); process.exit(1); }
const PASSO = { rocha: 4e-4, longe: 2e-3, miudo: 2e-4, chao: 2e-4, osso: 2e-4, navio: 4e-4, pano: 4e-4 }, PASSO_PADRAO = 4e-5; // metros
const zig = v => v < 0 ? -v * 2 - 1 : v * 2;

function planos(inteiros, comp) {                              // delta contra o vértice anterior, separado em planos de byte
  const n = inteiros.length / comp, z = new Uint32Array(inteiros.length); let maior = 0;
  for (let c = 0; c < comp; c++) { let a = 0; for (let i = 0; i < n; i++) { const v = inteiros[i * comp + c], d = zig(v - a); a = v; z[c * n + i] = d; if (d > maior) maior = d; } }
  const b = maior < 256 ? 1 : maior < 65536 ? 2 : maior < 16777216 ? 3 : 4, s = new Uint8Array(z.length * b);
  for (let k = 0; k < b; k++) for (let i = 0; i < z.length; i++) s[k * z.length + i] = z[i] >>> (8 * k) & 255;
  return [s, b];
}
function octa(n, bits) { const m = (1 << bits) - 1, s = new Int32Array(n.length / 3 * 2); for (let i = 0; i < n.length / 3; i++) { let x = n[i * 3], y = n[i * 3 + 1], z = n[i * 3 + 2]; const l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= l; y /= l; z /= l; if (z < 0) { const a = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1), b = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); x = a; y = b; } s[i * 2] = Math.round((x * .5 + .5) * m); s[i * 2 + 1] = Math.round((y * .5 + .5) * m); } return s; }

export function comprimir(cab, buf, passo) {
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length), idx = new Uint32Array(ab, cab.index[0], cab.index[1]), n0 = cab.n;
  const novo = new Int32Array(n0).fill(-1), ordem = []; for (const v of idx) if (novo[v] < 0) { novo[v] = ordem.length; ordem.push(v); }   // vértices na ordem em que os triângulos pedem
  const n = ordem.length, partes = [], attrs = {}; let topo = 0; const cod = []; for (const v of idx) { const w = novo[v]; let d = topo - w; if (w === topo) topo++; while (d > 127) { cod.push(d & 127 | 128); d >>>= 7; } cod.push(d); }
  for (const [k, [o, d]] of Object.entries(cab.attrs)) {
    const f = new Float32Array(ab, o, n0 * d), v = new Float32Array(n * d); for (let i = 0; i < n; i++) for (let c = 0; c < d; c++) v[i * d + c] = f[ordem[i] * d + c];
    let q, a = { d };
    if (k === 'normal') { q = octa(v, 11); a.oct = 11; a.comp = 2; }
    else if (k === 'skinWeight') { q = Int32Array.from(v, x => Math.round(x * 4095)); a.esc = 1 / 4095; a.min = [0, 0, 0, 0]; a.comp = 4; }
    else { const mn = Array(d).fill(1e9); for (let i = 0; i < v.length; i++) mn[i % d] = Math.min(mn[i % d], v[i]); const inteiro = v.every(x => Number.isInteger(x)); a.esc = inteiro ? 1 : k === 'position' ? passo : k === 'uv' ? 1 / 32768 : 1 / 16384; a.min = inteiro ? mn.map(() => 0) : mn; a.comp = d; q = Int32Array.from(v, (x, i) => Math.round((x - a.min[i % d]) / a.esc)); }
    const [s, b] = planos(q, a.comp); a.b = b; attrs[k] = a; partes.push(s);
  }
  partes.push(Uint8Array.from(cod)); const j = Buffer.from(JSON.stringify({ n, idx: idx.length, cod: cod.length, attrs })), t = Buffer.alloc(4); t.writeUInt32LE(j.length);
  return { dados: zlib.gzipSync(Buffer.concat([t, j, ...partes]), { level: 9 }), ordem };
}

fs.mkdirSync(saida, { recursive: true }); let de = 0, para = 0;
for (const f of fs.readdirSync(entrada).filter(f => f.endsWith('.bin'))) {
  const nome = f.slice(0, -4), arq = path.join(entrada, nome + '.json'), cab = fs.existsSync(arq) ? JSON.parse(fs.readFileSync(arq)) : {}, buf = fs.readFileSync(path.join(entrada, f)); let z, nota = '';
  if (cab.attrs) {
    const passo = PASSO[nome] ?? PASSO_PADRAO, r = comprimir(cab, buf, passo); z = r.dados; fs.writeFileSync(path.join(saida, nome + '.malha'), z);
    const cru = zlib.gunzipSync(z), m = abrirMalha(cru.buffer.slice(cru.byteOffset, cru.byteOffset + cru.length)), ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length), idx = new Uint32Array(ab, cab.index[0], cab.index[1]); const erro = {};
    for (let i = 0; i < idx.length; i++) if (r.ordem[m.index[i]] !== idx[i]) throw Error(nome + ': triângulo trocado');
    for (const [k, [o, d]] of Object.entries(cab.attrs)) { const a = new Float32Array(ab, o, cab.n * d), b = m.attrs[k]; let e = 0; for (let i = 0; i < r.ordem.length; i++) { if (k === 'normal') { const p = r.ordem[i] * 3, l = Math.hypot(a[p], a[p + 1], a[p + 2]) || 1; e = Math.max(e, Math.acos(Math.min(1, (a[p] * b[i * 3] + a[p + 1] * b[i * 3 + 1] + a[p + 2] * b[i * 3 + 2]) / l)) * 57.3); } else for (let c = 0; c < d; c++) e = Math.max(e, Math.abs(a[r.ordem[i] * d + c] - b[i * d + c])); } erro[k] = +e.toPrecision(2); }
    nota = JSON.stringify(erro);
  } else {                                                      // céu e altura: sem perda, só planos de byte + gzip
    const p = new Uint8Array(buf.length), n = buf.length / 4; for (let k = 0; k < 4; k++) { let a = 0; for (let i = 0; i < n; i++) { const v = buf[i * 4 + k]; p[k * n + i] = v - a & 255; a = v; } } z = zlib.gzipSync(p, { level: 9 }); fs.writeFileSync(path.join(saida, nome + '.planos'), z); nota = 'sem perda';
  }
  de += buf.length; para += z.length; console.log(nome.padEnd(13), (buf.length / 1e6).toFixed(2).padStart(6), '->', (z.length / 1e6).toFixed(2).padStart(6), 'MB', nota);
}
console.log('total', (de / 1e6).toFixed(1), '->', (para / 1e6).toFixed(1), 'MB');
