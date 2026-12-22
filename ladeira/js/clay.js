// Ladeira: the clay. A single material for everything, plus sun, shadow, sky, sea and the scale-model finish.
import * as THREE from '../../shared/three.module.js';
import { lim, mix, strip, soft, datum, PI, TAU } from './base.js';

const color = h => new THREE.Color(h);
const V3 = THREE.Vector3;

// ---------- clay texture: lumps, thumb smears and fingerprints ----------
function clayTexture() {
  const n = 256, h = new Float32Array(n * n), r = datum(77);
  const grade = (f, w) => { const m = n / f | 0, g = Float32Array.from({ length: m * m }, () => r()); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const fx = x / f, fy = y / f, i = fx | 0, j = fy | 0, a = soft(fx - i), b = soft(fy - j), q = (p, o) => g[((j + o) % m) * m + (i + p) % m]; h[y * n + x] += w * mix(mix(q(0, 0), q(1, 0), a), mix(q(0, 1), q(1, 1), a), b); } };
  grade(64, 1.0); grade(32, .75); grade(16, .34); grade(8, .12); grade(4, .05);
  const stains = Float32Array.from(h);
  // fingerprints: crooked concentric arcs inside an ellipse
  for (let k = 0; k < 9; k++) {
    const cx = r() * n, cy = r() * n, a = r() * PI, rx = r.em(20, 30), ry = rx * r.em(1.2, 1.5), dx0 = r.em(-6, 6), force = r.em(.05, .10);
    for (let j = -46; j < 46; j++) for (let i = -46; i < 46; i++) { const u = i * Math.cos(a) + j * Math.sin(a), v = -i * Math.sin(a) + j * Math.cos(a), e = Math.hypot(u / rx, v / ry); if (e > 1) continue; const jan = soft((1 - e) * 2.2), d = Math.hypot(u - dx0, v * .62 + 8 + Math.sin(u * .16) * 2.5); const p = (((cy + j) | 0) + n) % n * n + (((cx + i) | 0) + n) % n; h[p] += jan * (Math.sin(d * TAU / 4.6) * force - .10); }
  }
  const d = new Uint8Array(n * n * 4), at = (x, y) => h[((y + n) % n) * n + (x + n) % n];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = (y * n + x) * 4, gx = (at(x + 1, y) - at(x - 1, y)) * 2.6, gy = (at(x, y + 1) - at(x, y - 1)) * 2.6; d[o] = lim(127.5 + gx * 127, 0, 255); d[o + 1] = lim(127.5 + gy * 127, 0, 255); d[o + 2] = lim(stains[y * n + x] / 2.26 * 255, 0, 255); d[o + 3] = r() * 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// ---------- shader chunks ----------
const SKY = `
uniform vec3 uSun, uSunColor, uZen, uHor, uHorSun, uLower; uniform float uNight, uT;
vec3 sky(vec3 d) {
  float h = max(d.y, 0.), a = pow(1. - h, 5.), b = pow(1. - h, 14.);
  float side = .5 + .5 * dot(normalize(d.xz + 1e-4), normalize(uSun.xz + 1e-4));
  vec3 c = mix(uZen, uHor, a * .85); c = mix(c, uHorSun, b * (.25 + .75 * side * side));
  float s = max(dot(d, uSun), 0.); c += uSunColor * (pow(s, 24.) * .10 + pow(s, 180.) * .22) * (1. - uNight);
  return mix(c, uLower, smoothstep(0., -.35, d.y));
}`;
const NOISE = `
float chance(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }`;
const MOV = `
attribute vec4 ext; uniform float uT, uParty;
vec3 stirs(vec3 p, vec3 n) {
  float m = ext.w, f = ext.z * .0246;
  if (m < .5) return p;
  float tq = floor(uT * 12.) / 12.;                                 // twelve poses per second
  if (m < 1.5) { p.y += abs(sin(tq * (5.2 + fract(f * 3.7) * 2.4) + f)) * (.05 + .30 * uParty); }
  else if (m < 2.5) { float o = sin(tq * 2.6 + p.x * 1.7 + p.z * 1.3 + f); p += n * o * .055; p.y += sin(tq * 2.1 + f + p.x) * .02; }
  else if (m < 3.5) { p.x += sin(tq * 1.5 + f + p.z * .3) * .07; p.z += cos(tq * 1.2 + f) * .05; }
  else { p.y += sin(tq * 1.4 + f + p.z * .05) * .12; }
  return p;
}`;

const VERT = `
attribute vec4 color; ${MOV}
varying vec3 vP, vL, vN, vNl, vC; varying vec2 vUv; varying float vAo, vEmi, vPhase; flat varying float vKind;
void main() {
  vec3 p = stirs(position, normal); vec4 q = vec4(p, 1.); vec3 n = normal;
  #ifdef USE_INSTANCING
    q = instanceMatrix * q; n = mat3(instanceMatrix) * n;
  #endif
  vec3 c = color.rgb;
  #ifdef USE_INSTANCING_COLOR
    c *= instanceColor;
  #endif
  vC = c * c * (c * .305306 + .682171) + c * .012523;
  q = modelMatrix * q; vP = q.xyz; vL = position; vN = mat3(modelMatrix) * n; vNl = normal; vUv = uv; vAo = color.a; vEmi = ext.y / 255.; vPhase = ext.z / 255.; vKind = ext.x;
  gl_Position = projectionMatrix * viewMatrix * q;
}`;

const FRAG = `
precision highp sampler2DShadow;
uniform sampler2D tClay; uniform sampler2DShadow tS0, tS1; uniform mat4 uS0, uS1; uniform vec3 uAmb, uGround, uLightColor; uniform vec4 uLamp[8]; uniform float uFog, uAlpha, uBlink;
varying vec3 vP, vL, vN, vNl, vC; varying vec2 vUv; varying float vAo, vEmi, vPhase; flat varying float vKind;
${SKY}${NOISE}
float shadow(vec3 p, vec3 n, float z) {
  float r = ign(gl_FragCoord.xy) * 6.2831853, s = 0.; vec4 q = uS0 * vec4(p + n * .045, 1.); vec3 a = q.xyz;
  vec2 b = abs(a.xy - .5); float inside = 1. - smoothstep(.44, .49, max(b.x, b.y));
  if (inside > 0. && a.z < 1.) { for (int i = 0; i < 8; i++) { float k = sqrt((float(i) + .5) / 8.) * .00155, t = r + float(i) * 2.399963; s += texture(tS0, vec3(a.xy + vec2(cos(t), sin(t)) * k, a.z - .0006)); } s /= 8.; } else { s = 1.; inside = 0.; }
  if (inside < 1.) { vec4 g = uS1 * vec4(p + n * .32, 1.); float l = 0.; vec2 e = abs(g.xy - .5); if (max(e.x, e.y) < .495 && g.z < 1.) { for (int i = 0; i < 4; i++) { float t = r + float(i) * 1.5708; l += texture(tS1, vec3(g.xy + vec2(cos(t), sin(t)) * .0006, g.z - .0009)); } l *= .25; } else l = 1.; s = mix(l, s, inside); }
  return s;
}
void main() {
  vec3 N = normalize(vN), Vv = cameraPosition - vP; float dist = length(Vv); vec3 V = Vv / dist; if (!gl_FrontFacing) N = -N;
  vec3 alb = vC; int tp = int(vKind + .5); float glow = .16, hardness = 22., force = 1., emi = 0., skin = .5, ao = vAo; vec3 lightEmi = vec3(1., .62, .26);
  float nearby = 1. - smoothstep(14., 60., dist);
  // clay: relief on three planes
  vec3 w = pow(abs(normalize(vNl)), vec3(4.)); w /= w.x + w.y + w.z; float esc = tp == 0 || tp == 9 ? .42 : .30; vec3 lp = vL * esc;
  vec4 tx = texture2D(tClay, lp.zy), ty = texture2D(tClay, lp.xz), tz = texture2D(tClay, lp.xy); vec4 tm = tx * w.x + ty * w.y + tz * w.z;
  vec3 bump = vec3(0., (tx.yx - .5)) * w.x + vec3(ty.x - .5, 0., ty.y - .5) * w.y + vec3(tz.xy - .5, 0.) * w.z;
  alb *= .90 + .20 * tm.b;
  if (tp == 1) {                                                    // cobblestone
    vec2 g = vUv * vec2(2.5, 3.6); float fw = max(fwidth(g.x), fwidth(g.y)), fade = 1. - smoothstep(.25, .75, fw); g.x += step(1., mod(g.y, 2.)) * .5; vec2 id = floor(g), f = fract(g) - .5; id += .0; float a1 = chance(id), a2 = chance(id + 17.3); f += (vec2(a1, a2) - .5) * .10;
    vec2 e = abs(f) * vec2(1.04, 1.10); float q = pow(pow(e.x * 2., 4.) + pow(e.y * 2., 4.), .25), cupola = 1. - smoothstep(.72, 1.02, q);
    alb *= mix(1., (.80 + .36 * a1) * mix(.46, 1., cupola), fade); alb = mix(alb, alb * vec3(1.06, .98, .90), a2 * fade); ao *= mix(1., mix(.62, 1., cupola), fade);
    vec2 d = -normalize(f + 1e-4) * smoothstep(.35, .98, q) * .75 + (vec2(a2, a1) - .5) * .22; vec2 lat = normalize(dFdx(vP).xz * dFdy(vUv).y - dFdy(vP).xz * dFdx(vUv).y + 1e-6);
    vec3 T = normalize(vec3(lat.x, 0., lat.y)), B = cross(T, N); N = normalize(N - (T * d.x + B * -d.y) * fade * .9); glow = .22; force = .6; skin = .1;
  } else if (tp == 2) {                                             // clay roof tile
    vec2 g = vUv * vec2(3.2, 2.3); float fw = max(fwidth(g.x), fwidth(g.y)), fade = 1. - smoothstep(.3, .9, fw), a = chance(floor(g)), u = fract(g.x) - .5, v = fract(g.y);
    alb *= mix(1., .74 + .48 * a, .35 + .65 * fade); alb *= mix(1., mix(.55, 1., smoothstep(.0, .16, v)) * (1. - .35 * smoothstep(.30, .5, abs(u))), fade);
    vec3 T = normalize(dFdx(vP) * dFdy(vUv).y - dFdy(vP) * dFdx(vUv).y + 1e-6); N = normalize(N + T * u * 1.5 * fade); force = .7;
  } else if (tp == 3) { force = 1.3; alb *= .92 + .16 * texture2D(tClay, vP.xz * 1.1).a * nearby + .06 * tm.b; skin = .3; glow = .05; float o = sin(vP.x * 2.1 + vP.z * 5.2 + tm.b * 7.); bump.z += o * .10 * nearby; }
  else if (tp == 4) { force = 2.3; alb *= .78 + .5 * tm.b; skin = .7; glow = .10; }
  else if (tp == 5) { float g = vUv.x * 3.1, f = fract(g), a = chance(vec2(floor(g), 3.)); float cameIn = texture2D(tClay, vec2(vUv.x * 1.3 + a, vUv.y * .10)).b; alb *= (.76 + .34 * a) * (.80 + .4 * cameIn); float j = smoothstep(.0, .06, min(f, 1. - f)); alb *= mix(.45, 1., j); force = .5; }
  else if (tp == 6) { glow = .62; hardness = 40.; force = .55; skin = 0.; }
  else if (tp == 7) {                                               // window
    vec2 g = vUv; float cx = smoothstep(.030, .045, abs(g.x - .5)), cy = smoothstep(.022, .035, abs(g.y - .56)), hoop = smoothstep(.0, .05, min(min(g.x, 1. - g.x), min(g.y, 1. - g.y))); float glass = cx * cy * hoop, on = smoothstep(vPhase * .82 + .06, vPhase * .82 + .16, uNight) * step(vPhase, .86);
    vec3 R = reflect(-V, N); vec3 vd = mix(vec3(.05, .07, .10), sky(normalize(vec3(R.x, abs(R.y) + .08, R.z))), .42); float cort = smoothstep(.16, .20, abs(g.x - .5)) * .45; vec3 hot = mix(vec3(1., .44, .12), vec3(1., .66, .28), fract(vPhase * 7.3));
    alb = mix(alb, vd * .8, glass); emi = glass * on * (1.05 - cort) * (.6 + .5 * g.y); lightEmi = hot; glow = mix(.16, .7, glass); hardness = 60.; force = 1. - glass; skin = 0.;
  } else if (tp == 8) { float on = smoothstep(vPhase * .5 + .08, vPhase * .5 + .2, uNight); emi = vEmi * on * 5.5; lightEmi = mix(vC, vec3(1., .74, .40), .35); }
  else if (tp == 9) { skin = 1.6; glow = .04; }
  else if (tp == 10) { vec2 g = vUv; float l = texture2D(tClay, vP.xz * .045).b, j = abs(fract(g.y / 4.) - .5) * 4.; alb *= .84 + .30 * l; alb *= mix(.66, 1., smoothstep(.0, .07, 2. - j)); float rach = smoothstep(.02, .0, abs(texture2D(tClay, vP.xz * .021).b - .5)); alb *= 1. - .18 * rach * nearby; force = .8; }
  N = normalize(N + bump * force * (.30 + .55 * nearby));
  float nl = dot(N, uSun), en = clamp((nl + .22) / 1.22, 0., 1.), s = uSunColor.r + uSunColor.g > .01 ? shadow(vP, normalize(vN), dist) : 0.; s = min(s, smoothstep(-.12, .10, nl));
  float dif = en * s, nv = max(dot(N, V), 0.); vec3 H = normalize(uSun + V);
  // light that enters the clay and comes out reddish at the edge of the shadow
  float edge = (1. - abs(dif * 2. - .55)) * step(.001, dif) ; vec3 light = uSunColor * (dif + max(edge, 0.) * skin * vec3(.16, .045, .015));
  float upper = N.y * .5 + .5; vec3 amb = mix(uGround, uAmb, upper) + uHorSun * .16 * max(dot(N, normalize(vec3(uSun.x, .15, uSun.z))), 0.);
  if (tp == 9) light += uSunColor * s * max(-nl, 0.) * .55;
  float aoc = ao; vec3 aoColor = mix(alb * .6 + vec3(.10, .05, .06), vec3(1.), aoc) * aoc + (1. - aoc) * aoc * .25 * alb;
  vec3 c = alb * (light * mix(1., aoc, .35) + amb * aoColor);
  c += uSunColor * s * pow(max(dot(N, H), 0.), hardness) * glow * (.35 + .65 * step(0., nl)); c += uAmb * pow(1. - nv, 3.) * (.16 + glow * .22) * aoc;
  if (uNight > .01) { vec3 l = vec3(0.); for (int i = 0; i < 8; i++) { vec3 d = uLamp[i].xyz - vP; float q = dot(d, d); if (q > 260.) continue; float at = 1. / (1. + q * .16) * (1. - q / 260.), on = smoothstep(uLamp[i].w * .4 + .10, uLamp[i].w * .4 + .22, uNight); d *= inversesqrt(q); l += vec3(1., .60, .25) * at * on * clamp((dot(N, d) + .3) / 1.3, 0., 1.); } c += alb * l * 5.2 * mix(1., aoc, .6); }
  c += lightEmi * emi * (tp == 7 ? 1. + .5 * uNight : 1.); if (tp == 8) c += vC * vEmi * .25;
  #ifdef CHEER
    c += uLightColor * alb;
  #endif
  vec3 dir = -V; float nev = 1. - exp(-max(dist - 18., 0.) * uFog); vec3 fc = sky(normalize(vec3(dir.x, max(dir.y, .0) * .5 + .02, dir.z))); c = mix(c, fc, nev * .86);
  gl_FragColor = vec4(c, uAlpha);
  #ifdef GHOST
    float f = pow(1. - nv, 1.6); gl_FragColor = vec4(mix(vec3(.55, .85, 1.), vec3(1.), f) * (.35 + .9 * f) * (1. - .55 * uNight), .12 + .5 * f);
  #endif
}`;

const VERT_SHADOW = `${MOV}
void main() { vec4 q = vec4(stirs(position, normal), 1.);
  #ifdef USE_INSTANCING
    q = instanceMatrix * q;
  #endif
  gl_Position = projectionMatrix * modelViewMatrix * q; }`;

export function createClay(R) {
  const U = {
    uT: { value: 0 }, uParty: { value: .4 }, tClay: { value: clayTexture() }, tS0: { value: null }, tS1: { value: null }, uS0: { value: new THREE.Matrix4() }, uS1: { value: new THREE.Matrix4() },
    uSun: { value: new V3(0, 1, 0) }, uSunColor: { value: new THREE.Color() }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uHorSun: { value: new THREE.Color() }, uLower: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uGround: { value: new THREE.Color() },
    uNight: { value: 0 }, uFog: { value: .0011 }, uBlink: { value: 0 },
  };
  const allOf = [];
  const material = (op = {}) => {
    const lamp = op.lamp || Array.from({ length: 8 }, () => new THREE.Vector4(0, -999, 0, 0));
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...U, uLamp: { value: lamp }, uAlpha: { value: 1 }, uLightColor: { value: new THREE.Color(0, 0, 0) } }, side: op.twoSided ? THREE.DoubleSide : THREE.FrontSide, defines: op.defs || {}, transparent: !!op.transp, depthWrite: !op.transp, blending: op.transp ? THREE.CustomBlending : THREE.NoBlending });
    m.lamp = lamp; allOf.push(m); return m;
  };

  // ---------- sky ----------
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: U, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 900., 1.); }', fragmentShader: `varying vec3 vD; ${SKY}${NOISE}
    void main() { vec3 d = normalize(vD), c = sky(d); float s = dot(d, uSun); c += uSunColor * smoothstep(.99935, .99965, s) * 3.2 * (1. - uNight);
      vec2 g = vec2(atan(d.z, d.x) * 26., d.y * 46.), id = floor(g), f = fract(g) - .5; float a = chance(id); f += (vec2(chance(id + 3.1), chance(id + 7.7)) - .5) * .7; float e = smoothstep(.085, .03, length(f)) * step(.80, a) * smoothstep(.10, .45, d.y); c += e * uNight * uNight * vec3(1., .92, .78) * (.5 + .5 * sin(floor(uT * 6.) * .9 + a * 40.)) * 1.1;
      gl_FragColor = vec4(c, 1.); }` });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), skyMat); sky.frustumCulled = false; sky.renderOrder = -10; sky.layers.set(2);

  // ---------- sea ----------
  const seaMat = new THREE.ShaderMaterial({ uniforms: { ...U, uBeach: { value: 0 } }, vertexShader: `uniform float uT; varying vec3 vP; varying float vO; void main() { vec3 p = position; vec4 q = modelMatrix * vec4(p, 1.); float t = floor(uT * 12.) / 12.; float o = sin(q.z * .22 + t * 1.1 + sin(q.x * .05) * 1.6) * .28 + sin(q.x * .13 - t * .8 + q.z * .07) * .16; q.y += o * exp(-max(-q.z - 1700., 0.) * .002); vO = o; vP = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`, fragmentShader: `uniform sampler2D tClay; uniform float uFog, uBeach; uniform vec3 uAmb; varying vec3 vP; varying float vO; ${SKY}${NOISE}
    void main() { vec3 Vv = cameraPosition - vP; float dist = length(Vv); vec3 V = Vv / dist; float tq = floor(uT * 12.) / 12.; vec2 a = texture2D(tClay, vP.xz * .055 + vec2(tq * .012, tq * .03)).xy - .5, b = texture2D(tClay, vP.xz * .017 - vec2(tq * .006, tq * .01)).xy - .5; float lg = 1. / (1. + dist * .004);
      vec3 N = normalize(vec3(a.x * .9 + b.x * .8, 1.5 + dist * .004, a.y * .9 + b.y * .8 - cos(vP.z * .22 + tq * 1.1) * .10 * lg)); vec3 Rf = reflect(-V, N); Rf.y = abs(Rf.y) + .02; float fr = .06 + .80 * pow(1. - max(dot(N, V), 0.), 4.); float shallow = smoothstep(70., 0., uBeach - vP.z);
      vec3 water = mix(vec3(.020, .150, .215), vec3(.10, .46, .44), shallow) * (uAmb * 1.1 + uSunColor * .22); vec3 c = mix(water, sky(normalize(Rf)), fr); vec3 H = normalize(V + uSun); c += uSunColor * pow(max(dot(N, H), 0.), 160.) * 2.6 + uSunColor * pow(max(dot(N, H), 0.), 24.) * .10;
      float l = uBeach - vP.z, wave = sin(tq * .55) * 2.2, m = texture2D(tClay, vP.xz * .05 + tq * .004).b, e = 0.; for (int i = 0; i < 3; i++) { float q = l - float(i) * 9. - wave * (1. - float(i) * .25) - (m - .5) * 9. - 1.; e = max(e, smoothstep(1.7 - float(i) * .35, .0, abs(q)) * (1. - float(i) * .24)); } vec3 esp = vec3(.96, .95, .92) * (uAmb * 1.0 + uSunColor * .36 + .02); c = mix(c, esp, e * .92);
      float nev = 1. - exp(-max(dist - 18., 0.) * uFog); vec3 dir = -V; c = mix(c, sky(normalize(vec3(dir.x, .02, dir.z))), nev * .80); gl_FragColor = vec4(c, 1.); }` });

  // ---------- shadows: one near and sharp, another wide for the whole town ----------
  const targetS = n => { const t = new THREE.WebGLRenderTarget(n, n, { depthBuffer: true, stencilBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, format: THREE.RedFormat, type: THREE.UnsignedByteType }); t.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); t.depthTexture.compareFunction = THREE.LessEqualCompare; t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.LinearFilter; return t; };
  const S0 = targetS(2048), S1 = targetS(2048), cS0 = new THREE.OrthographicCamera(), cS1 = new THREE.OrthographicCamera(); cS1.layers.set(1); U.tS0.value = S0.depthTexture; U.tS1.value = S1.depthTexture;
  const matS = new THREE.ShaderMaterial({ vertexShader: VERT_SHADOW, fragmentShader: 'void main() { gl_FragColor = vec4(1.); }', uniforms: U, colorWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 });
  const VIES = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), tall = new V3(0, 1, 0), t0 = new V3(), t1 = new V3(), tb = new V3();
  function aimSun(c, target, r, backdrop, n, mat) {
    const L = U.uSun.value; t0.crossVectors(tall, L).normalize(); t1.crossVectors(L, t0).normalize(); const tex = 2 * r / n, a = Math.round(target.dot(t0) / tex) * tex, b = Math.round(target.dot(t1) / tex) * tex, k = target.dot(L); tb.set(0, 0, 0).addScaledVector(t0, a).addScaledVector(t1, b).addScaledVector(L, k);
    c.left = c.bottom = -r; c.right = c.top = r; c.near = 0; c.far = backdrop * 2; c.position.copy(tb).addScaledVector(L, backdrop); c.up.copy(t1); c.lookAt(tb); c.updateMatrixWorld(); c.updateProjectionMatrix(); mat.multiplyMatrices(VIES, c.projectionMatrix).multiply(c.matrixWorldInverse);
  }
  const M = { U, material, sky, seaMat, allOf, liveLamp: null };
  let countNow = 99; const last = new V3(1e9, 0, 0);
  M.shadows = (scene, focusAt, forceTo) => {
    if (U.uSunColor.value.r < .02 && !forceTo) return; const ov = scene.overrideMaterial; scene.overrideMaterial = matS; const ac = R.autoClear; R.autoClear = true;
    if (forceTo || ++countNow > 24 && last.distanceToSquared(focusAt) > 140) { countNow = 0; last.copy(focusAt); aimSun(cS1, focusAt, 250, 420, 2048, U.uS1.value); R.setRenderTarget(S1); R.render(scene, cS1); }
    aimSun(cS0, focusAt, M.shadowRadius || 40, 170, 2048, U.uS0.value); R.setRenderTarget(S0); R.render(scene, cS0); scene.overrideMaterial = ov; R.autoClear = ac; R.setRenderTarget(null);
  };
  M.rebuild = () => { countNow = 999; last.set(1e9, 0, 0); };

  // ---------- the hour: from golden sun to nightfall ----------
  const H = [
    { h: 0, el: 25, sun: '#ffd9a0', si: 3.05, zen: '#6fb0dd', hor: '#f3dcb4', hs: '#ffe2a6', amb: '#a9bde6', ai: .80, ground: '#b07a58', ci: .42, night: 0, exp: 1.0, fog: .00085 },
    { h: .38, el: 15, sun: '#ffb56a', si: 3.15, zen: '#6699cf', hor: '#f8c795', hs: '#ffc373', amb: '#a3a8dd', ai: .74, ground: '#b56d50', ci: .42, night: .08, exp: 1.0, fog: .0011 },
    { h: .62, el: 8.5, sun: '#ff8a48', si: 3.1, zen: '#4a68b0', hor: '#f39a80', hs: '#ff9450', amb: '#8f8bd0', ai: .66, ground: '#a55a56', ci: .38, night: .42, exp: 1.06, fog: .0013 },
    { h: .82, el: 5, sun: '#ff6a44', si: 1.1, zen: '#2c3f88', hor: '#d97a86', hs: '#ff7a4c', amb: '#6d74c6', ai: .60, ground: '#7a4a66', ci: .32, night: .80, exp: 1.16, fog: .0013 },
    { h: 1, el: 4, sun: '#ff6a50', si: .0, zen: '#18265e', hor: '#8a5a94', hs: '#f0705a', amb: '#5560b4', ai: .54, ground: '#4a3a66', ci: .28, night: 1, exp: 1.25, fog: .0012 },
  ].map(k => ({ ...k, sun: color(k.sun), zen: color(k.zen), hor: color(k.hor), hs: color(k.hs), amb: color(k.amb), ground: color(k.ground) }));
  M.azimuth = -.62; M.exposure = 1;
  M.hour = h => {
    h = lim(h, 0, 1); let i = 0; while (i < H.length - 2 && H[i + 1].h < h) i++; const a = H[i], b = H[i + 1], t = strip(h, a.h, b.h), el = mix(a.el, b.el, t) * PI / 180, az = M.azimuth; M.h = h;
    U.uSun.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); U.uSunColor.value.lerpColors(a.sun, b.sun, t).multiplyScalar(mix(a.si, b.si, t)); U.uZen.value.lerpColors(a.zen, b.zen, t); U.uHor.value.lerpColors(a.hor, b.hor, t); U.uHorSun.value.lerpColors(a.hs, b.hs, t); U.uAmb.value.lerpColors(a.amb, b.amb, t).multiplyScalar(mix(a.ai, b.ai, t)); U.uGround.value.lerpColors(a.ground, b.ground, t).multiplyScalar(mix(a.ci, b.ci, t)); U.uLower.value.copy(U.uHor.value).multiplyScalar(.55); U.uNight.value = mix(a.night, b.night, t); U.uFog.value = mix(a.fog, b.fog, t); M.exposure = mix(a.exp, b.exp, t);
  };
  M.hour(0); return M;
}

// ---------- finish: occlusion, scale-model focus, glow and color ----------
export function createFinish(R) {
  const cq = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  const quad = new THREE.Mesh(tri); quad.frustumCulled = false; const stage = new THREE.Scene(); stage.add(quad);
  const passe = (frag, un) => new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 vUv;\n' + frag, uniforms: un, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  const wheel = (m, target) => { quad.material = m; R.setRenderTarget(target); R.render(stage, cq); };
  const LIN = 'uniform sampler2D tProf; uniform vec2 uPN; float lin(vec2 u) { float d = texture2D(tProf, u).r; return uPN.x * uPN.y / (uPN.y - d * (uPN.y - uPN.x)); }';
  const G = { uPN: { value: new THREE.Vector2(.1, 2000) }, uRes: { value: new THREE.Vector2() }, uHalved: { value: new THREE.Vector2() }, uTan: { value: new THREE.Vector2() }, tProf: { value: null }, uFocus: { value: new THREE.Vector4(5, .5, 1, 0) } };
  const mAO = passe(`${LIN} uniform vec2 uHalved, uTan; float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
    vec3 pos(vec2 u) { float z = lin(u); return vec3((u * 2. - 1.) * uTan * z, z); }
    void main() { vec3 P = pos(vUv); if (P.z > 140.) { gl_FragColor = vec4(1., P.z, 0., 1.); return; } vec2 px = 1. / uHalved; vec3 a = pos(vUv + vec2(px.x, 0.)) - P, b = P - pos(vUv - vec2(px.x, 0.)), c = pos(vUv + vec2(0., px.y)) - P, d = P - pos(vUv - vec2(0., px.y)); vec3 dx = abs(a.z) < abs(b.z) ? a : b, dy = abs(c.z) < abs(d.z) ? c : d, N = normalize(cross(dy, dx)); if (N.z > 0.) N = -N;
      float radius = .55 + P.z * .028, r = min(radius / (P.z * uTan.y) * .5, .11), an = ign(gl_FragCoord.xy) * 6.2831853, o = 0.; vec2 asp = vec2(uTan.y / uTan.x, 1.);
      for (int i = 0; i < 10; i++) { float k = (float(i) + .5) / 10., t = an + float(i) * 2.399963; vec3 q = pos(vUv + vec2(cos(t), sin(t)) * asp * r * k) - P; float l = length(q); o += max(dot(q / (l + .001), N) - .06, 0.) * (1. - smoothstep(radius * .5, radius * 1.6, l)); }
      float ao = 1. - o / 10. * 2.1; gl_FragColor = vec4(mix(clamp(ao, 0., 1.), 1., smoothstep(80., 140., P.z)), P.z, 0., 1.); }`, G);
  const mAOb = passe('uniform sampler2D tA; uniform vec2 uDir; void main() { vec4 c = texture2D(tA, vUv); float s = c.r * .28, p = .28; for (int i = 1; i < 4; i++) { float w = .24 - float(i) * .05; for (float k = -1.; k < 2.; k += 2.) { vec4 q = texture2D(tA, vUv + uDir * float(i) * k); float e = w * max(0., 1. - abs(q.g - c.g) / (.12 + c.g * .03)); s += q.r * e; p += e; } } gl_FragColor = vec4(s / p, c.g, 0., 1.); }', { tA: { value: null }, uDir: { value: new THREE.Vector2() } });
  // focus: x = distance in focus, y = background strength, z = strength of the top and bottom bands, w = foreground strength
  const COC = `uniform vec4 uFocus; float coc(float z, vec2 u) { float f = uFocus.x, distant = clamp((z - f * 2.2) / (z + f * 6.), 0., 1.) * uFocus.y, front = clamp((f * .62 - z) / (f * .62), 0., 1.) * uFocus.w; float t = smoothstep(.20, .52, abs(u.y - .47)) * uFocus.z; return clamp(max(max(distant, front), t * smoothstep(0., .5, abs(z - f) / f)), 0., 1.); }`;
  const mHalf = passe(`${LIN}${COC} uniform sampler2D tC, tA; uniform vec2 uRes; uniform float uAO; void main() { vec2 p = .5 / uRes; vec3 c = min(texture2D(tC, vUv + p).rgb, 14.) + min(texture2D(tC, vUv - p).rgb, 14.); c *= .5; float a = mix(1., texture2D(tA, vUv).r, uAO); c *= mix(vec3(.30, .20, .24), vec3(1.), a); gl_FragColor = vec4(c, coc(lin(vUv), vUv)); }`, { ...G, tC: { value: null }, tA: { value: null }, uAO: { value: 1 } });
  const mFocus = passe('uniform sampler2D tM; uniform vec2 uHalved; uniform float uRadius; float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); } void main() { vec4 c = texture2D(tM, vUv); vec3 s = c.rgb; float p = 1., an = ign(gl_FragCoord.xy) * 6.2831853; for (int i = 0; i < 18; i++) { float k = sqrt((float(i) + .5) / 18.), t = an + float(i) * 2.399963; vec2 o = vec2(cos(t), sin(t)) * k * uRadius; vec4 q = texture2D(tM, vUv + o / uHalved * max(c.a, .12)); float w = smoothstep(.0, .25, q.a + (1. - k) * .2) * (1. + dot(q.rgb, vec3(.12))); s += q.rgb * w; p += w; } gl_FragColor = vec4(s / p, c.a); }', { ...G, tM: { value: null }, uRadius: { value: 5 } });
  const mFall = passe('uniform sampler2D tB; uniform vec2 uPx; uniform float uCut; void main() { vec3 c = (texture2D(tB, vUv + uPx * vec2(1., 1.)).rgb + texture2D(tB, vUv + uPx * vec2(-1., 1.)).rgb + texture2D(tB, vUv + uPx * vec2(1., -1.)).rgb + texture2D(tB, vUv + uPx * vec2(-1., -1.)).rgb) * .25; if (uCut > 0.) { float l = max(c.r, max(c.g, c.b)); c *= max(l - uCut, 0.) / max(l, .001); } gl_FragColor = vec4(c, 1.); }', { tB: { value: null }, uPx: { value: new THREE.Vector2() }, uCut: { value: 0 } });
  const mRise = passe('uniform sampler2D tB, tD; uniform vec2 uPx; void main() { vec3 c = vec3(0.); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { float w = (2. - abs(float(i))) * (2. - abs(float(j))) / 16.; c += texture2D(tB, vUv + uPx * vec2(i, j)).rgb * w; } gl_FragColor = vec4(c + texture2D(tD, vUv).rgb, 1.); }', { tB: { value: null }, tD: { value: null }, uPx: { value: new THREE.Vector2() } });
  const mEnd = passe(`${LIN}${COC} uniform sampler2D tC, tA, tF, tB; uniform vec2 uRes; uniform float uAO, uExp, uT, uDof, uNight, uVel, uDark, uGlow;
    vec3 grain(vec3 x) { x *= .86; return clamp((x * (1.75 * x + .20)) / (x * (1.68 * x + .76) + .17), 0., 1.); }
    void main() { vec2 u = vUv; vec2 cc = u - .5; float rr = dot(cc, cc); vec3 c = texture2D(tC, u).rgb; float k = coc(lin(u), u); c *= mix(vec3(.30, .20, .24), vec3(1.), mix(1., texture2D(tA, u).r, uAO));
      if (uDof > 0.) { vec4 f = texture2D(tF, u); c = mix(c, f.rgb, smoothstep(.10, .45, max(k, f.a * .6 * step(k, f.a))) * uDof); }
      if (uVel > .001) { vec3 s = c; for (int i = 1; i < 5; i++) s += texture2D(tF, .5 + cc * (1. - float(i) * .018 * uVel)).rgb; c = mix(c, s / 5., smoothstep(.10, .34, rr) * min(1., uVel)); }
      c += texture2D(tB, u).rgb * uGlow; c *= uExp * (1. - .42 * smoothstep(.12, .62, rr));
      float l = dot(c, vec3(.25, .62, .13)); c = mix(vec3(l), c, 1.03); c = grain(c); c = pow(c, vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .18); c += vec3(.012, .004, .016) * (1. - c); c *= 1. - uDark;
      float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy + floor(uT * 12.) * 7., vec2(.06711056, .00583715)))); gl_FragColor = vec4(c + (g - .5) * .012, 1.); }`, { ...G, tC: { value: null }, tA: { value: null }, tF: { value: null }, tB: { value: null }, uAO: { value: 1 }, uExp: { value: 1 }, uT: { value: 0 }, uDof: { value: 1 }, uNight: { value: 0 }, uVel: { value: 0 }, uDark: { value: 0 }, uGlow: { value: .10 } });
  let A = {}; const target = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
  const P = { level: 2, focusAt: G.uFocus.value, vel: 0, darkness: 0, un: mEnd.uniforms };
  P.size_ = (w, h, am = 4) => { for (const k in A) { A[k].depthTexture?.dispose(); A[k].dispose(); } w = Math.round(w); h = Math.round(h); const mw = w >> 1, mh = h >> 1; A = { scene: target(w, h, { depthBuffer: true, samples: am, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }), ao: target(mw, mh), ao2: target(mw, mh), halved: target(mw, mh), focusAt: target(mw, mh) }; for (let i = 1; i < 5; i++) { A['d' + i] = target(mw >> i, mh >> i); if (i < 4) A['s' + i] = target(mw >> i, mh >> i); } G.uRes.value.set(w, h); G.uHalved.value.set(mw, mh); G.tProf.value = A.scene.depthTexture; };
  P.draws = (scene, cam, exp, t, night) => {
    const ac = R.autoClear; R.setRenderTarget(A.scene); R.autoClear = true; R.render(scene, cam); P.calls = R.info.render.calls; P.tris = R.info.render.triangles; R.autoClear = false; G.uPN.value.set(cam.near, cam.far); const tn = Math.tan(cam.fov * PI / 360); G.uTan.value.set(tn * cam.aspect, tn);
    const ao = P.level >= 2 ? 1 : 0, dof = P.level >= 1 ? 1 : 0, mw = A.halved.width, mh = A.halved.height;
    if (ao) { wheel(mAO, A.ao); mAOb.uniforms.tA.value = A.ao.texture; mAOb.uniforms.uDir.value.set(1 / mw, 0); wheel(mAOb, A.ao2); mAOb.uniforms.tA.value = A.ao2.texture; mAOb.uniforms.uDir.value.set(0, 1 / mh); wheel(mAOb, A.ao); }
    mHalf.uniforms.tC.value = A.scene.texture; mHalf.uniforms.tA.value = A.ao.texture; mHalf.uniforms.uAO.value = ao; wheel(mHalf, A.halved);
    if (dof) { mFocus.uniforms.tM.value = A.halved.texture; mFocus.uniforms.uRadius.value = mh / 540 * 6.5; wheel(mFocus, A.focusAt); }
    let f = A.halved; for (let i = 1; i < 5; i++) { mFall.uniforms.tB.value = f.texture; mFall.uniforms.uPx.value.set(.5 / f.width, .5 / f.height); mFall.uniforms.uCut.value = i === 1 ? 1.15 : 0; wheel(mFall, A['d' + i]); f = A['d' + i]; }
    for (let i = 3; i > 0; i--) { mRise.uniforms.tB.value = f.texture; mRise.uniforms.tD.value = A['d' + i].texture; mRise.uniforms.uPx.value.set(1 / f.width, 1 / f.height); wheel(mRise, A['s' + i]); f = A['s' + i]; }
    const m = mEnd.uniforms; m.tC.value = A.scene.texture; m.tA.value = A.ao.texture; m.tF.value = dof ? A.focusAt.texture : A.halved.texture; m.tB.value = f.texture; m.uAO.value = ao; m.uDof.value = dof; m.uExp.value = exp; m.uT.value = t; m.uNight.value = night; m.uVel.value = P.vel; m.uDark.value = P.darkness; m.uGlow.value = .16 + night * .14; wheel(mEnd, null); R.autoClear = ac;
  };
  return P;
}
