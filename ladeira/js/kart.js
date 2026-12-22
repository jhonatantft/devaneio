// Ladeira: how the kart moves. Gravity pulls, the body leans, the steel wheels drift.
import * as THREE from '../../shared/three.module.js';
import { lim, mix, pulls, angle, ramp, PI } from './base.js';

export const LEVEL = [.75, 1.65, 2.7];                                  // charge (s) for each drift level
const TURBO = [0, .55, 1.0, 1.55], STEP = 1 / 120, GRAV = 17, TUG = 38, DRAG_MARK = .0152, ROLLING = .4, RADIUS = .66;

export function createRacer(P, who, puppet, op = {}) {
  const K = {
    who, puppet, weight: op.weight || 1, a0: new THREE.Vector3(), y0: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), yaw: 0, yawV: 0, drift: 0, charge: 0, turbo: 0, force: 0, ar: false, tAr: 0, gust: 0, slipstream: 0, vac: 0, bang: 0, turns: 0, incl: 0, step_: 0,
    mem: P.ribbons.map(() => undefined), Q: {}, prog: 0, vel: 0, motor: 1, ctrl: { x: 0, drift: false, turbo: false, brakes: false, accel: true }, eventList: [], end: 0, stuck: 0, soil: 0, roll: 0, pitch: 0, desv: 0, visY: 0, tremor: 0,
  };
  K.put = (s, d, v = 0) => { const o = P.em(P.street, s, d, {}); K.p.set(o.x, P.height(P.street, s, d), o.z); K.yaw = o.th; K.v.set(Math.sin(o.th) * v, 0, -Math.cos(o.th) * v); K.mem = P.ribbons.map((f, i) => i ? undefined : s); P.query(K.p.x, K.p.y + .3, K.p.z, K.mem, K.Q); Object.assign(K, { yawV: 0, drift: 0, charge: 0, turbo: 0, force: 0, ar: false, tAr: 0, vac: 0, slipstream: 0, bang: 0, turns: 0, spin: 0, stuck: 0, soil: 0, prog: s, vel: v, desv: 0 }); K.p.y = K.Q.y; K.a0.copy(K.p); K.y0 = K.yaw; };
  const ev = (n, x) => K.eventList.push([n, x]);
  K.speedUp = (t, f = 11) => { K.turbo = Math.max(K.turbo, t); K.force = Math.max(K.turbo > 0 ? K.force : 0, f); };
  K.putBack = () => { const s = lim(K.prog, 2, P.N - 4), f = K.Q.f && K.Q.f !== P.street && K.Q.f.id !== 'roofs' ? P.street : P.street; K.put(s, 0, 9); K.p.y += 1.3; K.a0.copy(K.p); K.ar = true; K.soil = K.p.y; ev('putBack'); };
  K.step = dt => {
    K.a0.copy(K.p); K.y0 = K.yaw; const c = K.ctrl, Q = K.Q, v = K.v; let vh = Math.hypot(v.x, v.z), dir = vh > .3 ? Math.atan2(v.x, -v.z) : K.yaw;
    K.bang = Math.max(0, K.bang - dt * 2.4); K.slipstream = Math.max(0, K.slipstream - dt * .8); K.spring = Math.max(0, (K.spring || 0) - dt);
    if (!K.ar) {
      const rel = K.yaw - Q.th, climb = Q.ds * Math.cos(rel) + Q.dd * Math.sin(rel), sand = Q.paving === 3, stairStep = Q.paving === 11 && Q.f.id === 'stairway';
      let a = climb > 0 ? -13 * climb : -TUG * climb; const arr = DRAG_MARK * K.motor * (1 - .22 * Math.min(1, K.slipstream)) * (stairStep ? 1.30 : sand ? 1.10 : 1); a -= arr * vh * vh + ROLLING;
      if (c.accel && vh < 13) a += 4.2 * (1 - vh / 13); if (c.brakes) a -= vh > .5 ? 13 : 0; if (K.turbo > 0) { a += K.force * lim((33 - vh) / 6, 0, 1); }
      if (climb > .02 && vh < 7.5 && c.accel) a = Math.max(a, 3); vh = Math.max(0, vh + a * dt);
      // drift: hold to start, release to get a boost
      if (c.drift && !K.drift && Math.abs(c.x) > .22 && vh > 8 && !K.braked) { K.drift = Math.sign(c.x); K.charge = 0; ev('drift'); K.hop = .16; }
      if (K.drift && (!c.drift || vh < 6.5)) { let n = 0; while (n < 3 && K.charge > LEVEL[n]) n++; if (n && vh > 6.5) { K.speedUp(TURBO[n], 9 + n * 1.6); ev('releases', n); } else ev('letsGo'); K.drift = 0; K.charge = 0; }
      const fv = Math.min(1, vh / 5) * (1 - .30 * ramp(vh, 14, 32)); let target;
      if (K.drift) { const d = K.drift, u = c.x * d; target = d * (.64 + .56 * u) * fv; const n0 = LEVEL.filter(n => K.charge > n).length; K.charge += dt * (.80 + .45 * Math.max(0, u)); const n1 = LEVEL.filter(n => K.charge > n).length; if (n1 > n0) ev('level', n1); } else target = c.x * 1.16 * fv;
      K.yawV = pulls(K.yawV, target, K.drift ? 7 : 10, dt); K.yaw = angle(K.yaw + K.yawV * dt);
      // velocity chases the nose; whatever is left sideways is slip
      let beta = angle(K.yaw - dir); const grip = K.drift ? 4.6 : sand ? 4.4 : 8.5; const loss = Math.abs(Math.sin(beta)) * (K.drift ? .35 : .9); beta *= Math.exp(-grip * dt); dir = K.yaw - beta; vh *= 1 - loss * dt; K.slides = beta;
      v.x = Math.sin(dir) * vh; v.z = -Math.cos(dir) * vh;
    } else { K.tAr += dt; K.yawV = pulls(K.yawV, c.x * 1.5, 5, dt); K.yaw = angle(K.yaw + K.yawV * dt); const lx = Math.cos(dir), lz = Math.sin(dir); v.x += lx * c.x * 5 * dt; v.z += lz * c.x * 5 * dt; v.y -= GRAV * dt; if (K.drift && !c.drift) { K.drift = 0; K.charge = 0; } }
    if (K.turbo > 0) { K.turbo -= dt; if (K.turbo <= 0) K.force = 0; }
    if (c.turbo && K.gust >= .999) { K.gust = 0; K.speedUp(1.9, 13); ev('gust'); } c.turbo = false;

    const y0 = K.p.y; K.p.x += v.x * dt; K.p.z += v.z * dt; P.query(K.p.x, K.p.y + .05, K.p.z, K.mem, Q);
    // wall: bounces, loses a little speed and the nose lines up
    if (!Q.inside) {
      if (Q.pen > 3.5) { K.putBack(); return; } const s = Math.sign(Q.d) || 1, nx = -s * Math.cos(Q.th), nz = -s * Math.sin(Q.th); K.p.x += nx * (Q.pen + .01); K.p.z += nz * (Q.pen + .01); const vn = v.x * nx + v.z * nz;
      if (vn < 0) { const tx = Math.sin(Q.th), tz = -Math.cos(Q.th); let vt = v.x * tx + v.z * tz; const f = -vn; vt *= 1 - Math.min(.32, f * .020 + (f > 5 ? .05 : 0)); if (Math.abs(vt) < 3) vt += 3 * (vt < -1 ? -1 : 1) * .5; const exits = f * .38 + .5; v.x = tx * vt + nx * exits; v.z = tz * vt + nz * exits; K.yaw = angle(K.yaw + angle((vt < -1 ? Q.th + PI : Q.th) - s * .06 - K.yaw) * Math.min(1, .22 + f * .06)); K.yawV *= .3; if (f > 2.2) { ev('wall', f); K.bang = Math.min(1, K.bang + f * .10); if (f > 6) { K.drift = 0; K.charge = 0; } } else K.scrape = .1; }
      P.query(K.p.x, K.p.y + .05, K.p.z, K.mem, Q);
    }
    if (!K.ar) {
      const bal = y0 + (K.soil - GRAV * dt) * dt; if (Q.y < bal - .015 && K.soil > -14) { K.ar = true; K.tAr = 0; v.y = K.soil; K.p.y = bal; } else { K.soil = mix(K.soil, (Q.y - y0) / dt, .5); if (Q.y - y0 > .5) K.soil = 0; K.p.y = Q.y; v.y = 0; K.tAr = 0; }
    } else {
      K.p.y += v.y * dt; if (K.p.y <= Q.y) {
        const q = Q.f.span && Q.f.span.find(z => Q.s > z[0] && Q.s < z[1]); if (q) { K.p.y = Q.y; if (!(K.spring > 0)) { v.y = 7.4; K.tAr = 0; K.spring = .45; ev('awning'); } }
        else { const fall = Math.max(0, (Q.ds * vh) - v.y); K.p.y = Q.y; K.ar = false; K.soil = Q.ds * vh; const b = Math.abs(angle(K.yaw - dir)), t = K.tAr; if (t > .16) ev('lands', [fall, t]); if (t > .42) { if (b < .34) { K.speedUp(.55, 9); K.gust = Math.min(1, K.gust + .07); ev('clean', t); } else if (b > .75) { v.x *= .80; v.z *= .80; K.bang = Math.min(1, K.bang + .5); ev('crooked'); } } v.y = 0; }
      } if (K.p.y < Q.y - 6 || K.tAr > 4) K.putBack();
    }
    K.scrape = Math.max(0, (K.scrape || 0) - dt); K.vel = Math.hypot(v.x, v.z); K.prog = P.progress(Q.f, Q.s); K.stuck = K.vel < 2.2 && !K.still && !c.brakes ? K.stuck + dt : 0; if (K.stuck > .8) K.putBack();
  };
  // what you see: street slope, body thrown outward, kart sideways in the drift
  K.show = (dt, t, al = 1) => {
    const rx = mix(K.a0.x, K.p.x, al), ry = mix(K.a0.y, K.p.y, al), rz = mix(K.a0.z, K.p.z, al), yaw = K.y0 + angle(K.yaw - K.y0) * al, Q = K.Q, c = K.ctrl, b = K.puppet, g = b.g; K.desv = pulls(K.desv, K.drift ? K.drift * (.40 + .16 * c.x * K.drift) : lim((K.slides || 0) * .5, -.3, .3), 9, dt); K.hop = Math.max(0, (K.hop || 0) - dt); const alt = K.hop > 0 ? Math.sin(K.hop / .16 * PI) * .14 : 0;
    const rel = K.yaw - Q.th, fr = K.ar ? lim(K.v.y / Math.max(8, K.vel), -.5, .4) : Q.ds * Math.cos(rel) + Q.dd * Math.sin(rel), la = K.ar ? 0 : -Q.ds * Math.sin(rel) + Q.dd * Math.cos(rel); K.pitch = pulls(K.pitch, Math.atan(fr), K.ar ? 5 : 22, dt); K.roll = pulls(K.roll, Math.atan(la), 18, dt); K.side = pulls(K.side || 0, (K.yawV * K.vel) * .0052 + K.drift * .05, 10, dt);
    const stone = K.ar ? 0 : (Q.paving === 1 ? .010 : Q.paving === 11 ? .034 : Q.paving === 3 ? .006 : .004) * Math.min(1, K.vel / 12); K.fz = (K.fz || 0) + K.vel * dt * (Q.paving === 11 ? 2.6 : 7); K.tremor = stone; g.position.set(rx, ry + alt + Math.sin(K.fz) * stone, rz); g.rotation.set(0, 0, 0); g.rotation.order = 'YXZ'; g.rotation.y = -(yaw + K.desv + (K.spin || 0)) + (K.bang > .02 ? Math.sin(t * 26) * K.bang * .20 : 0); g.rotation.x = K.pitch + Math.sin(K.fz * .77 + 1) * stone * .9; g.rotation.z = -K.roll; b.body.rotation.z = K.side + Math.sin(K.fz * .61) * stone * .8; b.body.rotation.x = K.ctrl.brakes ? -.03 : 0;
    const S = b.S; S.bend = lim(c.x, -1, 1); S.drift = K.drift; S.vel = K.vel; S.turbo = pulls(S.turbo, K.turbo > 0 ? 1 : 0, 9, dt); S.ar = K.ar && K.tAr > .12 ? 1 : 0; S.bang = K.bang; S.brakes = c.brakes && !K.ar ? 1 : 0; b.step(dt, t);
  };
  return K;
}

// kart against kart: sideways shove, the heavier one pushes more
export function clashes(L, warns) {
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j], dx = b.p.x - a.p.x, dz = b.p.z - a.p.z, dy = b.p.y - a.p.y, d = Math.hypot(dx, dz), m = RADIUS * 2; if (d > m || d < 1e-4 || Math.abs(dy) > 1.1) continue;
    const nx = dx / d, nz = dz / d, pen = m - d, t = a.weight + b.weight, ka = b.weight / t, kb = a.weight / t; a.p.x -= nx * pen * ka; a.p.z -= nz * pen * ka; b.p.x += nx * pen * kb; b.p.z += nz * pen * kb;
    const vr = (b.v.x - a.v.x) * nx + (b.v.z - a.v.z) * nz; if (vr < 0) { const imp = -vr * 1.45 + .8; a.v.x -= nx * imp * ka; a.v.z -= nz * imp * ka; b.v.x += nx * imp * kb; b.v.z += nz * imp * kb; const f = -vr; if (f > .8) { a.bang = Math.min(1, a.bang + f * .07 * ka); b.bang = Math.min(1, b.bang + f * .07 * kb); warns(a, b, f, (a.p.x + b.p.x) / 2, (a.p.y + b.p.y) / 2 + .4, (a.p.z + b.p.z) / 2); } }
  }
}
// slipstream: right behind someone the wind disappears
export function slipstreamCount(L, dt) {
  for (const a of L) { let nearby = 0; const sx = Math.sin(a.yaw), sz = -Math.cos(a.yaw); if (a.vel > 11 && !a.ar) for (const b of L) { if (a === b) continue; const dx = b.p.x - a.p.x, dz = b.p.z - a.p.z, f = dx * sx + dz * sz, l = Math.abs(dx * -sz + dz * sx); if (f > 1.6 && f < 11 && l < 1.15 && Math.abs(b.p.y - a.p.y) < 2.5) nearby = 1; }
    a.vac = nearby ? a.vac + dt : Math.max(0, a.vac - dt * 2.5); if (a.vac > .55) { if (a.slipstream < .35) a.eventList.push(['slipstream']); a.slipstream = Math.min(1.5, a.slipstream + dt * 2.4); if (a.vac > 1.6) { a.vac = 0; a.speedUp(.7, 8); a.eventList.push(['slipstreamEnd']); } } }
}

// ---------- who drives the rivals (and the test robot) ----------
export function createDriver(P, K, op) {
  const S = { skill: op.skill ?? .7, line: op.line ?? 0, shortcut: op.shortcut ?? .4, jumpCount: op.jumpCount ?? .5, drift: op.drift ?? .8, error: Math.random() * 9, choice: null, decided: new Set(), t: 0, targetD: 0, releaseAt: 1 }, o = {}, rnd = op.rnd || Math.random;
  const point = s => { const A = S.choice; if (A) { if (s > A.sa && s < A.sb) { const u = (s - A.sa) / (A.sb - A.sa) * (A.N - 1); return P.em(A, u, 0, o); } } return null; };
  S.step = (dt, items, L) => {
    S.t += dt; const c = K.ctrl, h = S.skill, v = K.vel, s = K.prog; const eye = 5.5 + v * mix(.42, .52, h); const nf = K.Q.f;
    for (const A of P.shortcuts) if (!S.decided.has(A) && s > A.sa - 46 && s < A.sa) { S.decided.add(A); S.choice = rnd() < S.shortcut ? A : null; } if (S.choice && s > S.choice.sb - 1) S.choice = null; if (nf !== P.street && nf.shortcut) S.choice = nf;
    const sa = S.choice ? (() => { const A = S.choice; if (s < A.sa) return s + eye; return s + eye * (A.sb - A.sa) / (A.N - 1); })() : s + eye; let a = S.choice ? point(sa) : null, kf = 0; for (let i = 0; i < 5; i++) kf += P.street.k[Math.min(P.N - 1, (s + 4 + i * v * .16) | 0)] / 5; if (S.choice && s > S.choice.sa - 6) kf = 0;
    if (!a) {
      const w = P.street.w[Math.min(P.N - 1, sa | 0)]; let d = lim(kf * w * 24 * h, -(w - 1.6), w - 1.6) * .8 + S.line * (1 - Math.min(1, Math.abs(kf) * 30)); if (S.choice && s > S.choice.sa - 34) d = S.choice.id === 'roofs' ? 2.6 : -2.5;
      if (items && h > .35) { let m = 1e9; for (const it of items) { if (it.held || it.f !== P.street) continue; const q = it.s - s; if (q > 3 && q < 26 && q < m) { m = q; d = mix(d, it.d, .75 * h); } } }
      if (S.jumpCount > .3 && !S.choice) for (const r of P.RAMPS) { const q = r.s - s; if (q > -2 && q < 30) { const md = (r.d0 + r.d1) / 2; if (rnd() < 1 && S.jumpCount > .5) d = md; } }
      for (const b of L) { if (b === K) continue; const q = b.prog - s; if (q > .4 && q < 6.5 && b.vel < v + 1) { const l = b.Q.d - K.Q.d; if (Math.abs(l) < 1.5) d += (l > 0 ? -1 : 1) * 1.7; } }
      S.targetD = pulls(S.targetD, d, 3.2, dt); a = P.em(P.street, sa, lim(S.targetD, -w + 1.2, w - 1.2), o);
    }
    const bal = (1 - h) * (Math.sin(S.t * 1.7 + S.error) * .16 + Math.sin(S.t * 3.1 + S.error * 2) * .09), alfa = angle(Math.atan2(a.x - K.p.x, -(a.z - K.p.z)) - K.yaw) + bal; const spin = 2 * Math.sin(alfa) * v / Math.max(4, Math.hypot(a.x - K.p.x, a.z - K.p.z));
    if (K.drift) { c.x = lim((spin * K.drift / 1.0 - .64) / .56, -1, 1) * K.drift; const end = Math.abs(kf) < .012 || K.drift * alfa < -.12; if (end || (K.charge > S.releaseAt && Math.abs(kf) < .022)) c.drift = false; if (K.Q.w - Math.abs(K.Q.d) < 1.0 && Math.sign(K.Q.d) !== K.drift && h > .5) c.x = K.drift; }
    else { c.x = lim(spin / 1.05, -1, 1); const wants = Math.abs(kf) > .021 && v > 11 && Math.sign(kf) === Math.sign(alfa) && Math.abs(alfa) > .05 && !S.choice; if (wants && !S.thought) { S.thought = true; S.goTo = rnd() < S.drift; S.releaseAt = h > .75 ? 2.75 : h > .5 ? 1.7 : .8; } if (!wants && Math.abs(kf) < .008) S.thought = false; c.drift = wants && S.goTo; if (c.drift && Math.abs(c.x) < .3) c.x = .3 * Math.sign(kf); }
    c.brakes = v > 13 && Math.abs(alfa) > .85; c.accel = true; if (K.gust >= 1 && Math.abs(kf) < .012 && !K.ar && S.t > 6) { if (rnd() < dt * (.4 + h)) c.turbo = true; }
  };
  return S;
}
export { STEP, RADIUS };
