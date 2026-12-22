// Peleja: the ink. Everything on screen is printed with 16 flat inks, carved strokes, outline and hard shadow.
import * as THREE from '../../shared/three.module.js';

export const COLOR = { paper: 0, ink: 1, sun: 2, leather: 3, green: 4, blue: 5, bone: 6, skyTop: 7, skyLow: 8, ground: 9, far: 10, nearby: 11, light: 12, outline: 13, straw: 14, skin: 15 };
const ORDER = Object.keys(COLOR);
export const SCENES = {
  afternoon: { paper: 'fff0bd', ink: '1c0f14', sun: 'e5341b', leather: 'b9582a', green: '1f7a52', blue: '14808f', bone: 'fff3d2', skyTop: 'f0572a', skyLow: 'ffc83a', ground: 'fbd06a', far: 'd63f2a', nearby: '7d2233', light: 'fff2b4', outline: '1c0f14', straw: 'ef8a1d', skin: '8a4326' },
  party: { paper: 'ffd9c4', ink: '1a0a29', sun: 'ff3f35', leather: 'b04a3a', green: '14807f', blue: '1fb3bd', bone: 'fff0dc', skyTop: '4a1f86', skyLow: 'ff5b7f', ground: 'f59aa6', far: '8c2f93', nearby: '431a5c', light: 'ffe6b8', outline: '1a0a29', straw: 'ffb02e', skin: '8c4136' },
  night: { paper: 'cfd8d0', ink: '060a1d', sun: 'ff3b2b', leather: 'b0603a', green: '166a74', blue: '37c3cc', bone: 'fbf0cc', skyTop: '0a1238', skyLow: '1f56a8', ground: '2650a0', far: '163274', nearby: '0b1743', light: 'fdf3cd', outline: 'f3e7bf', straw: 'eeb243', skin: '9a5238' },
  morning: { paper: 'fff3c4', ink: '12252b', sun: 'ff5426', leather: 'c0662f', green: '2f9e55', blue: '1295ab', bone: 'fffbe6', skyTop: '39b9d2', skyLow: 'ffe48c', ground: 'f7d77c', far: '5cc0a0', nearby: '23876a', light: 'fffce0', outline: '12252b', straw: 'ffb52e', skin: '8f4a2b' },
};
const inks = c => ORDER.map(k => { const n = parseInt(SCENES[c][k], 16); return new THREE.Vector3((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); });

// continuous tiling noise (R fine, G medium, B wide, A pure random)
function noiseTex(N = 256) {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, d = new Uint8Array(N * N * 4);
  const layer = (cel, oit) => { const o = new Float32Array(N * N); let a = 1, tot = 0; for (let k = 0; k < oit; k++, cel *= 2, a *= .55) { const g = Float32Array.from({ length: cel * cel }, rnd); tot += a; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * cel, v = y / N * cel, i = u | 0, j = v | 0, f = u - i, h = v - j, fs = f * f * (3 - 2 * f), hs = h * h * (3 - 2 * h), q = (a_, b_) => g[(b_ % cel) * cel + a_ % cel]; o[y * N + x] += a * ((q(i, j) * (1 - fs) + q(i + 1, j) * fs) * (1 - hs) + (q(i, j + 1) * (1 - fs) + q(i + 1, j + 1) * fs) * hs); } } let mi = 9, ma = -9; for (const v of o) { if (v < mi) mi = v; if (v > ma) ma = v; } return o.map(v => (v - mi) / (ma - mi)); };
  const a = layer(48, 2), b = layer(16, 3), c = layer(5, 4);
  for (let i = 0; i < N * N; i++) { d[i * 4] = a[i] * 255; d[i * 4 + 1] = b[i] * 255; d[i * 4 + 2] = c[i] * 255; d[i * 4 + 3] = rnd() * 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
// cracked ground: distance to the edge of the slab, tiling
function crackTex(N = 512, C = 9) {
  let s = 99; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, P = Array.from({ length: C * C }, () => [rnd(), rnd(), rnd()]), d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * C, v = y / N * C, i = u | 0, j = v | 0; let m = 9, mx = 0, my = 0, id = 0; const L = [];
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const q = P[((j + b + C) % C) * C + (i + a + C) % C], rx = i + a + q[0] - u, ry = j + b + q[1] - v, D = rx * rx + ry * ry; L.push(rx, ry); if (D < m) { m = D; mx = rx; my = ry; id = q[2]; } }
    let e = 9; for (let k = 0; k < L.length; k += 2) { const ex = L[k] - mx, ey = L[k + 1] - my, l = Math.hypot(ex, ey); if (l < 1e-4) continue; const D = ((mx + L[k]) * .5 * ex + (my + L[k + 1]) * .5 * ey) / l; if (D < e) e = D; }
    const k = (y * N + x) * 4; d[k] = Math.min(255, e * 510); d[k + 1] = id * 255; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

export function createInk() {
  const U = { uPA: { value: inks('afternoon') }, uPB: { value: inks('afternoon') }, uWave: { value: new THREE.Vector4(0, 0, 0, -1) }, uSky: { value: 0 }, uT: { value: 0 }, uTic: { value: 0 }, uRes: { value: new THREE.Vector2(1600, 900) }, uPx: { value: 1 }, uPixM: { value: .001 }, uNoise: { value: noiseTex() }, uCrack: { value: crackTex() }, uL: { value: new THREE.Vector3(-.55, .72, .42).normalize() }, uSun: { value: new THREE.Vector3(-.2, .1, -1).normalize() }, uShad: { value: new THREE.Vector2(.55, 1.15) }, uNeg: { value: 0 }, uPe: { value: new THREE.Vector4(0, 0, 0, 1) }, uNight: { value: 0 }, uNightB: { value: 0 }, uSunRay: { value: .16 }, uParty: { value: 0 } };
  const SHARED = `
    uniform vec3 uPA[16]; uniform vec3 uPB[16]; uniform vec4 uWave; uniform float uT, uTic, uPx, uPixM, uNeg, uSky, uNight, uNightB; uniform vec2 uRes, uShad; uniform vec3 uL, uSun; uniform vec4 uPe; uniform sampler2D uNoise, uCrack;`;
  const FRAG = `
    float front(vec3 w){ if (uWave.w < 0.) return 0.; float d = distance(w.xz, uWave.xz); float a = atan(w.z-uWave.z, w.x-uWave.x); d += (texture2D(uNoise, vec2(a*.8, .3)).r-.5)*uWave.w*.16; float e = max(fwidth(d), .001); return clamp((uWave.w-d)/e+.5, 0., 1.); }
    float ribbon(vec3 w){ if (uWave.w < 0.) return 0.; float d = distance(w.xz, uWave.xz), k = (uWave.w-d); return smoothstep(0.,.05,k)*smoothstep(1.+uWave.w*.06, 0., k); }
    float strip(float p, float d, float w){ float t = abs(fract(p)-.5)*2.; return clamp((t-(1.-d))/max(w*2., .001)+.5, 0., 1.)*smoothstep(.0,.06,d); }
    // carved stroke: the number of lines doubles as it gets closer, the thickness carries the tone
    float stroke(float x, float d, float m, float esp){ float w = fwidth(x), k = log2(1./(esp*uPx*m)), kf = floor(k), t = smoothstep(.3,.7,k-kf), f = exp2(kf); return mix(strip(x*f, d, w*f), strip(x*f*2., d, w*f*2.), t); }
    float fault(){ float a = texture2D(uNoise, gl_FragCoord.xy/uPx/300.).r, b = texture2D(uNoise, gl_FragCoord.yx/uPx/1100.).b; return smoothstep(.80-.10*b, .90-.10*b, a); }
    vec3 exits(vec3 c, vec3 ink, vec3 strong){ c *= 1.+(texture2D(uNoise, gl_FragCoord.xy/uPx/420.).g-.5)*.07; if (uNeg > 0.) { float l = dot(c, vec3(.3,.59,.11)); c = mix(c, l > .36 ? ink : strong, uNeg); } return c; }`;
  const VERT = `
    ${SHARED}
    attribute vec2 thread; attribute vec3 tin; attribute vec3 ns;
    #ifdef NB
      attribute float bone; uniform mat4 uBones[NB];
    #endif
    #ifdef ICOLOR
      attribute float icor;
    #endif
    varying vec2 vF; varying vec3 vN, vW, vA, vB, vTA, vTB, vLA, vLB; varying vec4 vK; uniform float uThick;
    float waveV(vec3 w){ return uWave.w < 0. ? 0. : clamp((uWave.w-distance(w.xz, uWave.xz))*.55, 0., 1.); }
    void main(){
      vec3 p = position, n = normal, s = ns; float cr = 1.;
      #ifdef NB
        mat4 o = uBones[int(bone+.5)]; p = (o*vec4(p,1.)).xyz; n = mat3(o)*n; s = mat3(o)*s;
      #endif
      #ifdef BLOSSOM
        float grows = waveV((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz); grows = grows < 1. ? grows*(1.+.5*sin(grows*3.14159)) : 1.; p *= grows; cr = grows;
      #endif
      #ifdef USE_INSTANCING
        p = (instanceMatrix*vec4(p,1.)).xyz; n = mat3(instanceMatrix)*n; s = mat3(instanceMatrix)*s;
      #endif
      vec4 w = modelMatrix*vec4(p,1.); n = normalize(mat3(modelMatrix)*n); s = normalize(mat3(modelMatrix)*s);
      if (tin.z > 0.) { float q = tin.z; w.x += q*(sin(uT*1.7+w.x*.35+w.z*.6)*.09+.05*sin(uT*4.3+w.x)); w.z += q*cos(uT*1.3+w.x*.5)*.05; vec2 d = w.xz-uPe.xz; float l = length(d), e = smoothstep(uPe.w+.35, .1, l); w.xz += d/max(l,.05)*e*q*.6; w.y -= e*q*.25; }
      #ifdef ICOLOR
        int c = int(icor+.5);
      #else
        int c = int(tin.x+.5);
      #endif
      vA = uPA[c]; vB = uPB[c]; vTA = uPA[1]; vTB = uPB[1]; vLA = uPA[12]; vLB = uPB[12]; vF = thread; vN = n; vW = w.xyz; vK = vec4(tin.y, 0., p.y, cr);
      #ifdef SHADOW
        vK.y = w.y; w.xz += uShad*max(w.y,0.); w.y = .006; vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; if (cr < .02) gl_Position = vec4(2.,2.,2.,1.);
      #else
        gl_Position = projectionMatrix*viewMatrix*w;
        #ifdef OUTLINE
          vec3 nc = mat3(viewMatrix)*s; vec2 dd = normalize(nc.xy+vec2(1e-5)); float dist = gl_Position.w, l = dot(s, uL);
          float g = uThick*uPx*clamp(9.5/dist, .32, 2.3)*(1.15-.55*l); g *= .72+.75*texture2D(uNoise, thread*.35+vec2(uTic*.37, uTic*.21)).g; if (tin.y > 4.) g *= .7;
          gl_Position.xy += dd*g*2./uRes*dist; gl_Position.z += .0006*dist; vA = uPA[13]; vB = uPB[13]; if (cr < .02) gl_Position = vec4(2.,2.,2.,1.);
        #endif
      #endif
    }`;
  const FINK = `
    ${SHARED} ${FRAG}
    varying vec2 vF; varying vec3 vN, vW, vA, vB, vTA, vTB, vLA, vLB; varying vec4 vK; uniform float uGlowUp;
    void main(){
      float m = front(vW); vec3 color = mix(vA, vB, m), ink = mix(vTA, vTB, m), light = mix(vLA, vLB, m), sun = mix(uPA[2], uPB[2], m);
      #ifdef OUTLINE
        color = mix(color, uPB[2], ribbon(vW)); gl_FragColor = vec4(exits(color, ink, sun), 1.); return;
      #endif
      vec3 n = normalize(vN), v = normalize(cameraPosition-vW); if (!gl_FrontFacing) n = -n;
      float dist = distance(cameraPosition, vW), pm = dist*uPixM;
      vec4 r = texture2D(uNoise, vF*.55+vec2(uTic*.31, uTic*.17)), r2 = texture2D(uNoise, vF*.13);
      vec3 c = color;
      if (vK.x < 4.) {
        float l = dot(n, uL)+vK.x+(r.g-.5)*.34+(r2.b-.5)*.22;
        float x = vF.x+(r.g-.5)*pm*9., d = smoothstep(.52, -.38, l);
        float tr = stroke(x, d, pm, 8.5); tr *= 1.-.85*fault();
        float h = stroke(x+.013, smoothstep(.62, 1.35, l)*.8, pm, 8.5);
        c = mix(c, mix(color, light, .62), h); c = mix(c, ink, tr);
        float contra = pow(1.-abs(dot(n, v)), 1.6)*smoothstep(-.1, .55, dot(n, uSun)); contra += (r.g-.5)*.16;
        float k = stroke(x, smoothstep(.16, .46, contra), pm, 7.); c = mix(c, mix(light, color, .12), k);
      } else { float q = stroke(vF.x, .10+.22*r2.g, pm, 10.); c = mix(color, mix(color, light, .45), q); }
      c = mix(c, sun, uGlowUp); c = mix(c, uPB[2], ribbon(vW)*.9);
      gl_FragColor = vec4(exits(c, ink, sun), 1.);
    }`;
  const FSHADOW = `
    ${SHARED} ${FRAG}
    varying vec2 vF; varying vec3 vN, vW, vA, vB, vTA, vTB, vLA, vLB; varying vec4 vK;
    void main(){ float m = front(vW); vec3 ink = mix(vTA, vTB, m); float dist = distance(cameraPosition, vW); vec4 r = texture2D(uNoise, vW.xz*.31);
      float x = vW.x*.35+vW.z*.94+(r.g-.5)*.10; float t = stroke(x, clamp(1.10-vK.y*.15-(r.b-.5)*.5, .30, 1.2), dist*uPixM*2.2, 6.5); t *= 1.-.9*fault();
      gl_FragColor = vec4(exits(ink, ink, mix(uPA[2], uPB[2], m)), t*smoothstep(75., 45., dist)); }`;
  const T = { U, SHARED, FRAG, cache: {} };
  const makes = (name, def, vs, fs, extra = {}, uni = {}) => { const keyName = name + JSON.stringify(def); if (!T.cache[keyName]) { T.cache[keyName] = new THREE.ShaderMaterial({ uniforms: { ...U, uThick: { value: 2.5 }, uGlowUp: { value: 0 }, ...uni }, defines: def, vertexShader: vs, fragmentShader: fs, ...extra }); } const m = T.cache[keyName]; return m; };
  const duplicate = (m, uni) => { const c = m.clone(); c.uniforms = { ...m.uniforms, ...uni }; return c; };
  // def: { NB: n } jointed puppet · { ICOLOR: 1 } color per instance · { BLOSSOM: 1 } grows with the wave
  T.pair = (def = {}, uni = {}) => { const color = makes('color', def, VERT, FINK, { side: def.DOUBLED ? THREE.DoubleSide : THREE.FrontSide }), con = makes('con', { ...def, OUTLINE: 1 }, VERT, FINK, { side: THREE.BackSide }), sound = makes('sound', { ...def, SHADOW: 1 }, VERT, FSHADOW, { transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    if (!Object.keys(uni).length) return { color, con, sound }; return { color: duplicate(color, uni), con: duplicate(con, uni), sound: duplicate(sound, uni) }; };
  // creates the whole object: color + outline + shadow
  T.item = (geo, { def = {}, uni = {}, outline = true, shadow = true, n = 0, cut = true } = {}) => { const M = T.pair(def, uni), g = new THREE.Group(), makeOne = mat => { const o = n ? new THREE.InstancedMesh(geo, mat, n) : new THREE.Mesh(geo, mat); o.frustumCulled = cut && !n && !def.NB; g.add(o); return o; }; g.color = makeOne(M.color); if (outline) g.con = makeOne(M.con); if (shadow) { g.sound = makeOne(M.sound); g.sound.renderOrder = -5; g.sound.frustumCulled = false; }
    if (n) for (const o of [g.con, g.sound]) if (o) o.instanceMatrix = g.color.instanceMatrix; g.mats = M; return g; };
  T.sceneA = c => { U.uPA.value = inks(c); U.uNight.value = c === 'night' ? 1 : 0; for (const k in T.cache) T.cache[k].uniformsNeedUpdate = true; };
  T.sceneB = c => { U.uPB.value = inks(c); U.uNightB.value = c === 'night' ? 1 : 0; };
  T.lum = inks;

  // ---------- sky ----------
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), new THREE.ShaderMaterial({ uniforms: { ...U }, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position = p.xyww; }`,
    fragmentShader: `${SHARED} ${FRAG} varying vec3 vD; uniform float uSunRay;
      float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      vec3 paints(vec3 d, vec3 P[16], float night){
        vec3 s = uSun, side = normalize(cross(vec3(0.,1.,0.), s)), tall = cross(s, side); float z = dot(d, s); vec2 q = vec2(dot(d, side), dot(d, tall))/max(z, .05); float r = length(q), a = atan(q.x, q.y);
        float w = r*fwidth(d.y)*0.+uPixM*uPx; // dot size as an angle
        float N = 84.; float rn = texture2D(uNoise, vec2(a*1.6, r*.35+uTic*.013)).g-.5; float p = a/6.28318*N+rn*.55+uT*.05; float id = floor(p+.5);
        float comp = h1(vec2(mod(id, N), 3.)); float R = uSunRay; float d1 = smoothstep(R*1.25, R*(4.6+1.8*comp), r+rn*.05);
        float aa = N/6.28318*uPixM/max(r, .02); float radius = strip(p, d1, aa); float p2 = p*2.; radius = mix(radius, strip(p2, d1, aa*2.), smoothstep(.55, .85, r)); if (z < .06) radius = 1.;
        vec3 c = mix(P[8], P[7], clamp(radius, 0., 1.));
        // bands lying near the horizon
        float e = d.y, fx = strip(e*46.+texture2D(uNoise, vec2(atan(d.x, d.z)*1.2, e*.7)).g*1.3, smoothstep(.17, .0, e+(texture2D(uNoise, vec2(atan(d.x,d.z)*.6,.1)).b-.5)*.12)*.62, 46.*uPixM); c = mix(c, mix(P[8], P[12], .5), fx*(1.-night*.6));
        // orb
        float edge = r-R*(1.+(texture2D(uNoise, vec2(a*.35, .37)).g-.5)*.05+(texture2D(uNoise, vec2(a*.9, .11)).r-.5)*.012), aa2 = uPixM*1.2; float disc = clamp(-edge/aa2+.5, 0., 1.), halo = clamp(-(edge-R*.13)/aa2+.5, 0., 1.);
        vec3 ast = mix(P[2], P[6], night); c = mix(c, mix(P[8], P[1], night*.55), halo); 
        float ent = mix(strip(q.y/R*9.+texture2D(uNoise, q*2.).g*.8, smoothstep(-.1, 1.4, -q.y/R)*.55, 9./R*uPixM), strip(length(q-vec2(-.9,.75)*R)/R*6.+texture2D(uNoise, q*1.7).b*2.2, .62*smoothstep(.75,2.1,length(q-vec2(-.9,.75)*R)/R), 6./R*uPixM), night);
        vec3 ast2 = mix(mix(P[2], P[12], .75), mix(P[6], P[5], .62), night); ast = mix(ast, ast2, ent); c = mix(c, ast, disc);
        // stars: four gouges
        if (night > .5 && e > .02) { vec2 g = vec2(atan(d.x, -d.z)*13., e*16.); vec2 i = floor(g), f = fract(g)-.5; float k = h1(i); if (k > .62 && r > R*1.25) { f -= (vec2(h1(i+3.), h1(i+7.))-.5)*.5; float tam = (.05+.13*h1(i+9.))*(.75+.25*sin(uTic*2.1+k*40.)); f = abs(f); float st = max(f.x*f.y*90./tam*.12+max(f.x,f.y)-tam, 0.); c = mix(c, P[6], clamp(1.-st/(16.*uPixM)*1., 0., 1.)); } }
        return c; }
      void main(){ vec3 d = normalize(vD); vec3 c = paints(d, uPA, uNight); vec3 ink = uPA[1], f = uPA[2];
        if (uSky > 0.) { float a = acos(clamp(dot(d, uSun), -1., 1.)); a += (texture2D(uNoise, vec2(atan(d.x,d.y)*.7,.4)).r-.5)*.22; float m = clamp((uSky-a)/.004, 0., 1.); if (m > 0.) c = mix(c, paints(d, uPB, uNightB), m); float k = uSky-a; c = mix(c, uPB[2], smoothstep(0.,.004,k)*smoothstep(.10,0.,k)); }
        gl_FragColor = vec4(exits(c, ink, f), 1.); }` }));
  sky.frustumCulled = false; sky.renderOrder = -20; T.sky = sky;

  // ---------- ground ----------
  const gch = new THREE.PlaneGeometry(520, 260, 1, 1); gch.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(gch, new THREE.ShaderMaterial({ uniforms: { ...U }, vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${SHARED} ${FRAG} varying vec3 vW; uniform float uParty;
      void main(){ float m = front(vW); vec3 base = mix(uPA[9], uPB[9], m), ink = mix(uPA[1], uPB[1], m), pap = mix(uPA[0], uPB[0], m), light = mix(uPA[12], uPB[12], m), nearby = mix(uPA[11], uPB[11], m), sun = mix(uPA[2], uPB[2], m), con = mix(uPA[13], uPB[13], m); float night = mix(uNight, uNightB, m);
        float dist = distance(cameraPosition, vW), pm = dist*uPixM; vec2 p = vW.xz; vec4 a = texture2D(uNoise, p*.021), b = texture2D(uNoise, p*.11), fi = texture2D(uNoise, p*vec2(.05,.4));
        vec3 c = base;
        // long gouges, lying flat
        float x = p.y+(fi.g-.5)*.5+(b.g-.5)*.12; float w = fwidth(x); float bright = stroke(x, smoothstep(.50, .98, a.b+(b.g-.5)*.35)*.75, max(w, pm), 8.);
        c = mix(c, mix(pap, base, .15+.52*night), bright);
        float esc = smoothstep(.52, .10, a.b+(b.b-.5)*.3)*.55; esc += smoothstep(26., 70., dist)*.32; float sound = stroke(x+.4, esc, max(w, pm), 8.); 
        // cracks
        vec2 q = p*.047+(b.gb-.5)*.012; vec4 k = texture2D(uCrack, q); float e = k.r*.5/.047/9.; float wid = (.018+.075*pow(b.b, 2.))*smoothstep(.30, .62, a.g+(k.g-.5)*.25); float aa = max(fwidth(e), .002); float rach = clamp((wid-e)/aa+.5, 0., 1.)*step(.004, wid)*smoothstep(38., 20., dist);
        vec3 colorR = mix(ink, mix(base, con, .55), night); c = mix(c, mix(ink, nearby, .35), sound*.9*(1.-.8*fault())); c = mix(c, colorR, rach*(1.-.8*fault()));
        // furrow of light from the orb band
        vec2 ds = normalize(uSun.xz); vec2 rel = p-cameraPosition.xz; float lat = abs(rel.x*ds.y-rel.y*ds.x), prof = dot(rel, ds); float ref = smoothstep(.30, .0, lat/max(prof, 1.)+(fi.g-.5)*.18)*smoothstep(10., 40., prof)*.8; c = mix(c, mix(light, uPA[8], .15), stroke(x, ref, max(w, pm), 8.));
        c = mix(c, nearby, smoothstep(60., 95., dist)); c = mix(c, uPB[2], ribbon(vW)*.92);
        gl_FragColor = vec4(exits(c, ink, sun), 1.); }` }));
  ground.renderOrder = -10; T.ground = ground;
  return T;
}
