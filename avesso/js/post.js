// Avesso: the final frame: bloom, the streaks of the turn, color and grain.
import * as THREE from '../../shared/three.module.js';
export function createPost(renderer) {
  const X = { turn: 0, flash: 0, fade: 0 }, cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), scene = new THREE.Scene(); scene.add(quad); quad.frustumCulled = false;
  const V = 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }', mat = (f, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: 'varying vec2 v; ' + f, depthTest: false, depthWrite: false });
  const target = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o }); let main, B = [], C = [];
  const down = mat('uniform sampler2D t; uniform vec2 p; uniform float k; void main() { vec3 c = vec3(0.); float w = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 s = min(texture2D(t, v + vec2(x, y) * p).rgb, vec3(24.)); float l = max(s.r, max(s.g, s.b)); s *= mix(1., smoothstep(.85, 2.2, l), k); float q = (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.) / mix(1., 1. + l, k); c += s * q; w += q; } gl_FragColor = vec4(c / w, 1.); }', { t: { value: null }, p: { value: new THREE.Vector2() }, k: { value: 0 } });
  const up = mat('uniform sampler2D t, u; uniform vec2 p; void main() { vec3 c = vec3(0.); c += texture2D(t, v + vec2(-1, -1) * p).rgb + texture2D(t, v + vec2(1, -1) * p).rgb + texture2D(t, v + vec2(-1, 1) * p).rgb + texture2D(t, v + vec2(1, 1) * p).rgb; c += 2. * (texture2D(t, v + vec2(-1, 0) * p).rgb + texture2D(t, v + vec2(1, 0) * p).rgb + texture2D(t, v + vec2(0, -1) * p).rgb + texture2D(t, v + vec2(0, 1) * p).rgb) + 4. * texture2D(t, v).rgb; gl_FragColor = vec4(c / 16. * 1.02 + texture2D(u, v).rgb, 1.); }', { t: { value: null }, u: { value: null }, p: { value: new THREE.Vector2() } });
  const last = mat(`uniform sampler2D t, b; uniform float turn, flash, fade, time, night; uniform vec2 size;
vec3 film(vec3 x) { x *= .92; return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main() { vec2 q = v - .5; float r = length(q * vec2(size.x / size.y, 1.)); vec3 c; float k = turn * .012 * r * r + .0006 * r; c.r = texture2D(t, v - q * k).r; c.g = texture2D(t, v).g; c.b = texture2D(t, v + q * k).b;
  if (turn > .01) { vec3 s = vec3(0.); for (int i = 0; i < 10; i++) s += texture2D(t, .5 + q * (1. - float(i) * .013 * turn * (.2 + r))).rgb; c = mix(c, s / 10., .55 * turn); }
  c += texture2D(b, v).rgb * mix(.085, .15, night); c += flash * vec3(1., .92, .8); c = mix(c, c * vec3(1.18, .82, 1.42) + vec3(.030, .0, .060), turn * .75); c = film(c); float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, 1.14); c *= 1. - .30 * smoothstep(.45, 1.15, r); c = pow(max(c, 0.), vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .22);
  c += (fract(sin(dot(v * size + time, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .018; gl_FragColor = vec4(c * (1. - fade), 1.); }`, { t: { value: null }, b: { value: null }, turn: { value: 0 }, flash: { value: 0 }, fade: { value: 0 }, time: { value: 0 }, night: { value: 0 }, size: { value: new THREE.Vector2() } });
  X.size = (w, h) => { main?.dispose(); [...B, ...C].forEach(x => x.dispose()); main = target(w, h, { depthBuffer: true, samples: 4 }); B = []; C = []; let a = w / 2, b = h / 2; for (let i = 0; i < 6 && Math.min(a, b) > 6; i++) { B.push(target(a, b)); C.push(target(a, b)); a /= 2; b /= 2; } last.uniforms.size.value.set(w, h); };
  const pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(scene, cam); };
  X.render = (world, camera, time, night) => {
    renderer.setRenderTarget(main); renderer.render(world, camera); let src = main; B.forEach((b, i) => { down.uniforms.t.value = src.texture; down.uniforms.p.value.set(1 / src.width, 1 / src.height); down.uniforms.k.value = i ? 0 : 1; pass(down, b); src = b; });
    let t = B[B.length - 1]; for (let i = B.length - 2; i >= 0; i--) { up.uniforms.t.value = t.texture; up.uniforms.u.value = B[i].texture; up.uniforms.p.value.set(1 / t.width, 1 / t.height); pass(up, C[i]); t = C[i]; }
    const u = last.uniforms; u.t.value = main.texture; u.b.value = t.texture; u.turn.value = X.turn; u.flash.value = X.flash; u.fade.value = X.fade; u.time.value = time % 10; u.night.value = night; pass(last, null);
  };
  return X;
}
