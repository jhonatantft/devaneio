// Peleja — a tinta: tudo na tela é impresso com 16 tintas chapadas, traço entalhado, contorno e sombra dura.
import * as THREE from '../../comum/three.module.js';

export const COR = { papel: 0, tinta: 1, sol: 2, couro: 3, verde: 4, azul: 5, osso: 6, ceuAlto: 7, ceuBaixo: 8, chao: 9, longe: 10, perto: 11, luz: 12, contorno: 13, palha: 14, pele: 15 };
const ORDEM = Object.keys(COR);
export const CENAS = {
  tarde: { papel: 'fff0bd', tinta: '1c0f14', sol: 'e5341b', couro: 'b9582a', verde: '1f7a52', azul: '14808f', osso: 'fff3d2', ceuAlto: 'f0572a', ceuBaixo: 'ffc83a', chao: 'fbd06a', longe: 'd63f2a', perto: '7d2233', luz: 'fff2b4', contorno: '1c0f14', palha: 'ef8a1d', pele: '8a4326' },
  festa: { papel: 'ffd9c4', tinta: '1a0a29', sol: 'ff3f35', couro: 'b04a3a', verde: '14807f', azul: '1fb3bd', osso: 'fff0dc', ceuAlto: '4a1f86', ceuBaixo: 'ff5b7f', chao: 'f59aa6', longe: '8c2f93', perto: '431a5c', luz: 'ffe6b8', contorno: '1a0a29', palha: 'ffb02e', pele: '8c4136' },
  noite: { papel: 'cfd8d0', tinta: '060a1d', sol: 'ff3b2b', couro: 'b0603a', verde: '166a74', azul: '37c3cc', osso: 'fbf0cc', ceuAlto: '0a1238', ceuBaixo: '1f56a8', chao: '2650a0', longe: '163274', perto: '0b1743', luz: 'fdf3cd', contorno: 'f3e7bf', palha: 'eeb243', pele: '9a5238' },
  manha: { papel: 'fff3c4', tinta: '12252b', sol: 'ff5426', couro: 'c0662f', verde: '2f9e55', azul: '1295ab', osso: 'fffbe6', ceuAlto: '39b9d2', ceuBaixo: 'ffe48c', chao: 'f7d77c', longe: '5cc0a0', perto: '23876a', luz: 'fffce0', contorno: '12252b', palha: 'ffb52e', pele: '8f4a2b' },
};
const tintas = c => ORDEM.map(k => { const n = parseInt(CENAS[c][k], 16); return new THREE.Vector3((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); });

// ruído contínuo em ladrilho (R fino, G médio, B largo, A aleatório puro)
function texRuido(N = 256) {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, d = new Uint8Array(N * N * 4);
  const camada = (cel, oit) => { const o = new Float32Array(N * N); let a = 1, tot = 0; for (let k = 0; k < oit; k++, cel *= 2, a *= .55) { const g = Float32Array.from({ length: cel * cel }, rnd); tot += a; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * cel, v = y / N * cel, i = u | 0, j = v | 0, f = u - i, h = v - j, fs = f * f * (3 - 2 * f), hs = h * h * (3 - 2 * h), q = (a_, b_) => g[(b_ % cel) * cel + a_ % cel]; o[y * N + x] += a * ((q(i, j) * (1 - fs) + q(i + 1, j) * fs) * (1 - hs) + (q(i, j + 1) * (1 - fs) + q(i + 1, j + 1) * fs) * hs); } } let mi = 9, ma = -9; for (const v of o) { if (v < mi) mi = v; if (v > ma) ma = v; } return o.map(v => (v - mi) / (ma - mi)); };
  const a = camada(48, 2), b = camada(16, 3), c = camada(5, 4);
  for (let i = 0; i < N * N; i++) { d[i * 4] = a[i] * 255; d[i * 4 + 1] = b[i] * 255; d[i * 4 + 2] = c[i] * 255; d[i * 4 + 3] = rnd() * 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
// chão rachado: distância até a borda da placa, em ladrilho
function texRacha(N = 512, C = 9) {
  let s = 99; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, P = Array.from({ length: C * C }, () => [rnd(), rnd(), rnd()]), d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * C, v = y / N * C, i = u | 0, j = v | 0; let m = 9, mx = 0, my = 0, id = 0; const L = [];
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const q = P[((j + b + C) % C) * C + (i + a + C) % C], rx = i + a + q[0] - u, ry = j + b + q[1] - v, D = rx * rx + ry * ry; L.push(rx, ry); if (D < m) { m = D; mx = rx; my = ry; id = q[2]; } }
    let e = 9; for (let k = 0; k < L.length; k += 2) { const ex = L[k] - mx, ey = L[k + 1] - my, l = Math.hypot(ex, ey); if (l < 1e-4) continue; const D = ((mx + L[k]) * .5 * ex + (my + L[k + 1]) * .5 * ey) / l; if (D < e) e = D; }
    const k = (y * N + x) * 4; d[k] = Math.min(255, e * 510); d[k + 1] = id * 255; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

export function criarTinta() {
  const U = { uPA: { value: tintas('tarde') }, uPB: { value: tintas('tarde') }, uOnda: { value: new THREE.Vector4(0, 0, 0, -1) }, uCeu: { value: 0 }, uT: { value: 0 }, uTic: { value: 0 }, uRes: { value: new THREE.Vector2(1600, 900) }, uPx: { value: 1 }, uPixM: { value: .001 }, uRuido: { value: texRuido() }, uRacha: { value: texRacha() }, uL: { value: new THREE.Vector3(-.55, .72, .42).normalize() }, uSol: { value: new THREE.Vector3(-.2, .1, -1).normalize() }, uSomb: { value: new THREE.Vector2(.55, 1.15) }, uNeg: { value: 0 }, uPe: { value: new THREE.Vector4(0, 0, 0, 1) }, uNoite: { value: 0 }, uNoiteB: { value: 0 }, uRaioSol: { value: .16 }, uFesta: { value: 0 } };
  const COMUM = `
    uniform vec3 uPA[16]; uniform vec3 uPB[16]; uniform vec4 uOnda; uniform float uT, uTic, uPx, uPixM, uNeg, uCeu, uNoite, uNoiteB; uniform vec2 uRes, uSomb; uniform vec3 uL, uSol; uniform vec4 uPe; uniform sampler2D uRuido, uRacha;`;
  const FRAG = `
    float frente(vec3 w){ if (uOnda.w < 0.) return 0.; float d = distance(w.xz, uOnda.xz); float a = atan(w.z-uOnda.z, w.x-uOnda.x); d += (texture2D(uRuido, vec2(a*.8, .3)).r-.5)*uOnda.w*.16; float e = max(fwidth(d), .001); return clamp((uOnda.w-d)/e+.5, 0., 1.); }
    float fita(vec3 w){ if (uOnda.w < 0.) return 0.; float d = distance(w.xz, uOnda.xz), k = (uOnda.w-d); return smoothstep(0.,.05,k)*smoothstep(1.+uOnda.w*.06, 0., k); }
    float faixa(float p, float d, float w){ float t = abs(fract(p)-.5)*2.; return clamp((t-(1.-d))/max(w*2., .001)+.5, 0., 1.)*smoothstep(.0,.06,d); }
    // traço entalhado: o número de linhas dobra conforme se aproxima, a espessura carrega o tom
    float traco(float x, float d, float m, float esp){ float w = fwidth(x), k = log2(1./(esp*uPx*m)), kf = floor(k), t = smoothstep(.3,.7,k-kf), f = exp2(kf); return mix(faixa(x*f, d, w*f), faixa(x*f*2., d, w*f*2.), t); }
    float falha(){ float a = texture2D(uRuido, gl_FragCoord.xy/uPx/300.).r, b = texture2D(uRuido, gl_FragCoord.yx/uPx/1100.).b; return smoothstep(.80-.10*b, .90-.10*b, a); }
    vec3 sai(vec3 c, vec3 ink, vec3 forte){ c *= 1.+(texture2D(uRuido, gl_FragCoord.xy/uPx/420.).g-.5)*.07; if (uNeg > 0.) { float l = dot(c, vec3(.3,.59,.11)); c = mix(c, l > .36 ? ink : forte, uNeg); } return c; }`;
  const VERT = `
    ${COMUM}
    attribute vec2 fio; attribute vec3 tin; attribute vec3 ns;
    #ifdef NB
      attribute float osso; uniform mat4 uOssos[NB];
    #endif
    #ifdef ICOR
      attribute float icor;
    #endif
    varying vec2 vF; varying vec3 vN, vW, vA, vB, vTA, vTB, vLA, vLB; varying vec4 vK; uniform float uGrosso;
    float ondaV(vec3 w){ return uOnda.w < 0. ? 0. : clamp((uOnda.w-distance(w.xz, uOnda.xz))*.55, 0., 1.); }
    void main(){
      vec3 p = position, n = normal, s = ns; float cr = 1.;
      #ifdef NB
        mat4 o = uOssos[int(osso+.5)]; p = (o*vec4(p,1.)).xyz; n = mat3(o)*n; s = mat3(o)*s;
      #endif
      #ifdef FLORIR
        float cresce = ondaV((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz); cresce = cresce < 1. ? cresce*(1.+.5*sin(cresce*3.14159)) : 1.; p *= cresce; cr = cresce;
      #endif
      #ifdef USE_INSTANCING
        p = (instanceMatrix*vec4(p,1.)).xyz; n = mat3(instanceMatrix)*n; s = mat3(instanceMatrix)*s;
      #endif
      vec4 w = modelMatrix*vec4(p,1.); n = normalize(mat3(modelMatrix)*n); s = normalize(mat3(modelMatrix)*s);
      if (tin.z > 0.) { float q = tin.z; w.x += q*(sin(uT*1.7+w.x*.35+w.z*.6)*.09+.05*sin(uT*4.3+w.x)); w.z += q*cos(uT*1.3+w.x*.5)*.05; vec2 d = w.xz-uPe.xz; float l = length(d), e = smoothstep(uPe.w+.35, .1, l); w.xz += d/max(l,.05)*e*q*.6; w.y -= e*q*.25; }
      #ifdef ICOR
        int c = int(icor+.5);
      #else
        int c = int(tin.x+.5);
      #endif
      vA = uPA[c]; vB = uPB[c]; vTA = uPA[1]; vTB = uPB[1]; vLA = uPA[12]; vLB = uPB[12]; vF = fio; vN = n; vW = w.xyz; vK = vec4(tin.y, 0., p.y, cr);
      #ifdef SOMBRA
        vK.y = w.y; w.xz += uSomb*max(w.y,0.); w.y = .006; vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; if (cr < .02) gl_Position = vec4(2.,2.,2.,1.);
      #else
        gl_Position = projectionMatrix*viewMatrix*w;
        #ifdef CONTORNO
          vec3 nc = mat3(viewMatrix)*s; vec2 dd = normalize(nc.xy+vec2(1e-5)); float dist = gl_Position.w, l = dot(s, uL);
          float g = uGrosso*uPx*clamp(9.5/dist, .32, 2.3)*(1.15-.55*l); g *= .72+.75*texture2D(uRuido, fio*.35+vec2(uTic*.37, uTic*.21)).g; if (tin.y > 4.) g *= .7;
          gl_Position.xy += dd*g*2./uRes*dist; gl_Position.z += .0006*dist; vA = uPA[13]; vB = uPB[13]; if (cr < .02) gl_Position = vec4(2.,2.,2.,1.);
        #endif
      #endif
    }`;
  const FTINTA = `
    ${COMUM} ${FRAG}
    varying vec2 vF; varying vec3 vN, vW, vA, vB, vTA, vTB, vLA, vLB; varying vec4 vK; uniform float uAcende;
    void main(){
      float m = frente(vW); vec3 cor = mix(vA, vB, m), ink = mix(vTA, vTB, m), luz = mix(vLA, vLB, m), sol = mix(uPA[2], uPB[2], m);
      #ifdef CONTORNO
        cor = mix(cor, uPB[2], fita(vW)); gl_FragColor = vec4(sai(cor, ink, sol), 1.); return;
      #endif
      vec3 n = normalize(vN), v = normalize(cameraPosition-vW); if (!gl_FrontFacing) n = -n;
      float dist = distance(cameraPosition, vW), pm = dist*uPixM;
      vec4 r = texture2D(uRuido, vF*.55+vec2(uTic*.31, uTic*.17)), r2 = texture2D(uRuido, vF*.13);
      vec3 c = cor;
      if (vK.x < 4.) {
        float l = dot(n, uL)+vK.x+(r.g-.5)*.34+(r2.b-.5)*.22;
        float x = vF.x+(r.g-.5)*pm*9., d = smoothstep(.52, -.38, l);
        float tr = traco(x, d, pm, 8.5); tr *= 1.-.85*falha();
        float h = traco(x+.013, smoothstep(.62, 1.35, l)*.8, pm, 8.5);
        c = mix(c, mix(cor, luz, .62), h); c = mix(c, ink, tr);
        float contra = pow(1.-abs(dot(n, v)), 1.6)*smoothstep(-.1, .55, dot(n, uSol)); contra += (r.g-.5)*.16;
        float k = traco(x, smoothstep(.16, .46, contra), pm, 7.); c = mix(c, mix(luz, cor, .12), k);
      } else { float q = traco(vF.x, .10+.22*r2.g, pm, 10.); c = mix(cor, mix(cor, luz, .45), q); }
      c = mix(c, sol, uAcende); c = mix(c, uPB[2], fita(vW)*.9);
      gl_FragColor = vec4(sai(c, ink, sol), 1.);
    }`;
  const FSOMBRA = `
    ${COMUM} ${FRAG}
    varying vec2 vF; varying vec3 vN, vW, vA, vB, vTA, vTB, vLA, vLB; varying vec4 vK;
    void main(){ float m = frente(vW); vec3 ink = mix(vTA, vTB, m); float dist = distance(cameraPosition, vW); vec4 r = texture2D(uRuido, vW.xz*.31);
      float x = vW.x*.35+vW.z*.94+(r.g-.5)*.10; float t = traco(x, clamp(1.10-vK.y*.15-(r.b-.5)*.5, .30, 1.2), dist*uPixM*2.2, 6.5); t *= 1.-.9*falha();
      gl_FragColor = vec4(sai(ink, ink, mix(uPA[2], uPB[2], m)), t*smoothstep(75., 45., dist)); }`;
  const T = { U, COMUM, FRAG, cache: {} };
  const faz = (nome, def, vs, fs, extra = {}, uni = {}) => { const chave = nome + JSON.stringify(def); if (!T.cache[chave]) { T.cache[chave] = new THREE.ShaderMaterial({ uniforms: { ...U, uGrosso: { value: 2.5 }, uAcende: { value: 0 }, ...uni }, defines: def, vertexShader: vs, fragmentShader: fs, ...extra }); } const m = T.cache[chave]; return m; };
  const clona = (m, uni) => { const c = m.clone(); c.uniforms = { ...m.uniforms, ...uni }; return c; };
  // def: { NB: n } boneco articulado · { ICOR: 1 } cor por instância · { FLORIR: 1 } nasce com a onda
  T.par = (def = {}, uni = {}) => { const cor = faz('cor', def, VERT, FTINTA, { side: def.DUPLO ? THREE.DoubleSide : THREE.FrontSide }), con = faz('con', { ...def, CONTORNO: 1 }, VERT, FTINTA, { side: THREE.BackSide }), som = faz('som', { ...def, SOMBRA: 1 }, VERT, FSOMBRA, { transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    if (!Object.keys(uni).length) return { cor, con, som }; return { cor: clona(cor, uni), con: clona(con, uni), som: clona(som, uni) }; };
  // cria o objeto completo: cor + contorno + sombra
  T.objeto = (geo, { def = {}, uni = {}, contorno = true, sombra = true, n = 0, corte = true } = {}) => { const M = T.par(def, uni), g = new THREE.Group(), faz1 = mat => { const o = n ? new THREE.InstancedMesh(geo, mat, n) : new THREE.Mesh(geo, mat); o.frustumCulled = corte && !n && !def.NB; g.add(o); return o; }; g.cor = faz1(M.cor); if (contorno) g.con = faz1(M.con); if (sombra) { g.som = faz1(M.som); g.som.renderOrder = -5; g.som.frustumCulled = false; }
    if (n) for (const o of [g.con, g.som]) if (o) o.instanceMatrix = g.cor.instanceMatrix; g.mats = M; return g; };
  T.cenaA = c => { U.uPA.value = tintas(c); U.uNoite.value = c === 'noite' ? 1 : 0; for (const k in T.cache) T.cache[k].uniformsNeedUpdate = true; };
  T.cenaB = c => { U.uPB.value = tintas(c); U.uNoiteB.value = c === 'noite' ? 1 : 0; };
  T.lum = tintas;

  // ---------- céu ----------
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), new THREE.ShaderMaterial({ uniforms: { ...U }, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position = p.xyww; }`,
    fragmentShader: `${COMUM} ${FRAG} varying vec3 vD; uniform float uRaioSol;
      float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      vec3 pinta(vec3 d, vec3 P[16], float noite){
        vec3 s = uSol, lado = normalize(cross(vec3(0.,1.,0.), s)), alto = cross(s, lado); float z = dot(d, s); vec2 q = vec2(dot(d, lado), dot(d, alto))/max(z, .05); float r = length(q), a = atan(q.x, q.y);
        float w = r*fwidth(d.y)*0.+uPixM*uPx; // tamanho do ponto em ângulo
        float N = 84.; float rn = texture2D(uRuido, vec2(a*1.6, r*.35+uTic*.013)).g-.5; float p = a/6.28318*N+rn*.55+uT*.05; float id = floor(p+.5);
        float comp = h1(vec2(mod(id, N), 3.)); float R = uRaioSol; float d1 = smoothstep(R*1.25, R*(4.6+1.8*comp), r+rn*.05);
        float aa = N/6.28318*uPixM/max(r, .02); float raio = faixa(p, d1, aa); float p2 = p*2.; raio = mix(raio, faixa(p2, d1, aa*2.), smoothstep(.55, .85, r)); if (z < .06) raio = 1.;
        vec3 c = mix(P[8], P[7], clamp(raio, 0., 1.));
        // faixas deitadas perto do horizonte
        float e = d.y, fx = faixa(e*46.+texture2D(uRuido, vec2(atan(d.x, d.z)*1.2, e*.7)).g*1.3, smoothstep(.17, .0, e+(texture2D(uRuido, vec2(atan(d.x,d.z)*.6,.1)).b-.5)*.12)*.62, 46.*uPixM); c = mix(c, mix(P[8], P[12], .5), fx*(1.-noite*.6));
        // astro
        float borda = r-R*(1.+(texture2D(uRuido, vec2(a*.35, .37)).g-.5)*.05+(texture2D(uRuido, vec2(a*.9, .11)).r-.5)*.012), aa2 = uPixM*1.2; float disco = clamp(-borda/aa2+.5, 0., 1.), halo = clamp(-(borda-R*.13)/aa2+.5, 0., 1.);
        vec3 ast = mix(P[2], P[6], noite); c = mix(c, mix(P[8], P[1], noite*.55), halo); 
        float ent = mix(faixa(q.y/R*9.+texture2D(uRuido, q*2.).g*.8, smoothstep(-.1, 1.4, -q.y/R)*.55, 9./R*uPixM), faixa(length(q-vec2(-.9,.75)*R)/R*6.+texture2D(uRuido, q*1.7).b*2.2, .62*smoothstep(.75,2.1,length(q-vec2(-.9,.75)*R)/R), 6./R*uPixM), noite);
        vec3 ast2 = mix(mix(P[2], P[12], .75), mix(P[6], P[5], .62), noite); ast = mix(ast, ast2, ent); c = mix(c, ast, disco);
        // estrelas: quatro talhos
        if (noite > .5 && e > .02) { vec2 g = vec2(atan(d.x, -d.z)*13., e*16.); vec2 i = floor(g), f = fract(g)-.5; float k = h1(i); if (k > .62 && r > R*1.25) { f -= (vec2(h1(i+3.), h1(i+7.))-.5)*.5; float tam = (.05+.13*h1(i+9.))*(.75+.25*sin(uTic*2.1+k*40.)); f = abs(f); float st = max(f.x*f.y*90./tam*.12+max(f.x,f.y)-tam, 0.); c = mix(c, P[6], clamp(1.-st/(16.*uPixM)*1., 0., 1.)); } }
        return c; }
      void main(){ vec3 d = normalize(vD); vec3 c = pinta(d, uPA, uNoite); vec3 ink = uPA[1], f = uPA[2];
        if (uCeu > 0.) { float a = acos(clamp(dot(d, uSol), -1., 1.)); a += (texture2D(uRuido, vec2(atan(d.x,d.y)*.7,.4)).r-.5)*.22; float m = clamp((uCeu-a)/.004, 0., 1.); if (m > 0.) c = mix(c, pinta(d, uPB, uNoiteB), m); float k = uCeu-a; c = mix(c, uPB[2], smoothstep(0.,.004,k)*smoothstep(.10,0.,k)); }
        gl_FragColor = vec4(sai(c, ink, f), 1.); }` }));
  ceu.frustumCulled = false; ceu.renderOrder = -20; T.ceu = ceu;

  // ---------- chão ----------
  const gch = new THREE.PlaneGeometry(520, 260, 1, 1); gch.rotateX(-Math.PI / 2);
  const chao = new THREE.Mesh(gch, new THREE.ShaderMaterial({ uniforms: { ...U }, vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${COMUM} ${FRAG} varying vec3 vW; uniform float uFesta;
      void main(){ float m = frente(vW); vec3 base = mix(uPA[9], uPB[9], m), ink = mix(uPA[1], uPB[1], m), pap = mix(uPA[0], uPB[0], m), luz = mix(uPA[12], uPB[12], m), perto = mix(uPA[11], uPB[11], m), sol = mix(uPA[2], uPB[2], m), con = mix(uPA[13], uPB[13], m); float noite = mix(uNoite, uNoiteB, m);
        float dist = distance(cameraPosition, vW), pm = dist*uPixM; vec2 p = vW.xz; vec4 a = texture2D(uRuido, p*.021), b = texture2D(uRuido, p*.11), fi = texture2D(uRuido, p*vec2(.05,.4));
        vec3 c = base;
        // talhos compridos, deitados
        float x = p.y+(fi.g-.5)*.5+(b.g-.5)*.12; float w = fwidth(x); float claro = traco(x, smoothstep(.50, .98, a.b+(b.g-.5)*.35)*.75, max(w, pm), 8.);
        c = mix(c, mix(pap, base, .15+.52*noite), claro);
        float esc = smoothstep(.52, .10, a.b+(b.b-.5)*.3)*.55; esc += smoothstep(26., 70., dist)*.32; float som = traco(x+.4, esc, max(w, pm), 8.); 
        // rachaduras
        vec2 q = p*.047+(b.gb-.5)*.012; vec4 k = texture2D(uRacha, q); float e = k.r*.5/.047/9.; float larg = (.018+.075*pow(b.b, 2.))*smoothstep(.30, .62, a.g+(k.g-.5)*.25); float aa = max(fwidth(e), .002); float rach = clamp((larg-e)/aa+.5, 0., 1.)*step(.004, larg)*smoothstep(38., 20., dist);
        vec3 corR = mix(ink, mix(base, con, .55), noite); c = mix(c, mix(ink, perto, .35), som*.9*(1.-.8*falha())); c = mix(c, corR, rach*(1.-.8*falha()));
        // sulco de luz da banda do astro
        vec2 ds = normalize(uSol.xz); vec2 rel = p-cameraPosition.xz; float lat = abs(rel.x*ds.y-rel.y*ds.x), prof = dot(rel, ds); float ref = smoothstep(.30, .0, lat/max(prof, 1.)+(fi.g-.5)*.18)*smoothstep(10., 40., prof)*.8; c = mix(c, mix(luz, uPA[8], .15), traco(x, ref, max(w, pm), 8.));
        c = mix(c, perto, smoothstep(60., 95., dist)); c = mix(c, uPB[2], fita(vW)*.92);
        gl_FragColor = vec4(sai(c, ink, sol), 1.); }` }));
  chao.renderOrder = -10; T.chao = chao;
  return T;
}
