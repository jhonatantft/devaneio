// Ladeira — a massinha: um material só para tudo, sol, sombra, céu, mar e o acabamento de maquete.
import * as THREE from '../../comum/three.module.js';
import { lim, mix, faixa, suave, dado, PI, TAU } from './base.js';

const cor = h => new THREE.Color(h);
const V3 = THREE.Vector3;

// ---------- textura da massa: caroço, alisada de polegar e digital ----------
function texturaMassa() {
  const n = 256, h = new Float32Array(n * n), r = dado(77);
  const grade = (f, w) => { const m = n / f | 0, g = Float32Array.from({ length: m * m }, () => r()); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const fx = x / f, fy = y / f, i = fx | 0, j = fy | 0, a = suave(fx - i), b = suave(fy - j), q = (p, o) => g[((j + o) % m) * m + (i + p) % m]; h[y * n + x] += w * mix(mix(q(0, 0), q(1, 0), a), mix(q(0, 1), q(1, 1), a), b); } };
  grade(64, 1.0); grade(32, .75); grade(16, .34); grade(8, .12); grade(4, .05);
  const manchas = Float32Array.from(h);
  // digitais: arcos concêntricos tortos dentro de uma elipse
  for (let k = 0; k < 9; k++) {
    const cx = r() * n, cy = r() * n, a = r() * PI, rx = r.em(20, 30), ry = rx * r.em(1.2, 1.5), dx0 = r.em(-6, 6), forca = r.em(.05, .10);
    for (let j = -46; j < 46; j++) for (let i = -46; i < 46; i++) { const u = i * Math.cos(a) + j * Math.sin(a), v = -i * Math.sin(a) + j * Math.cos(a), e = Math.hypot(u / rx, v / ry); if (e > 1) continue; const jan = suave((1 - e) * 2.2), d = Math.hypot(u - dx0, v * .62 + 8 + Math.sin(u * .16) * 2.5); const p = (((cy + j) | 0) + n) % n * n + (((cx + i) | 0) + n) % n; h[p] += jan * (Math.sin(d * TAU / 4.6) * forca - .10); }
  }
  const d = new Uint8Array(n * n * 4), at = (x, y) => h[((y + n) % n) * n + (x + n) % n];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = (y * n + x) * 4, gx = (at(x + 1, y) - at(x - 1, y)) * 2.6, gy = (at(x, y + 1) - at(x, y - 1)) * 2.6; d[o] = lim(127.5 + gx * 127, 0, 255); d[o + 1] = lim(127.5 + gy * 127, 0, 255); d[o + 2] = lim(manchas[y * n + x] / 2.26 * 255, 0, 255); d[o + 3] = r() * 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// ---------- pedaços de shader ----------
const CEU = `
uniform vec3 uSol, uSolCor, uZen, uHor, uHorSol, uBaixo; uniform float uNoite, uT;
vec3 ceu(vec3 d) {
  float h = max(d.y, 0.), a = pow(1. - h, 5.), b = pow(1. - h, 14.);
  float lado = .5 + .5 * dot(normalize(d.xz + 1e-4), normalize(uSol.xz + 1e-4));
  vec3 c = mix(uZen, uHor, a * .85); c = mix(c, uHorSol, b * (.25 + .75 * lado * lado));
  float s = max(dot(d, uSol), 0.); c += uSolCor * (pow(s, 24.) * .10 + pow(s, 180.) * .22) * (1. - uNoite);
  return mix(c, uBaixo, smoothstep(0., -.35, d.y));
}`;
const RUIDO = `
float acaso(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }`;
const MOV = `
attribute vec4 ext; uniform float uT, uFesta;
vec3 mexe(vec3 p, vec3 n) {
  float m = ext.w, f = ext.z * .0246;
  if (m < .5) return p;
  float tq = floor(uT * 12.) / 12.;                                 // doze poses por segundo
  if (m < 1.5) { p.y += abs(sin(tq * (5.2 + fract(f * 3.7) * 2.4) + f)) * (.05 + .30 * uFesta); }
  else if (m < 2.5) { float o = sin(tq * 2.6 + p.x * 1.7 + p.z * 1.3 + f); p += n * o * .055; p.y += sin(tq * 2.1 + f + p.x) * .02; }
  else if (m < 3.5) { p.x += sin(tq * 1.5 + f + p.z * .3) * .07; p.z += cos(tq * 1.2 + f) * .05; }
  else { p.y += sin(tq * 1.4 + f + p.z * .05) * .12; }
  return p;
}`;

const VERT = `
attribute vec4 cor; ${MOV}
varying vec3 vP, vL, vN, vNl, vC; varying vec2 vUv; varying float vAo, vEmi, vFase; flat varying float vTipo;
void main() {
  vec3 p = mexe(position, normal); vec4 q = vec4(p, 1.); vec3 n = normal;
  #ifdef USE_INSTANCING
    q = instanceMatrix * q; n = mat3(instanceMatrix) * n;
  #endif
  vec3 c = cor.rgb;
  #ifdef USE_INSTANCING_COLOR
    c *= instanceColor;
  #endif
  vC = c * c * (c * .305306 + .682171) + c * .012523;
  q = modelMatrix * q; vP = q.xyz; vL = position; vN = mat3(modelMatrix) * n; vNl = normal; vUv = uv; vAo = cor.a; vEmi = ext.y / 255.; vFase = ext.z / 255.; vTipo = ext.x;
  gl_Position = projectionMatrix * viewMatrix * q;
}`;

const FRAG = `
precision highp sampler2DShadow;
uniform sampler2D tMassa; uniform sampler2DShadow tS0, tS1; uniform mat4 uS0, uS1; uniform vec3 uAmb, uChao, uLuzCor; uniform vec4 uLamp[8]; uniform float uFog, uAlfa, uPisca;
varying vec3 vP, vL, vN, vNl, vC; varying vec2 vUv; varying float vAo, vEmi, vFase; flat varying float vTipo;
${CEU}${RUIDO}
float sombra(vec3 p, vec3 n, float z) {
  float r = ign(gl_FragCoord.xy) * 6.2831853, s = 0.; vec4 q = uS0 * vec4(p + n * .045, 1.); vec3 a = q.xyz;
  vec2 b = abs(a.xy - .5); float dentro = 1. - smoothstep(.44, .49, max(b.x, b.y));
  if (dentro > 0. && a.z < 1.) { for (int i = 0; i < 8; i++) { float k = sqrt((float(i) + .5) / 8.) * .00155, t = r + float(i) * 2.399963; s += texture(tS0, vec3(a.xy + vec2(cos(t), sin(t)) * k, a.z - .0006)); } s /= 8.; } else { s = 1.; dentro = 0.; }
  if (dentro < 1.) { vec4 g = uS1 * vec4(p + n * .32, 1.); float l = 0.; vec2 e = abs(g.xy - .5); if (max(e.x, e.y) < .495 && g.z < 1.) { for (int i = 0; i < 4; i++) { float t = r + float(i) * 1.5708; l += texture(tS1, vec3(g.xy + vec2(cos(t), sin(t)) * .0006, g.z - .0009)); } l *= .25; } else l = 1.; s = mix(l, s, dentro); }
  return s;
}
void main() {
  vec3 N = normalize(vN), Vv = cameraPosition - vP; float dist = length(Vv); vec3 V = Vv / dist; if (!gl_FrontFacing) N = -N;
  vec3 alb = vC; int tp = int(vTipo + .5); float brilho = .16, dureza = 22., forca = 1., emi = 0., pele = .5, ao = vAo; vec3 luzEmi = vec3(1., .62, .26);
  float perto = 1. - smoothstep(14., 60., dist);
  // massa: relevo em três planos
  vec3 w = pow(abs(normalize(vNl)), vec3(4.)); w /= w.x + w.y + w.z; float esc = tp == 0 || tp == 9 ? .42 : .30; vec3 lp = vL * esc;
  vec4 tx = texture2D(tMassa, lp.zy), ty = texture2D(tMassa, lp.xz), tz = texture2D(tMassa, lp.xy); vec4 tm = tx * w.x + ty * w.y + tz * w.z;
  vec3 bump = vec3(0., (tx.yx - .5)) * w.x + vec3(ty.x - .5, 0., ty.y - .5) * w.y + vec3(tz.xy - .5, 0.) * w.z;
  alb *= .90 + .20 * tm.b;
  if (tp == 1) {                                                    // paralelepípedo
    vec2 g = vUv * vec2(2.5, 3.6); float fw = max(fwidth(g.x), fwidth(g.y)), fade = 1. - smoothstep(.25, .75, fw); g.x += step(1., mod(g.y, 2.)) * .5; vec2 id = floor(g), f = fract(g) - .5; id += .0; float a1 = acaso(id), a2 = acaso(id + 17.3); f += (vec2(a1, a2) - .5) * .10;
    vec2 e = abs(f) * vec2(1.04, 1.10); float q = pow(pow(e.x * 2., 4.) + pow(e.y * 2., 4.), .25), cupula = 1. - smoothstep(.72, 1.02, q);
    alb *= mix(1., (.80 + .36 * a1) * mix(.46, 1., cupula), fade); alb = mix(alb, alb * vec3(1.06, .98, .90), a2 * fade); ao *= mix(1., mix(.62, 1., cupula), fade);
    vec2 d = -normalize(f + 1e-4) * smoothstep(.35, .98, q) * .75 + (vec2(a2, a1) - .5) * .22; vec2 lat = normalize(dFdx(vP).xz * dFdy(vUv).y - dFdy(vP).xz * dFdx(vUv).y + 1e-6);
    vec3 T = normalize(vec3(lat.x, 0., lat.y)), B = cross(T, N); N = normalize(N - (T * d.x + B * -d.y) * fade * .9); brilho = .22; forca = .6; pele = .1;
  } else if (tp == 2) {                                             // telha de barro
    vec2 g = vUv * vec2(3.2, 2.3); float fw = max(fwidth(g.x), fwidth(g.y)), fade = 1. - smoothstep(.3, .9, fw), a = acaso(floor(g)), u = fract(g.x) - .5, v = fract(g.y);
    alb *= mix(1., .74 + .48 * a, .35 + .65 * fade); alb *= mix(1., mix(.55, 1., smoothstep(.0, .16, v)) * (1. - .35 * smoothstep(.30, .5, abs(u))), fade);
    vec3 T = normalize(dFdx(vP) * dFdy(vUv).y - dFdy(vP) * dFdx(vUv).y + 1e-6); N = normalize(N + T * u * 1.5 * fade); forca = .7;
  } else if (tp == 3) { forca = 1.3; alb *= .92 + .16 * texture2D(tMassa, vP.xz * 1.1).a * perto + .06 * tm.b; pele = .3; brilho = .05; float o = sin(vP.x * 2.1 + vP.z * 5.2 + tm.b * 7.); bump.z += o * .10 * perto; }
  else if (tp == 4) { forca = 2.3; alb *= .78 + .5 * tm.b; pele = .7; brilho = .10; }
  else if (tp == 5) { float g = vUv.x * 3.1, f = fract(g), a = acaso(vec2(floor(g), 3.)); float veio = texture2D(tMassa, vec2(vUv.x * 1.3 + a, vUv.y * .10)).b; alb *= (.76 + .34 * a) * (.80 + .4 * veio); float j = smoothstep(.0, .06, min(f, 1. - f)); alb *= mix(.45, 1., j); forca = .5; }
  else if (tp == 6) { brilho = .62; dureza = 40.; forca = .55; pele = 0.; }
  else if (tp == 7) {                                               // janela
    vec2 g = vUv; float cx = smoothstep(.030, .045, abs(g.x - .5)), cy = smoothstep(.022, .035, abs(g.y - .56)), aro = smoothstep(.0, .05, min(min(g.x, 1. - g.x), min(g.y, 1. - g.y))); float vidro = cx * cy * aro, on = smoothstep(vFase * .82 + .06, vFase * .82 + .16, uNoite) * step(vFase, .86);
    vec3 R = reflect(-V, N); vec3 vd = mix(vec3(.05, .07, .10), ceu(normalize(vec3(R.x, abs(R.y) + .08, R.z))), .42); float cort = smoothstep(.16, .20, abs(g.x - .5)) * .45; vec3 quente = mix(vec3(1., .44, .12), vec3(1., .66, .28), fract(vFase * 7.3));
    alb = mix(alb, vd * .8, vidro); emi = vidro * on * (1.05 - cort) * (.6 + .5 * g.y); luzEmi = quente; brilho = mix(.16, .7, vidro); dureza = 60.; forca = 1. - vidro; pele = 0.;
  } else if (tp == 8) { float on = smoothstep(vFase * .5 + .08, vFase * .5 + .2, uNoite); emi = vEmi * on * 5.5; luzEmi = mix(vC, vec3(1., .74, .40), .35); }
  else if (tp == 9) { pele = 1.6; brilho = .04; }
  else if (tp == 10) { vec2 g = vUv; float l = texture2D(tMassa, vP.xz * .045).b, j = abs(fract(g.y / 4.) - .5) * 4.; alb *= .84 + .30 * l; alb *= mix(.66, 1., smoothstep(.0, .07, 2. - j)); float rach = smoothstep(.02, .0, abs(texture2D(tMassa, vP.xz * .021).b - .5)); alb *= 1. - .18 * rach * perto; forca = .8; }
  N = normalize(N + bump * forca * (.30 + .55 * perto));
  float nl = dot(N, uSol), en = clamp((nl + .22) / 1.22, 0., 1.), s = uSolCor.r + uSolCor.g > .01 ? sombra(vP, normalize(vN), dist) : 0.; s = min(s, smoothstep(-.12, .10, nl));
  float dif = en * s, nv = max(dot(N, V), 0.); vec3 H = normalize(uSol + V);
  // luz que entra na massa e sai avermelhada na borda da sombra
  float borda = (1. - abs(dif * 2. - .55)) * step(.001, dif) ; vec3 luz = uSolCor * (dif + max(borda, 0.) * pele * vec3(.16, .045, .015));
  float cima = N.y * .5 + .5; vec3 amb = mix(uChao, uAmb, cima) + uHorSol * .16 * max(dot(N, normalize(vec3(uSol.x, .15, uSol.z))), 0.);
  if (tp == 9) luz += uSolCor * s * max(-nl, 0.) * .55;
  float aoc = ao; vec3 aoCor = mix(alb * .6 + vec3(.10, .05, .06), vec3(1.), aoc) * aoc + (1. - aoc) * aoc * .25 * alb;
  vec3 c = alb * (luz * mix(1., aoc, .35) + amb * aoCor);
  c += uSolCor * s * pow(max(dot(N, H), 0.), dureza) * brilho * (.35 + .65 * step(0., nl)); c += uAmb * pow(1. - nv, 3.) * (.16 + brilho * .22) * aoc;
  if (uNoite > .01) { vec3 l = vec3(0.); for (int i = 0; i < 8; i++) { vec3 d = uLamp[i].xyz - vP; float q = dot(d, d); if (q > 260.) continue; float at = 1. / (1. + q * .16) * (1. - q / 260.), on = smoothstep(uLamp[i].w * .4 + .10, uLamp[i].w * .4 + .22, uNoite); d *= inversesqrt(q); l += vec3(1., .60, .25) * at * on * clamp((dot(N, d) + .3) / 1.3, 0., 1.); } c += alb * l * 5.2 * mix(1., aoc, .6); }
  c += luzEmi * emi * (tp == 7 ? 1. + .5 * uNoite : 1.); if (tp == 8) c += vC * vEmi * .25;
  #ifdef VIVA
    c += uLuzCor * alb;
  #endif
  vec3 dir = -V; float nev = 1. - exp(-max(dist - 18., 0.) * uFog); vec3 fc = ceu(normalize(vec3(dir.x, max(dir.y, .0) * .5 + .02, dir.z))); c = mix(c, fc, nev * .86);
  gl_FragColor = vec4(c, uAlfa);
  #ifdef FANTASMA
    float f = pow(1. - nv, 1.6); gl_FragColor = vec4(mix(vec3(.55, .85, 1.), vec3(1.), f) * (.35 + .9 * f) * (1. - .55 * uNoite), .12 + .5 * f);
  #endif
}`;

const VERT_SOMBRA = `${MOV}
void main() { vec4 q = vec4(mexe(position, normal), 1.);
  #ifdef USE_INSTANCING
    q = instanceMatrix * q;
  #endif
  gl_Position = projectionMatrix * modelViewMatrix * q; }`;

export function criarMassa(R) {
  const U = {
    uT: { value: 0 }, uFesta: { value: .4 }, tMassa: { value: texturaMassa() }, tS0: { value: null }, tS1: { value: null }, uS0: { value: new THREE.Matrix4() }, uS1: { value: new THREE.Matrix4() },
    uSol: { value: new V3(0, 1, 0) }, uSolCor: { value: new THREE.Color() }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uHorSol: { value: new THREE.Color() }, uBaixo: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uChao: { value: new THREE.Color() },
    uNoite: { value: 0 }, uFog: { value: .0011 }, uPisca: { value: 0 },
  };
  const todas = [];
  const material = (op = {}) => {
    const lamp = op.lamp || Array.from({ length: 8 }, () => new THREE.Vector4(0, -999, 0, 0));
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...U, uLamp: { value: lamp }, uAlfa: { value: 1 }, uLuzCor: { value: new THREE.Color(0, 0, 0) } }, side: op.dupla ? THREE.DoubleSide : THREE.FrontSide, defines: op.defs || {}, transparent: !!op.transp, depthWrite: !op.transp, blending: op.transp ? THREE.CustomBlending : THREE.NoBlending });
    m.lamp = lamp; todas.push(m); return m;
  };

  // ---------- céu ----------
  const ceuMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: U, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 900., 1.); }', fragmentShader: `varying vec3 vD; ${CEU}${RUIDO}
    void main() { vec3 d = normalize(vD), c = ceu(d); float s = dot(d, uSol); c += uSolCor * smoothstep(.99935, .99965, s) * 3.2 * (1. - uNoite);
      vec2 g = vec2(atan(d.z, d.x) * 26., d.y * 46.), id = floor(g), f = fract(g) - .5; float a = acaso(id); f += (vec2(acaso(id + 3.1), acaso(id + 7.7)) - .5) * .7; float e = smoothstep(.085, .03, length(f)) * step(.80, a) * smoothstep(.10, .45, d.y); c += e * uNoite * uNoite * vec3(1., .92, .78) * (.5 + .5 * sin(floor(uT * 6.) * .9 + a * 40.)) * 1.1;
      gl_FragColor = vec4(c, 1.); }` });
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), ceuMat); ceu.frustumCulled = false; ceu.renderOrder = -10; ceu.layers.set(2);

  // ---------- mar ----------
  const marMat = new THREE.ShaderMaterial({ uniforms: { ...U, uPraia: { value: 0 } }, vertexShader: `uniform float uT; varying vec3 vP; varying float vO; void main() { vec3 p = position; vec4 q = modelMatrix * vec4(p, 1.); float t = floor(uT * 12.) / 12.; float o = sin(q.z * .22 + t * 1.1 + sin(q.x * .05) * 1.6) * .28 + sin(q.x * .13 - t * .8 + q.z * .07) * .16; q.y += o * exp(-max(-q.z - 1700., 0.) * .002); vO = o; vP = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`, fragmentShader: `uniform sampler2D tMassa; uniform float uFog, uPraia; uniform vec3 uAmb; varying vec3 vP; varying float vO; ${CEU}${RUIDO}
    void main() { vec3 Vv = cameraPosition - vP; float dist = length(Vv); vec3 V = Vv / dist; float tq = floor(uT * 12.) / 12.; vec2 a = texture2D(tMassa, vP.xz * .055 + vec2(tq * .012, tq * .03)).xy - .5, b = texture2D(tMassa, vP.xz * .017 - vec2(tq * .006, tq * .01)).xy - .5; float lg = 1. / (1. + dist * .004);
      vec3 N = normalize(vec3(a.x * .9 + b.x * .8, 1.5 + dist * .004, a.y * .9 + b.y * .8 - cos(vP.z * .22 + tq * 1.1) * .10 * lg)); vec3 Rf = reflect(-V, N); Rf.y = abs(Rf.y) + .02; float fr = .06 + .80 * pow(1. - max(dot(N, V), 0.), 4.); float raso = smoothstep(70., 0., uPraia - vP.z);
      vec3 agua = mix(vec3(.020, .150, .215), vec3(.10, .46, .44), raso) * (uAmb * 1.1 + uSolCor * .22); vec3 c = mix(agua, ceu(normalize(Rf)), fr); vec3 H = normalize(V + uSol); c += uSolCor * pow(max(dot(N, H), 0.), 160.) * 2.6 + uSolCor * pow(max(dot(N, H), 0.), 24.) * .10;
      float l = uPraia - vP.z, onda = sin(tq * .55) * 2.2, m = texture2D(tMassa, vP.xz * .05 + tq * .004).b, e = 0.; for (int i = 0; i < 3; i++) { float q = l - float(i) * 9. - onda * (1. - float(i) * .25) - (m - .5) * 9. - 1.; e = max(e, smoothstep(1.7 - float(i) * .35, .0, abs(q)) * (1. - float(i) * .24)); } vec3 esp = vec3(.96, .95, .92) * (uAmb * 1.0 + uSolCor * .36 + .02); c = mix(c, esp, e * .92);
      float nev = 1. - exp(-max(dist - 18., 0.) * uFog); vec3 dir = -V; c = mix(c, ceu(normalize(vec3(dir.x, .02, dir.z))), nev * .80); gl_FragColor = vec4(c, 1.); }` });

  // ---------- sombras: uma perto, nítida; outra larga, para a cidade toda ----------
  const alvoS = n => { const t = new THREE.WebGLRenderTarget(n, n, { depthBuffer: true, stencilBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, format: THREE.RedFormat, type: THREE.UnsignedByteType }); t.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); t.depthTexture.compareFunction = THREE.LessEqualCompare; t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.LinearFilter; return t; };
  const S0 = alvoS(2048), S1 = alvoS(2048), cS0 = new THREE.OrthographicCamera(), cS1 = new THREE.OrthographicCamera(); cS1.layers.set(1); U.tS0.value = S0.depthTexture; U.tS1.value = S1.depthTexture;
  const matS = new THREE.ShaderMaterial({ vertexShader: VERT_SOMBRA, fragmentShader: 'void main() { gl_FragColor = vec4(1.); }', uniforms: U, colorWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 });
  const VIES = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), alto = new V3(0, 1, 0), t0 = new V3(), t1 = new V3(), tb = new V3();
  function apontaSol(c, alvo, r, fundo, n, mat) {
    const L = U.uSol.value; t0.crossVectors(alto, L).normalize(); t1.crossVectors(L, t0).normalize(); const tex = 2 * r / n, a = Math.round(alvo.dot(t0) / tex) * tex, b = Math.round(alvo.dot(t1) / tex) * tex, k = alvo.dot(L); tb.set(0, 0, 0).addScaledVector(t0, a).addScaledVector(t1, b).addScaledVector(L, k);
    c.left = c.bottom = -r; c.right = c.top = r; c.near = 0; c.far = fundo * 2; c.position.copy(tb).addScaledVector(L, fundo); c.up.copy(t1); c.lookAt(tb); c.updateMatrixWorld(); c.updateProjectionMatrix(); mat.multiplyMatrices(VIES, c.projectionMatrix).multiply(c.matrixWorldInverse);
  }
  const M = { U, material, ceu, marMat, todas, lampViva: null };
  let conta = 99; const ultimo = new V3(1e9, 0, 0);
  M.sombras = (cena, foco, forcar) => {
    if (U.uSolCor.value.r < .02 && !forcar) return; const ov = cena.overrideMaterial; cena.overrideMaterial = matS; const ac = R.autoClear; R.autoClear = true;
    if (forcar || ++conta > 24 && ultimo.distanceToSquared(foco) > 140) { conta = 0; ultimo.copy(foco); apontaSol(cS1, foco, 250, 420, 2048, U.uS1.value); R.setRenderTarget(S1); R.render(cena, cS1); }
    apontaSol(cS0, foco, M.raioSombra || 40, 170, 2048, U.uS0.value); R.setRenderTarget(S0); R.render(cena, cS0); cena.overrideMaterial = ov; R.autoClear = ac; R.setRenderTarget(null);
  };
  M.refaz = () => { conta = 999; ultimo.set(1e9, 0, 0); };

  // ---------- a hora: do sol dourado à noitinha ----------
  const H = [
    { h: 0, el: 25, sol: '#ffd9a0', si: 3.05, zen: '#6fb0dd', hor: '#f3dcb4', hs: '#ffe2a6', amb: '#a9bde6', ai: .80, chao: '#b07a58', ci: .42, noite: 0, exp: 1.0, fog: .00085 },
    { h: .38, el: 15, sol: '#ffb56a', si: 3.15, zen: '#6699cf', hor: '#f8c795', hs: '#ffc373', amb: '#a3a8dd', ai: .74, chao: '#b56d50', ci: .42, noite: .08, exp: 1.0, fog: .0011 },
    { h: .62, el: 8.5, sol: '#ff8a48', si: 3.1, zen: '#4a68b0', hor: '#f39a80', hs: '#ff9450', amb: '#8f8bd0', ai: .66, chao: '#a55a56', ci: .38, noite: .42, exp: 1.06, fog: .0013 },
    { h: .82, el: 5, sol: '#ff6a44', si: 1.1, zen: '#2c3f88', hor: '#d97a86', hs: '#ff7a4c', amb: '#6d74c6', ai: .60, chao: '#7a4a66', ci: .32, noite: .80, exp: 1.16, fog: .0013 },
    { h: 1, el: 4, sol: '#ff6a50', si: .0, zen: '#18265e', hor: '#8a5a94', hs: '#f0705a', amb: '#5560b4', ai: .54, chao: '#4a3a66', ci: .28, noite: 1, exp: 1.25, fog: .0012 },
  ].map(k => ({ ...k, sol: cor(k.sol), zen: cor(k.zen), hor: cor(k.hor), hs: cor(k.hs), amb: cor(k.amb), chao: cor(k.chao) }));
  M.azimute = -.62; M.exposicao = 1;
  M.hora = h => {
    h = lim(h, 0, 1); let i = 0; while (i < H.length - 2 && H[i + 1].h < h) i++; const a = H[i], b = H[i + 1], t = faixa(h, a.h, b.h), el = mix(a.el, b.el, t) * PI / 180, az = M.azimute; M.h = h;
    U.uSol.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); U.uSolCor.value.lerpColors(a.sol, b.sol, t).multiplyScalar(mix(a.si, b.si, t)); U.uZen.value.lerpColors(a.zen, b.zen, t); U.uHor.value.lerpColors(a.hor, b.hor, t); U.uHorSol.value.lerpColors(a.hs, b.hs, t); U.uAmb.value.lerpColors(a.amb, b.amb, t).multiplyScalar(mix(a.ai, b.ai, t)); U.uChao.value.lerpColors(a.chao, b.chao, t).multiplyScalar(mix(a.ci, b.ci, t)); U.uBaixo.value.copy(U.uHor.value).multiplyScalar(.55); U.uNoite.value = mix(a.noite, b.noite, t); U.uFog.value = mix(a.fog, b.fog, t); M.exposicao = mix(a.exp, b.exp, t);
  };
  M.hora(0); return M;
}

// ---------- acabamento: oclusão, foco de maquete, brilho e cor ----------
export function criarAcabamento(R) {
  const cq = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  const quad = new THREE.Mesh(tri); quad.frustumCulled = false; const palco = new THREE.Scene(); palco.add(quad);
  const passe = (frag, un) => new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 vUv;\n' + frag, uniforms: un, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  const roda = (m, alvo) => { quad.material = m; R.setRenderTarget(alvo); R.render(palco, cq); };
  const LIN = 'uniform sampler2D tProf; uniform vec2 uPN; float lin(vec2 u) { float d = texture2D(tProf, u).r; return uPN.x * uPN.y / (uPN.y - d * (uPN.y - uPN.x)); }';
  const G = { uPN: { value: new THREE.Vector2(.1, 2000) }, uRes: { value: new THREE.Vector2() }, uMeia: { value: new THREE.Vector2() }, uTan: { value: new THREE.Vector2() }, tProf: { value: null }, uFoco: { value: new THREE.Vector4(5, .5, 1, 0) } };
  const mAO = passe(`${LIN} uniform vec2 uMeia, uTan; float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
    vec3 pos(vec2 u) { float z = lin(u); return vec3((u * 2. - 1.) * uTan * z, z); }
    void main() { vec3 P = pos(vUv); if (P.z > 140.) { gl_FragColor = vec4(1., P.z, 0., 1.); return; } vec2 px = 1. / uMeia; vec3 a = pos(vUv + vec2(px.x, 0.)) - P, b = P - pos(vUv - vec2(px.x, 0.)), c = pos(vUv + vec2(0., px.y)) - P, d = P - pos(vUv - vec2(0., px.y)); vec3 dx = abs(a.z) < abs(b.z) ? a : b, dy = abs(c.z) < abs(d.z) ? c : d, N = normalize(cross(dy, dx)); if (N.z > 0.) N = -N;
      float raio = .55 + P.z * .028, r = min(raio / (P.z * uTan.y) * .5, .11), an = ign(gl_FragCoord.xy) * 6.2831853, o = 0.; vec2 asp = vec2(uTan.y / uTan.x, 1.);
      for (int i = 0; i < 10; i++) { float k = (float(i) + .5) / 10., t = an + float(i) * 2.399963; vec3 q = pos(vUv + vec2(cos(t), sin(t)) * asp * r * k) - P; float l = length(q); o += max(dot(q / (l + .001), N) - .06, 0.) * (1. - smoothstep(raio * .5, raio * 1.6, l)); }
      float ao = 1. - o / 10. * 2.1; gl_FragColor = vec4(mix(clamp(ao, 0., 1.), 1., smoothstep(80., 140., P.z)), P.z, 0., 1.); }`, G);
  const mAOb = passe('uniform sampler2D tA; uniform vec2 uDir; void main() { vec4 c = texture2D(tA, vUv); float s = c.r * .28, p = .28; for (int i = 1; i < 4; i++) { float w = .24 - float(i) * .05; for (float k = -1.; k < 2.; k += 2.) { vec4 q = texture2D(tA, vUv + uDir * float(i) * k); float e = w * max(0., 1. - abs(q.g - c.g) / (.12 + c.g * .03)); s += q.r * e; p += e; } } gl_FragColor = vec4(s / p, c.g, 0., 1.); }', { tA: { value: null }, uDir: { value: new THREE.Vector2() } });
  // foco: x = distância em foco, y = força do fundo, z = força das faixas de cima e de baixo, w = força da frente
  const COC = `uniform vec4 uFoco; float coc(float z, vec2 u) { float f = uFoco.x, longe = clamp((z - f * 2.2) / (z + f * 6.), 0., 1.) * uFoco.y, frente = clamp((f * .62 - z) / (f * .62), 0., 1.) * uFoco.w; float t = smoothstep(.20, .52, abs(u.y - .47)) * uFoco.z; return clamp(max(max(longe, frente), t * smoothstep(0., .5, abs(z - f) / f)), 0., 1.); }`;
  const mMeia = passe(`${LIN}${COC} uniform sampler2D tC, tA; uniform vec2 uRes; uniform float uAO; void main() { vec2 p = .5 / uRes; vec3 c = min(texture2D(tC, vUv + p).rgb, 14.) + min(texture2D(tC, vUv - p).rgb, 14.); c *= .5; float a = mix(1., texture2D(tA, vUv).r, uAO); c *= mix(vec3(.30, .20, .24), vec3(1.), a); gl_FragColor = vec4(c, coc(lin(vUv), vUv)); }`, { ...G, tC: { value: null }, tA: { value: null }, uAO: { value: 1 } });
  const mFoco = passe('uniform sampler2D tM; uniform vec2 uMeia; uniform float uRaio; float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); } void main() { vec4 c = texture2D(tM, vUv); vec3 s = c.rgb; float p = 1., an = ign(gl_FragCoord.xy) * 6.2831853; for (int i = 0; i < 18; i++) { float k = sqrt((float(i) + .5) / 18.), t = an + float(i) * 2.399963; vec2 o = vec2(cos(t), sin(t)) * k * uRaio; vec4 q = texture2D(tM, vUv + o / uMeia * max(c.a, .12)); float w = smoothstep(.0, .25, q.a + (1. - k) * .2) * (1. + dot(q.rgb, vec3(.12))); s += q.rgb * w; p += w; } gl_FragColor = vec4(s / p, c.a); }', { ...G, tM: { value: null }, uRaio: { value: 5 } });
  const mDesce = passe('uniform sampler2D tB; uniform vec2 uPx; uniform float uCorte; void main() { vec3 c = (texture2D(tB, vUv + uPx * vec2(1., 1.)).rgb + texture2D(tB, vUv + uPx * vec2(-1., 1.)).rgb + texture2D(tB, vUv + uPx * vec2(1., -1.)).rgb + texture2D(tB, vUv + uPx * vec2(-1., -1.)).rgb) * .25; if (uCorte > 0.) { float l = max(c.r, max(c.g, c.b)); c *= max(l - uCorte, 0.) / max(l, .001); } gl_FragColor = vec4(c, 1.); }', { tB: { value: null }, uPx: { value: new THREE.Vector2() }, uCorte: { value: 0 } });
  const mSobe = passe('uniform sampler2D tB, tD; uniform vec2 uPx; void main() { vec3 c = vec3(0.); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { float w = (2. - abs(float(i))) * (2. - abs(float(j))) / 16.; c += texture2D(tB, vUv + uPx * vec2(i, j)).rgb * w; } gl_FragColor = vec4(c + texture2D(tD, vUv).rgb, 1.); }', { tB: { value: null }, tD: { value: null }, uPx: { value: new THREE.Vector2() } });
  const mFim = passe(`${LIN}${COC} uniform sampler2D tC, tA, tF, tB; uniform vec2 uRes; uniform float uAO, uExp, uT, uDof, uNoite, uVel, uEscuro, uBrilho;
    vec3 filme(vec3 x) { x *= .86; return clamp((x * (1.75 * x + .20)) / (x * (1.68 * x + .76) + .17), 0., 1.); }
    void main() { vec2 u = vUv; vec2 cc = u - .5; float rr = dot(cc, cc); vec3 c = texture2D(tC, u).rgb; float k = coc(lin(u), u); c *= mix(vec3(.30, .20, .24), vec3(1.), mix(1., texture2D(tA, u).r, uAO));
      if (uDof > 0.) { vec4 f = texture2D(tF, u); c = mix(c, f.rgb, smoothstep(.10, .45, max(k, f.a * .6 * step(k, f.a))) * uDof); }
      if (uVel > .001) { vec3 s = c; for (int i = 1; i < 5; i++) s += texture2D(tF, .5 + cc * (1. - float(i) * .018 * uVel)).rgb; c = mix(c, s / 5., smoothstep(.10, .34, rr) * min(1., uVel)); }
      c += texture2D(tB, u).rgb * uBrilho; c *= uExp * (1. - .42 * smoothstep(.12, .62, rr));
      float l = dot(c, vec3(.25, .62, .13)); c = mix(vec3(l), c, 1.03); c = filme(c); c = pow(c, vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .18); c += vec3(.012, .004, .016) * (1. - c); c *= 1. - uEscuro;
      float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy + floor(uT * 12.) * 7., vec2(.06711056, .00583715)))); gl_FragColor = vec4(c + (g - .5) * .012, 1.); }`, { ...G, tC: { value: null }, tA: { value: null }, tF: { value: null }, tB: { value: null }, uAO: { value: 1 }, uExp: { value: 1 }, uT: { value: 0 }, uDof: { value: 1 }, uNoite: { value: 0 }, uVel: { value: 0 }, uEscuro: { value: 0 }, uBrilho: { value: .10 } });
  let A = {}; const alvo = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
  const P = { nivel: 2, foco: G.uFoco.value, vel: 0, escuro: 0, un: mFim.uniforms };
  P.tamanho = (w, h, am = 4) => { for (const k in A) { A[k].depthTexture?.dispose(); A[k].dispose(); } w = Math.round(w); h = Math.round(h); const mw = w >> 1, mh = h >> 1; A = { cena: alvo(w, h, { depthBuffer: true, samples: am, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }), ao: alvo(mw, mh), ao2: alvo(mw, mh), meia: alvo(mw, mh), foco: alvo(mw, mh) }; for (let i = 1; i < 5; i++) { A['d' + i] = alvo(mw >> i, mh >> i); if (i < 4) A['s' + i] = alvo(mw >> i, mh >> i); } G.uRes.value.set(w, h); G.uMeia.value.set(mw, mh); G.tProf.value = A.cena.depthTexture; };
  P.desenha = (cena, cam, exp, t, noite) => {
    const ac = R.autoClear; R.setRenderTarget(A.cena); R.autoClear = true; R.render(cena, cam); P.calls = R.info.render.calls; P.tris = R.info.render.triangles; R.autoClear = false; G.uPN.value.set(cam.near, cam.far); const tn = Math.tan(cam.fov * PI / 360); G.uTan.value.set(tn * cam.aspect, tn);
    const ao = P.nivel >= 2 ? 1 : 0, dof = P.nivel >= 1 ? 1 : 0, mw = A.meia.width, mh = A.meia.height;
    if (ao) { roda(mAO, A.ao); mAOb.uniforms.tA.value = A.ao.texture; mAOb.uniforms.uDir.value.set(1 / mw, 0); roda(mAOb, A.ao2); mAOb.uniforms.tA.value = A.ao2.texture; mAOb.uniforms.uDir.value.set(0, 1 / mh); roda(mAOb, A.ao); }
    mMeia.uniforms.tC.value = A.cena.texture; mMeia.uniforms.tA.value = A.ao.texture; mMeia.uniforms.uAO.value = ao; roda(mMeia, A.meia);
    if (dof) { mFoco.uniforms.tM.value = A.meia.texture; mFoco.uniforms.uRaio.value = mh / 540 * 6.5; roda(mFoco, A.foco); }
    let f = A.meia; for (let i = 1; i < 5; i++) { mDesce.uniforms.tB.value = f.texture; mDesce.uniforms.uPx.value.set(.5 / f.width, .5 / f.height); mDesce.uniforms.uCorte.value = i === 1 ? 1.15 : 0; roda(mDesce, A['d' + i]); f = A['d' + i]; }
    for (let i = 3; i > 0; i--) { mSobe.uniforms.tB.value = f.texture; mSobe.uniforms.tD.value = A['d' + i].texture; mSobe.uniforms.uPx.value.set(1 / f.width, 1 / f.height); roda(mSobe, A['s' + i]); f = A['s' + i]; }
    const m = mFim.uniforms; m.tC.value = A.cena.texture; m.tA.value = A.ao.texture; m.tF.value = dof ? A.foco.texture : A.meia.texture; m.tB.value = f.texture; m.uAO.value = ao; m.uDof.value = dof; m.uExp.value = exp; m.uT.value = t; m.uNoite.value = noite; m.uVel.value = P.vel; m.uEscuro.value = P.escuro; m.uBrilho.value = .16 + noite * .14; roda(mFim, null); R.autoClear = ac;
  };
  return P;
}
