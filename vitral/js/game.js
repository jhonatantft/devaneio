// Vitral: puts the cathedral together: the light, Iris, the ones who left their windows, and the clock that stops when a blade lands.
import { THREE, V, U, clamp, mix, soft, chase, random, WALL, ROSE } from './base.js';
import { paintGlass } from './glass.js';
import { createNave } from './nave.js';
import { createPost } from './post.js';
import { createIris } from './iris.js';
import { createFoes } from './foes.js';
import { createFx } from './fx.js';
import { createArgos } from './argos.js';
import { createFight } from './fight.js';
import { createStory } from './story.js';
import { createInput } from './input.js';
import { createScreen } from './screen.js';
import { createSound } from './sound.js';

const Q = new URLSearchParams(location.search), J = window.J = { phase: 'menu', paused: false, manual: Q.has('test'), time: 0, clock: 0, calm: true, hold: false, fps: 0, on: {} };
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('page'), antialias: false, powerPreference: 'high-performance', alpha: false }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .1, 120);
const glass = paintGlass(renderer); U.tWin.value = glass.windows; U.tRose.value = glass.rose;
const nave = createNave(scene), post = createPost(renderer, scene, cam, nave), iris = createIris(scene, post.casters), foes = createFoes(scene, post.casters), fx = createFx(scene, post.casters), argos = createArgos(scene, post.casters, fx), sound = J.sound = createSound(); Object.assign(J, { renderer, scene, cam, nave, post, iris, foes, fx, argos, U, V });
const fight = J.fight = createFight(J), P = J.P = fight.P, a = new V(), b = new V(), c = new V(), r = random(5), UP = new V(0, 1, 0);

// ---------- the windows: empty while their people are out ----------
const F = U.uFill.value, want = J.want = new Float32Array(8).fill(1), late = new Float32Array(8); F.fill(1); J.out = () => { const n = new Array(8).fill(0); for (const f of foes.list) if (f.alive && (f.state !== 'window' || f.t > 0)) n[f.win]++; return n; };
const windows = dt => { const n = J.out(); for (let i = 0; i < 8; i++) { if (n[i] || J.keep?.[i]) { late[i] = 1.9; F[i] = chase(F[i], 0, 7, dt); } else if (late[i] > 0) late[i] -= dt; else if (F[i] < 1) { const was = F[i]; F[i] = Math.min(1, F[i] + dt * .75); if (was < .35 && F[i] >= .35) sound.home(i); } } };
const pane = f => ({ at: new V(f.side * (WALL - .15), r.in(4.2, 8.6), -28 + f.win * 8 + r.in(-1.3, 1.3)) });
foes.shard = (p, n, col, dir, power, f, dead) => fx.shard(p, n, col, dir, power, f.K.fly ? .09 : .115, dead && r() < .75 ? pane(f) : null, 1.0); fx.on = { tick: (p, v) => sound.tick(v) };

// ---------- what they set off ----------
Object.assign(foes.on, {
  wake: f => { sound.wake(); b.set(-f.side, .1, 0); for (let i = 0; i < 16; i++) fx.shard(a.set(f.pos.x - f.side * .15, r.in(3.2, 6.4), f.pos.z + r.in(-1, 1)), b.clone(), r.pick(f.K.colors.flat()), b, 2, r.in(.05, .12)); }, leap: f => { sound.swing(.6, true); fx.glow(f.pos, [.6, .7, 1], 1.4, .3, .5, 1); },
  land: (f, v) => { sound.land(v); if (v > 3) fx.sparks(a.copy(f.pos).setY(.05), UP, 8, [.7, .8, 1], 4); }, tell: (f, m, t) => { sound.tell(false); fx.glint(f.tip, [1, .35, .2], 1.05, Math.max(.3, t), f.tip); }, strike: (f, m, dir) => fight.strike(dir, m, f), swing: (f, m) => sound.swing(m.slam ? .5 : .75, m.slam || m.bash), slam: (f, m) => { a.copy(f.tip).setY(0); sound.slam(.8); fight.shake = Math.max(fight.shake, .5); fx.ring(a, 2.6, [1, .35, .15], .55); fx.sparks(a, UP, 18, [1, .5, .2], 7); },
  spit: f => { b.copy(P.pos).setY(P.pos.y + 1).sub(f.tip).normalize().multiplyScalar(9.5); fx.dart(f.tip.clone(), b, [1, .4, .2], 'foe', 7, { life: 2.4, turn: 1.1, seek: () => c.copy(P.pos).setY(P.pos.y + .95) }); sound.eye(); }, broken: f => { sound.shatter(.5); fight.stop = .12; fight.shake = .7; fx.ring(f.pos, 2.2, [.5, .7, 1], .5); }, dead: (f, o, mid) => { sound.shatter(f.K.fly ? .4 : .8); fx.light(mid, [1, .8, .6], 3.2, 7, .34); fx.glint(mid, [1, .95, .8], 1.6, .26); fx.sparks(mid, UP, 26, r.pick(f.K.colors.flat()), 9); J.story?.fell(f); },
});
const hush = { dmg: 0 }; Object.assign(argos.on, {
  strike: (x, m, dir) => fight.strike(dir, m, x), tell: (x, m, t) => { if (!m.quiet) fx.glint(argos.beak, [1, .4, .2], 1.7, Math.max(.35, t), argos.beak); sound.tell(!m.quiet); }, swing: () => sound.swing(.45, true), shoot: () => sound.eye(), pillar: p => { sound.beam(); fight.shake = Math.max(fight.shake, .35); fx.light(a.copy(p).setY(1), [1, .5, .25], 8, 8, .4); fx.sparks(a.copy(p).setY(.05), UP, 9, [1, .6, .3], 8); }, crash: x => { sound.slam(1); sound.shatter(.6); fight.shake = 1; fx.burst(a.copy(x.pos).setY(1.6), UP, 22, [[.1, .3, .9], [.05, .6, .5], [1, .7, .2]], 5, .08); }, feather: f => { sound.shatter(.5); fx.light(f.eye, [.4, .9, 1], 2.2, 6, .3); }, stagger: () => { sound.shatter(1); sound.roar(.6); fight.stop = .16; fight.shake = 1; J.story.fallen?.(); }, phase: () => J.story.second(), dead: () => J.story.broke(),
});
Object.assign(J.on, { rank: k => sound.rank(k), perfect: () => J.screen.call('perfect'), rose: () => sound.rose(), down: () => J.story.down() });

// ---------- one step of everything ----------
const none = { x: 0, z: 0, look: [0, 0], press: {}, hold: {} }, mark = new V(); let slow = 1, kept = null; function step(dt) {
  J.clock += dt; const I = J.input; if (!J.manual || J.useInput) I.step(dt); story.step(dt, I); const play = J.phase === 'play' && !J.hold, K = play ? I : none; if (!play) { I.look[0] = I.look[1] = 0; kept = null; } if (J.phase === 'play' && !J.over) J.time += dt;
  const cracked = fight.glass > 0; post.crack = cracked ? Math.min(1, chase(post.crack, .16, 5.5, dt)) : Math.max(0, post.crack - dt * 5); post.gray = chase(post.gray, cracked ? .42 : P.dead ? .7 : 0, cracked ? 14 : 5, dt); post.flash = Math.max(0, post.flash - dt * 2.8); post.hurt = Math.max(0, post.hurt - dt * 2.6); post.zoom = chase(post.zoom, P.act === 'lunge' ? .35 : 0, 9, dt); post.bars = chase(post.bars, J.film ? 1 : 0, 5, dt); if (J.fade !== undefined) post.fade = chase(post.fade, J.fade, J.fadeSpeed || 4, dt);
  U.uRank.value = chase(U.uRank.value, J.rose ?? P.style, J.rose === undefined ? 5 : 1.6, dt); windows(dt);
  if (fight.stop > 0) { kept = Object.assign(kept || {}, K.press); fight.stop -= dt; const k = dt * .06; iris.step(k, { pos: P.pos, yaw: P.yaw, vel: P.vel, speed: 0, air: P.air, vy: P.vel.y, calm: J.calm, look: P.look }); fight.view(dt, K); U.uT.value += dt * .3; hud(dt); return; }
  const t = dt * slow; slow = chase(slow, J.slow ?? 1, 12, dt); U.uT.value += t; if (kept) { K.press = Object.assign(kept, K.press); kept = null; } fight.step(t, K); K.press = {}; const g = t * (cracked ? .16 : 1); foes.step(g, P); if (!argos.away) argos.step(g, P); fx.slow = cracked ? .16 : 1; fx.step(t, D => fight.dart(D)); fight.view(dt, K); hud(dt);
  sound.mood({ rank: Math.floor(P.style), calm: J.calm || J.phase !== 'play', boss: argos.alive && !argos.away, menu: J.phase === 'menu', over: !!J.over, glass: cracked, hurt: post.hurt > .3 || P.dead });
}
const hud = dt => { const T = P.target; if (T && T.ready && J.phase === 'play' && !J.calm) { T.center(mark).project(cam); if (mark.z < 1 && Math.abs(mark.x) < 1 && Math.abs(mark.y) < 1) J.screen.mark(mark.x * .5 + .5, .5 - mark.y * .5); else J.screen.mark(null); } else J.screen.mark(null); J.screen.step(dt, { hp: P.hp / P.max, gauge: P.gauge, style: J.calm ? 0 : P.style, combo: P.combo || 0, boss: argos.alive && !argos.away && J.bar ? argos.hp / argos.max : null }); };

// ---------- the page ----------
let ratio = Math.min(devicePixelRatio || 1, 2) * (Q.get('q') === 'low' ? .6 : 1), samples = 4, late2 = 0, last = 0; const size = () => { const w = innerWidth, h = innerHeight, W = Math.max(2, Math.round(w * ratio)), H = Math.max(2, Math.round(h * ratio)); renderer.setPixelRatio(1); renderer.setSize(W, H, false); post.size(W, H, samples); cam.aspect = w / h; cam.updateProjectionMatrix(); }; addEventListener('resize', size); if (ratio * ratio * innerWidth * innerHeight > 2.3e6) ratio = Math.sqrt(2.3e6 / innerWidth / innerHeight);
J.draw = () => post.render(); J.step = step; J.ratio = (k, s) => { ratio = k; if (s) samples = s; size(); }; J.quality = () => [ratio, samples];
J.start = () => { if (J.phase !== 'menu') return; J.phase = 'play'; J.screen.play(); sound.turnOn(); J.input.lock(); story.begin(); }; J.pause = (k = !J.paused) => { if (J.phase !== 'play' || k === J.paused || J.over || P.dead) return; J.paused = k; J.screen.pause(k); sound.pause(k); if (k) J.input.unlock(); else J.input.lock(); }; J.retry = () => { J.screen.dead(false); J.input.lock(); story.retry(); };
J.screen = createScreen(J); J.input = createInput(J); const story = J.story = createStory(J); size(); story.menu();
function loop(ts) { requestAnimationFrame(loop); if (J.manual) return; const raw = Math.min(.1, (ts - last) / 1000 || .016); last = ts; if (document.hidden) return; J.fps = chase(J.fps || 60, 1 / raw, 1.5, raw); if (raw > .0235) late2 += raw; else late2 = Math.max(0, late2 - raw * .6); if (late2 > 1.6 && ratio > .55) { late2 = 0; if (samples > 2) samples = 2; else ratio *= .85; size(); } if (!J.paused) { let t = Math.min(raw, .05); while (t > 1e-4) { const k = Math.min(t, 1 / 50); step(k); t -= k; } } J.draw(); }
for (let i = 0; i < 40; i++) step(1 / 60); iris.settle(); J.draw(); J.ready = true; J.screen.ready(); requestAnimationFrame(loop);
