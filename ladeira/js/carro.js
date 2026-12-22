// Ladeira — como o carrinho anda: a gravidade puxa, o corpo vira, o rolimã derrapa.
import * as THREE from '../../comum/three.module.js';
import { lim, mix, puxa, angulo, rampa, PI } from './base.js';

export const NIVEL = [.75, 1.65, 2.7];                                  // carga (s) de cada nível da derrapada
const TURBO = [0, .55, 1.0, 1.55], PASSO = 1 / 120, GRAV = 17, PUXAO = 38, ARRASTO = .0152, ROLAGEM = .4, RAIO = .66;

export function criarCorredor(P, quem, boneco, op = {}) {
  const K = {
    quem, boneco, peso: op.peso || 1, a0: new THREE.Vector3(), y0: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), yaw: 0, yawV: 0, deriva: 0, carga: 0, turbo: 0, forca: 0, ar: false, tAr: 0, sopro: 0, vacuo: 0, vac: 0, bate: 0, vira: 0, incl: 0, passo_: 0,
    mem: P.fitas.map(() => undefined), Q: {}, prog: 0, vel: 0, motor: 1, ctrl: { x: 0, deriva: false, turbo: false, freia: false, acel: true }, eventos: [], fim: 0, preso: 0, solo: 0, roll: 0, pitch: 0, desv: 0, visY: 0, tremor: 0,
  };
  K.poe = (s, d, v = 0) => { const o = P.em(P.rua, s, d, {}); K.p.set(o.x, P.altura(P.rua, s, d), o.z); K.yaw = o.th; K.v.set(Math.sin(o.th) * v, 0, -Math.cos(o.th) * v); K.mem = P.fitas.map((f, i) => i ? undefined : s); P.consulta(K.p.x, K.p.y + .3, K.p.z, K.mem, K.Q); Object.assign(K, { yawV: 0, deriva: 0, carga: 0, turbo: 0, forca: 0, ar: false, tAr: 0, vac: 0, vacuo: 0, bate: 0, vira: 0, giro: 0, preso: 0, solo: 0, prog: s, vel: v, desv: 0 }); K.p.y = K.Q.y; K.a0.copy(K.p); K.y0 = K.yaw; };
  const ev = (n, x) => K.eventos.push([n, x]);
  K.acelera = (t, f = 11) => { K.turbo = Math.max(K.turbo, t); K.forca = Math.max(K.turbo > 0 ? K.forca : 0, f); };
  K.recoloca = () => { const s = lim(K.prog, 2, P.N - 4), f = K.Q.f && K.Q.f !== P.rua && K.Q.f.id !== 'telhados' ? P.rua : P.rua; K.poe(s, 0, 9); K.p.y += 1.3; K.a0.copy(K.p); K.ar = true; K.solo = K.p.y; ev('recoloca'); };
  K.passo = dt => {
    K.a0.copy(K.p); K.y0 = K.yaw; const c = K.ctrl, Q = K.Q, v = K.v; let vh = Math.hypot(v.x, v.z), dir = vh > .3 ? Math.atan2(v.x, -v.z) : K.yaw;
    K.bate = Math.max(0, K.bate - dt * 2.4); K.vacuo = Math.max(0, K.vacuo - dt * .8); K.mola = Math.max(0, (K.mola || 0) - dt);
    if (!K.ar) {
      const rel = K.yaw - Q.th, subida = Q.ds * Math.cos(rel) + Q.dd * Math.sin(rel), areia = Q.piso === 3, degrau = Q.piso === 11 && Q.f.id === 'escadaria';
      let a = subida > 0 ? -13 * subida : -PUXAO * subida; const arr = ARRASTO * K.motor * (1 - .22 * Math.min(1, K.vacuo)) * (degrau ? 1.30 : areia ? 1.10 : 1); a -= arr * vh * vh + ROLAGEM;
      if (c.acel && vh < 13) a += 4.2 * (1 - vh / 13); if (c.freia) a -= vh > .5 ? 13 : 0; if (K.turbo > 0) { a += K.forca * lim((33 - vh) / 6, 0, 1); }
      if (subida > .02 && vh < 7.5 && c.acel) a = Math.max(a, 3); vh = Math.max(0, vh + a * dt);
      // derrapada: segura para começar, solta para ganhar impulso
      if (c.deriva && !K.deriva && Math.abs(c.x) > .22 && vh > 8 && !K.freou) { K.deriva = Math.sign(c.x); K.carga = 0; ev('deriva'); K.pulo = .16; }
      if (K.deriva && (!c.deriva || vh < 6.5)) { let n = 0; while (n < 3 && K.carga > NIVEL[n]) n++; if (n && vh > 6.5) { K.acelera(TURBO[n], 9 + n * 1.6); ev('solta', n); } else ev('larga'); K.deriva = 0; K.carga = 0; }
      const fv = Math.min(1, vh / 5) * (1 - .30 * rampa(vh, 14, 32)); let alvo;
      if (K.deriva) { const d = K.deriva, u = c.x * d; alvo = d * (.64 + .56 * u) * fv; const n0 = NIVEL.filter(n => K.carga > n).length; K.carga += dt * (.80 + .45 * Math.max(0, u)); const n1 = NIVEL.filter(n => K.carga > n).length; if (n1 > n0) ev('nivel', n1); } else alvo = c.x * 1.16 * fv;
      K.yawV = puxa(K.yawV, alvo, K.deriva ? 7 : 10, dt); K.yaw = angulo(K.yaw + K.yawV * dt);
      // a velocidade persegue o bico; o que sobra de lado é escorregão
      let beta = angulo(K.yaw - dir); const aderencia = K.deriva ? 4.6 : areia ? 4.4 : 8.5; const perda = Math.abs(Math.sin(beta)) * (K.deriva ? .35 : .9); beta *= Math.exp(-aderencia * dt); dir = K.yaw - beta; vh *= 1 - perda * dt; K.desliza = beta;
      v.x = Math.sin(dir) * vh; v.z = -Math.cos(dir) * vh;
    } else { K.tAr += dt; K.yawV = puxa(K.yawV, c.x * 1.5, 5, dt); K.yaw = angulo(K.yaw + K.yawV * dt); const lx = Math.cos(dir), lz = Math.sin(dir); v.x += lx * c.x * 5 * dt; v.z += lz * c.x * 5 * dt; v.y -= GRAV * dt; if (K.deriva && !c.deriva) { K.deriva = 0; K.carga = 0; } }
    if (K.turbo > 0) { K.turbo -= dt; if (K.turbo <= 0) K.forca = 0; }
    if (c.turbo && K.sopro >= .999) { K.sopro = 0; K.acelera(1.9, 13); ev('sopro'); } c.turbo = false;

    const y0 = K.p.y; K.p.x += v.x * dt; K.p.z += v.z * dt; P.consulta(K.p.x, K.p.y + .05, K.p.z, K.mem, Q);
    // parede: quica, perde um pouco e o bico se alinha
    if (!Q.dentro) {
      if (Q.pen > 3.5) { K.recoloca(); return; } const s = Math.sign(Q.d) || 1, nx = -s * Math.cos(Q.th), nz = -s * Math.sin(Q.th); K.p.x += nx * (Q.pen + .01); K.p.z += nz * (Q.pen + .01); const vn = v.x * nx + v.z * nz;
      if (vn < 0) { const tx = Math.sin(Q.th), tz = -Math.cos(Q.th); let vt = v.x * tx + v.z * tz; const f = -vn; vt *= 1 - Math.min(.32, f * .020 + (f > 5 ? .05 : 0)); if (Math.abs(vt) < 3) vt += 3 * (vt < -1 ? -1 : 1) * .5; const sai = f * .38 + .5; v.x = tx * vt + nx * sai; v.z = tz * vt + nz * sai; K.yaw = angulo(K.yaw + angulo((vt < -1 ? Q.th + PI : Q.th) - s * .06 - K.yaw) * Math.min(1, .22 + f * .06)); K.yawV *= .3; if (f > 2.2) { ev('parede', f); K.bate = Math.min(1, K.bate + f * .10); if (f > 6) { K.deriva = 0; K.carga = 0; } } else K.raspa = .1; }
      P.consulta(K.p.x, K.p.y + .05, K.p.z, K.mem, Q);
    }
    if (!K.ar) {
      const bal = y0 + (K.solo - GRAV * dt) * dt; if (Q.y < bal - .015 && K.solo > -14) { K.ar = true; K.tAr = 0; v.y = K.solo; K.p.y = bal; } else { K.solo = mix(K.solo, (Q.y - y0) / dt, .5); if (Q.y - y0 > .5) K.solo = 0; K.p.y = Q.y; v.y = 0; K.tAr = 0; }
    } else {
      K.p.y += v.y * dt; if (K.p.y <= Q.y) {
        const q = Q.f.vao && Q.f.vao.find(z => Q.s > z[0] && Q.s < z[1]); if (q) { K.p.y = Q.y; if (!(K.mola > 0)) { v.y = 7.4; K.tAr = 0; K.mola = .45; ev('toldo'); } }
        else { const queda = Math.max(0, (Q.ds * vh) - v.y); K.p.y = Q.y; K.ar = false; K.solo = Q.ds * vh; const b = Math.abs(angulo(K.yaw - dir)), t = K.tAr; if (t > .16) ev('pousa', [queda, t]); if (t > .42) { if (b < .34) { K.acelera(.55, 9); K.sopro = Math.min(1, K.sopro + .07); ev('limpo', t); } else if (b > .75) { v.x *= .80; v.z *= .80; K.bate = Math.min(1, K.bate + .5); ev('torto'); } } v.y = 0; }
      } if (K.p.y < Q.y - 6 || K.tAr > 4) K.recoloca();
    }
    K.raspa = Math.max(0, (K.raspa || 0) - dt); K.vel = Math.hypot(v.x, v.z); K.prog = P.progresso(Q.f, Q.s); K.preso = K.vel < 2.2 && !K.parado && !c.freia ? K.preso + dt : 0; if (K.preso > .8) K.recoloca();
  };
  // o que se vê: inclinação da rua, corpo jogado para fora, derrapada atravessada
  K.mostra = (dt, t, al = 1) => {
    const rx = mix(K.a0.x, K.p.x, al), ry = mix(K.a0.y, K.p.y, al), rz = mix(K.a0.z, K.p.z, al), yaw = K.y0 + angulo(K.yaw - K.y0) * al, Q = K.Q, c = K.ctrl, b = K.boneco, g = b.g; K.desv = puxa(K.desv, K.deriva ? K.deriva * (.40 + .16 * c.x * K.deriva) : lim((K.desliza || 0) * .5, -.3, .3), 9, dt); K.pulo = Math.max(0, (K.pulo || 0) - dt); const alt = K.pulo > 0 ? Math.sin(K.pulo / .16 * PI) * .14 : 0;
    const rel = K.yaw - Q.th, fr = K.ar ? lim(K.v.y / Math.max(8, K.vel), -.5, .4) : Q.ds * Math.cos(rel) + Q.dd * Math.sin(rel), la = K.ar ? 0 : -Q.ds * Math.sin(rel) + Q.dd * Math.cos(rel); K.pitch = puxa(K.pitch, Math.atan(fr), K.ar ? 5 : 22, dt); K.roll = puxa(K.roll, Math.atan(la), 18, dt); K.lado = puxa(K.lado || 0, (K.yawV * K.vel) * .0052 + K.deriva * .05, 10, dt);
    const pedra = K.ar ? 0 : (Q.piso === 1 ? .010 : Q.piso === 11 ? .034 : Q.piso === 3 ? .006 : .004) * Math.min(1, K.vel / 12); K.fz = (K.fz || 0) + K.vel * dt * (Q.piso === 11 ? 2.6 : 7); K.tremor = pedra; g.position.set(rx, ry + alt + Math.sin(K.fz) * pedra, rz); g.rotation.set(0, 0, 0); g.rotation.order = 'YXZ'; g.rotation.y = -(yaw + K.desv + (K.giro || 0)) + (K.bate > .02 ? Math.sin(t * 26) * K.bate * .20 : 0); g.rotation.x = K.pitch + Math.sin(K.fz * .77 + 1) * pedra * .9; g.rotation.z = -K.roll; b.corpo.rotation.z = K.lado + Math.sin(K.fz * .61) * pedra * .8; b.corpo.rotation.x = K.ctrl.freia ? -.03 : 0;
    const S = b.S; S.curva = lim(c.x, -1, 1); S.deriva = K.deriva; S.vel = K.vel; S.turbo = puxa(S.turbo, K.turbo > 0 ? 1 : 0, 9, dt); S.ar = K.ar && K.tAr > .12 ? 1 : 0; S.bate = K.bate; S.freia = c.freia && !K.ar ? 1 : 0; b.passo(dt, t);
  };
  return K;
}

// carrinho contra carrinho: empurrão de lado, quem pesa mais empurra mais
export function encontroes(L, avisa) {
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j], dx = b.p.x - a.p.x, dz = b.p.z - a.p.z, dy = b.p.y - a.p.y, d = Math.hypot(dx, dz), m = RAIO * 2; if (d > m || d < 1e-4 || Math.abs(dy) > 1.1) continue;
    const nx = dx / d, nz = dz / d, pen = m - d, t = a.peso + b.peso, ka = b.peso / t, kb = a.peso / t; a.p.x -= nx * pen * ka; a.p.z -= nz * pen * ka; b.p.x += nx * pen * kb; b.p.z += nz * pen * kb;
    const vr = (b.v.x - a.v.x) * nx + (b.v.z - a.v.z) * nz; if (vr < 0) { const imp = -vr * 1.45 + .8; a.v.x -= nx * imp * ka; a.v.z -= nz * imp * ka; b.v.x += nx * imp * kb; b.v.z += nz * imp * kb; const f = -vr; if (f > .8) { a.bate = Math.min(1, a.bate + f * .07 * ka); b.bate = Math.min(1, b.bate + f * .07 * kb); avisa(a, b, f, (a.p.x + b.p.x) / 2, (a.p.y + b.p.y) / 2 + .4, (a.p.z + b.p.z) / 2); } }
  }
}
// vácuo: colado atrás de alguém o vento some
export function vacuos(L, dt) {
  for (const a of L) { let perto = 0; const sx = Math.sin(a.yaw), sz = -Math.cos(a.yaw); if (a.vel > 11 && !a.ar) for (const b of L) { if (a === b) continue; const dx = b.p.x - a.p.x, dz = b.p.z - a.p.z, f = dx * sx + dz * sz, l = Math.abs(dx * -sz + dz * sx); if (f > 1.6 && f < 11 && l < 1.15 && Math.abs(b.p.y - a.p.y) < 2.5) perto = 1; }
    a.vac = perto ? a.vac + dt : Math.max(0, a.vac - dt * 2.5); if (a.vac > .55) { if (a.vacuo < .35) a.eventos.push(['vacuo']); a.vacuo = Math.min(1.5, a.vacuo + dt * 2.4); if (a.vac > 1.6) { a.vac = 0; a.acelera(.7, 8); a.eventos.push(['vacuoSolta']); } } }
}

// ---------- quem dirige os rivais (e o robô de teste) ----------
export function criarPiloto(P, K, op) {
  const S = { hab: op.hab ?? .7, linha: op.linha ?? 0, atalho: op.atalho ?? .4, saltos: op.saltos ?? .5, deriva: op.deriva ?? .8, erro: Math.random() * 9, escolha: null, decidido: new Set(), t: 0, alvoD: 0, soltaEm: 1 }, o = {}, rnd = op.rnd || Math.random;
  const ponto = s => { const A = S.escolha; if (A) { if (s > A.sa && s < A.sb) { const u = (s - A.sa) / (A.sb - A.sa) * (A.N - 1); return P.em(A, u, 0, o); } } return null; };
  S.passo = (dt, itens, L) => {
    S.t += dt; const c = K.ctrl, h = S.hab, v = K.vel, s = K.prog; const olho = 5.5 + v * mix(.42, .52, h); const nf = K.Q.f;
    for (const A of P.atalhos) if (!S.decidido.has(A) && s > A.sa - 46 && s < A.sa) { S.decidido.add(A); S.escolha = rnd() < S.atalho ? A : null; } if (S.escolha && s > S.escolha.sb - 1) S.escolha = null; if (nf !== P.rua && nf.atalho) S.escolha = nf;
    const sa = S.escolha ? (() => { const A = S.escolha; if (s < A.sa) return s + olho; return s + olho * (A.sb - A.sa) / (A.N - 1); })() : s + olho; let a = S.escolha ? ponto(sa) : null, kf = 0; for (let i = 0; i < 5; i++) kf += P.rua.k[Math.min(P.N - 1, (s + 4 + i * v * .16) | 0)] / 5; if (S.escolha && s > S.escolha.sa - 6) kf = 0;
    if (!a) {
      const w = P.rua.w[Math.min(P.N - 1, sa | 0)]; let d = lim(kf * w * 24 * h, -(w - 1.6), w - 1.6) * .8 + S.linha * (1 - Math.min(1, Math.abs(kf) * 30)); if (S.escolha && s > S.escolha.sa - 34) d = S.escolha.id === 'telhados' ? 2.6 : -2.5;
      if (itens && h > .35) { let m = 1e9; for (const it of itens) { if (it.pego || it.f !== P.rua) continue; const q = it.s - s; if (q > 3 && q < 26 && q < m) { m = q; d = mix(d, it.d, .75 * h); } } }
      if (S.saltos > .3 && !S.escolha) for (const r of P.RAMPAS) { const q = r.s - s; if (q > -2 && q < 30) { const md = (r.d0 + r.d1) / 2; if (rnd() < 1 && S.saltos > .5) d = md; } }
      for (const b of L) { if (b === K) continue; const q = b.prog - s; if (q > .4 && q < 6.5 && b.vel < v + 1) { const l = b.Q.d - K.Q.d; if (Math.abs(l) < 1.5) d += (l > 0 ? -1 : 1) * 1.7; } }
      S.alvoD = puxa(S.alvoD, d, 3.2, dt); a = P.em(P.rua, sa, lim(S.alvoD, -w + 1.2, w - 1.2), o);
    }
    const bal = (1 - h) * (Math.sin(S.t * 1.7 + S.erro) * .16 + Math.sin(S.t * 3.1 + S.erro * 2) * .09), alfa = angulo(Math.atan2(a.x - K.p.x, -(a.z - K.p.z)) - K.yaw) + bal; const giro = 2 * Math.sin(alfa) * v / Math.max(4, Math.hypot(a.x - K.p.x, a.z - K.p.z));
    if (K.deriva) { c.x = lim((giro * K.deriva / 1.0 - .64) / .56, -1, 1) * K.deriva; const fim = Math.abs(kf) < .012 || K.deriva * alfa < -.12; if (fim || (K.carga > S.soltaEm && Math.abs(kf) < .022)) c.deriva = false; if (K.Q.w - Math.abs(K.Q.d) < 1.0 && Math.sign(K.Q.d) !== K.deriva && h > .5) c.x = K.deriva; }
    else { c.x = lim(giro / 1.05, -1, 1); const quer = Math.abs(kf) > .021 && v > 11 && Math.sign(kf) === Math.sign(alfa) && Math.abs(alfa) > .05 && !S.escolha; if (quer && !S.pensou) { S.pensou = true; S.vai = rnd() < S.deriva; S.soltaEm = h > .75 ? 2.75 : h > .5 ? 1.7 : .8; } if (!quer && Math.abs(kf) < .008) S.pensou = false; c.deriva = quer && S.vai; if (c.deriva && Math.abs(c.x) < .3) c.x = .3 * Math.sign(kf); }
    c.freia = v > 13 && Math.abs(alfa) > .85; c.acel = true; if (K.sopro >= 1 && Math.abs(kf) < .012 && !K.ar && S.t > 6) { if (rnd() < dt * (.4 + h)) c.turbo = true; }
  };
  return S;
}
export { PASSO, RAIO };
