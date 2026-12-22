// Vertigem: the printing press. The scene goes in as flat color plus a sheet of notes (distance, object, shade) and comes out as a printed page:
// ink lines, screen dots, hatching, plates out of register where another game would blur, and only the inks the story has left.
import { THREE, GLSL, U } from './base.js';
export function createPress(renderer) {
  const X = { split: 1, speed: 0, hit: 0, hitTone: 0, fade: 0, focus: 7, inkA: 3, inkB: 3, wave: 2, center: new THREE.Vector2(.5, .5), lines: new THREE.Vector2(.5, .5), shake: 0, edge: 1 };
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), scene = new THREE.Scene(); scene.add(quad); quad.frustumCulled = false;
  const mat = (f, u) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, vertexShader: 'out vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: f, depthTest: false, depthWrite: false }), head = 'precision highp float; in vec2 v; out vec4 o; ';
  const target = (w, h) => new THREE.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: THREE.HalfFloatType, depthBuffer: false }); let main, B = [], C = [];
  const down = mat(head + 'uniform sampler2D t; uniform vec2 p; uniform float k; void main() { vec3 c = vec3(0.); float w = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 s = texture(t, v + vec2(x, y) * p).rgb; s = dot(s, s) < 1e6 ? min(s, vec3(3.)) : vec3(0.); float l = max(s.r, max(s.g, s.b)); s *= mix(1., smoothstep(.96, 1.35, l), k); float q = (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); c += s * q; w += q; } o = vec4(c / w, 1.); }', { t: { value: null }, p: { value: new THREE.Vector2() }, k: { value: 0 } });
  const up = mat(head + 'uniform sampler2D t, u; uniform vec2 p; void main() { vec3 c = texture(t, v + vec2(-1, -1) * p).rgb + texture(t, v + vec2(1, -1) * p).rgb + texture(t, v + vec2(-1, 1) * p).rgb + texture(t, v + vec2(1, 1) * p).rgb + 2. * (texture(t, v + vec2(-1, 0) * p).rgb + texture(t, v + vec2(1, 0) * p).rgb + texture(t, v + vec2(0, -1) * p).rgb + texture(t, v + vec2(0, 1) * p).rgb) + 4. * texture(t, v).rgb; o = vec4(c / 16. * .9 + texture(u, v).rgb, 1.); }', { t: { value: null }, u: { value: null }, p: { value: new THREE.Vector2() } });
  const N = v => ({ value: v }), last = mat(GLSL.replace(/layout\(location = 0\)[^;]*;/, '').replace(/layout\(location = 1\)[^;]*;/, '') + `
in vec2 v; out vec4 o; uniform sampler2D tC, tD, tB; uniform vec2 size, tan2, center, lines; uniform float split, speed, hit, hitTone, fade, focus, inkA, inkB, wave, edge;
float lum(vec3 c) { return dot(c, vec3(.30, .56, .14)); }
float iz(vec2 p) { vec2 q = (p * 2. - 1.) * tan2; return sqrt(1. + dot(q, q)) / max(texture(tD, p).r, .05); }
// which inks are on the press: 0 only black, 1 with cyan, 2 with cyan and magenta, 3 all of them
vec3 noir(vec3 c, float t) { float k = smoothstep(.20, .74, t); return mix(vec3(.030, .028, .045), vec3(1., .985, .95), k); }
vec3 duo(vec3 c, float t) { return t < .42 ? mix(vec3(.015, .04, .16), vec3(.02, .40, .66), smoothstep(.04, .42, t)) : mix(vec3(.02, .40, .66), vec3(.86, 1., .98), smoothstep(.42, .92, t)); }
vec3 tri(vec3 c, float t) { vec3 a = t < .34 ? mix(vec3(.05, .03, .22), vec3(.34, .10, .62), smoothstep(.03, .34, t)) : t < .62 ? mix(vec3(.34, .10, .62), vec3(.98, .18, .60), smoothstep(.34, .62, t)) : mix(vec3(.98, .18, .60), vec3(1., .90, .98), smoothstep(.62, 1., t)); float cool = smoothstep(.02, .30, c.b - c.r); return mix(a, vec3(.10, .66, .92) * (.35 + t * 1.1), cool * .8); }
vec3 inks(vec3 c, float t, float k) { return k < .5 ? noir(c, t) : k < 1.5 ? duo(c, t) : k < 2.5 ? tri(c, t) : c; }
void main() {
  vec2 px = 1. / size; float S = size.y / 900., tw = floor(uTwos); vec4 D = texture(tD, v); float d = D.r;
  // plates out of register: the farther from the focus, the wider the slip
  float far = smoothstep(focus * 5., focus * 5. + 260., d), near = smoothstep(focus * .62, focus * .22, d), slip = (far * 3.4 + near * 9. + .55) * split; vec2 q = v - .5; float R2 = dot(q, q);
  vec2 off = (vec2(.94, .34) * slip + q * (9. * speed + 3.) * (.3 + far)) * S * px; vec3 c = texture(tC, v).rgb;
  { vec2 a = v + off, b = v - off; float da = texture(tD, a).r, db = texture(tD, b).r; if (da > d * .55) c.r = texture(tC, a).r; if (db > d * .55) c.b = texture(tC, b).b; }
  // the drawn line: breaks in depth and changes of object, with a hand that never repeats the same stroke
  vec2 wob = (vec2(noise(v * size / (13. * S) + tw * 3.7), noise(v * size / (13. * S) + 40. + tw * 2.3)) - .5) * 1.9 * S; vec2 p = v + wob * px; float w = mix(1.25, .62, smoothstep(20., 200., d)) * S;
  vec2 ex = vec2(w, 0.) * px, ey = vec2(0., w) * px; float c0 = iz(p), l = iz(p - ex), r = iz(p + ex), u = iz(p + ey), b = iz(p - ey); float lap = max(abs(l + r - 2. * c0), abs(u + b - 2. * c0)) / max(c0, min(min(l, r), min(u, b)));
  float i0 = texture(tD, p).g, di = max(max(abs(texture(tD, p - ex).g - i0), abs(texture(tD, p + ex).g - i0)), max(abs(texture(tD, p + ey).g - i0), abs(texture(tD, p - ey).g - i0))); float dn = 1. / max(max(max(l, r), max(u, b)), c0);
  float ln = max(smoothstep(.05, .14, lap), smoothstep(.015, .03, di) * step(d, 900.)) * mix(1., .0, smoothstep(90., 380., dn)) * edge; if (D.b > 1.5) ln *= 1. - .85 * smoothstep(9., 42., d); else if (D.b > .5) ln *= 1. - .6 * smoothstep(60., 160., d);
  // light as printed dots: the glow of every lamp breaks into a screen
  vec3 g = texture(tB, v).rgb; float cell = 6.4 * S; vec2 fc = v * size; mat2 M = mat2(.80, .60, -.60, .80); vec2 hq = M * fc / cell, hf = fract(hq) - .5; float hd = length(hf), aa = .8 / cell; vec2 hv = clamp((floor(hq) + .5) * M * cell * px, 0., 1.);
  vec3 gd = texture(tB, hv).rgb; float gl = lum(gd); float rad = sqrt(clamp(gl * .95, 0., 1.)) * .62; float gdot = smoothstep(rad + aa, rad - aa, hd) * step(.03, gl); g = g / (1. + lum(g) * .9); gd = gd / (1. + lum(gd) * .8); c += (g * .24 + gd * gdot * .40) * step(3.5, d);
  float t = lum(c), st = clamp(mix(D.a, t, .55), 0., 1.);
  // screen dots in the half shadows, hatching in the deep ones
  float body = clamp(D.b, 0., 1.), tone = 1. - smoothstep(.10, .62, st); float dr = sqrt(tone) * .50; float dots = smoothstep(dr + aa, dr - aa, hd) * smoothstep(.02, .2, tone); float da = mix(.34, .20, smoothstep(60., 300., d)) * step(-.1, D.b);
  vec3 deep = c * vec3(.60, .46, .74); c = mix(c * (1. + .10 * da), deep, dots * da * 1.5);
  float hs = 5.2 * S, hx = (fc.x * .62 + fc.y * .78) / hs + noise(fc / (26. * S) + tw) * .9; float hatch = smoothstep(.34, .18, abs(fract(hx) - .5)) * smoothstep(.24, .10, st) * step(.25, noise(fc / (vec2(60., 22.) * S) + 7.)); c = mix(c, c * .42, hatch * .75 * step(-.1, D.b));
  // the ink is never plain black: it borrows from what it crosses
  vec3 ink = mix(vec3(.045, .02, .10), c * vec3(.34, .16, .36), .45); c = mix(c, ink, ln * .94);
  vec3 full = c; t = lum(c) + uDive * .07 * step(inkA, .5); // the inks the city still has, changing in a wave that starts at the heroine
  float asp = size.x / size.y; vec2 wq = (v - center) * vec2(asp, 1.); float wr = length(wq) + (noise(vec2(atan(wq.y, wq.x) * 5., tw)) - .5) * .10; float front = wave - wr; float hw = smoothstep(-.10, .10, front); float inside = step(1. - hw, .001 + hd * 1.35) * step(.001, hw); if (inkA != inkB || inkA < 2.5) { vec3 A = inks(c, t, inkA), Bk = inks(c, t, inkB); vec3 k = mix(A, Bk, inside);
    float have = mix(inkA, inkB, inside); if (have < .5) { vec2 o2 = vec2(5.2, 1.6) * S * px; float tl = lum(texture(tC, v - o2).rgb), tr = lum(texture(tC, v + o2).rgb), a = smoothstep(.20, .74, tl), e = smoothstep(.20, .74, tr), m = smoothstep(.20, .74, t); if (D.b < 1.5) k = mix(k, k * vec3(.14, .86, .95) + vec3(.0, .10, .14), clamp(m - a, 0., 1.) * .9), k = mix(k, k * vec3(1., .20, .26) + vec3(.10, 0., 0.), clamp(m - e, 0., 1.) * .9); } c = k; float rim = step(abs(front), .010) + step(hd, .50 * smoothstep(.10, .012, abs(front - .02))); c = mix(c, vec3(1., .97, .90), clamp(rim, 0., 1.) * step(.02, wave) * step(wave, 1.9)); }
  if (D.b > 1.5) c = full;                                                  // what belongs to no plate keeps its color: Nina and the drops of ink
  // speed strokes, drawn from where she is going
  { vec2 sq = (v - lines) * vec2(asp, 1.); float an = atan(sq.y, sq.x), sr = length(sq); float k = floor(an * 34. + tw * 7.), h = h11(k + tw * 13.), start = .34 + .5 * h11(k * 3.1 + tw), wd = abs(fract(an * 34. + tw * 7.) - .5); float s = step(1. - speed * .24, h) * smoothstep(start, start + .5, sr) * smoothstep(.42 * smoothstep(start, start + .7, sr), .0, wd); vec3 sc = h11(k * 7.7) > .45 ? vec3(1., .97, .90) : h11(k * 1.7) > .5 ? vec3(.10, .85, 1.) : vec3(1., .22, .55); if (inkB < .5) sc = vec3(1.); c = mix(c, sc, clamp(s * 1.6, 0., 1.) * .72 * step(3., d)); }
  if (hit > .01) { float k = smoothstep(.36, .44, lum(texture(tC, v).rgb) + (hd - .3) * .30); vec3 a = hitTone < .5 ? vec3(.06, .02, .12) : hitTone < 1.5 ? vec3(.93, .08, .36) : vec3(.02, .10, .30), e = hitTone < .5 ? vec3(1., .86, .12) : hitTone < 1.5 ? vec3(1., .97, .90) : vec3(.10, .92, 1.); c = mix(c, mix(a, e, k), step(.05, hit)); }
  c *= 1. - .34 * smoothstep(.16, .62, R2 * 1.25); c *= .965 + .05 * noise(fc / (1.7 * S)) + .02 * noise(fc / (90. * S)); c = clamp(c, 0., 1.); o = vec4(mix(c, vec3(.05, .02, .09), fade), 1.);
}`, { ...U, tC: N(null), tD: N(null), tB: N(null), size: N(new THREE.Vector2()), tan2: N(new THREE.Vector2()), center: N(X.center), lines: N(X.lines), split: N(1), speed: N(0), hit: N(0), hitTone: N(0), fade: N(0), focus: N(7), inkA: N(3), inkB: N(3), wave: N(2), edge: N(1) });
  X.size = (w, h, samples = 4) => { main?.dispose(); [...B, ...C].forEach(x => x.dispose()); main = new THREE.WebGLMultipleRenderTargets(w, h, 2, { type: THREE.HalfFloatType, samples }); for (const t of main.texture) { t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; } main.texture[1].type = THREE.FloatType; main.texture[1].type = THREE.HalfFloatType; main.texture[1].minFilter = main.texture[1].magFilter = THREE.NearestFilter; B = []; C = []; let a = w / 2, b = h / 2; for (let i = 0; i < 5 && Math.min(a, b) > 6; i++) { B.push(target(a, b)); C.push(target(a, b)); a /= 2; b /= 2; } last.uniforms.size.value.set(w, h); };
  const pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(scene, cam); };
  X.render = (world, camera, to = null) => {
    renderer.setRenderTarget(main); renderer.render(world, camera); let src = main.texture[0], sw = main.width, sh = main.height; B.forEach((b, i) => { down.uniforms.t.value = src; down.uniforms.p.value.set(1 / sw, 1 / sh); down.uniforms.k.value = i ? 0 : 1; pass(down, b); src = b.texture; sw = b.width; sh = b.height; });
    let t = B[B.length - 1]; for (let i = B.length - 2; i >= 0; i--) { up.uniforms.t.value = t.texture; up.uniforms.u.value = B[i].texture; up.uniforms.p.value.set(1 / t.width, 1 / t.height); pass(up, C[i]); t = C[i]; }
    const u = last.uniforms, k = Math.tan(camera.fov * Math.PI / 360); u.tC.value = main.texture[0]; u.tD.value = main.texture[1]; u.tB.value = t.texture; u.tan2.value.set(k * camera.aspect, k); for (const n of ['split', 'speed', 'hit', 'hitTone', 'fade', 'focus', 'inkA', 'inkB', 'wave', 'edge']) u[n].value = X[n]; pass(last, to);
  };
  return X;
}
