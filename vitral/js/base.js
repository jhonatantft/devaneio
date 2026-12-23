// Vitral: numbers, helpers, and the one idea every material shares: light is whatever color the window it came through had.
import * as THREE from '../../shared/three.module.js';
export { THREE };
export const V = THREE.Vector3, M4 = THREE.Matrix4, QT = THREE.Quaternion, TAU = Math.PI * 2, PI = Math.PI;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, soft = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const chase = (x, y, k, dt) => y + (x - y) * Math.exp(-k * dt), turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export const random = seed => { let s = seed >>> 0; const r = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; r.in = (a, b) => a + r() * (b - a); r.pick = l => l[Math.floor(r() * l.length)]; return r; };

// ---------- the church, in meters: eight bays of 8 along z, the great rose at the far end (+z), the moon on the -x side ----------
export const WALL = 9.2, BAY = 8, Z0 = -32, Z1 = 32, ROSE = { z: 33.4, y: 13.4, r: 6.1 }, FLOOR = { x: 7.0, z0: -29, z1: 20 };
export const MOON = new V(.78, -.60, .18).normalize(), RAY = new V(0, -.46, -.888).normalize();

const none = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); none.needsUpdate = true;
export const U = {
  uT: { value: 0 }, uMoon: { value: 1 }, uRank: { value: 0 }, uFill: { value: new Float32Array(8) }, uDawn: { value: 0 }, tWin: { value: none }, tRose: { value: none },
  tSh: { value: none }, tSh2: { value: none }, mSh: { value: new M4() }, mSh2: { value: new M4() }, uLp: { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, -99, 0, .01)) }, uLc: { value: Array.from({ length: 5 }, () => new V()) },
};

export const NOISE = `
float h11(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float h31(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float noise3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float fbm(vec2 p) { return noise(p) * .53 + noise(p * 2.03 + 7.1) * .27 + noise(p * 4.1 + 3.7) * .20; }
`;
const f = v => v.toFixed(4), v3 = v => `vec3(${f(v.x)}, ${f(v.y)}, ${f(v.z)})`;
// A point asks each window: which pane do I see the moon through? The answer is its light. No light source is ever placed by hand.
export const LIGHT = `
precision highp float;
#define MOON ${v3(MOON)}
#define RAY ${v3(RAY)}
#define WALL ${f(WALL)}
uniform float uT, uMoon, uRank, uDawn, uFill[8]; uniform sampler2D tWin, tRose, tSh, tSh2; uniform mat4 mSh, mSh2; uniform vec4 uLp[5]; uniform vec3 uLc[5];
${NOISE}
// at dawn the same glass is lit from behind by the sun
vec3 day(vec3 c) { return mix(c, (c * .72 + dot(c, vec3(.3, .5, .2)) * vec3(.42, .27, .10)) * vec3(1.55, 1.16, .76), uDawn); }
vec3 pane(vec2 q, float lod) {
  float b = (q.x + 32.) / 8., i = floor(b); vec2 u = vec2((b - i - .5) * 1.7391 + .5, (q.y - 3.) / 11.6);
  if (i < 0. || i > 7. || u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) return vec3(0.);
  vec4 t = textureLod(tWin, vec2((mod(i, 4.) + u.x) * .25, u.y), lod); return mix(t.rgb * t.rgb * 1.25, vec3(.50, .66, .98), t.a * (1. - uFill[int(i)]));
}
vec3 rose(vec2 q, float lod) {
  vec2 u = (q - vec2(0., ${f(ROSE.y)})) / ${f(ROSE.r)}; float r = length(u); if (r > 1.) return vec3(0.); vec4 t = textureLod(tRose, u * .5 + .5, lod); vec3 c = t.rgb * t.rgb;
  float lit = smoothstep(.02, -.02, r - uRank * .2); return c * mix(.05, 1.35, lit) * (1. - t.a) * (1. + uDawn * .6);
}
float veil(sampler2D m, mat4 M, vec3 p) { vec3 q = (M * vec4(p, 1.)).xyz; if (q.x < .01 || q.y < .01 || q.x > .99 || q.y > .99 || q.z > .999) return 1.; float s = 0., z = q.z - .0022; vec2 e = 1.1 / vec2(textureSize(m, 0)); s += step(z, textureLod(m, q.xy + e * vec2(.4, 1.), 0.).r); s += step(z, textureLod(m, q.xy + e * vec2(-1., .4), 0.).r); s += step(z, textureLod(m, q.xy + e * vec2(-.4, -1.), 0.).r); s += step(z, textureLod(m, q.xy + e * vec2(1., -.4), 0.).r); return s * .25; }
vec3 moonAt(vec3 p, float lod) { float t = (p.x + WALL) / MOON.x; vec3 q = p - MOON * t; return day(pane(q.zy, .3 + t * .10 + lod)) * 3.6 * uMoon; }
vec3 roseAt(vec3 p, float lod) { float t = (p.z - ${f(ROSE.z)}) / RAY.z; vec3 q = p - RAY * t; return day(rose(q.xy, 1. + t * .075 + lod)) * (2.3 + uDawn * .5); }
// what a ray sees when it leaves p: the two walls of windows and the rose, in their right places
vec3 around(vec3 p, vec3 r, float lod) {
  vec3 c = mix(vec3(.006, .008, .022), vec3(.020, .024, .055), smoothstep(-.4, .9, r.y)); c += vec3(.30, .13, .035) * exp(-abs(r.y + .02) * 9.) * .22;
  float s = r.x < 0. ? -1. : 1., k = max(abs(r.x), .02), g = max(r.z, .02); vec3 q = p + r * ((WALL - p.x * s) / k), w = p + r * ((${f(ROSE.z)} - p.z) / g); float l1 = lod, l2 = lod;
#ifndef VERTEX
  vec2 e = fwidth(q.zy), h = fwidth(w.xy); l1 = max(lod, log2(max(max(e.x, e.y) * 111., 1.)) + .3); l2 = max(lod, log2(max(max(h.x, h.y) * 84., 1.)) + .3);
#endif
  c += pane(q.zy, l1) * (s < 0. ? vec3(3.4 * uMoon) : vec3(.13, .16, .26)) * smoothstep(.02, .08, abs(r.x)); c += rose(w.xy, l2) * 3.4 * smoothstep(.02, .08, r.z); return c;
}
float ggx(float nh, float a) { a = max(a * a, .002); float d = nh * nh * (a * a - 1.) + 1.; return a * a / (3.1416 * d * d); }
vec3 one(vec3 l, vec3 c, vec3 n, vec3 v, vec3 alb, vec3 f0, float ro) { float k = max(dot(n, l), 0.); vec3 h = normalize(l + v); float s = ggx(max(dot(n, h), 0.), ro) * .25 / max(mix(max(dot(n, v), .05), 1., ro * .5), .06); vec3 F = f0 + (1. - f0) * pow(clamp(1. - dot(v, h), 0., 1.), 5.); return c * k * (alb + min(F * s, vec3(6.))); }
vec3 candle(vec3 p, vec3 n) { float z = clamp(round(p.z / 8.) * 8., -32., 32.); vec3 c = vec3(0.); for (int i = 0; i < 2; i++) { vec3 q = vec3(i == 0 ? -7.45 : 7.45, 1.05, z) - p; float d = dot(q, q); c += vec3(1., .43, .12) * (.55 + .45 * dot(n, q) / sqrt(d + .01)) * (1.05 + .12 * sin(uT * 11. + z + float(i) * 3.) * sin(uT * 7.3 + z)) * exp(-d * .035) / (1. + d * .9); } return max(c, 0.) * 1.4; }
#ifndef VERTEX
vec3 lit(vec3 p, vec3 n, vec3 v, vec3 alb, float ro, float me, float ao) {
  vec3 dn = fwidth(n); ro = min(1., sqrt(ro * ro + min(dot(dn, dn) * .6, .4))); vec3 f0 = mix(vec3(.04), alb, me), d = alb * (1. - me), c; float up = n.y * .5 + .5;
  vec3 low = moonAt(vec3(p.x, 0., p.z) + n * vec3(1.4, 0., 1.4), 4.2) + roseAt(vec3(p.x, 0., p.z), 4.) * .8;
  c = d * ao * (mix(vec3(.016, .014, .026), vec3(.030, .038, .085), up) + uDawn * mix(vec3(.05, .032, .018), vec3(.13, .085, .045), up) + low * .085 * (1. - up * .75) * exp(-p.y * .16) + candle(p, n) * .5);
  c += one(-MOON, moonAt(p, 0.) * veil(tSh, mSh, p + n * .016), n, v, d, f0, ro); c += one(-RAY, roseAt(p, 0.) * veil(tSh2, mSh2, p + n * .016), n, v, d, f0, ro);
  for (int i = 0; i < 5; i++) { vec3 q = uLp[i].xyz - p; float l = length(q), k = max(1. - l / uLp[i].w, 0.); if (k > 0.) c += one(q / l, uLc[i] * k * k, n, v, d, f0, max(ro, .25)); }
  float fr = pow(clamp(1. - dot(n, v), 0., 1.), 5.); vec3 F = f0 + (max(vec3(1. - ro), f0) - f0) * fr; c += around(p, reflect(-v, n), 1.5 + ro * 6.5) * F * ao * (1. - ro * .55); return c;
}
#endif
// people carry a little light of their own, so they read against the dark from any side
vec3 kept(vec3 n, vec3 v, vec3 c, float ro, float me) { vec3 h = normalize(v + vec3(0., .75, 0.)); float d = max(dot(n, h), 0.), e = pow(clamp(1. - max(dot(n, v), 0.), 0., 1.), 3.); return c * vec3(.62, .68, .95) * (.07 + .33 * d) + pow(d, mix(26., 5., ro)) * mix(vec3(.030), c * .4, me) * (1.1 - ro) + e * (vec3(.10, .14, .32) * .55 + max(n.y, 0.) * .06); }
vec3 haze(vec3 c, vec3 p) { float l = distance(p, cameraPosition); return mix(c, mix(vec3(.010, .013, .034), vec3(.10, .064, .036), uDawn), 1. - exp(-l * .013)); }
`;
export const shader = (vertexShader, fragmentShader, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader: LIGHT + fragmentShader, ...o, uniforms: { ...U, ...(o.uniforms || {}) } });
export const QUALITY = new URLSearchParams(location.search).get('q') === 'low' || matchMedia('(pointer: coarse)').matches ? 'low' : 'high';
