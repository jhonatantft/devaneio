// Avesso: the sky of the planet, its stars, and the clouds that both sides of the world share.
import * as THREE from '../../shared/three.module.js';
import { R, TAU, V, random, walk, tangent } from './base.js';
import { GLSL_WARP } from './space.js';
import { GLSL_LIGHT } from './light.js';
export function createSky(U) {
  const G = new THREE.Group(), dome = new THREE.Mesh(new THREE.IcosahedronGeometry(900, 4), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: 'varying vec3 vR; void main() { vR = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.); }', fragmentShader: `${GLSL_LIGHT}
varying vec3 vR; uniform float uT;
float stars(vec3 r, float k) { vec3 p = r * k, i = floor(p), f = fract(p) - .5; float h = hash(i); return h > .965 ? smoothstep(.16, .0, length(f - (vec3(hash(i + 5.), hash(i + 9.), hash(i + 13.)) - .5) * .5)) * (h - .965) * 34. * (.6 + .4 * sin(uT * 2. * h * 3. + h * 400.)) : 0.; }
float fbm(vec3 p) { float a = 0., w = .5; for (int i = 0; i < 4; i++) { vec3 f = floor(p), t = fract(p); t = t * t * (3. - 2. * t); a += w * mix(mix(mix(hash(f), hash(f + vec3(1, 0, 0)), t.x), mix(hash(f + vec3(0, 1, 0)), hash(f + vec3(1, 1, 0)), t.x), t.y), mix(mix(hash(f + vec3(0, 0, 1)), hash(f + vec3(1, 0, 1)), t.x), mix(hash(f + vec3(0, 1, 1)), hash(f + vec3(1)), t.x), t.y), t.z); p = p * 2.03 + 7.1; w *= .5; } return a; }
void main() {
  vec3 r = normalize(vR), o = uCam - uCenter; float l = length(o), h = max(l - uRad, 0.); vec3 up = o / l; float dip = -sqrt(1. - sq(uRad / (uRad + h))), e = clamp((dot(r, up) - dip) / (1. - dip), 0., 1.), dark = mix(smoothstep(.25, .8, e), 1., 1. - exp(-h * .024));
  vec3 c = daySky(r); float s = dot(r, uSun); c = mix(c, vec3(4.6, 2.3, .92), smoothstep(.99665, .99700, s)); c += GOLD * smoothstep(.985, .9966, s) * .5;
  vec3 q = r * vec3(3., 3., 3.) + up * dot(r, up) * 9.; float veil = smoothstep(.50, .78, fbm(q + uT * .006)) * smoothstep(.02, .12, e) * smoothstep(.62, .2, e); c = mix(c, mix(vec3(.80, .36, .52), vec3(1.35, .74, .42), pow(max(s, 0.), 3.)), veil * .62);
  float milk = fbm(r * 4. + 3.) * exp(-sq(dot(r, normalize(vec3(.5, .3, -.8)))) * 9.); c += dark * (stars(r, 90.) + stars(r, 47.) * 1.6) * vec3(.9, .95, 1.1) + dark * milk * vec3(.20, .16, .34) * .8;
  gl_FragColor = vec4(mix(c, nightAir(uCam, r, 160.), uNight), 1.);
}` })); dome.frustumCulled = false; dome.renderOrder = -10; G.add(dome);

  // clouds: soft puffs lit like little spheres
  const r = random(21), n = 34, pos = [], size = []; for (let i = 0; i < n; i++) { const a = r() * TAU, y = r.in(-1, 1), s = Math.sqrt(1 - y * y), u = new V(Math.cos(a) * s, y, Math.sin(a) * s), t = tangent(u, new V(r() - .5, r() - .5, r() - .5)), b = new V().crossVectors(u, t), h = r.in(15, 27), w = r.in(.7, 1.5); const m = 9 + r() * 8 | 0; for (let k = 0; k < m; k++) { const x = (k / (m - 1) - .5) * 15 * w, e = 1 - Math.abs(x) / (8.5 * w), p = walk(walk(u, t, x), b, r.in(-2.4, 2.4) * w); p.multiplyScalar(R + h + r.in(-.3, 1.5) * e * w); pos.push(p.x, p.y, p.z); size.push((1.7 + 2.9 * e * r.in(.6, 1)) * w); } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(pos), 3)); g.setAttribute('iSize', new THREE.InstancedBufferAttribute(new Float32Array(size), 1)); g.instanceCount = size.length;
  const c = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: `${GLSL_WARP} attribute vec3 iPos; attribute float iSize; varying vec2 vQ; varying vec3 vP; varying float vA, vS;
void main() { float d; vec3 p = warp(iPos, d); float k = iSize * clamp(1. / d, .2, 6.); vec4 m = viewMatrix * vec4(p, 1.); m.xy += position.xy * k; vQ = position.xy; vP = p; vS = fract(iSize * 7.3); vA = smoothstep(.10, .24, d) * smoothstep(2., 9., -m.z); gl_Position = projectionMatrix * m; }`, fragmentShader: `${GLSL_LIGHT} varying vec2 vQ; varying vec3 vP; varying float vA, vS; uniform sampler2D uRip; uniform float uT;
void main() { float l = dot(vQ, vQ); vec2 w = texture2D(uRip, vQ * .11 + vS + uT * .002).xy - .5; l += (w.x + w.y) * .55; if (l > 1.) discard; vec3 n = normalize(transpose(mat3(viewMatrix)) * vec3(vQ, sqrt(max(0., 1. - l)))); float a = smoothstep(1., .25, l) * vA * mix(.60, .42, uNight);
  vec3 up = normalize(uCam - uCenter); float s = dot(n, uSun) * .5 + .5; vec3 day = mix(vec3(.46, .32, .66), vec3(1.40, .84, .56), smoothstep(.30, .85, s)) + vec3(.10, .12, .2) * dot(n, up); vec3 m = normalize(uCenter - vP), ngt = vec3(.050, .062, .17) + vec3(.03, .12, .19) * (.5 - .5 * dot(n, m)) + uMoon * vec3(1., .84, .6) * pow(dot(n, m) * .5 + .5, 2.) * .9;
  gl_FragColor = vec4(haze(mix(day, ngt, uNight), vP), a); }` })); c.frustumCulled = false; c.renderOrder = 5; G.add(c); G.clouds = c; G.dome = dome; return G;
}
