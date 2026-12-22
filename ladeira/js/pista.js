// Ladeira — o traçado. A pista é um conjunto de fitas (a rua e três atalhos).
// Um ponto está "dentro" se cabe em qualquer fita: as bocas dos atalhos se abrem sozinhas.
import { lim, mix, suave, faixa, rampa, angulo, PI } from './base.js';

// trecho: [comprimento, curva em graus (+ direita), queda, meia largura, piso]
const PEDRA = 1, CIMENTO = 10, AREIA = 3, TABUA = 5, DEGRAU = 11, TELHA = 2;
export const PISO = { PEDRA, CIMENTO, AREIA, TABUA, DEGRAU, TELHA };
const RUA = [
  ['mirante', 75, 0, .055, 5.8, PEDRA],
  ['igreja', 40, -35, .10, 5.0, PEDRA], ['igreja', 40, 0, .11, 4.8, PEDRA], ['igreja', 55, 75, .095, 5.4, PEDRA], ['igreja', 30, 0, .09, 4.9, PEDRA], ['igreja', 45, -60, .09, 5.2, PEDRA], ['igreja', 30, 0, .10, 4.9, PEDRA],
  ['escadaria', 35, 60, .09, 5.3, PEDRA], ['escadaria', 22, 0, .08, 5.0, PEDRA], ['escadaria', 62, -120, .085, 5.8, PEDRA], ['escadaria', 22, 0, .08, 5.0, PEDRA], ['escadaria', 35, 60, .09, 5.3, PEDRA],
  ['bonde', 40, 0, .095, 5.0, CIMENTO], ['bonde', 50, 90, .085, 5.6, CIMENTO], ['bonde', 60, 0, .08, 5.2, CIMENTO], ['bonde', 80, -160, .085, 6.2, CIMENTO],
  ['feira', 100, 0, .075, 5.6, CIMENTO], ['feira', 45, 75, .085, 5.6, CIMENTO],
  ['viaduto', 70, 0, .125, 5.2, CIMENTO], ['viaduto', 40, 30, .09, 5.3, CIMENTO],
  ['telhados', 35, -60, .09, 5.3, CIMENTO], ['telhados', 25, 0, .085, 5.0, CIMENTO], ['telhados', 62, 120, .09, 5.8, CIMENTO], ['telhados', 25, 0, .085, 5.0, CIMENTO], ['telhados', 35, -60, .09, 5.3, CIMENTO],
  ['bananal', 50, -75, .09, 5.4, PEDRA], ['bananal', 25, 0, .09, 5.0, PEDRA], ['bananal', 80, 140, .085, 6.2, PEDRA], ['bananal', 30, 0, .085, 5.2, PEDRA], ['bananal', 60, -95, .085, 5.8, PEDRA],
  ['festa', 30, 55, .085, 5.2, PEDRA], ['festa', 20, 0, .08, 5.0, PEDRA], ['festa', 56, -110, .085, 5.8, PEDRA], ['festa', 20, 0, .08, 5.0, PEDRA], ['festa', 30, 55, .085, 5.2, PEDRA],
  ['festa', 100, 15, .075, 5.3, PEDRA],
  ['orla', 60, 0, .06, 6.0, CIMENTO], ['praia', 60, 0, .075, 8.5, AREIA], ['praia', 60, 0, .055, 9.5, AREIA], ['praia', 70, 0, .012, 10, AREIA],
];

// suaviza uma lista por média móvel (duas passadas = curva macia de entrada e saída)
function alisa(v, r) {
  for (let k = 0; k < 2; k++) {
    const s = new Float64Array(v.length + 1); for (let i = 0; i < v.length; i++) s[i + 1] = s[i] + v[i];
    v = v.map((_, i) => { const a = Math.max(0, i - r), b = Math.min(v.length, i + r + 1); return (s[b] - s[a]) / (b - a); });
  }
  return v;
}

export function criarPista() {
  // ---------- a rua, amostrada a cada metro ----------
  const curva = [], queda = [], larg = [], piso = [], nome = [];
  for (const [n, L, g, q, w, p] of RUA) for (let i = 0; i < L; i++) { curva.push(g * PI / 180 / L); queda.push(n === 'praia' || n === 'orla' ? q : q * 1.38); larg.push(w); piso.push(p); nome.push(n); }
  const N = curva.length, k = alisa(curva, 6), q = alisa(queda, 10), w = alisa(larg, 7);
  const rua = fita('rua', N); let x = 0, z = 0, y = 0, th = 0;
  for (let i = 0; i < N; i++) {
    rua.x[i] = x; rua.z[i] = z; rua.y[i] = y; rua.th[i] = th; rua.w[i] = w[i]; rua.k[i] = k[i]; rua.piso[i] = piso[i];
    rua.inc[i] = lim(-k[i] * 2.6, -.10, .10);                              // sobrelevação: curva segura o carrinho
    th += k[i] / 2; x += Math.sin(th); z -= Math.cos(th); th += k[i] / 2; y -= q[i];
  }
  const y0 = -rua.y[N - 1] + 1.0; for (let i = 0; i < N; i++) rua.y[i] += y0;
  rua.nome = nome;
  const LARGADA = 22, CHEGADA = N - 72;

  // ---------- rampas: [s, comprimento, altura, d0, d1] ----------
  const RAMPAS = [];
  const rampaEm = (s, L, h, d0, d1, tipo) => RAMPAS.push({ s, L, h, d0, d1, tipo });
  const ini = n => nome.indexOf(n), fim = n => nome.lastIndexOf(n);
  rampaEm(ini('viaduto') + 30, 7, 1.45, -3.6, 3.6, 'tabua');
  rampaEm(ini('igreja') + 62, 5, .85, -4.2, -.6, 'tabua');
  rampaEm(ini('feira') + 58, 5, .95, .4, 4.4, 'tabua');
  rampaEm(ini('bananal') + 60, 5, 1.0, -3.4, 1.4, 'tabua');
  rampaEm(ini('festa') + 208, 6, 1.1, -2.6, 2.6, 'tabua');
  rampaEm(fim('orla') - 7, 7, 1.7, -5.2, 5.2, 'mureta');
  const rampaAlt = (s, d, borda = .35) => {
    let h = 0;
    for (const r of RAMPAS) { const t = (s - r.s) / r.L; if (t > 0 && t < 1 && d > r.d0 - borda && d < r.d1 + borda) { const lado = Math.min(1, (d - r.d0 + borda) / borda, (r.d1 + borda - d) / borda); h = Math.max(h, r.h * (t * t * .35 + t * .65) * lado); } }
    return h;
  };

  // ---------- altura de uma fita em (s, d) ----------
  function fita(id, N) {
    return { id, N, x: new Float32Array(N), y: new Float32Array(N), z: new Float32Array(N), th: new Float32Array(N), w: new Float32Array(N), k: new Float32Array(N), inc: new Float32Array(N), piso: new Uint8Array(N) };
  }
  const em = (f, s, d, o = {}) => {
    s = lim(s, 0, f.N - 1.001); const i = s | 0, t = s - i, th = f.th[i] + angulo(f.th[i + 1] - f.th[i]) * t, c = Math.cos(th), n = Math.sin(th);
    o.x = mix(f.x[i], f.x[i + 1], t) + c * d; o.z = mix(f.z[i], f.z[i + 1], t) + n * d; o.th = th; o.w = mix(f.w[i], f.w[i + 1], t);
    o.y = mix(f.y[i], f.y[i + 1], t) - mix(f.inc[i], f.inc[i + 1], t) * d; o.k = f.k[i]; o.piso = f.piso[i]; o.s = s; o.d = d;
    return o;
  };
  const altura = (f, s, d) => { s = lim(s, 0, f.N - 1.001); const i = s | 0, t = s - i; let y = mix(f.y[i], f.y[i + 1], t) - mix(f.inc[i], f.inc[i + 1], t) * d; if (f === rua) y += rampaAlt(s, d); else if (f.vao) for (const v of f.vao) if (s > v[0] && s < v[1]) { const u = (s - v[0]) / (v[1] - v[0]); y -= v[2] * Math.sin(u * PI); } return y; };
  // projeta (x, z) perto de um palpite; sem palpite procura na fita toda
  const proj = { s: 0, d: 0, dist: 0 };
  const projeta = (f, x, z, palpite, alcance = 14, o = proj) => {
    let a = 0, b = f.N - 1, passo = 1; if (palpite !== undefined) { a = Math.max(0, Math.floor(palpite - alcance)); b = Math.min(f.N - 1, Math.ceil(palpite + alcance)); } else passo = 4;
    let m = 1e9, im = a; for (let i = a; i <= b; i += passo) { const dx = x - f.x[i], dz = z - f.z[i], q = dx * dx + dz * dz; if (q < m) { m = q; im = i; } }
    if (passo > 1) for (let i = Math.max(0, im - 4); i <= Math.min(f.N - 1, im + 4); i++) { const dx = x - f.x[i], dz = z - f.z[i], q = dx * dx + dz * dz; if (q < m) { m = q; im = i; } }
    const dx = x - f.x[im], dz = z - f.z[im], sn = Math.sin(f.th[im]), cs = Math.cos(f.th[im]); let ds = dx * sn - dz * cs; const d = dx * cs + dz * sn;
    ds /= Math.max(.4, 1 - f.k[im] * d); o.fora = (im === 0 && ds < 0) || (im === f.N - 1 && ds > 0) ? Math.abs(ds) : 0; o.s = lim(im + ds, 0, f.N - 1.001); o.d = d; o.dist = Math.sqrt(m); return o;
  };

  // ---------- atalhos: saem da rua, cortam reto a barriga da curva e voltam ----------
  const fitas = [rua], atalhos = [];
  function atalho(id, sa, da, sb, db, meia, piso, op = {}) {
    const A = em(rua, sa, da, {}), B = em(rua, sb, db, {}), D = Math.hypot(B.x - A.x, B.z - A.z), t0 = D * (op.t0 ?? .36), t1 = D * (op.t1 ?? .36), P = [];
    const n0 = 400; for (let i = 0; i <= n0; i++) { const t = i / n0, h1 = 2 * t ** 3 - 3 * t * t + 1, h2 = t ** 3 - 2 * t * t + t, h3 = 1 - h1, h4 = t ** 3 - t * t; P.push([h1 * A.x + h2 * Math.sin(A.th) * t0 * 3 + h3 * B.x + h4 * Math.sin(B.th) * t1 * 3, h1 * A.z - h2 * Math.cos(A.th) * t0 * 3 + h3 * B.z - h4 * Math.cos(B.th) * t1 * 3]); }
    const L = [0]; for (let i = 1; i <= n0; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const T = Math.floor(L[n0]), N = T + 1, f = fita(id, N); let j = 0;
    for (let i = 0; i < N; i++) { const s = i / T * L[n0]; while (j < n0 - 1 && L[j + 1] < s) j++; const t = (s - L[j]) / (L[j + 1] - L[j]); f.x[i] = mix(P[j][0], P[j + 1][0], t); f.z[i] = mix(P[j][1], P[j + 1][1], t); }
    for (let i = 0; i < N; i++) { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1); f.th[i] = Math.atan2(f.x[b] - f.x[a], -(f.z[b] - f.z[a])); }
    for (let i = 0; i < N; i++) { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1); f.k[i] = angulo(f.th[b] - f.th[a]) / Math.max(1, b - a); f.w[i] = meia; f.piso[i] = piso; }
    // enquanto está sobre a rua, segue a altura dela; depois desce entre as duas pontas
    const naRua = i => { const p = projeta(rua, f.x[i], f.z[i], undefined, 0, {}); return Math.abs(p.d) < em(rua, p.s, 0).w - .4 ? p : null; };
    let a = 0, b = N - 1; while (a < N && naRua(a)) a++; while (b > 0 && naRua(b)) b--;
    const alt = i => { const p = projeta(rua, f.x[i], f.z[i], undefined, 0, {}); return em(rua, p.s, p.d).y; }, ya = alt(Math.max(0, a - 1)), yb = alt(Math.min(N - 1, b + 1));
    for (let i = 0; i < N; i++) { if (i < a || i > b) { f.y[i] = alt(i); f.sobre = f.sobre || []; } else { const t = (i - a) / Math.max(1, b - a); f.y[i] = mix(ya, yb, op.perfil ? op.perfil(t) : t); } }
    f.a = a; f.b = b; f.sa = projeta(rua, f.x[0], f.z[0], undefined, 0, {}).s; f.sb = projeta(rua, f.x[N - 1], f.z[N - 1], undefined, 0, {}).s; f.vao = op.vao?.(a, b); f.atalho = true; f.dentro = [a, b];
    fitas.push(f); atalhos.push(f); return f;
  }
  const eEsc = ini('escadaria'), eTel = ini('telhados'), eFes = ini('festa');
  atalho('escadaria', eEsc - 4, -2.6, eEsc + 180, -2.6, 2.3, DEGRAU, { t0: .3, t1: .3 });
  // telhados: uma tábua sobe para as lajes, dois vãos entre as casas, e desce de volta
  atalho('telhados', eTel - 6, 2.6, eTel + 188, 2.6, 2.5, CIMENTO, { t0: .3, t1: .3, perfil: t => t < .10 ? -.20 * suave(t / .10) : t < .86 ? mix(-.20, .60, (t - .10) / .76) : mix(.60, 1, suave((t - .86) / .14)), vao: (a, b) => [[mix(a, b, .34), mix(a, b, .34) + 5.5, 2.6], [mix(a, b, .63), mix(a, b, .63) + 5.5, 2.6]] });
  atalho('beco', eFes - 4, -2.4, eFes + 160, -2.4, 2.1, CIMENTO, { t0: .3, t1: .3 });

  // ---------- consulta do chão ----------
  // cada carrinho guarda o próprio palpite por fita (m), assim a busca é curta
  const p2 = { s: 0, d: 0, dist: 0 };
  function consulta(x, y, z, m, o, folga = .45) {
    const antes = o.f; o.y = -1e9; o.f = null; o.dentro = false; let melhorPen = 1e9, melhorF = null, mS = 0, mD = 0;
    for (let i = 0; i < fitas.length; i++) {
      const f = fitas[i], g = m[i]; if (i && (m[0] < f.sa - 30 || m[0] > f.sb + 30)) { m[i] = undefined; continue; }
      projeta(f, x, z, g, 14, p2); if (g !== undefined && p2.dist > 30) projeta(f, x, z, undefined, 0, p2); m[i] = p2.s;
      const w = mix(f.w[p2.s | 0], f.w[Math.min(f.N - 1, (p2.s | 0) + 1)], p2.s % 1), h = altura(f, p2.s, p2.d);
      if (h > y + 1.1 && i) continue;                                      // laje alta demais para quem está embaixo
      const pen = Math.max(Math.abs(p2.d) - (w - folga), p2.fora * 1.5);
      if (pen <= 0) { if (h > o.y) { o.y = h; o.f = f; o.s = p2.s; o.d = p2.d; o.w = w; } o.dentro = true; }
      if (pen < melhorPen && (!i || h > y - (f === antes ? 14 : 3))) { melhorPen = pen; melhorF = f; mS = p2.s; mD = p2.d; }
    }
    o.pen = Math.max(0, melhorPen); if (!o.dentro) { o.f = melhorF || rua; o.s = mS; o.d = mD; o.w = em(o.f, mS, 0, tmp).w; o.y = altura(o.f, mS, lim(mD, -o.w, o.w)); }
    o.sRua = m[0]; const f = o.f, i = Math.min(f.N - 2, o.s | 0), e = .5; o.th = f.th[i]; o.k = f.k[i]; o.piso = f.piso[i];
    const h1 = altura(f, o.s + e, o.d), h0 = altura(f, o.s - e, o.d); o.ds = (h1 - h0) / (2 * e); o.dd = (altura(f, o.s, o.d + .3) - altura(f, o.s, o.d - .3)) / .6;
    o.naRampa = f === rua && rampaAlt(o.s, o.d) > .02; if (o.naRampa) o.piso = TABUA; return o;
  }
  const tmp = {};

  // progresso contínuo na rua (vale também dentro de atalho)
  const progresso = (f, s) => f === rua ? s : mix(f.sa, f.sb, s / (f.N - 1));

  // ---------- terreno: desce junto com a rua ----------
  const CEL = 12, mapa = new Map(), chave = (i, j) => i * 4096 + j;
  for (const f of fitas) for (let i = 0; i < f.N; i += 3) { const c = chave(Math.floor(f.x[i] / CEL) + 2000, Math.floor(f.z[i] / CEL) + 2000); let l = mapa.get(c); if (!l) mapa.set(c, l = []); l.push(f, i); }
  // a pista mais próxima de um ponto (até ~r m)
  const perto = (x, z, r = 40, so) => { const n = Math.ceil(r / CEL), ci = Math.floor(x / CEL) + 2000, cj = Math.floor(z / CEL) + 2000; let m = r * r, F = null, I = 0; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const l = mapa.get(chave(ci + i, cj + j)); if (l) for (let k = 0; k < l.length; k += 2) { const f = l[k], q = l[k + 1]; if (so && !so(f, q)) continue; const dx = x - f.x[q], dz = z - f.z[q], d = dx * dx + dz * dz; if (d < m) { m = d; F = f; I = q; } } } return F ? { f: F, i: I, dist: Math.sqrt(m) } : null; };
  // encosta: em cada (x, z), média das alturas da rua pesada pela distância
  const zFim = rua.z[N - 1], zMar = rua.z[CHEGADA] - 62;
  const amostras = []; for (let i = 0; i < N; i += 10) amostras.push(rua.x[i], rua.y[i], rua.z[i]);
  const encosta = (x, z) => { let s = 0, p = 0; for (let i = 0; i < amostras.length; i += 3) { const dx = x - amostras[i], dz = z - amostras[i + 2], q = dx * dx + dz * dz + 30, k = 1 / (q * q); s += k; p += k * amostras[i + 1]; } return p / s; };

  return { rua, fitas, atalhos, N, LARGADA, CHEGADA, RAMPAS, nome, ini, fim, em, altura, projeta, consulta, progresso, perto, encosta, rampaAlt, zMar, trecho: s => nome[lim(s | 0, 0, N - 1)] };
}
