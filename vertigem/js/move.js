// Vertigem: how she moves. Falling, swinging, running on walls, roofs and streets. No drawing here, only numbers.
import { V, U, CELL, STREET, PI, clamp, mix, soft, chase, turnTo } from './base.js';
const G = 30, RAD = .82;

export function createMove(city, on = {}) {
  const S = { mode: 'ground', p: new V(0, 200, 0), v: new V(), yaw: 0, t: 0, air: 0, rope: null, wall: null, left: false, spin: 0, spinV: 0, twist: 0, trick: 0, run: 0, land: 0, hop: 1, speed: 0, steer: 0, dive: false, roof: 0, free: true, top: 60, assist: 1 };
  const a = new V(), b = new V(), c = new V(), d = new V(), up = new V(0, 1, 0), near = [], h = new V(), r = new V(), tell = (k, ...x) => on[k]?.(...x); S.h = h; S.near = near;
  const face = () => { h.set(Math.sin(S.yaw), 0, Math.cos(S.yaw)); r.set(-h.z, 0, h.x); }, floor = () => -U.uPit.value; S.floor = floor;
  S.put = (x, y, z, yaw = 0, mode = 'air') => { S.p.set(x, y, z); S.v.set(0, 0, 0); S.yaw = yaw; S.mode = mode; S.rope = S.wall = null; S.t = S.air = 0; S.spin = S.spinV = 0; S.hop = 1; face(); };
  const mode = m => { S.mode = m; S.t = 0; if (m !== 'swing') S.rope = null; if (m !== 'wall') S.wall = null; if (m === 'swing' || m === 'ground' || m === 'wall') S.hop = 1; };
  const horizontal = () => Math.hypot(S.v.x, S.v.z);

  // ---------- where the line can hold ----------
  S.anchor = steer => {
    let best = null, score = 1e9; const want = steer > .3 ? 1 : steer < -.3 ? -1 : S.left ? 1 : -1; for (const s of [want, -want]) for (const y of [.42, .66, .92, .25]) for (const e of [.72, .92, .52, 1.12, .34]) {
      const w = S.yaw - s * y; a.set(Math.sin(w) * Math.cos(e), Math.sin(e), Math.cos(w) * Math.cos(e)); const q = city.ray(S.p, a, 92, near); if (!q || Math.abs(q.n.y) > .5 || q.t < 11) continue; const hy = S.p.y + a.y * q.t; if (hy < S.p.y + 8 || hy > q.box.y1 - .5) continue;
      const k = Math.abs(q.t - 34) / 34 + Math.abs(e - .8) * .8 + (s === want ? 0 : .35); if (k < score) { score = k; best = { at: S.p.clone().addScaledVector(a, q.t), n: q.n, t: q.t, s }; } }
    return best;
  };
  const throwLine = I => {
    const q = S.anchor(I.x); if (!q) return false; const left = q.s < 0, low = floor() + 4.5; b.copy(q.at).sub(S.p); const fwd = Math.max(8, b.dot(h) * 1.12), pull = new V(S.p.x + h.x * fwd, q.at.y, S.p.z + h.z * fwd).lerp(q.at, .24);
    const L = S.p.distanceTo(pull); S.rope = { at: q.at, n: q.n, pull, L, to: Math.min(L * .90, Math.max(9, pull.y - low)), left, t: 0, k: -.6 }; S.left = left; const sp = Math.max(S.v.length(), 24); mode('swing'); S.rope.keep = sp; S.spinV = 0; tell('line', S.rope); return true;
  };
  const release = boost => { const v = S.v, sp = v.length(); mode('air'); S.air = 0; const k = clamp(v.y / 24, 0, 1); v.addScaledVector(h, 2.5 + boost * 3); v.y += 4.5 + boost * 3 + k; v.clampLength(0, Math.max(S.top, sp)); S.trick = v.y > 9 ? 1 + Math.floor(Math.random() * 4) : 0; S.spinV = S.trick === 1 ? 8.4 : S.trick === 2 ? -7.6 : 0; S.twist = 0; S.wait = .20; tell('release', S.trick, boost); };

  // ---------- walls: push out, and say what was touched ----------
  const hit = new V(), touch = () => { let n = null; const p = S.p; for (const q of near) { const y0 = Math.abs(q.y0) < .4 ? -1e4 : q.y0; if (p.x < q.x0 - RAD || p.x > q.x1 + RAD || p.z < q.z0 - RAD || p.z > q.z1 + RAD || p.y < y0 - RAD || p.y > q.y1 + RAD) continue; const cx = clamp(p.x, q.x0, q.x1), cy = clamp(p.y, y0, q.y1), cz = clamp(p.z, q.z0, q.z1); a.set(p.x - cx, p.y - cy, p.z - cz); let l = a.length(); if (l > RAD) continue;
    if (l < 1e-4) { const e = [[p.x - q.x0, -1, 0, 0], [q.x1 - p.x, 1, 0, 0], [p.z - q.z0, 0, 0, -1], [q.z1 - p.z, 0, 0, 1], [q.y1 - p.y, 0, 1, 0]].sort((x, y) => x[0] - y[0])[0]; a.set(e[1], e[2], e[3]); p.addScaledVector(a, e[0] + RAD); } else { a.divideScalar(l); p.addScaledVector(a, RAD - l); } hit.copy(a); if (hit.y > .6) hit.set(0, 1, 0); n = hit; const k = S.v.dot(a); if (k < 0) { S.bump = -k; S.v.addScaledVector(a, -k); } }
    const f = floor(); if (p.y < f + RAD) { p.y = f + RAD; if (S.v.y < 0) { S.bump = -S.v.y; S.v.y = 0; } n = hit.set(0, 1, 0); } return n; };
  const landing = I => { const hard = S.bump || 0; mode('ground'); S.land = hard > 13 ? .42 : 0; S.spin = S.spinV = 0; if (hard > 13) tell('land', hard); const s = horizontal(); if (s > 4 && I.z >= 0) { const k = Math.min(1, 24 / s); S.v.x *= k; S.v.z *= k; } };
  const cling = n => { const v = S.v, into = S.bump || 0; if (Math.abs(n.y) > .5) return; const w = { n: n.clone(), t: 0, s: 0, d: new V() }; a.set(v.x, 0, v.z); const along = a.length(), side = Math.sign(a.dot(b.set(n.z, 0, -n.x))) || 1; const frontal = -h.dot(n); w.s = clamp(Math.hypot(along, into, Math.max(0, v.y) * .6) * .95, 19, 40);
    if (frontal > .80) { w.pitch = 1.45; } else { w.pitch = clamp(.28 + v.y * .012, .05, .7); } w.side = side; w.climb = frontal > .80; mode('wall'); S.wall = w; S.spin = S.spinV = 0; const lat = b.set(n.z, 0, -n.x).multiplyScalar(side); if (!w.climb) S.yaw = Math.atan2(lat.x, lat.z); tell('wall', w); };
  const kick = I => { const w = S.wall, lat = b.set(w.n.z, 0, -w.n.x).multiplyScalar(w.side), n = w.n.clone(); S.v.copy(w.climb ? n : lat).multiplyScalar(w.climb ? 15 : w.s * .92).addScaledVector(n, w.climb ? 3 : 10); S.v.y = w.climb ? 15 : 12; S.yaw = Math.atan2(S.v.x, S.v.z); S.p.addScaledVector(n, .3); mode('air'); S.air = 0; S.wait = .22; S.trick = w.climb ? 2 : 3; S.spinV = w.climb ? -8 : 0; tell('kick'); };
  S.kick = kick;

  /** Throws the line at something alive and flies along it: `where` writes the target position, `done` is called on arrival. */
  S.zip = (where, left, done) => { mode('zip'); S.z = { where, done, at: new V(), t: 0, from: S.p.clone() }; S.left = left; S.spin = S.spinV = 0; where(S.z.at); };
  /** The long fall: she steers inside a well of `half` meters around x, z. */
  S.shaft = (x, z, half) => { mode('shaft'); S.sh = { x, z, half }; };

  // ---------- one step ----------
  const sub = (dt, I) => {
    const v = S.v, p = S.p; S.t += dt; S.wait = Math.max(0, (S.wait || 0) - dt); S.bump = 0; const lane = below => { if (!S.assist || Math.abs(I.x) > .12 || p.y > below) return; const c0 = Math.round(S.yaw / (PI / 2)) * PI / 2, e = turnTo(S.yaw, c0); if (Math.abs(e) > .62) return; const zed = Math.abs(Math.cos(c0)) > .5, q = zed ? p.x : p.z, off = q - Math.round(q / CELL) * CELL; const right = zed ? -Math.cos(c0) : Math.sin(c0), want = c0 + clamp(off * right * .045, -.5, .5); S.yaw += turnTo(S.yaw, want) * (1 - Math.exp(-1.5 * dt)); };
    S.steer = chase(S.steer, I.x, 7, dt);
    if (S.mode === 'zip') { const Z = S.z; Z.t += dt; Z.where(Z.at); a.copy(Z.at).sub(p); const l = a.length(), sp = mix(v.length(), 40 + Z.t * 150, 1 - Math.exp(-9 * dt)); a.divideScalar(l || 1); v.copy(a).multiplyScalar(sp); S.yaw += turnTo(S.yaw, Math.atan2(a.x, a.z)) * (1 - Math.exp(-6 * dt)); face(); if (l < Math.max(2.4, sp * dt * 1.5) || Z.t > 1.6) { p.copy(Z.at).addScaledVector(a, -1.6); mode('air'); S.air = 0; S.wait = .25; Z.done(); } else p.addScaledVector(v, dt); return; }
    if (S.mode === 'shaft') { const H = S.sh, m = H.half; face(); a.set(0, 0, 0).addScaledVector(r, I.x * 21).addScaledVector(h, (I.z || 0) * 21); v.x = chase(v.x, a.x, 6, dt); v.z = chase(v.z, a.z, 6, dt); v.y = chase(v.y, I.dive ? -78 : -62, S.slowed > 0 ? .8 : 1.6, dt); S.slowed = Math.max(0, (S.slowed || 0) - dt); p.addScaledVector(v, dt); p.x = clamp(p.x, H.x - m, H.x + m); p.z = clamp(p.z, H.z - m, H.z + m); S.dive = true; return; }
    if (S.mode === 'ground') {
      S.yaw -= S.steer * 2.9 * dt; face(); S.land = Math.max(0, S.land - dt); const go = I.z > 0 || Math.abs(I.x) > .3 ? (I.z < 0 ? 0 : 1) : 0, want = go * (I.dive ? 22 : 16), s = horizontal(), n = S.land > .2 && !go ? 0 : chase(s, want, want > s ? 5 : 7, dt); v.x = h.x * n; v.z = h.z * n; v.y = -6; S.run += n * dt * .62; p.addScaledVector(v, dt); const n0 = touch();
      if (I.press && S.free) { v.y = 15.5; v.x += h.x * 5; v.z += h.z * 5; mode('air'); S.air = 0; S.wait = .26; S.trick = 0; tell('jump'); return; }
      if (!n0 || n0.y < .5) { a.set(0, -1, 0); const q = city.ray(p, a, 1.7, near), f = p.y - floor(); if (q && q.n.y > .5) p.y -= q.t - RAD; else if (f < 1.7) p.y = floor() + RAD; else { v.y = 1.5; mode('air'); S.air = 0; S.trick = 0; } } if (n0 && Math.abs(n0.y) < .5 && s > 7 && S.t > .15 && -h.dot(n0) > .5) cling(n0); return;
    }
    if (S.mode === 'wall') {
      const w = S.wall; w.t += dt; const left = w.climb ? 1.7 : 1.9; w.pitch = w.climb ? 1.5 : w.pitch - dt * .42; const lat = b.set(w.n.z, 0, -w.n.x).multiplyScalar(w.side); w.d.copy(lat).multiplyScalar(Math.cos(w.pitch)); w.d.y = Math.sin(w.pitch); w.s = chase(w.s, w.climb ? 21 : 25, .8, dt); v.copy(w.d).multiplyScalar(w.s); S.run += w.s * dt * .55; p.addScaledVector(v, dt); if (!w.climb) S.yaw = Math.atan2(lat.x, lat.z); face(); a.copy(w.n).negate(); const q = city.ray(p, a, 2.6, near);
      if (!q) { if (w.climb) { v.copy(a.copy(w.n).negate()).multiplyScalar(9); v.y = 11; S.yaw = Math.atan2(-w.n.x, -w.n.z); S.spinV = 7.5; S.trick = 1; } else { v.y += 4; S.trick = 4; } mode('air'); S.air = 0; S.wait = .12; tell('jump'); return; } p.addScaledVector(w.n, RAD - q.t);
      if (I.press || (I.hold && w.t > (w.climb ? .85 : .55)) || w.t > left) { if (I.press || I.hold) kick(I); else { v.addScaledVector(w.n, 5); mode('air'); S.air = 0; } return; } if (p.y < floor() + RAD) { p.y = floor() + RAD; mode('ground'); } return;
    }
    S.yaw -= S.steer * (S.mode === 'swing' ? 1.55 : 1.9) * dt; lane(S.roof || 260); face(); S.dive = !!I.dive && S.mode === 'air';
    if (S.mode === 'swing') {
      const R = S.rope; R.t += dt; R.L = chase(R.L, R.to, 2.6, dt); v.y -= G * dt; const hs = horizontal(); v.addScaledVector(h, (9 + Math.max(0, I.z) * 5) * dt * (v.dot(h) < 46 ? 1 : 0)); const lat = v.dot(r); v.addScaledVector(r, -lat * (1 - Math.exp(-2.2 * dt))); R.pull.addScaledVector(r, S.steer * 9 * dt); p.addScaledVector(v, dt); a.copy(p).sub(R.pull); const l = a.length(); if (l > R.L) { a.divideScalar(l); p.copy(R.pull).addScaledVector(a, mix(l, R.L, 1 - Math.exp(-22 * dt))); const k = v.dot(a); if (k > 0) { const sp = v.length(); v.addScaledVector(a, -k); const n = v.length(); if (R.t < .5 && n > .1) v.multiplyScalar(mix(1, Math.min(sp, 50) / n, .16)); } }
      a.copy(p).sub(R.pull); R.k = clamp(Math.atan2(a.dot(h), -a.y) / 1.0, -1.4, 1.4); const n = touch(); if (n) { if (n.y > .5) { landing(I); return; } if (R.t > .12) { cling(n); return; } } if (!I.hold && R.t > .10) release(clamp(R.k * 1.3, 0, 1)); else if (R.k > 1.06 || (R.t > .6 && a.y > -2) || R.t > 5) release(.45); return;
    }
    // in the air
    S.air += dt; if (S.dive) { v.y -= 30 * dt; const m = Math.exp(-.35 * dt); v.x *= m; v.z *= m; } else v.y -= G * (v.y < 0 ? .86 : 1) * dt; v.y = Math.max(v.y, S.dive ? -64 : -46); const hs = horizontal(), want = Math.max(hs, S.air > .2 && I.z > 0 ? 13 : 0); const nh = chase(hs, Math.min(want, 54), 2, dt), turn = 1 - Math.exp(-4.2 * dt); a.set(v.x, 0, v.z); a.lerp(b.copy(h).multiplyScalar(Math.max(nh, .001)), turn); const al = a.length() || 1; if (hs > 3 || I.z > 0) { v.x = a.x / al * nh; v.z = a.z / al * nh; }
    if (S.spinV) { S.spin += S.spinV * dt; if (Math.abs(S.spin) > PI * 2) { S.spin = 0; S.spinV = 0; } } p.addScaledVector(v, dt); const n = touch(); if (n) { if (n.y > .5) { landing(I); return; } if (S.air > .10) { cling(n); return; } }
    if (S.free && !S.dive && ((I.press && S.wait <= .1) || (I.hold && S.wait <= 0 && v.y < 9))) { if (!throwLine(I) && I.press && S.hop > 0) { S.hop--; v.y = Math.max(v.y, 0) * .4 + 14; v.addScaledVector(h, 5); S.wait = .3; S.trick = 1; S.spinV = 8; S.spin = 0; tell('hop'); } }
  };
  S.step = (dt, I) => { city.around(S.p, 1, near); const n = Math.max(1, Math.ceil(dt / .0125)); for (let i = 0; i < n; i++) { sub(dt / n, I); I.press = false; } S.speed = S.v.length(); };
  face(); return S;
}
