// Avesso: numbers everyone shares: the size of the world, the waves, and where the islands are.
import * as THREE from '../../shared/three.module.js';
export const R = 90, TAU = Math.PI * 2, V = THREE.Vector3;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, soft = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, chase = (x, y, k, dt) => y + (x - y) * Math.exp(-k * dt);
export const random = seed => { let s = seed >>> 0; const r = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; r.in = (a, b) => a + r() * (b - a); r.pick = l => l[Math.floor(r() * l.length)]; return r; };

// A direction on the globe from a start, a heading and a distance in meters along the great circle.
export const walk = (from, heading, meters) => { const a = meters / R; return from.clone().multiplyScalar(Math.cos(a)).addScaledVector(heading, Math.sin(a)).normalize(); };
export const tangent = (u, v) => v.clone().addScaledVector(u, -v.dot(u)).normalize();

// ---------- waves: plane waves in space, read on the surface of the globe, so there are no poles and no seams ----------
const WAVES = [[1.15, 47, .62, [.8, .2, .57]], [.80, 31, .80, [-.45, .75, .48]], [.52, 21, .98, [.31, -.62, .72]], [.26, 12.5, 1.3, [-.71, -.33, .62]], [.13, 7.2, 1.75, [.12, .66, -.74]]].map(([a, len, w, d], i) => { const k = new V(...d).normalize().multiplyScalar(TAU / len); return { a, k, w: w * 1.45, f: i * 1.7 }; });

// ---------- islands: [name, direction, radius in meters] ----------
const north = new V(0, 1, 0), at = (azimuth, meters) => walk(north, new V(Math.sin(azimuth), 0, Math.cos(azimuth)), meters);
export const ISLANDS = [
  { id: 'dawn', u: at(.05, 118), r: 17, light: 0 },
  { id: 'far', u: at(3.02, 172), r: 19, light: 1 },
  { id: 'high', u: at(1.75, 150), r: 15, light: 2 },
  { id: 'village', u: at(-1.15, 66), r: 20 },
  { id: 'arch', u: at(2.35, 74), r: 9 },
  { id: 'palms', u: at(-2.0, 176), r: 10 },
  { id: 'rocks', u: at(-.55, 205), r: 12 },
];
export const shore = u => { let d = 1e9; for (const i of ISLANDS) d = Math.min(d, Math.acos(clamp(u.dot(i.u), -1, 1)) * R - i.r); return d; };
const calm = d => .16 + .84 * soft(-2, 26, d);
export const wave = (u, t, gain, grad) => { let h = 0; if (grad) grad.set(0, 0, 0); for (const w of WAVES) { const p = (u.x * w.k.x + u.y * w.k.y + u.z * w.k.z) * R + w.w * t + w.f, e = Math.exp(Math.sin(p) - 1) * 2 * w.a; h += e - w.a * .93; if (grad) grad.addScaledVector(w.k, e * Math.cos(p)); } const c = calm(shore(u)) * gain; if (grad) grad.addScaledVector(u, -grad.dot(u)).multiplyScalar(c); return h * c; };

const g = x => x.toFixed(5), g3 = v => `vec3(${g(v.x)}, ${g(v.y)}, ${g(v.z)})`;
export const GLSL_SEA = `
#define R ${g(R)}
uniform float uT, uGain;
float shore(vec3 u) { float d = 1e9; ${ISLANDS.map(i => `d = min(d, acos(clamp(dot(u, ${g3(i.u)}), -1., 1.)) * R - ${g(i.r)});`).join(' ')} return d; }
float calm(float d) { return .16 + .84 * smoothstep(-2., 26., d); }
float wave(vec3 u, float c, out vec3 g) { float h = 0., p, e; g = vec3(0.); ${WAVES.map(w => `p = dot(u, ${g3(w.k)}) * R + ${g(w.w)} * uT + ${g(w.f)}; e = exp(sin(p) - 1.) * ${g(2 * w.a)}; h += e - ${g(w.a * .93)}; g += ${g3(w.k)} * e * cos(p);`).join('\n  ')} g -= u * dot(g, u); g *= c * uGain; return h * c * uGain; }
`;
