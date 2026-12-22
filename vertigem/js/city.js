// Vertigem: an endless city. Every block is invented from its coordinates, so nothing is stored and it never ends.
import { THREE, V, U, GLSL, CELL, STREET, BLOCK, random, hash2, clamp } from './base.js';
import { createPosters } from './posters.js';

const RADIUS = 6, MAX = { box: 3400, line: 3600, sign: 700 };

// ---------- what stands on a block ----------
function plan(i, j) {
  const r = random(hash2(i, j)), x0 = i * CELL + STREET / 2, z0 = j * CELL + STREET / 2, C = { solid: [], deco: [], lines: [], signs: [], i, j }, W = BLOCK;
  const wave = .5 + .5 * Math.sin(i * 1.37 + j * .61) * Math.cos(j * .83 - i * .29), tall = 84 + 96 * wave ** 1.3 + r() * 58, look = () => ({ seed: r(), style: Math.floor(r() * 5), hue: r(), lit: r.in(.12, .5) });
  const put = (x, z, w, d, h, L, y0 = 0) => { const b = { x0: x0 + x, x1: x0 + x + w, z0: z0 + z, z1: z0 + z + d, y0, y1: h, ...L }; C.solid.push(b); return b; }, kind = r();
  if (kind < .42) { const L = look(), a = r.in(5, 8), b = r.in(5, 8); put(0, 0, W, W, tall * r.in(.36, .52), L); put(a, a, W - 2 * a, W - 2 * a, tall * r.in(.70, .84), L); put(a + b, a + b, W - 2 * (a + b), W - 2 * (a + b), tall * 1.08, L); }
  else if (kind < .72) { const k = r.in(18, 27), L = look(), M = look(); if (r() < .5) { put(0, 0, k, W, tall, L); put(k + 2, r.in(0, 6), W - k - 2, W - 8, tall * r.in(.55, .92), M); } else { put(0, 0, W, k, tall, L); put(r.in(0, 6), k + 2, W - 8, W - k - 2, tall * r.in(.55, .92), M); } }
  else for (const [x, z] of [[0, 0], [25, 0], [0, 25], [25, 25]]) put(x + r.in(0, 1.5), z + r.in(0, 1.5), 21.5, 21.5, tall * r.in(.52, 1.12), look());
  dress(C, r); return C;
}
/** Roof clutter, posters and the loose construction lines that run past the corners of each building. */
function dress(C, r) {
  for (const b of C.solid) {
    const w = b.x1 - b.x0, d = b.z1 - b.z0, plain = { seed: r(), style: 5, hue: b.hue, lit: 0 }, box = (x, z, sx, sz, y, h, o = plain) => C.deco.push({ x0: x, x1: x + sx, z0: z, z1: z + sz, y0: y, y1: y + h, ...o });
    box(b.x0 - .5, b.z0 - .5, w + 1, d + 1, b.y1 - 1.4, 1.9); if (b.y1 > 60 && b.style !== 3) box(b.x0 - .35, b.z0 - .35, w + .7, d + .7, b.y1 * r.in(.55, .75), .9);
    for (let k = 0; k < 3; k++) { const s = r.in(2, 5); box(r.in(b.x0 + 2, b.x1 - 7), r.in(b.z0 + 2, b.z1 - 7), s, s * r.in(.7, 1.4), b.y1, r.in(1.4, 5)); } if (r() < .4) { const x = r.in(b.x0 + 4, b.x1 - 5), z = r.in(b.z0 + 4, b.z1 - 5); box(x, z, .5, .5, b.y1, r.in(12, 34)); }
    const tint = r.pick([0, 1, 2, 3]), L = (x, y, z, sx, sy, sz) => C.lines.push({ x, y, z, sx, sy, sz, tint, seed: r() });
    for (const [x, z] of [[b.x0, b.z0], [b.x1, b.z0], [b.x0, b.z1], [b.x1, b.z1]]) if (r() < .7) { const over = r.in(3, 15), h = Math.min(b.y1, r.in(40, 160)); L(x, b.y1 - h, z, .13, h + over, .13); }
    for (const z of [b.z0, b.z1]) if (r() < .75) { const o = r.in(3, 9), q = r.in(2, 8); L(b.x0 - o, b.y1 + .5, z, w + o + q, .13, .13); } for (const x of [b.x0, b.x1]) if (r() < .75) { const o = r.in(3, 9), q = r.in(2, 8); L(x, b.y1 + .5, b.z0 - o, .13, .13, d + o + q); }
  }
  // posters on the avenue sides, and blade signs that stick out over the void
  const X0 = C.i * CELL + STREET / 2, Z0 = C.j * CELL + STREET / 2; for (let side = 0; side < 4; side++) for (let k = 0; k < 3; k++) {
    if (r() < .30) continue; const along = r.in(5, BLOCK - 5), y = 18 + k * 34 + r.in(0, 22), px = side === 0 ? X0 : side === 1 ? X0 + BLOCK : X0 + along, pz = side === 2 ? Z0 : side === 3 ? Z0 + BLOCK : Z0 + along;
    const b = C.solid.find(b => px >= b.x0 - .6 && px <= b.x1 + .6 && pz >= b.z0 - .6 && pz <= b.z1 + .6 && b.y1 > y + 14 && (side === 0 ? px - b.x0 < 1 : side === 1 ? b.x1 - px < 1 : side === 2 ? pz - b.z0 < 1 : b.z1 - pz < 1)); if (!b) continue;
    const blade = r() < .42, wide = blade ? r.in(3.4, 5.4) : r.in(9, 17), high = blade ? r.in(12, 24) : wide * r.in(.55, 1.15), n = [[-1, 0], [1, 0], [0, -1], [0, 1]][side], out = blade ? wide / 2 + .5 : .8;
    C.signs.push({ x: px + n[0] * out, y: y + high / 2, z: pz + n[1] * out, w: wide, h: high, n, blade, art: Math.floor(r() * 16), seed: r() });
  }
}

// ---------- instanced geometry ----------
const unitBox = () => { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, .5, 0); return g; };
const instanced = (geo, n, attrs, mat, scene) => { const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, geo.attributes[k]); const A = {}; for (const k in attrs) { A[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * attrs[k]), attrs[k]); A[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, A[k]); } g.instanceCount = 0; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; scene.add(m); return { g, A, m }; };
const material = (vertex, fragment, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...U, ...(o.uniforms || {}) }, vertexShader: 'precision highp float; uniform float uT, uTwos, uPit, uDive;\n' + vertex, fragmentShader: GLSL + fragment, ...(o.set || {}) });

const FACADE = `
in vec3 vP; in vec3 vN; in vec2 vM, vF; flat in vec4 vL; flat in float vId;
uniform vec3 uEye;
float bar(float x, float a, float b, float w) { float f = fract(x), s = clamp((f - a) / w + .5, 0., 1.) - clamp((f - b) / w + .5, 0., 1.); return mix(s, b - a, smoothstep(.45, 1.3, w)); }
vec3 paint(float h) { return h < .18 ? vec3(.47, .20, .50) : h < .34 ? vec3(.66, .17, .30) : h < .50 ? vec3(.17, .20, .56) : h < .66 ? vec3(.08, .40, .50) : h < .82 ? vec3(.78, .32, .22) : vec3(.55, .38, .66); }
vec3 bulb(float h) { return h < .46 ? vec3(1.30, .92, .42) : h < .66 ? vec3(1.30, .52, .26) : h < .82 ? vec3(.45, 1.10, 1.25) : h < .93 ? vec3(1.25, .34, .72) : vec3(1.25, 1.2, 1.05); }
void main() {
  vec3 V = uEye - vP; float l = length(V); V /= l; vec3 N = normalize(vN); float style = vL.y, roof = step(.5, abs(N.y)); vec3 alb = paint(vL.z), c;
  // light from the air around: warm on whatever leans to the sun, violet on the rest
  float key = dot(N, SUN); vec3 irr = air(normalize(N * .9 + SUN * .55)) * (.62 + .5 * max(key, 0.)) + vec3(.10, .06, .20); float up = clamp(vP.y / 190., 0., 1.); irr *= mix(1.16, .84, up);
  if (roof > .5) { c = alb * mix(vec3(.42, .30, .62), vec3(1.1, .62, .5), .5) * (.7 + .3 * step(.5, fract((vP.x + vP.z) * .12))); }
  else {
    vec2 m = vM, W = style < 1. ? vec2(3.0, 3.6) : style < 2. ? vec2(9.0, 3.5) : style < 3. ? vec2(1.9, 7.2) : style < 4. ? vec2(4.0, 3.9) : style < 5. ? vec2(4.6, 4.2) : vec2(1e3);
    vec2 q = m / W, w = fwidth(q) + 1e-4, id = floor(q); vec4 e = style < 1. ? vec4(.20, .80, .24, .80) : style < 2. ? vec4(.03, .97, .30, .82) : style < 3. ? vec4(.22, .78, .05, .95) : style < 4. ? vec4(.035, .965, .04, .96) : vec4(.24, .70, .30, .84);
    float win = style > 4.5 ? 0. : bar(q.x, e.x, e.y, w.x) * bar(q.y, e.z, e.w, w.y), far = smoothstep(.5, 1.6, max(w.x, w.y));
    // flat blocks of a second color, the way a poster artist breaks a big wall
    vec2 B = floor(m / vec2(11., 21.) + vL.x * 7.); float bl = h21(B + vL.x * 91.); vec3 wall = mix(alb, paint(fract(vL.z + .37)), step(.80, bl) * .8) * (.86 + .22 * step(.5, h21(B.yx + 3.)));
    c = wall * irr * 1.18; float seam = 1. - bar(q.y, .07, .97, w.y); c *= 1. - .30 * seam * (1. - far);
    // screen dots printed on the wall itself
    vec2 dq = m / 1.15; vec2 dg = fract(dq + vec2(.5 * mod(floor(dq.y), 2.), 0.)) - .5; float dw = fwidth(dq.x), dr = .12 + .34 * smoothstep(.2, .9, noise(m * .045 + vL.x * 40.)), dt = smoothstep(dr + dw, dr - dw, length(dg)) * (1. - smoothstep(.35, .8, dw)); c = mix(c, c * 1.38 + vec3(.05, .01, .06), dt * .55 * step(.35, bl));
    // glass: a bent sky and the shapes of a city that is not there
    vec3 R = reflect(-V, N); float az = atan(R.x, R.z) * 9., sil = step(R.y, -.05 + .55 * h11(floor(az) + vL.x * 13.) * (.4 + .6 * h11(floor(az * 3.) + 5.))); vec3 mir = air(R) * mix(1., .48, sil); float fres = pow(1. - max(dot(N, V), 0.), 3.);
    vec3 glass = mix(vec3(.10, .07, .26) * (.6 + irr), mir, style > 2.5 && style < 3.5 ? .42 + .5 * fres : .16 + .55 * fres);
    // lights at home, in clusters
    float cl = noise(id * vec2(.23, .31) + vL.x * 77.), on = step(1. - vL.w * (.35 + 1.25 * cl), h21(id + vL.x * 313.)); vec3 lamp = bulb(h21(id * 1.7 + vL.x * 17.)); float part = .72 + .28 * step(.5, fract(q.y * 3.)); vec3 avg = mix(glass, vec3(1.2, .82, .46), vL.w * .42);
    c = mix(c, mix(mix(glass, lamp * part, on), avg, far), win);
    // the drawn edge
    vec2 g = min(vF * .5 - abs(m - vec2(vF.x * .5, 0.)), vec2(1e3)); float ed = smoothstep(.34 + fwidth(m.x), .30, g.x) * smoothstep(260., 40., l); c = mix(c, air(normalize(N + SUN)) * 1.10 + .10, ed * .62);
  }
  float shade = ${'dot(c, vec3(.30, .56, .14))'}; c = fog(c, vP, uEye); oColor = vec4(c, 1.); oData = vec4(l, vId + dot(abs(N), vec3(.11, .23, .37)), 0., shade);
}`;

export function createCity(scene) {
  const M = {}, cache = new Map(), special = new Map(), eye = { value: new V() }, posters = createPosters(); M.eye = eye.value;
  M.cell = (i, j) => { const k = i + ',' + j; let c = special.get(k) || cache.get(k); if (!c) { if (cache.size > 900) cache.clear(); cache.set(k, c = plan(i, j)); } return c; };
  const facade = material(`in vec3 iA, iB; in vec4 iC; out vec3 vP; out vec3 vN; out vec2 vM, vF; flat out vec4 vL; flat out float vId;
void main() { float base = abs(iA.y) < .4 ? -uPit : iA.y, top = iA.y + iB.y; vec3 p = vec3(iA.x + position.x * iB.x, mix(base, top, position.y), iA.z + position.z * iB.z); vP = p; vN = normal; bool sx = abs(normal.x) > .5; vM = vec2(sx ? (position.z + .5) * iB.z : (position.x + .5) * iB.x, p.y); vF = vec2(sx ? iB.z : iB.x, iB.y); vL = iC; vId = fract(iC.x * 57.31 + iA.x * .013 + iA.z * .017); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`, FACADE, { uniforms: { uEye: eye } });
  const line = material(`in vec3 iA, iB; in vec2 iC; out vec3 vP; flat out vec2 vL; void main() { vec3 p = iA + (position + vec3(.5, 0., .5)) * iB; float l = distance(p, cameraPosition), f = clamp(l / 90., 1., 4.); p += normal * .06 * (f - 1.) * vec3(lessThan(iB, vec3(.2))); vP = p; vL = iC; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    `in vec3 vP; flat in vec2 vL; uniform vec3 uEye; void main() { vec3 c = vL.x < .5 ? vec3(1.15, .95, .80) : vL.x < 1.5 ? vec3(.35, 1.05, 1.15) : vL.x < 2.5 ? vec3(1.20, .32, .66) : vec3(1.25, .95, .25); float l = distance(vP, uEye); c = fog(c, vP, uEye); if (l > 330. || l < 4. + 5. * h21(floor(gl_FragCoord.xy / 3.)) || h21(vec2(floor((vP.x + vP.y + vP.z) * .35), vL.y * 91. + floor(uTwos * .25))) > .93) discard; oColor = vec4(c, 1.); oData = vec4(l, .5, .3, 1.); }`, { uniforms: { uEye: eye } });
  const sign = material(`in vec3 iA; in vec2 iB; in vec4 iC; in vec2 iN; out vec3 vP; out vec3 vN; out vec2 v; flat out vec4 vL; void main() { bool blade = iC.y > .5; vec3 n = vec3(iN.x, 0., iN.y), t = blade ? n : vec3(n.z, 0., -n.x), k = blade ? vec3(-n.z, 0., n.x) : n; vec3 q = position - vec3(0., .5, 0.); vec3 p = iA + t * q.x * iB.x + vec3(0., q.y * iB.y, 0.) + k * q.z * (blade ? .7 : .8); vP = p; vN = t * normal.x + vec3(0., normal.y, 0.) + k * normal.z; vec3 K = k * normal.z; v = vec2(dot(t, vec3(K.z, 0., -K.x)) * q.x + .5, uv.y); vL = vec4(iC.x, abs(normal.z), iC.z, iC.y); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    `in vec3 vP; in vec3 vN; in vec2 v; flat in vec4 vL; uniform vec3 uEye; uniform sampler2D tArt; void main() { vec3 c = vec3(.10, .05, .16); vec2 b = min(v, 1. - v); if (vL.y > .5) { vec2 a = vec2(mod(vL.x, 4.), floor(vL.x / 4.)); vec3 t = texture(tArt, (a + clamp(v, .012, .988)) / 4.).rgb; float buzz = h21(vec2(floor(uT * 9.), vL.z * 99.)) > .985 ? .45 : 1.; c = t * .98 * buzz; } float l = distance(vP, uEye); float sh = dot(c, vec3(.3, .56, .14)); c = mix(c, fog(c, vP, uEye), .82); oColor = vec4(c, 1.); oData = vec4(l, fract(vL.z * 31.7) + vL.y * .2, .1, sh); }`, { uniforms: { uEye: eye, tArt: { value: posters } } });
  const B = instanced(unitBox(), MAX.box, { iA: 3, iB: 3, iC: 4 }, facade, scene), L = instanced(unitBox(), MAX.line, { iA: 3, iB: 3, iC: 2 }, line, scene), S = instanced(unitBox(), MAX.sign, { iA: 3, iB: 2, iC: 4, iN: 2 }, sign, scene);

  // ---------- the street, with its rivers of headlights ----------
  const street = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), material('out vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.)).xyz; vP.y = -uPit; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }', `in vec3 vP; uniform vec3 uEye;
float cars(float a, float x, float s) { float lane = floor(x / 3.4), f = fract(x / 3.4) - .5, k = h11(lane * 7.3 + s * 3.1), v = (k > .5 ? 1. : -1.) * (13. + 9. * k), u = (a + v * uT) / 34., i = floor(u); return smoothstep(.34, .10, abs(f)) * smoothstep(.55, .0, abs(fract(u) - .5) * (1.6 + 2. * h11(i + lane * 13.))) * step(.32, h11(i * 1.3 + lane * 5. + s)); }
void main() { vec2 g = vP.xz / ${CELL.toFixed(1)}, f = (fract(g + .5) - .5) * ${CELL.toFixed(1)}, id = floor(g + .5); float w = ${(STREET / 2).toFixed(1)}; vec3 c = vec3(.16, .09, .26); float l = distance(vP, uEye);
  if (abs(f.x) < w) { float k = cars(vP.z, f.x + 40., id.x); c += (f.x > 0. ? vec3(1.3, .9, .5) : vec3(1.35, .22, .30)) * k * 1.2; } if (abs(f.y) < w) { float k = cars(vP.x, f.y + 40., id.y + 9.); c += (f.y > 0. ? vec3(1.3, .9, .5) : vec3(1.35, .22, .30)) * k * 1.2; }
  float walk = step(w, max(abs(f.x), abs(f.y))) ; c = mix(c, vec3(.42, .22, .42), walk); float cross = step(w - 5., abs(f.x)) * step(abs(f.x), w - 1.) * step(abs(f.y), w - 6.) * step(.5, fract(f.y * .42)) + step(w - 5., abs(f.y)) * step(abs(f.y), w - 1.) * step(abs(f.x), w - 6.) * step(.5, fract(f.x * .42)); c = mix(c, vec3(1., .86, .74), clamp(cross, 0., 1.) * .75); float sh = dot(c, vec3(.3, .56, .14));
  c = fog(c, vP, uEye); oColor = vec4(c, 1.); oData = vec4(l, .77, .1, sh); }`, { uniforms: { uEye: eye } })); street.frustumCulled = false; scene.add(street);

  // ---------- the sky, painted with a wide brush ----------
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 24), material('out vec3 vD; void main() { vD = position; vec4 q = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = q.xyww; }', `in vec3 vD; vec3 brush(float a, float y, float st) { vec2 q = vec2(a * 2.6 + y * 1.2, y * 9.); return vec3(fbm(q * vec2(1.2, 2.2) + st * .013), fbm(q * vec2(4., 1.1) + 9.), fbm(vec2(a * 3. - y * 7., y * 26. + a * 2.))); } void main() { vec3 d = normalize(vD); float a = atan(d.x, d.z), y = d.y; vec3 c = air(d); float s = max(dot(d, SUN), 0.);
  float st = floor(uTwos * .125); vec3 B = brush(a, y, st); float back = smoothstep(2.5, 3.1416, abs(a)) * .5; if (back > 0.) B = mix(B, brush(a - sign(a) * 6.28318, y, st), back); float b = B.x, b2 = B.y; float cl = smoothstep(.50, .56, b + .10 * (b2 - .5)) * smoothstep(-.02, .10, y) * smoothstep(.75, .30, y);
  vec3 lit = mix(vec3(.62, .22, .62), vec3(1.25, .70, .42), smoothstep(.25, .95, s)), dark = mix(vec3(.22, .16, .50), vec3(.92, .34, .42), smoothstep(.2, .9, s)); vec3 cc = mix(dark, lit, smoothstep(.45, .62, b2 + y * .4)); c = mix(c, cc, cl * .82);
  float stroke = smoothstep(.62, .70, B.z); c += stroke * .07 * vec3(1., .6, .9) * smoothstep(-.05, .2, y);
  float disc = acos(clamp(dot(d, SUN), -1., 1.)); c = mix(c, vec3(1.30, 1.18, .92), smoothstep(.122, .118, disc)); c += vec3(.24, .13, .04) * smoothstep(.34, .12, disc);
  oColor = vec4(c, 1.); oData = vec4(2000., .9, -.2, dot(c, vec3(.3, .56, .14))); }`, { set: { side: THREE.BackSide, depthWrite: false, depthFunc: THREE.LessEqualDepth } })); sky.frustumCulled = false; sky.renderOrder = 5; scene.add(sky);

  // ---------- which blocks are drawn, and which walls can be touched ----------
  let ci = 1e9, cj = 1e9; const fill = () => {
    let b = 0, l = 0, s = 0; const box = q => { if (b >= MAX.box) return; const o = b * 3, k = b * 4; B.A.iA.array.set([(q.x0 + q.x1) / 2, q.y0, (q.z0 + q.z1) / 2], o); B.A.iB.array.set([q.x1 - q.x0, q.y1 - q.y0, q.z1 - q.z0], o); B.A.iC.array.set([q.seed, q.style, q.hue, q.lit], k); b++; };
    for (let j = -RADIUS; j <= RADIUS; j++) for (let i = -RADIUS; i <= RADIUS; i++) { const near = i * i + j * j; if (near > (RADIUS + .5) ** 2) continue; const c = M.cell(ci + i, cj + j); for (const q of c.solid) box(q); if (near < 17) for (const q of c.deco) box(q);
      if (near < 17) { for (const q of c.lines) { if (l >= MAX.line) break; L.A.iA.array.set([q.x, q.y, q.z], l * 3); L.A.iB.array.set([q.sx, q.sy, q.sz], l * 3); L.A.iC.array.set([q.tint, q.seed], l * 2); l++; } }
      if (near < 26) for (const q of c.signs) { if (s >= MAX.sign) break; S.A.iA.array.set([q.x, q.y, q.z], s * 3); S.A.iB.array.set([q.w, q.h], s * 2); S.A.iC.array.set([q.art, q.blade ? 1 : 0, q.seed, 0], s * 4); S.A.iN.array.set(q.n, s * 2); s++; } }
    for (const [I, n] of [[B, b], [L, l], [S, s]]) { I.g.instanceCount = n; for (const k in I.A) I.A[k].needsUpdate = true; } M.count = [b, l, s];
  };
  M.follow = p => { const i = Math.floor(p.x / CELL), j = Math.floor(p.z / CELL); street.position.set(p.x, 0, p.z); if (i !== ci || j !== cj) { ci = i; cj = j; fill(); } };
  M.setBlock = (i, j, c) => { if (c) special.set(i + ',' + j, c); else special.delete(i + ',' + j); ci = 1e9; };
  M.clearBlocks = () => { special.clear(); ci = 1e9; };
  M.around = (p, n, out = []) => { out.length = 0; const i = Math.floor(p.x / CELL), j = Math.floor(p.z / CELL); for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) out.push(...M.cell(i + a, j + b).solid); return out; };
  /** Ray against the walls: { t, box, n } of the first hit within `max` meters, or null. */
  M.ray = (o, d, max, list) => { let best = null, bt = max; for (const b of list) { let t0 = 0, t1 = bt, ax = -1, sg = 0, ok = true; for (const [k, lo, hi] of [['x', b.x0, b.x1], ['y', Math.abs(b.y0) < .4 ? -1e4 : b.y0, b.y1], ['z', b.z0, b.z1]]) { const v = d[k], s = o[k]; if (Math.abs(v) < 1e-7) { if (s < lo || s > hi) { ok = false; break; } continue; } let a = (lo - s) / v, c = (hi - s) / v, e = -1; if (a > c) { [a, c] = [c, a]; e = 1; } if (a > t0) { t0 = a; ax = k; sg = e; } if (c < t1) t1 = c; if (t0 > t1) { ok = false; break; } } if (ok && ax !== -1 && t0 < bt) { bt = t0; best = { t: t0, box: b, n: new V(ax === 'x' ? sg : 0, ax === 'y' ? sg : 0, ax === 'z' ? sg : 0) }; } } return best; };
  M.material = material; return M;
}
