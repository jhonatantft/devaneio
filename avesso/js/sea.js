// Avesso: the sea. One sheet of water around the raft that reaches the other side of the world.
import * as THREE from '../../shared/three.module.js';
import { R, TAU, V, ISLANDS, GLSL_SEA, random } from './base.js';
import { GLSL_WARP } from './space.js';
import { GLSL_LIGHT } from './light.js';
const f3 = v => `vec3(${v.x.toFixed(5)}, ${v.y.toFixed(5)}, ${v.z.toFixed(5)})`;

// Tiling ripples: slope in xy, height in z.
export function rippleTexture() {
  const n = 256, H = new Float32Array(n * n), r = random(7), D = new Uint8Array(n * n * 4); for (let i = 0; i < 90; i++) { const kx = Math.round(r.in(-17, 17)), ky = Math.round(r.in(-17, 17)), k = Math.hypot(kx, ky); if (k < 2) continue; const a = 1 / k ** 1.05, f = r() * TAU; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) H[y * n + x] += a * Math.sin((kx * x + ky * y) / n * TAU + f); }
  let m = 0; for (const h of H) m = Math.max(m, Math.abs(h)); const h = (x, y) => H[((y + n) % n) * n + (x + n) % n] / m; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = (y * n + x) * 4; D[o] = 128 + 127 * Math.max(-1, Math.min(1, (h(x + 1, y) - h(x - 1, y)) * 3)); D[o + 1] = 128 + 127 * Math.max(-1, Math.min(1, (h(x, y + 1) - h(x, y - 1)) * 3)); D[o + 2] = 128 + 127 * h(x, y); D[o + 3] = 255; }
  const t = new THREE.DataTexture(D, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export const GLSL_WATER = `
uniform sampler2D uRip; uniform vec3 uRaft; uniform float uLit[3];
const vec3 CYAN = vec3(.10, .92, 1.), AMBER = vec3(1., .56, .20);
vec3 ripple(vec3 u, float scale, vec2 drift) { vec3 x = u * R * scale, w = pow(abs(u), vec3(6.)); w /= w.x + w.y + w.z; vec3 a = texture2D(uRip, x.yz + drift).xyz * 2. - 1., b = texture2D(uRip, x.zx - drift).xyz * 2. - 1., c = texture2D(uRip, x.xy + drift.yx).xyz * 2. - 1.; return vec3(0., a.x, a.y) * w.x + vec3(b.y, 0., b.x) * w.y + vec3(c.x, c.y, 0.) * w.z; }
float froth(vec3 u, float scale, vec2 drift) { vec3 x = u * R * scale, w = pow(abs(u), vec3(6.)); w /= w.x + w.y + w.z; return dot(vec3(texture2D(uRip, x.yz + drift).z, texture2D(uRip, x.zx - drift).z, texture2D(uRip, x.xy + drift.yx).z), w); }
// living light in the water: seen from the other side of the world it is a starry sky
float sparks(vec3 u, float px) { vec3 P = u * R * .34, i = floor(P), f = fract(P); float s = 0.; float h = hash(i + 3.7); if (h > .70) { vec3 c = vec3(hash(i), hash(i + 11.), hash(i + 23.)) * .6 + .2; float rad = clamp(px * .62, .035, .34), d = length(f - c); s = smoothstep(rad, 0., d) * (.5 + .5 * pow(.5 + .5 * sin(uT * (.5 + h * 1.6) + h * 90.), 2.)) * pow((h - .70) / .30, 1.7) * 2.6; } return s; }
float lamps(vec3 u) { float g = 0., d; ${ISLANDS.map(i => `d = (1. - dot(u, ${f3(i.u)})) * R * R * 2.; g += exp(-d / ${(i.r * i.r * 1.9).toFixed(1)}) * ${i.light === undefined ? (i.id === 'village' ? '1.5' : '.16') : `(.45 + 2.6 * uLit[${i.light}])`};`).join(' ')} return g; }
`;
const VERT = `${GLSL_WARP}${GLSL_SEA}
uniform mat3 uAround; varying vec3 vX, vP; varying float vD, vH;
void main() { vec3 u = normalize(uAround * position), g; float c = calm(shore(u)); vH = wave(u, c, g); vX = u * (R + vH); vP = warp(vX, vD); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
const FRAG = `${GLSL_WARP}${GLSL_SEA}${GLSL_LIGHT}${GLSL_WATER}
varying vec3 vX, vP; varying float vD, vH;
vec3 inside(vec3 p, vec3 r) { vec3 o = p - uCenter; float t = max(0., -2. * dot(o, r)); vec3 h = p + r * t, u = normalize(unwarp(h)); float l = lamps(u); vec3 c = vec3(.012, .045, .10) + AMBER * l * .9 + CYAN * sparks(u, .9) * .5; return c * exp(-t * .0050) + nightAir(p, r, t) * .8; }
void main() {
  if (vD < .012) discard;
  vec3 u = normalize(vX), g; float sh = shore(u), c = calm(sh), h = wave(u, c, g), dist = length(vP - uCam), px = dist * .0016, near = exp(-dist / 70.);
  vec3 dn = ripple(u, .060, uT * vec2(.012, .009)) * .9 + ripple(u, .17, uT * vec2(-.021, .017)) * .8 * near + ripple(u, .55, uT * vec2(.05, .032)) * .55 * near * near; dn -= u * dot(dn, u);
  vec3 n = turn(vX, normalize(u - g - dn * .30)), v = normalize(uCam - vP); float nv = max(dot(n, v), 0.); n = normalize(n + v * max(0., .06 - dot(n, v))); vec3 r = reflect(-v, n), up = normalize(vP - uCenter) * mix(1., -1., step(.5, uNight)); r = normalize(r + up * max(0., .03 - dot(r, up)));
  float F = .02 + .98 * pow(1. - nv, 5.); F = mix(F, F * .72, uNight);
  float crest = smoothstep(.2, 2.3, h / max(uGain, .1)) * mix(1., .30, smoothstep(25., 110., dist)), shallow = smoothstep(9., -1., sh), lace = froth(u, .14, uT * vec2(.02, .013)) * .6 + froth(u, .43, uT * vec2(-.03, .02)) * .5;
  // day: clear water that lets the low sun through the crests
  vec3 day = mix(vec3(.006, .085, .170), vec3(.02, .44, .46), shallow); day += vec3(.02, .42, .38) * (crest * .55 + .12) * (.45 + .55 * pow(max(dot(-v, normalize(uSun - up * dot(uSun, up))), 0.), 2.)); day += vec3(.30, .16, .10) * pow(max(dot(n, uSun), 0.), 2.) * .5;
  float s = max(dot(r, uSun), 0.); vec3 glint = vec3(1.6, 1.0, .52) * (pow(s, 420.) * 20. + pow(s, 60.) * .42);
  day = mix(day, daySky(r), F) + glint * (1. - uNight);
  // night: the sea makes its own light where it moves
  vec3 deep = mix(vec3(.006, .022, .060), vec3(.01, .14, .17), shallow), ngt = deep + CYAN * vec3(.30, .72, 1.) * (pow(crest, 3.) * (.05 + 1.1 * pow(smoothstep(.05, .85, lace), 2.)) * .55 + pow(smoothstep(.30, .85, lace), 2.) * .05 * near); ngt = mix(ngt, inside(vP, r), F);
  vec3 toC = uCenter - vP, H = normalize(normalize(toC) + v); ngt += uMoon * vec3(1., .86, .62) * (pow(max(dot(n, H), 0.), 420.) * 2.6 + pow(max(dot(n, H), 0.), 60.) * .05);
  ngt += mix(CYAN, vec3(1., .86, .62), step(.72, hash(floor(u * R * .34) + 9.))) * sparks(u, px) * mix(.35, 6.5, smoothstep(25., 110., dist)); ngt += AMBER * vec3(1., .9, .8) * lamps(u) * mix(.16, .55, smoothstep(30., 140., dist)) * (1. + lace);
  vec3 col = mix(day, ngt, uNight);
  float foam = smoothstep(.62, 1.02, h * .30 + lace * .55) * .75 + smoothstep(.0, .9, sin(sh * 1.5 + uT * 1.1 + lace * 2.4) * .5 + lace * .8 + shallow * 1.1 - 1.05) * shallow + smoothstep(1.3, -.2, sh + lace * .8) * .8; foam = clamp(foam, 0., 1.);
  col = mix(col, mix(vec3(1., .78, .68) * (.60 + .5 * max(dot(n, uSun), 0.)), vec3(.03, .22, .32) + CYAN * (.05 + .16 * lace), uNight), foam * (1. - .45 * uNight));
  vec3 q = vP - uRaft; float a = length(q - up * dot(q, up)); col *= 1. - .42 * smoothstep(2.9, .8, a) * step(abs(dot(q, up)), 40.) * exp(-abs(dot(q, up)) * .12);
  vec3 lq = uLamp - vP; float ld = length(lq); vec3 lh = normalize(lq / ld + v); col += AMBER * uLampOn * (pow(max(dot(n, lh), 0.), 60.) * 3.2 / (1. + ld * ld * .05) + .55 / (2. + ld * ld * .6)) * mix(.12, 1., uNight);
  gl_FragColor = vec4(haze(col, vP), 1.);
}`;
export function createSea(U) {
  const P = [], I = [], seg = 224, radii = [0]; let d = .35; while (d < Math.PI * R - 2.4) { radii.push(d); d += Math.min(2.3, Math.max(.35, d * .045)); } radii.push(Math.PI * R - .01);
  for (const m of radii) for (let j = 0; j < seg; j++) { const a = j / seg * TAU, s = Math.sin(m / R); P.push(Math.sin(a) * s, Math.cos(m / R), Math.cos(a) * s); }
  for (let i = 0; i < radii.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; I.push(a, a + seg, b, b, a + seg, b + seg); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const around = new THREE.Matrix3(), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, uAround: { value: around } }, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide })); m.frustumCulled = false;
  const f = new V(0, 0, 1), r = new V(); m.follow = u => { f.addScaledVector(u, -f.dot(u)).normalize(); r.crossVectors(u, f); around.set(r.x, u.x, f.x, r.y, u.y, f.y, r.z, u.z, f.z); }; return m;
}
