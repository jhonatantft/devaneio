// Vertigem: numbers and helpers everyone shares.
import * as THREE from '../../shared/three.module.js';
export { THREE };
export const V = THREE.Vector3, TAU = Math.PI * 2, PI = Math.PI;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, soft = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const chase = (x, y, k, dt) => y + (x - y) * Math.exp(-k * dt), turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export const random = seed => { let s = seed >>> 0; const r = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; r.in = (a, b) => a + r() * (b - a); r.pick = l => l[Math.floor(r() * l.length)]; return r; };
export const hash2 = (i, j) => (Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ 0x5bf03635) >>> 0;

// ---------- the city grid: a block every CELL meters, avenues of STREET meters between them, forever in every direction ----------
export const CELL = 78, STREET = 30, BLOCK = CELL - STREET;
export const SUN = new V(.10, .10, 1).normalize();

// ---------- uniforms every material reads ----------
export const U = { uT: { value: 0 }, uTwos: { value: 0 }, uPit: { value: 0 }, uInks: { value: new V(1, 1, 1) }, uHero: { value: new V() }, uDive: { value: 0 } };

// Colors are painted directly in screen values, not in physical light; above 1 they glow.
export const GLSL = `
precision highp float;
#define SUN vec3(${SUN.toArray().map(v => v.toFixed(4)).join(', ')})
uniform float uT, uTwos, uPit, uDive;
float h11(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * .53 + noise(p * 2.03 + 7.1) * .27 + noise(p * 4.1 + 3.7) * .20; }
// the air: cream at the sun, then orange, magenta, violet and night behind you; the street far below glows too
vec3 air(vec3 d) {
  float s = dot(d, SUN) * .5 + .5; vec3 c = mix(vec3(.07, .10, .30), vec3(.30, .14, .54), smoothstep(.02, .46, s));
  c = mix(c, vec3(.88, .20, .50), smoothstep(.40, .76, s)); c = mix(c, vec3(1.02, .50, .22), smoothstep(.70, .91, s)); c = mix(c, vec3(1.02, .86, .56), smoothstep(.90, .99, s));
  c = mix(c, vec3(.10, .26, .58), smoothstep(.22, .95, d.y) * .75);
  vec3 low = mix(vec3(.96, .30, .42), vec3(1.16, .92, .52), smoothstep(-.55, -.98, d.y)); return mix(c, low, smoothstep(-.12, -.80, d.y) * mix(.62, 1., uDive));
}
vec3 fog(vec3 c, vec3 p, vec3 cam) { vec3 q = p - cam; float l = length(q); vec3 d = q / max(l, .01); float s = max(dot(d, SUN), 0.), k = 1. - exp(-pow(l / mix(mix(330., 215., s * s), 420., uDive), 1.35)); k = max(k, smoothstep(26., -8., p.y + uPit) * .55 * smoothstep(10., 90., l)); return mix(c, air(d), k); }
layout(location = 0) out vec4 oColor; layout(location = 1) out vec4 oData;`;
export const luma = 'dot(c, vec3(.30, .56, .14))';
