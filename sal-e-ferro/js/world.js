// Sal e Ferro: asset loading, sunlight with its own shadows, sky, salt ground, water and static scenery.
import * as THREE from 'three';
import { openMesh, joinPlanes, download } from './mesh.js';
import { signature } from '../../shared/signature.js';

const HF = THREE.HalfFloatType;
export const RET = { x0: -32, x1: 32, y0: -44, y1: 36 };        // ground rectangle; y = front = -z in the game
export const RAS = { x0: -19, x1: 19, y0: -43, y1: 27 };        // area with footprints and marks
export const U = {
  t: { value: 0 }, dt: { value: 0 }, sun: { value: new THREE.Vector3() }, sunColor: { value: new THREE.Vector3() },
  tShadowL: { value: null }, tShadowR: { value: null }, mShadowL: { value: new THREE.Matrix4() }, mShadowR: { value: new THREE.Matrix4() },
  tSky: { value: null }, tHor: { value: null }, uSky: { value: new THREE.Vector4() }, tAmb: { value: null }, darkAmb: { value: 1 },
  tRef: { value: null }, mRef: { value: new THREE.Matrix4() }, refl: { value: 0 }, tDet: { value: null }, tRas: { value: null }, tWave: { value: null }, uWave: { value: new THREE.Vector4(0, 0, 24, 0) }, wind: { value: 1 }, neb: { value: 1 },
};
export const SHARED = `
  uniform float uT, uNeb, uAmbEsc; uniform vec3 uSun, uSunColor; uniform highp sampler2DShadow tShadowL, tShadowR; uniform mat4 mShadowL, mShadowR; uniform sampler2D tHor, tAmb;
  float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
  float pcf(highp sampler2DShadow t, vec3 c, float r, float ang) { float s = 0.; for (int i = 0; i < 10; i++) { float a = float(i) * 2.39996 + ang, q = sqrt((float(i) + .5) / 10.) * r; s += texture(t, vec3(c.xy + vec2(cos(a), sin(a)) * q, c.z)); } return s * .1; }
  float sunShadow(vec3 p, vec3 n) { float ang = ign(gl_FragCoord.xy) * 6.283, nl = clamp(dot(n, uSun), 0., 1.); vec3 q = p + n * (.035 + .05 * (1. - nl)); float s = 1.; vec4 c = mShadowL * vec4(q, 1.); c.xyz = c.xyz * .5 + .5;
    if (all(greaterThan(c.xyz, vec3(0.))) && all(lessThan(c.xyz, vec3(1.)))) s = pcf(tShadowL, c.xyz - vec3(0., 0., .0004), .00055, ang);
    q = p + n * (.012 + .02 * (1. - nl)); c = mShadowR * vec4(q, 1.); c.xyz = c.xyz * .5 + .5; if (s > .001 && all(greaterThan(c.xyz, vec3(.01))) && all(lessThan(c.xyz, vec3(.99)))) s = min(s, pcf(tShadowR, c.xyz - vec3(0., 0., .0006), .0011, ang)); return s; }
  vec2 uvHor(vec3 v) { return vec2(atan(v.x, -v.z) * .1591549 + .5, .5); }
  vec3 hazeColor(vec3 v) { return textureLod(tHor, uvHor(v), 0.).rgb; }
  vec3 haze(vec3 c, vec3 p) { vec3 d = p - cameraPosition; float L = length(d); vec3 v = d / max(L, 1e-4); float dy = v.y * L, h0 = max(cameraPosition.y, 0.); float k = 1. / 15.; float q = abs(dy) > .01 ? (1. - exp(-dy * k)) / (dy * k) : 1.; float t = .0040 * exp(-h0 * k) * L * q + .007 * exp(-max(min(p.y, h0), 0.) * .7) * min(L, 90.) * .35; float f = 1. - exp(-t * uNeb);
    vec3 a = hazeColor(v) * .66; float m = max(dot(v, uSun), 0.); a += uSunColor * (.010 * pow(m, 5.) + .04 * pow(m, 40.)); return mix(c, a, f); }
  vec3 localLight(vec3 p) { vec2 u = vec2((p.x + 32.) / 64., (-p.z + 44.) / 80.); vec3 a = textureLod(tAmb, u, 5.).rgb; a *= a; return a * uAmbEsc; }`;
export const uShared = s => Object.assign(s.uniforms, { uT: U.t, uNeb: U.neb, uAmbEsc: U.darkAmb, uSun: U.sun, uSunColor: U.sunColor, tShadowL: U.tShadowL, tShadowR: U.tShadowR, mShadowL: U.mShadowL, mShadowR: U.mShadowR, tHor: U.tHor, tAmb: U.tAmb });
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', `getDirectionalLightInfo( directionalLight, directLight );
  #ifdef OWN_SUN
    if (dot(geometryNormal, directLight.direction) > 0. || SUN_BACK > 0.) directLight.color *= sunShadow(vWorld, nWorld); else directLight.color *= 0.;
  #endif`);

// ---------- loading ----------
const tl = new THREE.TextureLoader();
/** 4K textures only when the screen shows the difference and the machine can take it; ?q=high or ?q=low forces the choice. */
export const QUALITY = new URLSearchParams(location.search).get('q')?.match(/^(high|low)$/)?.[0] ?? ((navigator.deviceMemory ?? 8) >= 8 && Math.min(screen.width, screen.height) * devicePixelRatio >= 1400 ? 'high' : 'low');
export function createLoading(onWalk) {
  let done = 0, total = 0; const tick = p => { total++; return p.then(v => { done++; onWalk(done / total); return v; }); };
  const C = { json: n => tick(fetch(`./assets/${n}.json`).then(r => r.json())), bin: n => tick(download(`./assets/${n}.planes`).then(joinPlanes)) };
  C.tex = (n, srgb) => tick(tl.loadAsync(`./assets/${QUALITY}/${n}.avif`).then(t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t; }));
  C.mesh = n => tick(download(`./assets/${n}.mesh`).then(b => { const m = openMesh(b), g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(m.attrs)) g.setAttribute(k, new THREE.BufferAttribute(a, a.length / m.n)); g.setIndex(new THREE.BufferAttribute(m.index, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }));
  C.bundle = async (n, light) => { const [geo, tint, nor, orm, a] = await Promise.all([C.mesh(n), C.tex(n + '_color', 1), C.tex(n + '_nor'), C.tex(n + '_orm'), light && C.tex(n + '_light')]); return { name: n, geo, tint, nor, orm, light: a }; };
  return C;
}

// ---------- material ----------
const baseMat = p => ({ map: p.tint, normalMap: p.nor, roughnessMap: p.orm, metalnessMap: p.metal === false ? null : p.orm, roughness: 1, metalness: p.metal === false ? 0 : 1 });
/** Dresses a MeshStandardMaterial with the sun, the haze and the ambient light of the game. */
export function dress(m, o = {}) {
  m.defines = { ...(m.defines || {}), OWN_SUN: '', SUN_BACK: o.backdrop ? '1.' : '0.' };
  m.onBeforeCompile = s => {
    uShared(s); Object.assign(s.uniforms, o.uniforms || {}); if (o.light) { s.uniforms.tLight = { value: o.light }; s.uniforms.uEsc = { value: o.esc }; }
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n varying vec3 vWorld; uniform float uT; ${o.vPre || ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n ${o.vPos || ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n { vec4 q = vec4(transformed, 1.);\n #ifdef USE_INSTANCING\n q = instanceMatrix * q;\n #endif\n vWorld = (modelMatrix * q).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n varying vec3 vWorld; ${SHARED} ${o.light ? 'uniform sampler2D tLight; uniform float uEsc;' : ''} ${o.fPre || ''}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n ${o.fColor || ''}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n ${o.fRug || ''}`).replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n ${o.fMetal || ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n ${o.fNor || ''}\n vec3 nWorld = normalize((vec4(normal, 0.) * viewMatrix).xyz);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n ${o.fEmi || ''}`)
      .replace('#include <lights_fragment_maps>', o.light ? `{ vec3 bakedTex = pow(texture2D(tLight, ${o.uvLight || 'vMapUv'}).rgb, vec3(2.2)) * uEsc; irradiance += bakedTex * PI; float oc = clamp(dot(bakedTex, vec3(.33)) / 1.6, 0., 1.) * texture2D(roughnessMap, vRoughnessMapUv).r; radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * oc; }`
        : `{ float ao = texture2D(roughnessMap, vRoughnessMapUv).r; vec3 am = localLight(vWorld); float tall = clamp(vWorld.y / 2.4, 0., 1.); float viz = clamp(dot(am, vec3(.33)) / 1.9, .12, 1.); viz = mix(viz, 1., tall * .45) * ao; iblIrradiance += getIBLIrradiance(geometryNormal) * viz * ${o.amb || '1.'}; radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * viz * smoothstep(0., .5, ao); }`)
      .replace('#include <opaque_fragment>', `${o.fEnd || ''}\n outgoingLight = haze(outgoingLight, vWorld);\n #include <opaque_fragment>\n gl_FragColor.a = ${o.mobile ? '0.' : '1.'};`);
  };
  m.customProgramCacheKey = () => (o.keyName || 'x') + (o.light ? 'L' : '') + (o.mobile ? 'M' : '') + (o.backdrop ? 'F' : ''); return m;
}
export const movingMat = (p, o = {}) => dress(new THREE.MeshStandardMaterial({ ...baseMat(p), side: o.side ?? THREE.FrontSide }), { mobile: true, keyName: o.keyName || 'mobile', ...o });

// ---------- helper textures ----------
function saltDetail(n = 512) {                                  // tiny tiling crystals: normal in xy, height in z
  const h = new Float32Array(n * n); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const [f, w] of [[4, .5], [2, .35], [1, .3]]) { const m = n / f | 0, r = Float32Array.from({ length: m * m }, rnd); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const fx = x / f, fy = y / f, i = fx | 0, j = fy | 0, a = fx - i, b = fy - j, g = (p, q) => r[((j + q) % m) * m + (i + p) % m]; h[y * n + x] += w * ((g(0, 0) * (1 - a) + g(1, 0) * a) * (1 - b) + (g(0, 1) * (1 - a) + g(1, 1) * a) * b); } }
  for (let k = 0; k < 900; k++) { const cx = rnd() * n, cy = rnd() * n, r = 3 + rnd() * 11, a = .15 + rnd() * .5, g = rnd() * 6.28, dx = Math.cos(g), dy = Math.sin(g); for (let y = -r | 0; y <= r; y++) for (let x = -r | 0; x <= r; x++) { const u = Math.abs(x * dx + y * dy), v = Math.abs(-x * dy + y * dx); if (Math.max(u, v * 1.5) < r * .7) h[((cy + y + n | 0) % n) * n + ((cx + x + n | 0) % n)] += a * (.4 + .6 * (x * dx + y * dy + r) / (2 * r)); } }
  const d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = (a, b) => h[((y + b + n) % n) * n + (x + a + n) % n], k = (y * n + x) * 4; d[k] = 128 + Math.max(-127, Math.min(127, (q(-1, 0) - q(1, 0)) * 95)); d[k + 1] = 128 + Math.max(-127, Math.min(127, (q(0, -1) - q(0, 1)) * 95)); d[k + 2] = Math.min(255, h[y * n + x] * 130); d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
function openSky(buf, w, h, info) {                            // RGB9E5 -> float; also makes the blurred horizon and the ambient panorama
  const a = new Uint32Array(buf), f = new Float32Array(w * h * 4), P2 = Float32Array.from({ length: 32 }, (_, e) => 2 ** (e - 24));
  for (let i = 0; i < a.length; i++) { const v = a[i], e = P2[v >>> 27], k = i * 4; f[k] = (v & 511) * e; f[k + 1] = (v >>> 9 & 511) * e; f[k + 2] = (v >>> 18 & 511) * e; f[k + 3] = 1; }
  for (let y = 0; y < h; y++) for (let c = 0; c < 3; c++) { const o = y * w * 4 + c, dif = f[o + (w - 1) * 4] - f[o]; for (let x = 0; x < 40; x++) { f[o + x * 4] += dif * .5 * (1 - x / 40); f[o + (w - 1 - x) * 4] -= dif * .5 * (1 - x / 40); } }
  const t = new THREE.DataTexture(f, w, h, THREE.RGBAFormat, THREE.FloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
  const lat = info.lat1 - info.lat0, lin = g => Math.max(0, Math.min(h - 1, Math.round((g - info.lat0) / lat * h))), nh = 128, hz = new Float32Array(nh * 4), l0 = lin(1), l1 = lin(9);
  for (let i = 0; i < nh; i++) { let s = [0, 0, 0], n = 0; for (let x = (i - 3) * w / nh | 0; x < (i + 4) * w / nh; x += 3) for (let y = l0; y < l1; y += 2) { const k = (y * w + ((x + w) % w)) * 4; for (let c = 0; c < 3; c++) s[c] += Math.min(f[k + c], 14); n++; } for (let c = 0; c < 3; c++) hz[i * 4 + c] = s[c] / n; hz[i * 4 + 3] = 1; }
  const th = new THREE.DataTexture(hz, nh, 1, THREE.RGBAFormat, THREE.FloatType); th.magFilter = th.minFilter = THREE.LinearFilter; th.wrapS = THREE.RepeatWrapping; th.needsUpdate = true;
  const ew = 512, eh = 256, e = new Float32Array(ew * eh * 4); for (let y = 0; y < eh; y++) for (let x = 0; x < ew; x++) { const g = (y + .5) / eh * 180 - 90, k = (y * ew + x) * 4; if (g > .5) { const j = (lin(g) * w + ((x + .5) / ew * w | 0)) * 4; for (let c = 0; c < 3; c++) e[k + c] = Math.min(f[j + c], 60); } else { const m = 1 - Math.min(1, -g / 90) * .35, hx = (x / ew * nh | 0) * 4; e[k] = (1.55 + hz[hx] * .12) * m; e[k + 1] = (1.38 + hz[hx + 1] * .12) * m; e[k + 2] = (1.28 + hz[hx + 2] * .12) * m; } e[k + 3] = 1; }
  // the panorama has +y (front) at the center; three expects -z at u = .25 or .75 depending on the rotation, so it turns a quarter
  const g = new Float32Array(e.length); for (let y = 0; y < eh; y++) for (let x = 0; x < ew; x++) { const o = (y * ew + x) * 4, v = (y * ew + (x + ew * 3 / 4) % ew) * 4; g[v] = e[o]; g[v + 1] = e[o + 1]; g[v + 2] = e[o + 2]; g[v + 3] = 1; }
  const te = new THREE.DataTexture(g, ew, eh, THREE.RGBAFormat, THREE.FloatType); te.mapping = THREE.EquirectangularReflectionMapping; te.magFilter = te.minFilter = THREE.LinearFilter; te.needsUpdate = true; return [t, th, te];
}

// ---------- world ----------
export async function createWorld(renderer, scene, C) {
  renderer.extensions.get('OES_texture_float_linear'); renderer.extensions.get('EXT_color_buffer_float');
  const [layout, iSky, bceu, balt, rock, bone, ship, small, cloth, farG, farT, ground] = await Promise.all([C.json('layout'), C.json('sky'), C.bin('sky'), C.bin('height'), C.bundle('rock', 1), C.bundle('bone', 1), C.bundle('ship', 1), C.bundle('small', 1), C.bundle('cloth', 1), C.mesh('distant'), C.tex('distant_light'), C.bundle('ground', 1)]);
  const M = { obstacles: layout.obstacles.map(([x, y, r]) => ({ x, z: -y, r })), layout }; const E = layout.scales;
  U.sun.value.set(iSky.sun[0], iSky.sun[2], -iSky.sun[1]).normalize(); U.sunColor.value.set(...layout.sunColor).multiplyScalar(layout.sunE);
  const [tC, tH, tE] = openSky(bceu, iSky.w, iSky.h, iSky); U.tSky.value = tC; U.tHor.value = tH; U.uSky.value.set(iSky.lat0 * Math.PI / 180, iSky.lat1 * Math.PI / 180, 0, 0);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(tE).texture; pm.dispose();
  U.tDet.value = saltDetail(); U.tAmb.value = ground.light; U.darkAmb.value = E.ground;

  // ground height, for feet, chain and debris
  const alt = new Float32Array(balt), [gw, gh] = layout.grade;
  M.ground = (x, z) => { let u = (x - RET.x0) / 64 * (gw - 1), v = (-z - RET.y0) / 80 * (gh - 1); u = Math.max(0, Math.min(gw - 1.001, u)); v = Math.max(0, Math.min(gh - 1.001, v)); const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * gw + i; return (alt[k] * (1 - a) + alt[k + 1] * a) * (1 - b) + (alt[k + gw] * (1 - a) + alt[k + gw + 1] * a) * b; };
  M.paving = (x, z) => Math.max(M.ground(x, z), -.06);

  const light = new THREE.DirectionalLight(new THREE.Color(...layout.sunColor), layout.sunE); light.position.copy(U.sun.value).multiplyScalar(100); light.layers.enableAll(); scene.add(light, light.target);
  const pinned = (p, o = {}) => { const m = new THREE.Mesh(p.geo, dress(new THREE.MeshStandardMaterial({ ...baseMat({ ...p, metal: false }), side: o.side ?? THREE.FrontSide }), { light: p.light, esc: E[p.name], keyName: 'pinned', ...o })); m.layers.enable(1); m.layers.enable(3); m.matrixAutoUpdate = false; scene.add(m); return m; };
  const DETAIL = { uniforms: { tDet: U.tDet }, fPre: 'uniform sampler2D tDet;', fColor: 'vec3 dt = texture2D(tDet, vMapUv * 46.).rgb, dt2 = texture2D(tDet, vMapUv * 13.).rgb; diffuseColor.rgb *= .72 + .56 * dt.b * dt2.b * 1.7;', fNor: 'normal = normalize(normal + (tbn[0] * (dt.r - .5) + tbn[1] * (dt.g - .5)) * .7);', keyName: 'pinnedD' };
  // scrimshaw: the author's signature cut into the first rib of the whale
  const cut = new THREE.CanvasTexture(signature('#000', 7, 1.5)); cut.anisotropy = 8; const uCut = { tCut: { value: cut }, mCut: { value: new THREE.Matrix4() } };
  { const at = new THREE.Vector3(4.405, 1.48, 28.5), along = new THREE.Vector3(.185, .983, 0).normalize(), across = new THREE.Vector3(-along.y, along.x, 0), L = .56, H = L * cut.image.height / cut.image.width; uCut.mCut.value.set(along.x / L, along.y / L, 0, .5 - at.dot(along) / L, across.x / H, across.y / H, 0, .5 - at.dot(across) / H, 0, 0, 1 / .3, -at.z / .3, 0, 0, 0, 1); }
  const SCRIMSHAW = { ...DETAIL, uniforms: { ...DETAIL.uniforms, ...uCut }, fPre: DETAIL.fPre + ' uniform sampler2D tCut; uniform mat4 mCut; vec3 cutAt; float cutIn;', keyName: 'pinnedS',
    fColor: DETAIL.fColor + ' cutAt = (mCut * vec4(vWorld, 1.)).xyz; cutIn = step(abs(cutAt.z), 1.); float ink = texture2D(tCut, cutAt.xy).a * cutIn; diffuseColor.rgb *= mix(vec3(1.), vec3(.16, .11, .08), ink * .80);',
    fNor: DETAIL.fNor + ' { vec2 e = vec2(.0028, .0075); vec2 g = vec2(texture2D(tCut, cutAt.xy + vec2(e.x, 0.)).a - texture2D(tCut, cutAt.xy - vec2(e.x, 0.)).a, texture2D(tCut, cutAt.xy + vec2(0., e.y)).a - texture2D(tCut, cutAt.xy - vec2(0., e.y)).a) * cutIn; vec3 ax = normalize((viewMatrix * vec4(mCut[0].x, mCut[1].x, mCut[2].x, 0.)).xyz), ay = normalize((viewMatrix * vec4(mCut[0].y, mCut[1].y, mCut[2].y, 0.)).xyz); normal = normalize(normal + (ax * g.x + ay * g.y) * .9); }' };
  M.rock = pinned(rock, DETAIL); M.bone = pinned(bone, SCRIMSHAW); M.ship = pinned(ship, DETAIL); M.small = pinned(small, DETAIL);
  M.cloth = pinned(cloth, { side: THREE.DoubleSide, backdrop: true, keyName: 'cloth', uniforms: { uWind: U.wind }, vPre: 'attribute float extra; uniform float uWind;', vPos: `{ float k = extra; vec3 p = position; float r = sin(uT * .9 + p.x * .21 + p.y * .17) * .5 + sin(uT * 2.1 + p.y * .9 + p.x * .6) * .3 + sin(uT * 4.7 + p.y * 2.1 + p.z * 1.4) * .13; transformed += vec3(.35 + r * .5, .06 * r, .55 + r * .75) * k * uWind * .62; }`,
    fEmi: `{ float tras = max(dot(-normalize((vec4(normal, 0.) * viewMatrix).xyz) , uSun), 0.); totalEmissiveRadiance += diffuseColor.rgb * uSunColor * tras * .16 * sunShadow(vWorld + uSun * .25, uSun); }` });

  // ---------- salt ground ----------
  const tr = Math.min(4096, renderer.capabilities.maxTextureSize), rw = 2048, rh = Math.round(rw * (RAS.y1 - RAS.y0) / (RAS.x1 - RAS.x0));
  M.trail = new THREE.WebGLRenderTarget(rw, Math.min(tr, rh), { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); U.tRas.value = M.trail.texture; M.trail.texture.anisotropy = 4;
  { const c = new THREE.Color(); renderer.getClearColor(c); const a = renderer.getClearAlpha(); renderer.setRenderTarget(M.trail); renderer.setClearColor(0x800000, 1); renderer.clear(); renderer.setRenderTarget(null); renderer.setClearColor(c, a); }
  const uCh = { tDet: U.tDet, tRas: U.tRas, tRef: U.tRef, uRefl: U.refl, mRef: U.mRef, tWave: U.tWave, uWave: U.uWave }, rl = (RAS.x1 - RAS.x0).toFixed(1), ra = (RAS.y1 - RAS.y0).toFixed(1);
  const mGround = dress(new THREE.MeshStandardMaterial({ ...baseMat({ ...ground, metal: false }) }), { light: ground.light, esc: E.ground, keyName: 'ground', uniforms: uCh,
    vPos: 'transformed.y = max(transformed.y, 0.);',
    fPre: `uniform sampler2D tDet, tRas, tRef, tWave; uniform float uRefl; uniform mat4 mRef; uniform vec4 uWave; float water, waterBed, damp; vec2 nWave; vec3 dA, dB; vec4 ras; vec2 rn;
      vec4 trail(vec2 u) { return (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) ? vec4(.502, 0., 0., 1.) : texture2D(tRas, u); }`,
    fColor: `vec2 pc = vec2(vWorld.x, -vWorld.z), ur = (pc - vec2(${RAS.x0}., ${RAS.y0}.)) / vec2(${rl}, ${ra}); vec2 e = vec2(1.6 / ${rw}., 1.6 / ${rh}.);
      ras = trail(ur); rn = vec2(trail(ur - vec2(e.x, 0.)).r - trail(ur + vec2(e.x, 0.)).r, trail(ur - vec2(0., e.y)).r - trail(ur + vec2(0., e.y)).r);
      dA = texture2D(tDet, pc * .82).rgb; dB = texture2D(tDet, pc.yx * .211 + .3).rgb; float hh = (texture2D(roughnessMap, vMapUv).b - .5) / 2.5 + (ras.r - .502) * .11 + (dA.b - .5) * .010;
      water = smoothstep(.006, -.006, hh); waterBed = max(0., -hh); damp = smoothstep(.055, .0, hh); float loose = clamp(abs(ras.r - .502) * 5., 0., 1.);
      diffuseColor.rgb *= .70 + .62 * dA.b * (.55 + .8 * dB.b); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .60, .56) * (.6 + .6 * dA.b), loose * .55 * (1. - damp)); diffuseColor.rgb *= 1. - .80 * ras.g; diffuseColor.rgb *= 1. - .35 * smoothstep(.0, -.35, ras.r - .502);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.50, .56, .54) * exp(-waterBed * vec3(16., 9., 8.)) , water);`,
    fRug: 'roughnessFactor = mix(clamp(roughnessFactor + (dA.b - .5) * .3, .08, 1.), .9, water);',
    fNor: `{ vec3 nx = normalize((viewMatrix * vec4(1., 0., 0., 0.)).xyz), nz = normalize((viewMatrix * vec4(0., 0., -1., 0.)).xyz); normal = normalize(normal + (nx * (dA.r - .5) + nz * (dA.g - .5)) * .75 * (1. - water) + (nx * (dB.r - .5) + nz * (dB.g - .5)) * .4 * (1. - water) + (nx * rn.x + nz * rn.y) * 4.2 * (1. - water * .7)); }`,
    fEnd: `{ vec3 v = normalize(cameraPosition - vWorld); vec2 on = vec2(0.); vec2 uo = (vWorld.xz - uWave.xy) / uWave.z + .5;
      if (water > .01) { float q = 1. / 512.; if (all(greaterThan(uo, vec2(.01))) && all(lessThan(uo, vec2(.99)))) on = vec2(texture2D(tWave, uo - vec2(q, 0.)).r - texture2D(tWave, uo + vec2(q, 0.)).r, texture2D(tWave, uo - vec2(0., q)).r - texture2D(tWave, uo + vec2(0., q)).r) * 2.2;
        on += (textureLod(tDet, pc * .19 + uT * vec2(.013, .021), 4.5).rg - .5) * .10 + (textureLod(tDet, pc * .07 - uT * vec2(.011, .007), 4.).rg - .5) * .08; }
      vec3 nr = normalize(vec3(on.x, 1., on.y)); float cs = clamp(dot(v, nr), 0., 1.), f = .02 + .98 * pow(1. - cs, 5.); vec4 rf = mRef * vec4(vWorld, 1.); vec2 ub = rf.xy / rf.w;
      if (uRefl > .5) { vec3 r = textureLod(tRef, ub + on * .55, 0.).rgb; vec3 hv = normalize(v + uSun); float br = pow(max(dot(nr, hv), 0.), 900.) * 60.; r += uSunColor * br * .10 * sunShadow(vWorld, vec3(0., 1., 0.)); outgoingLight = mix(outgoingLight, outgoingLight * (1. - f) + r * f, water);
        float um = damp * (1. - water) * .55; vec3 rb = textureLod(tRef, ub + (nWorld.xz) * .12, 3.).rgb; outgoingLight = outgoingLight * (1. - f * um) + rb * f * um; } }` });
  M.dirt = new THREE.Mesh(ground.geo, mGround); M.dirt.layers.enable(1); M.dirt.matrixAutoUpdate = false; scene.add(M.dirt);

  // plain up to the horizon and islands far away
  const pg = new THREE.RingGeometry(1, 1200, 96, 40), pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), r = Math.hypot(x, y) || 1, q = 26 + (r - 1) * (r - 1) / 1200; let X = x / r * q, Y = y / r * q - 4; pp.setXYZ(i, X, -.30, -Y); } pg.computeVertexNormals();
  const uPl = { tColor: { value: ground.tint }, tDet: U.tDet }; uShared({ uniforms: uPl });
  const mPl = new THREE.ShaderMaterial({ uniforms: uPl, side: THREE.DoubleSide, vertexShader: 'varying vec3 vWorld; void main() { vWorld = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vWorld; uniform sampler2D tColor, tDet; ${SHARED} void main() { vec2 p = vWorld.xz; float a = texture2D(tDet, p * .013).b, b = texture2D(tDet, p * .0031 + .4).b; vec3 c = mix(vec3(.40, .385, .355), vec3(.22, .205, .185), smoothstep(.45, .75, a * b * 1.7)); float s = sunShadow(vWorld, vec3(0., 1., 0.)); vec3 L = uSunColor * uSun.y * s + hazeColor(vec3(0., 0., -1.)) * 1.6 + vec3(3.2, 3.5, 4.3); vec3 o = c * L / 3.14159; float f = pow(1. - clamp(normalize(cameraPosition - vWorld).y, 0., 1.), 5.) * .55 * smoothstep(.5, .72, a * b * 1.7); o = mix(o, hazeColor(normalize(vWorld - cameraPosition)), f); gl_FragColor = vec4(haze(o, vWorld), 1.); }` });
  const pl = new THREE.Mesh(pg, mPl); pl.frustumCulled = false; pl.layers.enable(3); scene.add(pl);
  const uL = { tLight: { value: farT }, uEsc: { value: E.distant } }; uShared({ uniforms: uL });
  const lo = new THREE.Mesh(farG, new THREE.ShaderMaterial({ uniforms: uL, vertexShader: 'varying vec3 vWorld; varying vec2 v; void main() { v = uv; vWorld = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 vWorld; varying vec2 v; uniform sampler2D tLight; uniform float uEsc; ${SHARED} void main() { gl_FragColor = vec4(haze(pow(texture2D(tLight, v).rgb, vec3(2.2)) * uEsc, vWorld), 1.); }` })); lo.frustumCulled = false; lo.layers.enable(3); scene.add(lo);

  // sky
  const uC = { tSky: U.tSky, uSky: U.uSky }; uShared({ uniforms: uC });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: uC, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position.z = gl_Position.w * .999999; }',
    fragmentShader: `varying vec3 d; uniform sampler2D tSky; uniform vec4 uSky; ${SHARED} void main() { vec3 v = normalize(d); float la = asin(clamp(v.y, -1., 1.)); float u = atan(v.x, -v.z) * .1591549 + .5; vec2 w = vec2(u, (la - uSky.x) / (uSky.y - uSky.x)); vec2 dx = vec2(1. / 2816., 0.), dy = vec2(0., 1. / 751.);
      vec3 c = texture2D(tSky, w).rgb, b = (texture2D(tSky, w + dx * 3.).rgb + texture2D(tSky, w - dx * 3.).rgb + texture2D(tSky, w + dy * 3.).rgb + texture2D(tSky, w - dy * 3.).rgb) * .25; c = max(c + (c - b) * .9, c * .6); float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.12) * pow(max(l, .001) / 3., .32); c = min(c, vec3(60.));
      float m = max(dot(v, uSun), 0.); c += uSunColor * (pow(m, 1800.) * 9. + pow(m, 160.) * .18 + pow(m, 16.) * .035); c = mix(c, hazeColor(v), smoothstep(.075, -.01, v.y) * .9); gl_FragColor = vec4(c, 1.); }` })); sky.frustumCulled = false; sky.renderOrder = 5; sky.layers.enable(3); scene.add(sky);

  // ---------- shadows: one fixed, made once, and another that follows the player ----------
  const minimap = n => { const r = new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, depthTexture: new THREE.DepthTexture(n, n, THREE.UnsignedIntType) }); r.depthTexture.compareFunction = THREE.LessEqualCompare; r.depthTexture.minFilter = r.depthTexture.magFilter = THREE.LinearFilter; return r; };
  const sE = minimap(Math.min(8192, renderer.capabilities.maxTextureSize)), sD = minimap(2048), cE = new THREE.OrthographicCamera(), cD = new THREE.OrthographicCamera(), matS = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }); cE.layers.set(1); cD.layers.set(2);
  const gaze = (c, target) => { c.position.copy(target).addScaledVector(U.sun.value, 90); c.up.set(0, 1, 0); c.lookAt(target); c.updateMatrixWorld(); c.updateProjectionMatrix(); };
  const paint = (rt, cam) => { const f = scene.background, e = scene.environment, r = renderer.getRenderTarget(); scene.overrideMaterial = matS; scene.background = null; scene.environment = null; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); scene.overrideMaterial = null; scene.background = f; scene.environment = e; renderer.setRenderTarget(r); };
  M.fixedShadow = () => { Object.assign(cE, { left: -46, right: 46, bottom: -14, top: 30, near: 1, far: 210 }); gaze(cE, new THREE.Vector3(0, 0, -2)); paint(sE, cE); U.tShadowL.value = sE.depthTexture; U.mShadowL.value.multiplyMatrices(cE.projectionMatrix, cE.matrixWorldInverse); };
  const v1 = new THREE.Vector3(); M.movingShadow = focusAt => { const T = 13; Object.assign(cD, { left: -T, right: T, bottom: -T * .62, top: T * .62, near: 40, far: 140 }); gaze(cD, v1.copy(focusAt)); const px = 2 * T / 2048; v1.copy(focusAt).applyMatrix4(cD.matrixWorldInverse); paint(sD, cD); U.tShadowR.value = sD.depthTexture; U.mShadowR.value.multiplyMatrices(cD.projectionMatrix, cD.matrixWorldInverse); };

  // ---------- stamps on the salt: footprints, drag marks, cracks ----------
  const NC = 64, cg = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)); const aT = new THREE.InstancedBufferAttribute(new Float32Array(NC * 4), 4), aR = new THREE.InstancedBufferAttribute(new Float32Array(NC * 4), 4); cg.setAttribute('ct', aT); cg.setAttribute('cr', aR);
  const mCar = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: `attribute vec4 ct, cr; varying vec2 v; varying vec4 vr; void main() { v = position.xy * 2.; vr = cr; float c = cos(cr.x), s = sin(cr.x); vec2 p = position.xy * ct.zw; p = vec2(p.x * c - p.y * s, p.x * s + p.y * c) + ct.xy; gl_Position = vec4((p.x - ${RAS.x0}.) / ${rl} * 2. - 1., (p.y - ${RAS.y0}.) / ${ra} * 2. - 1., 0., 1.); }`,
    fragmentShader: `varying vec2 v; varying vec4 vr; float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { float t = vr.y, k = vr.z, s = vr.w; float r = length(v), a = 0.; vec3 c = vec3(.502, 0., 0.);
        if (t < .5) { float w = .62 + .16 * v.y - .20 * smoothstep(-.1, -.5, v.y) * smoothstep(-.9, -.4, v.y); float d = max(abs(v.x) / w, 0.); d = length(vec2(d, v.y * 1.05)); float so = step(.35, fract(v.y * 5.)) * .25 + .75; float den = smoothstep(.86, .70, d); c.r = .502 - .42 * k * den * so + .16 * k * smoothstep(1.0, .88, d) * smoothstep(.74, .88, d); a = smoothstep(1., .84, d); }
        else if (t < 1.5) { float q = 1. - smoothstep(.3, 1., abs(v.x) + .25 * n(v * 7. + s)); c.r = .502 - .34 * k * q + .22 * k * smoothstep(.62, .82, abs(v.x)) * smoothstep(1., .85, abs(v.x)); a = smoothstep(1., .8, abs(v.x)) * smoothstep(1., .7, abs(v.y)); }
        else { float an = atan(v.y, v.x), rn = r + .10 * (n(vec2(an * 2.5, s)) - .5); float f = 0.; for (int i = 0; i < 11; i++) { float b = float(i) * .5712 + s * 6.3 + (h(vec2(float(i), s)) - .5) * .4; float dd = an - b - .32 * (n(vec2(r * 7. + float(i) * 9., s * 3.)) - .5) - .12 * (n(vec2(r * 23., float(i))) - .5); dd = abs(atan(sin(dd), cos(dd))) * r; f = max(f, smoothstep(.020 * (1.15 - r), .004, dd) * step(r, .55 + .45 * h(vec2(s, float(i))))); }
          float an2 = smoothstep(.030, .006, abs(rn - .38)) * step(.35, n(vec2(an * 3., s + 4.))) + smoothstep(.022, .005, abs(rn - .66)) * step(.52, n(vec2(an * 4., s + 9.))); f = max(f, an2 * .8); float cr = smoothstep(.24, .0, rn); c.r = .502 - .45 * k * max(f, cr) + .20 * k * smoothstep(.34, .25, rn) * smoothstep(.17, .25, rn); c.g = f * .85 * k; a = max(max(f, smoothstep(.36, .26, rn)), 0.) * smoothstep(1., .9, r); }
        gl_FragColor = vec4(c, a); }` });
  const cm = new THREE.Mesh(cg, mCar); cm.frustumCulled = false; const cs = new THREE.Scene(); cs.add(cm); const cq = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), queue = [];
  M.stamp = (kind, x, z, spin, wid, comp, force = 1) => { if (queue.length < 400) queue.push([x, -z, wid, comp, spin, kind, force, Math.random()]); };
  M.stampOn = () => { if (!queue.length) return; const n = Math.min(NC, queue.length); for (let i = 0; i < n; i++) { const f = queue[i]; aT.setXYZW(i, f[0], f[1], f[2], f[3]); aR.setXYZW(i, f[4], f[5], f[6], f[7]); } queue.splice(0, n); aT.needsUpdate = aR.needsUpdate = true; cg.instanceCount = n; const ac = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(M.trail); renderer.render(cs, cq); renderer.setRenderTarget(null); renderer.autoClear = ac; };
  M.wipeTrail = () => { renderer.setRenderTarget(M.trail); renderer.setClearColor(0x800000, 1); renderer.clear(); renderer.setClearColor(0, 1); renderer.setRenderTarget(null); queue.length = 0; };

  // ---------- waves in the shallow water: wave equation in a window that follows the player ----------
  const op = { type: HF, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; let oA = new THREE.WebGLRenderTarget(512, 512, op), oB = new THREE.WebGLRenderTarget(512, 512, op);
  const drops = Array.from({ length: 12 }, () => new THREE.Vector4()), uO = { a: { value: null }, des: { value: new THREE.Vector2() }, g: { value: drops } }, tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: uO, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 v; uniform sampler2D a; uniform vec2 des; uniform vec4 g[12]; void main() { vec2 u = v + des, q = vec2(1. / 512., 0.); vec4 c = texture2D(a, u); float m = (texture2D(a, u + q.xy).r + texture2D(a, u - q.xy).r + texture2D(a, u + q.yx).r + texture2D(a, u - q.yx).r) * .5 - c.g; m *= .986; for (int i = 0; i < 12; i++) if (g[i].w != 0.) { float d = length(v - g[i].xy) / g[i].z; m -= g[i].w * exp(-d * d * 3.); } float b = smoothstep(0., .04, min(min(v.x, v.y), min(1. - v.x, 1. - v.y))); gl_FragColor = vec4(clamp(m, -1., 1.) * b, c.r * b, 0., 1.); }` })); tri.frustumCulled = false; const oc = new THREE.Scene(); oc.add(tri);
  const pend = []; M.drip = (x, z, radius, force) => { if (pend.length < 60 && M.ground(x, z) < .03) pend.push([x, z, radius, force]); };
  let accum = 0; M.ripple = (dt, focusAt) => { accum = Math.min(accum + dt, .05); while (accum >= 1 / 120) { accum -= 1 / 120; const u = U.uWave.value, tx = 24 / 512, nx = Math.round(focusAt.x / tx) * tx, nz = Math.round(focusAt.z / tx) * tx; uO.des.value.set((nx - u.x) / 24, (nz - u.y) / 24); u.x = nx; u.y = nz; for (let i = 0; i < 12; i++) { const p = pend.shift(); if (p) drops[i].set((p[0] - nx) / 24 + .5, (p[1] - nz) / 24 + .5, p[2] / 24, p[3]); else drops[i].w = 0; } uO.a.value = oA.texture; renderer.setRenderTarget(oB); renderer.render(oc, cq); [oA, oB] = [oB, oA]; } U.tWave.value = oA.texture; renderer.setRenderTarget(null); };
  return M;
}
