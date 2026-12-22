// Vertigem: puts the page together: the city, Nina, the camera that falls with her, and the story.
import { THREE, V, U, CELL, STREET, clamp, mix, soft, chase, turnTo, random } from './base.js';
import { createCity } from './city.js';
import { createPress } from './print.js';
import { createNina, B } from './nina.js';
import { createMove } from './move.js';
import { createFx, PINK, CYAN, YELLOW, WHITE } from './fx.js';
import { createErrata } from './errata.js';
import { createStory } from './story.js';
import { createInput } from './input.js';
import { createScreen } from './screen.js';
import { createSound } from './sound.js';

const Q = new URLSearchParams(location.search), J = window.J = { phase: 'menu', paused: false, manual: Q.has('test'), time: 0, clock: 0, slow: 1, fps: 0 };
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('page'), antialias: false, powerPreference: 'high-performance', alpha: false }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1, .25, 1500);
const city = createCity(scene), nina = createNina(scene), fx = createFx(scene, city), press = createPress(renderer), errata = createErrata(scene, city, fx); Object.assign(J, { scene, city, nina, fx, press, errata, cam, U, renderer });
const a = new V(), b = new V(), c = new V(), d = new V(), UP = new V(0, 1, 0), hand = new V(), quat = new THREE.Quaternion(), aimQ = new THREE.Quaternion(), basis = new THREE.Matrix4(), TINT = [PINK, CYAN, YELLOW];

// ---------- what her moves set off ----------
let shake = 0, line = null, flip = 0, throwT = 9, jolt = 0, tint = 0; J.cut = () => { fx.cut(line); line = null; }; J.shake = k => { shake = Math.max(shake, k); }; J.jolt = k => { jolt = Math.max(jolt, k); };
const say = (w, size, color, up = 1.5) => { a.copy(M.p).addScaledVector(b.setFromMatrixColumn(cam.matrixWorld, 0), (fx.r() < .5 ? -1 : 1) * 2.1); a.y += up; fx.word(w, a, color, size, M.v); };
const M = createMove(city, {
  line: R => { fx.cut(line); line = fx.line(R.at); tint = (tint + 1) % 3; fx.splat(R.at, R.n, TINT[tint], 2.2); throwT = 0; J.sound.line(R.t); J.count.lines++; if (fx.r() < .24) say('VUPT!', 1.5, TINT[tint]); },
  release: (k, power) => { fx.cut(line); line = null; J.sound.release(M.v.y); if (k && fx.r() < .35) say(k === 2 ? 'UAU!' : 'ZÁS!', 1.4, YELLOW); fx.spray(hand, TINT[tint], 8, 5, M.v); },
  jump: () => { J.sound.jump(); fx.ring(a.copy(M.p).addScaledVector(UP, -.8), UP, WHITE, 2.6, .35); }, hop: () => { J.sound.jump(); b.copy(M.v).normalize(); a.copy(M.p).addScaledVector(UP, -1); fx.splat(a, UP, PINK, 1.5); fx.ring(a, UP, CYAN, 3, .4); say('FLAP', 1.2, CYAN); },
  land: k => { J.sound.land(k); shake = Math.max(shake, clamp(k / 60, .2, .8)); a.copy(M.p); a.y -= RAD - .06; fx.ring(a, UP, WHITE, 4 + k * .10, .5); fx.ring(a, UP, PINK, 2.5 + k * .07, .36); fx.spray(a, [PINK, CYAN, YELLOW], 14, 9); if (k > 26) say('TUM!', 1.8, YELLOW, 1.9); },
  wall: w => { fx.cut(line); line = null; J.sound.step(1); jolt = Math.max(jolt, .4); a.copy(M.p).addScaledVector(w.n, -.7); fx.splat(a, w.n, TINT[tint], 1.4); }, kick: () => { J.sound.jump(); fx.ring(a.copy(M.p), b.copy(M.v).normalize(), CYAN, 3.2, .4); say('TCHÁ!', 1.3, PINK); },
}), RAD = .82; Object.assign(J, { M, count: { lines: 0, drops: 0 } });

// ---------- how she carries herself ----------
const DRAW = { pose: 'perch', t: 0, k: 0, left: false, at: new V(), quat, vel: M.v, spin: 0, twist: 0, arms: null }; let ground = 0, quick = 12;
function body(dt) {
  const v = M.v, h = M.h, sp = v.length(), s = DRAW; s.t = J.clock; s.k = 0; s.arms = null; s.at.copy(M.p); s.at.y += .10; quick = 11; let up = a.set(0, 1, 0), f = b.copy(h);
  if (J.perch) { s.pose = 'perch'; s.at.copy(J.perch.at); f.set(Math.sin(J.perch.yaw), 0, Math.cos(J.perch.yaw)); }
  else if (M.mode === 'ground') { const hs = Math.hypot(v.x, v.z); s.pose = M.land > 0 ? 'land' : hs > 1.5 ? 'run' : 'stand'; s.t = s.pose === 'run' ? M.run * 1.9 : J.clock; if (s.pose === 'run') up.addScaledVector(h, .12); }
  else if (M.mode === 'wall') { const w = M.wall; if (w) { s.pose = 'run'; s.t = M.run * 1.9; up.copy(w.n); f.copy(w.d); } }
  else if (M.mode === 'swing') { const R = M.rope; s.pose = 'swing'; s.k = R.k; s.left = R.left; up.copy(R.at).sub(M.p).normalize().lerp(UP, .22).normalize(); s.arms = [[R.at, R.left]]; }
  else { const ph = Math.atan2(v.y, Math.hypot(v.x, v.z)); if (M.dive || (v.y < -30 && !J.fallen)) { up.copy(v).normalize(); f.copy(h).multiplyScalar(Math.sin(ph)); f.y -= Math.cos(ph); s.pose = J.reaching ? 'reach' : 'dive'; quick = 6; } else if (M.spinV) { s.pose = 'tuck'; } else if (v.y > 3) { s.pose = M.trick === 3 ? 'star' : M.trick === 4 ? 'strike' : 'star'; up.addScaledVector(h, .35 + v.y * .010).normalize(); } else { s.pose = 'fall'; up.addScaledVector(h, .30).normalize(); } if (J.strike > 0) { s.pose = 'strike'; } }
  if (J.pose) { s.pose = J.pose; }
  d.copy(up).normalize(); c.copy(f).addScaledVector(d, -f.dot(d)); if (c.lengthSq() < 1e-4) c.set(0, 0, 1).applyQuaternion(quat); c.normalize(); b.crossVectors(d, c); basis.makeBasis(b, d, c); aimQ.setFromRotationMatrix(basis); quat.slerp(aimQ, J.snap ? 1 : 1 - Math.exp(-quick * dt)); s.spin = M.mode === 'air' ? M.spin : 0; s.twist = M.mode === 'air' && M.trick === 4 && M.air < .6 ? M.air / .6 * Math.PI * 2 : 0;
  throwT += dt; nina.light.setFromMatrixColumn(cam.matrixWorld, 0).multiplyScalar(-.45).addScaledVector(a.setFromMatrixColumn(cam.matrixWorld, 1), .72).addScaledVector(b.setFromMatrixColumn(cam.matrixWorld, 2), .30).normalize();
  nina.eye = cam.position; nina.draw(dt, s); nina.point(M.mode === 'swing' && !M.rope.left ? B.handR : B.handL, hand, 0, -.07, 0); const show = !J.perch && sp > 17 ? soft(17, 34, sp) : 0; fx.trail([nina.point(B.footL, new V()), nina.point(B.footR, new V()), nina.point(B.handR, new V())], dt, (M.mode === 'ground' ? 0 : show) * (M.mode === 'shaft' ? .55 : 1), v);
}

// ---------- the camera falls, leans and swings with her ----------
const C = J.C = { yaw: 0, pitch: -.1, roll: 0, D: 6, offY: 0, offP: 0, fov: 70, at: new V(), look: new V(), shot: null, k: 0 }; const cd = new V(), cu = new V(), side = new V(), eye = new V(), aim = new V();
function camera(dt, I) {
  const v = M.v, h = M.h, sp = v.length(), hs = Math.hypot(v.x, v.z), [lx, ly] = I.look; I.look = [0, 0]; if (J.phase === 'play') { C.offY -= lx * .0046; C.offP = clamp(C.offP - ly * .0034, -.9, .9); } if (I.idle > 1.4) { C.offY = chase(C.offY, 0, 1.6, dt); C.offP = chase(C.offP, 0, 1.6, dt); }
  const ph = Math.atan2(v.y, Math.max(hs, 3)), dive = M.mode === 'air' && v.y < -14 ? soft(-14, -44, v.y) : 0; let want = M.mode === 'ground' ? -.16 : M.mode === 'wall' ? clamp(ph * .55, -.2, .62) : clamp(ph * mix(.36, .94, Math.max(dive, U.uDive.value)), -1.44, .34) - .05; if (J.lookPitch !== undefined) want = mix(want, J.lookPitch, .6);
  C.yaw += turnTo(C.yaw, M.yaw) * (1 - Math.exp(-(M.mode === 'ground' ? 3.4 : 4.6) * dt)); C.pitch = chase(C.pitch, want, 3.6, dt); const lean = M.mode === 'swing' ? (M.rope.left ? -1 : 1) * .15 * Math.cos(clamp(M.rope.k, -1.4, 1.4)) : M.mode === 'wall' && !M.wall.climb ? M.wall.side * -.22 * (M.wall.n.x * M.h.z - M.wall.n.z * M.h.x > 0 ? 1 : 1) : 0; C.roll = chase(C.roll, lean + M.steer * .13 * soft(8, 30, sp), 3, dt);
  const y = C.yaw + C.offY, p = clamp(C.pitch + C.offP, -1.5, 1.0); cd.set(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)); cu.set(-Math.sin(y) * Math.sin(p), Math.cos(p), -Math.cos(y) * Math.sin(p)); side.crossVectors(cd, cu);
  const tall = cam.aspect < 1, D = (tall ? 6.4 : 4.7) + sp * .018 + (M.mode === 'ground' ? .4 : 0) + (J.camFar || 0); C.D = chase(C.D, D, 2.4, dt); eye.copy(M.p).addScaledVector(cd, -C.D).addScaledVector(cu, 1.35 + C.D * .06 + (C.lift = chase(C.lift || 0, J.camUp || 0, 2, dt))); a.copy(eye).sub(M.p); const l = a.length(); a.divideScalar(l); const q = city.ray(M.p, a, l + .7, M.near); if (q) { eye.copy(M.p).addScaledVector(a, Math.max(1.3, q.t - .6)); } if (eye.y < M.floor() + .6) eye.y = M.floor() + .6;
  aim.copy(M.p).addScaledVector(cd, 14).addScaledVector(cu, 2.1 + C.lift * .9); C.fov = chase(C.fov, (tall ? 78 : 67) + clamp(sp - 14, 0, 46) * .40 + (J.camFov || 0), 3, dt); C.at.copy(eye); C.look.copy(aim); let roll = C.roll, fov = C.fov;
  if (C.shot) { C.k = Math.min(1, C.k + dt / (C.shot.ease || .001)); const s = C.shot.at(dt), e = C.k * C.k * (3 - 2 * C.k); C.at.lerp(s.eye, e); C.look.lerp(s.look, e); roll = mix(roll, s.roll || 0, e); fov = mix(fov, s.fov || 60, e); cu.lerp(s.up || UP, e).normalize(); C.last = { eye: s.eye.clone(), look: s.look.clone(), roll: s.roll || 0, fov: s.fov || 60 }; C.back = 0; } else if (C.last && C.back < 1) { C.back = Math.min(1, C.back + dt / (C.return || .9)); const e = 1 - C.back * C.back * (3 - 2 * C.back); C.at.lerp(C.last.eye, e); C.look.lerp(C.last.look, e); roll = mix(roll, C.last.roll, e); fov = mix(fov, C.last.fov, e); if (C.back >= 1) C.last = null; }
  cam.position.copy(C.at); const tw = Math.floor(U.uTwos.value * 2), s = shake * shake * .55; if (s > .001) { cam.position.x += Math.sin(tw * 12.9) * s; cam.position.y += Math.sin(tw * 78.2) * s; } cam.up.copy(cu).applyAxisAngle(a.copy(C.look).sub(C.at).normalize(), roll); cam.lookAt(C.look); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  city.eye.copy(cam.position); city.follow(cam.position); shake = Math.max(0, shake - dt * 1.5); jolt = Math.max(0, jolt - dt * 2.4);
  press.focus = Math.max(2.5, cam.position.distanceTo(J.focus || M.p)); press.split = 1 + jolt * 5 + shake * 2 + (J.split || 0); press.speed = chase(press.speed, C.shot ? 0 : soft(26, 56, sp) + (J.rush || 0), 5, dt); a.copy(cam.position).addScaledVector(sp > 8 ? b.copy(v).normalize() : cd, 60).project(cam); press.lines.set(clamp(a.x * .5 + .5, .1, .9), clamp(a.y * .5 + .5, .1, .9)); a.copy(M.p).project(cam); if (press.wave < .02 || press.wave > 1.8) press.center.set(clamp(a.x * .5 + .5, .05, .95), clamp(a.y * .5 + .5, .05, .95));
  if (press.hit > 0) press.hit = Math.max(0, press.hit - dt / Math.max(.05, J.slow));
}
J.shoot = (at, ease = .001, back = .9) => { C.shot = at ? { at, ease } : null; C.k = 0; if (!at) C.return = back; else C.last = null; };
/** The city changes its inks in a wave that starts at her. */
J.ink = (n, slow = 1.5) => { if (press.inkB === n) return; press.inkA = press.inkB; press.inkB = n; press.wave = 0; J.waveSpeed = slow; }; J.impact = (tone = 0, t = .17) => { press.hit = t; press.hitTone = tone; };

function step(dt) {
  J.clock += dt; U.uT.value += dt; U.uTwos.value = U.uT.value * 12; const I = J.input; if (!J.manual || J.useInput) I.step(dt); if (press.wave < 2) press.wave = Math.min(2, press.wave + dt * (J.waveSpeed || 1.5) * (.35 + press.wave)); const play = J.phase === 'play', K = play && !J.hold ? I : { x: 0, z: 0, hold: false, press: false, dive: false }; if (play && !J.ended) J.time += dt; J.strike = Math.max(0, (J.strike || 0) - dt);
  const pressed = I.press; if (!J.perch) M.step(dt, K); I.press = pressed; story.step(dt, I); I.press = false; body(dt); errata.step(dt, J); camera(dt, I); fx.step(dt, cam, hand); J.sound.mood({ speed: M.speed, mode: M.mode, dive: M.dive, inks: press.inkB, y: M.p.y, dt });
}

// ---------- the page ----------
let ratio = Math.min(devicePixelRatio || 1, 2) * (Q.get('q') === 'low' ? .6 : 1), samples = 4, slow = 0, last = 0; const size = () => { const w = innerWidth, h = innerHeight, W = Math.max(2, Math.round(w * ratio)), H = Math.max(2, Math.round(h * ratio)); renderer.setPixelRatio(1); renderer.setSize(W, H, false); press.size(W, H, samples); cam.aspect = w / h; cam.updateProjectionMatrix(); }; addEventListener('resize', size); if (ratio * ratio * innerWidth * innerHeight > 2.6e6) ratio = Math.sqrt(2.6e6 / innerWidth / innerHeight);
J.draw = () => press.render(scene, cam); J.step = step; J.ratio = r => { ratio = r; size(); }; J.say = say; J.body = body;
J.start = () => { if (J.phase !== 'menu') return; J.phase = 'play'; J.screen.play(); J.sound.turnOn(); story.begin(); }; J.pause = (k = !J.paused) => { if (J.phase !== 'play' || k === J.paused || J.ended) return; J.paused = k; J.screen.pause(k); J.sound.pause(k); };
J.sound = createSound(); J.screen = createScreen(J); J.input = createInput(J); const story = J.story = createStory(J); size(); story.menu();
function loop(ts) { requestAnimationFrame(loop); if (J.manual) return; const raw = Math.min(.1, (ts - last) / 1000 || .016); last = ts; if (document.hidden) return; J.fps = chase(J.fps || 60, 1 / raw, 1.5, raw); if (raw > .0235) slow += raw; else slow = Math.max(0, slow - raw * .6); if (slow > 1.6 && ratio > .62) { slow = 0; if (samples > 2) samples = 2; else ratio *= .84; size(); } if (!J.paused) { let t = Math.min(raw, .05) * J.slow; while (t > 1e-4) { const k = Math.min(t, 1 / 45); step(k); t -= k; } } J.draw(); }
J.snap = true; step(.016); nina.resetScarf(); step(.016); J.snap = false; J.draw(); J.ready = true; J.screen.ready(); requestAnimationFrame(loop);
