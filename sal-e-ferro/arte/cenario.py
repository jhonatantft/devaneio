# Sal e Ferro — o fundo do mar seco. blender -b -P arte/cenario.py -- previa [camera] | assar [grupo...]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comum import *
import terreno
A = sys.argv[sys.argv.index('--') + 1:]; MODO = A[0]; QUAIS = A[1:]
sc = limpar(); random.seed(4); R = random.uniform; V = Vector; T = lambda *p: Matrix.Translation(p)
alt = lambda x, y: float(terreno.altura(np.array([x]), np.array([y]), False)[0])

# ---------- materiais ----------
def nz(m): return m.no('ShaderNodeSeparateXYZ', {0: m.no('ShaderNodeNewGeometry').outputs['Normal']}).outputs[2]
def salgar(m, cor, rug, forca=.80, lo=.55, hi=.88, tinta=(.66, .645, .61)):
    """Sal acumulado nas faces viradas para cima, como neve velha."""
    s = m.faixa(m.som(nz(m), m.mul(m.som(m.ruido(3.2, 10, .74), -.5), 1.9)), lo, hi); s = m.mul(s, forca); return m.mix(s, cor, tinta), m.mixf(s, rug, .86), s
def mat_rocha():
    m = Mat('rocha'); g = m.ruido(.55, 9, .60); f = m.ruido(5.5, 10, .66); est = m.ruido(1, 6, .6, m.vec((.25, .25, 2.6)), .5)
    cor = m.mix(m.faixa(m.som(m.mul(g, .5), m.mul(est, .5)), .40, .62), (.070, .066, .064), (.225, .190, .155)); cor = m.mix(m.mul(m.faixa(f, .50, .68), .6), cor, (.035, .034, .036))
    mare = m.inv(m.faixa(m.som(m.z, m.mul(m.som(m.ruido(.9, 6, .6), -.5), 2.2)), 1.2, 2.6)); cor = m.mix(m.mul(mare, m.mul(m.faixa(m.ruido(2.4, 9, .7), .42, .60), .85)), cor, (.42, .395, .35)); verde = m.mul(m.faixa(m.som(m.z, m.mul(m.ruido(1.2, 5, .6), 1.5)), 1.6, 2.6), m.inv(m.faixa(m.z, 2.6, 5.2))); cor = m.mix(m.mul(verde, m.mul(m.faixa(m.ruido(3, 8, .7), .45, .6), .55)), cor, (.052, .058, .028))
    cor, rug, s = salgar(m, cor, m.mixf(f, .62, .92)); cr = m.no('ShaderNodeTexVoronoi', {'Vector': m.pos, 'Scale': 19.}).outputs[0]
    return m.fim(m.sujo(cor, .5, (.016, .015, .016), .8), rug, 0., m.som(m.som(m.mul(f, 1.), m.mul(m.ruido(26, 8, .68), .35)), m.mul(m.mul(cr, mare), .25)), .060)
def mat_osso():
    m = Mat('osso'); g = m.ruido(2.2, 8, .62); f = m.ruido(1, 9, .66, m.vec((26, 26, 5))); por = m.no('ShaderNodeTexVoronoi', {'Vector': m.pos, 'Scale': 48.}).outputs[0]
    cor = m.mix(m.faixa(g, .36, .62), (.58, .515, .415), (.34, .285, .205)); cor = m.mix(m.mul(m.faixa(f, .52, .70), .55), cor, (.175, .130, .085)); base = m.inv(m.faixa(m.som(m.z, m.mul(m.som(m.ruido(1.6, 7, .65), -.5), 2.)), .3, 1.9)); cor = m.mix(m.mul(base, .75), cor, (.115, .100, .070))
    cor, rug, s = salgar(m, cor, m.mixf(f, .55, .80), .55, .55, .95); rac = m.mul(m.racha(5.5, .022), m.faixa(m.ruido(1.3, 4, .5), .50, .62))
    return m.fim(m.sujo(m.mix(m.mul(rac, .6), cor, (.075, .055, .036)), .28, (.030, .022, .014), .85), rug, 0., m.som(m.som(m.mul(f, .9), m.mul(rac, -.8)), m.mul(m.faixa(por, .1, .4), .25)), .022)
def mat_madeira(nome='madeira', esc=1.):
    m = Mat(nome); uv = m.no('ShaderNodeUVMap', uv_map='UV').outputs[0]; il = m.ilha; o = m.no('ShaderNodeCombineXYZ', {0: m.mul(il, 37.), 1: m.mul(il, 91.), 2: m.mul(il, 17.)}).outputs[0]; v = m.no('ShaderNodeVectorMath', {0: m.vec((.55 * esc, 13. * esc, 1), uv), 1: o}, operation='ADD').outputs[0]
    veio = m.ruido(1.6, 10, .64, v, 1.1); fr = m.faixa(m.ruido(2.6, 7, .7, v, .6), .57, .68); f = m.ruido(4.5, 9, .68)
    cor = m.mix(m.faixa(veio, .34, .66), (.040, .029, .021), (.170, .128, .092)); cor = m.mix(m.mul(il, .5), cor, (.105, .092, .080)); cor = m.mix(m.mul(m.faixa(f, .52, .70), .55), cor, (.052, .056, .036)); cor = m.mix(fr, cor, (.010, .008, .006))
    cor, rug, s = salgar(m, cor, m.mixf(veio, .70, .92), .72, .45, .9); c2 = m.no('ShaderNodeTexVoronoi', {'Vector': m.pos, 'Scale': 26.}).outputs[0]; cra = m.mul(m.faixa(m.ruido(1.1, 5, .6), .55, .66), m.inv(m.faixa(c2, .12, .36))); cor = m.mix(m.mul(cra, .8), cor, (.46, .43, .37))
    return m.fim(m.sujo(cor, .30, (.010, .008, .007), .85), rug, 0., m.som(m.som(m.mul(veio, .55), m.mul(fr, -1.1)), m.mul(cra, .9)), .022)
def mat_ferro():
    m = Mat('ferro'); f = m.ruido(7, 10, .70); p = m.ruido(40, 7, .7); cor = m.mix(m.faixa(f, .36, .62), (.040, .026, .020), (.215, .080, .026)); cor = m.mix(m.mul(m.faixa(p, .5, .7), .5), cor, (.30, .135, .045)); cor, rug, s = salgar(m, cor, .82, .6, .55, .95); return m.fim(m.sujo(cor, .12, (.010, .007, .005), .85), rug, 0., m.som(f, m.mul(p, .5)), .016)
def mat_sal():
    m = Mat('sal'); f = m.ruido(20, 8, .66); g = m.ruido(2.5, 6, .6); return m.fim(m.sujo(m.mix(g, (.72, .71, .69), (.52, .51, .48)), .10, (.10, .11, .115), .7), m.mixf(f, .22, .60), 0., f, .008)
def mat_coral(nome, a, b):
    m = Mat(nome); d = m.no('ShaderNodeTexVoronoi', {'Vector': m.pos, 'Scale': 34.}).outputs[0]; p = m.faixa(d, .12, .42); g = m.ruido(3, 8, .6); cor = m.mix(m.mul(m.inv(p), .7), m.mix(g, a, b), (.03, .026, .022)); cor, rug, s = salgar(m, cor, .8, .75, .35, .85); return m.fim(m.sujo(cor, .10, (.02, .017, .014), .85), rug, 0., m.mul(p, .9), .012)
def mat_pano(nome, a, b):
    m = Mat(nome); f = m.ruido(5, 9, .68); g = m.ruido(1, 6, .6, m.vec((3, 3, 24))); cor = m.mix(m.faixa(m.som(m.mul(f, .6), m.mul(g, .4)), .38, .62), a, b); return m.fim(cor, .88, 0., m.som(m.mul(m.ruido(90, 4), .3), f), .008)
rocha, osso, madeira, ferro, sal = mat_rocha(), mat_osso(), mat_madeira(), mat_ferro(), mat_sal(); coralA, coralB = mat_coral('coralA', (.24, .095, .060), (.31, .20, .13)), mat_coral('coralB', (.40, .36, .29), (.20, .19, .15)); alga, vela = mat_pano('alga', (.040, .034, .014), (.100, .062, .022)), mat_pano('vela', (.40, .355, .285), (.205, .165, .120))
m = Mat('corda'); g = m.no('ShaderNodeTexWave', {'Vector': m.pos, 'Scale': 22., 'Distortion': 1.}, bands_direction='DIAGONAL').outputs[1]; corda = m.fim(m.mix(g, (.055, .040, .026), (.21, .165, .11)), .92, 0., g, .010)
MATS = [rocha, osso, madeira, ferro, sal, coralA, coralB, alga, vela, corda]
G = {n: Grupo(n) for n in ('rocha', 'osso', 'navio', 'miudo', 'pano', 'longe')}; OBST = []        # OBST: círculos sólidos (x, y, raio)
def amassar(me, f):
    me.update(); no = [v.normal.copy() for v in me.vertices]
    for v, n in zip(me.vertices, no): v.co += n * f(v.co, n)
    me.update(); return me
def uv_metros(me, fn):
    uv = me.uv_layers.new(name='UV') if not me.uv_layers else me.uv_layers[0]
    for l in me.loops: uv.data[l.index].uv = fn(me.vertices[l.vertex_index].co, l)
    return me

# ---------- rochedos ----------
def rochedo(c, t, sem, nivel=6, corte=-.5, grupo='rocha', plano=.0):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=nivel if MODO == 'assar' else nivel - 1, radius=1.); uvl = bm.loops.layers.uv.new('UV'); s = V((sem * 7.3, sem * 3.1, -sem * 5.7)); c, t = V(c), V(t)
    lado = {}
    for f in bm.faces:
        n = f.normal; k = max(range(3), key=lambda i: abs(n[i])); lado[f.index] = (k, n[k] > 0)
    for v in bm.verts:
        n = v.co.copy(); q = V((math.copysign(abs(n.x) ** .72, n.x), math.copysign(abs(n.y) ** .72, n.y), math.copysign(abs(n.z) ** .80, n.z))); p = V((q.x * t.x, q.y * t.y, q.z * t.z)); w = p + s; g = max(t)
        d = .30 * g * mnoise.fractal(w * (1.05 / g), 1., 2.1, 3); wz = V((w.x, w.y, w.z * .62)) + V((.35, .2, .3)) * mnoise.noise(w * .9)
        for fr, am in ((1.5 / g ** .55, .105 * g ** .85), (3.9 / g ** .55, .036 * g ** .8), (3.0, .030)):     # blocos quebrados: cada célula é um plano inclinado
            cv, ps = mnoise.voronoi(wz * fr); k = ps[0]; tl = V((mnoise.cell(k * 9.1), mnoise.cell(k * 7.7 + V((3, 1, 2))), mnoise.cell(k * 5.3 + V((7, 5, 1))))) ; d += am * (1.1 * mnoise.cell(k * 13.) + 1.05 * (wz * fr - k).dot(tl)) - am * .85 * math.exp(-((cv[1] - cv[0]) / .07) ** 2)
        d += .022 * mnoise.fractal(w * 4.1, 1., 2., 4)
        v.co = c + p + V((n.x, n.y, n.z * .55)).normalized() * d
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < corte], context='VERTS'); bm.faces.ensure_lookup_table()
    for f in bm.faces:
        k, pos = lado.get(f.index, (0, True))
        for l in f.loops: p = l.vert.co - c; u = (p.y, p.z) if k == 0 else (p.x, p.z) if k == 1 else (p.x, p.y); l[uvl].uv = (u[0] + (40 * k + (20 if pos else 0)) + sem * 260, u[1])
    G[grupo].add(de_bm(bm), rocha, None, 42 if grupo == 'rocha' else 75)
ROCHAS = [((-21, -28, 1.), (7.5, 9.5, 7.2), 7), ((21.5, -31, 1.), (7.0, 8.5, 5.4), 7), ((-19.5, -9, .5), (5.5, 7.5, 5.8), 7), ((20, -12, 1.), (6.5, 9.5, 9.6), 7), ((-23.5, 4, 1.5), (6.0, 8.0, 10.8), 7), ((23.5, 9, .8), (7.0, 8.0, 7.0), 7), ((-28, 21, .6), (6.0, 6.5, 6.0), 7), ((25, 27, 1.), (7.0, 8.0, 10.0), 7), ((0, -53, 0.), (14., 7.0, 5.5), 7)]
for k, (c, t, n) in enumerate(ROCHAS): rochedo(c, t, k + 1, n)
for k, (x, y, r) in enumerate([(-10.8, -17.5, 1.3), (11.6, -23.5, 1.7), (-12.2, -34, 1.5), (-13.8, 1.5, 1.4), (14.6, 3.5, 1.2), (-14.8, 17.5, 1.7), (13.8, 19.5, 1.5), (9.5, -4.8, 1.0), (-8.2, -5.8, .85), (12.5, -36, 1.2)]):
    rochedo((x, y, alt(x, y) + r * .18), (r * R(1, 1.35), r, r * R(.75, 1.15)), 20 + k, 5, -.6); OBST.append((x, y, r * 1.12))

# ---------- a baleia: costelas em arco sobre o caminho, espinha e a mandíbula como portal ----------
def costela(pts, r, n=16, achat=.62):
    pts = [V(p) for p in pts]; bm = bmesh.new(); an = []; N = len(pts)
    for k, p in enumerate(pts):
        d = (pts[min(N - 1, k + 1)] - pts[max(0, k - 1)]).normalized(); y = V((0, 1, 0)); y = (y - d * d.dot(y)).normalized(); x = d.cross(y); q = r(k / (N - 1)); an.append([bm.verts.new(p + x * q * achat * math.cos(a) + y * q * math.sin(a)) for a in [i / n * math.tau for i in range(n)]])
    for a, b in zip(an, an[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(an[0]); bm.faces.new(an[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return de_bm(bm)
rel = lambda s, f=1.: (lambda p, n: f * (.045 * mnoise.noise((p + V((s, s, 0))) * 1.1) + .016 * mnoise.noise(p * 4.2) + .006 * mnoise.noise(p * 13)))
def curva(s, k, larg, topo, inc): return [V((s * (larg * (.93 + .30 * math.sin(t * 2.2)) * (1 - t ** 3.1 * .90)), k + inc * t + .25 * math.sin(t * 3 + k), -.7 + (topo + .7) * (1 - (1 - t) ** 1.75))) for t in [i / 46 for i in range(47)]]
COST = []; YS = [-28.5 + 2.35 * i for i in range(10)]
for i, y in enumerate(YS):
    e = 1 - .26 * abs(i - 4.2) / 4.2 - .03 * math.sin(i * 7); larg, topo = 5.1 * e + .35, 6.4 * e + .2
    for s in (-1, 1):
        c = curva(s, y + R(-.25, .25), larg, topo, R(.2, .7)); COST.append((c, s)); fim = {(2, 1): 27, (5, -1): 21, (7, 1): 31, (8, -1): 36, (0, -1): 18}.get((i, s), 47); me = costela(c[:fim], lambda t, f=fim: (.235 - .12 * (t * f / 47) ** 1.5) * (1 if t < .985 or f == 47 else .8)); amassar(me, rel(i * 3 + s)); G['osso'].add(me, osso, None, 60); OBST.append((c[6].x, c[6].y, .34))
        if fim < 40 and fim > 22:                          # ponta quebrada caída no chão
            p = V((s * R(6.2, 7.4), y + R(-1, 1), 0)); L = (47 - fim) * .13; pts = [p + V((math.cos(1.2 * s + t * .7) * L * t, math.sin(1.2 * s + t * .7) * L * t, alt(p.x, p.y) + .08 + .25 * math.sin(t * 3))) for t in [q / 14 for q in range(15)]]; me = costela(pts, lambda t: .16 - .05 * t); amassar(me, rel(i, .8)); G['osso'].add(me, osso, None, 60)
def vertebra(o, rot, e, sem):
    b = [torno([(0, -.26), (.30, -.27), (.265, -.16), (.235, 0), (.265, .16), (.30, .27), (0, .26)], 22, 'Y')] + [caixa((0, .02, .52), (.085, .34, .72), .03, 2)] + [caixa((q * .52, .02, .10), (.66, .22, .085), .03, 2) for q in (-1, 1)]
    me = fundir(b, .035, 3); amassar(me, rel(sem, .9)); me.transform(T(*o) @ rot.to_matrix().to_4x4() @ Matrix.Scale(e, 4)); G['osso'].add(me, osso, None, 60)
for i in range(27):
    y = -30.2 + i * .92; q = (y - YS[0]) / 2.35; e = 1 - .26 * abs(q - 4.2) / 4.2; 
    if i in (3, 9, 10, 17, 22, 23): continue
    vertebra((.05 * math.sin(i), y, 6.4 * e + .28), Euler((R(-.06, .06), R(-.10, .10), R(-.08, .08))), .92 * e + .10, i)
for k, (x, y) in enumerate([(-3.4, -24.2), (3.2, -12.4), (-7.6, -14.5), (6.6, 2.4)]): vertebra((x, y, alt(x, y) + .16), Euler((R(-.6, .6), 1.3 + R(-.3, .3), R(0, 6))), .85, 40 + k); OBST.append((x, y, .55))
for s in (-1, 1):                                          # mandíbulas cruzadas no alto: a porta da arena
    pts = [V((s * (4.9 * (1 - t ** 2.6) + .55 * math.sin(t * 3.1) - .35 * t), -4.6 + .5 * t * s, -.8 + 9.6 * (1 - (1 - t) ** 1.6))) for t in [i / 60 for i in range(61)]]; me = costela(pts, lambda t: .46 - .27 * t ** 1.3, 22, .70); amassar(me, rel(70 + s, 1.5)); G['osso'].add(me, osso, None, 60); OBST.append((pts[8].x, pts[8].y, .62))

# ---------- o galeão partido ----------
L_, D_ = 36., 9.2; NV = T(3.2, 26.5, -1.35) @ Matrix.Rotation(math.radians(-10), 4, 'Z') @ Matrix.Rotation(math.radians(4.5), 4, 'X') @ Matrix.Rotation(math.radians(17), 4, 'Y')
def casco(s, t):
    """s: ao longo do navio (0 = quebra, 1 = popa); t: da quilha (0) à borda (1)."""
    b = 5.6 * (1 - .55 * max(0, s - .55) ** 1.5 / .30) * (.90 + .10 * min(1, s * 4)); a = t * math.pi / 2; x = b * math.sin(a) ** .62 * (1 - .10 * max(0, t - .75) / .25); z = D_ * (1 - math.cos(a) ** .85) * .5 + D_ * .5 * t ** 1.15 + 2.6 * max(0, s - .5) ** 2 * t
    return V((x, s * L_, z))
def tabua_casco(sd, t, l0, l1, larg, esp, fora=.0):
    n = max(3, int((l1 - l0) * L_ / .7)); bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UV'); an = []; j = R(0, 50); torto = R(-.05, .05); lev = R(0, .16) if R(0, 1) < .16 else 0
    for i in range(n + 1):
        s = l0 + (l1 - l0) * i / n; p = casco(s, t); du = (casco(s, min(1, t + .01)) - casco(s, max(0, t - .01))).normalized(); no = V((du.z, 0, -du.x)); o = p + no * (fora + lev * (i / n) ** 3 + .015 * math.sin(i * 1.7 + j)); w = larg / 2 * (1 if 0 < i < n else R(.7, .95)); pt = [o + du * w * a + no * esp * b + V((0, R(-.10, .10) * (i in (0, n)), 0)) for a, b in ((-1, -.5), (1, -.5), (1, .5), (-1, .5))]; an.append([bm.verts.new((sd * q.x, q.y, q.z)) for q in pt])
    for i, (a, b) in enumerate(zip(an, an[1:])):
        for k in range(4):
            f = bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k])); 
            for l, (u, v) in zip(f.loops, ((i, k), (i, k + 1), (i + 1, k + 1), (i + 1, k))): l[uvl].uv = (u * (l1 - l0) * L_ / n + j, v * larg + j)
    bm.faces.new(an[0]); bm.faces.new(an[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = de_bm(bm); me.transform(NV); return me
NT = 17
for sd in (-1, 1):
    for k in range(NT):
        t = .05 + .95 * (k + .5) / NT; ini = max(0., .10 * abs(math.sin(k * 1.9 + sd)) + .10 * (k / NT) ** 2 * (1.6 if sd < 0 else .8) - .03); s = ini
        while s < .985:
            l = R(.11, .20); fim = min(1., s + l); perto = max(0, 1 - s / .45); some = .12 + .30 * perto ** 1.5 + (.32 if sd < 0 and .30 < s < .62 and 6 < k < 13 else 0)
            if R(0, 1) > some: G['navio'].add(tabua_casco(sd, t, s, fim - .0012, (casco(.3, min(1, t + .5 / NT)) - casco(.3, max(0, t - .5 / NT))).length * R(.93, .995), .085, R(-.012, .012)), madeira, None, 35)
            s = fim
def viga(pts, w, h, up=V((0, 0, 1)), g='navio', mat=None):
    pts = [V(p) for p in pts]; bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UV'); an = []; N = len(pts); j = R(0, 50); ac = 0
    for k, p in enumerate(pts):
        d = (pts[min(N - 1, k + 1)] - pts[max(0, k - 1)]).normalized(); x = d.cross(up).normalized(); y = x.cross(d); f = 1 if 0 < k < N - 1 else .88; an.append([bm.verts.new(p + x * w / 2 * a * f + y * h / 2 * b * f) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for i, (a, b) in enumerate(zip(an, an[1:])):
        dl = (pts[i + 1] - pts[i]).length
        for k in range(4):
            f = bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]))
            for l, (u, v) in zip(f.loops, ((0, k), (0, k + 1), (1, k + 1), (1, k))): l[uvl].uv = (ac + u * dl + j, v * max(w, h) + j)
        ac += dl
    bm.faces.new(an[0]); bm.faces.new(an[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > .8], offset=min(w, h) * .09, segments=1, affect='EDGES'); return de_bm(bm)
nav = lambda me, mat=madeira: (me.transform(NV), G['navio'].add(me, mat, None, 35))
for i in range(31):                                        # cavernas
    s = .012 + i * .032; 
    for sd in (-1, 1):
        tm = 1. if i > 6 else min(1., .42 + .13 * i + R(-.1, .15)); pts = []
        for q in range(19): p = casco(s, .03 + (tm - .03) * q / 18); pts.append((sd * (p.x - .20), p.y, p.z + .10))
        nav(viga(pts, .24, .20, V((0, 1, 0))))
nav(viga([(0, -1.2 + 38. * i / 20, -.06) for i in range(21)], .50, .50)); nav(viga([(0, L_ * .995, -.2), (0, L_ * 1.02, 4), (0, L_ * 1.035, 9), (0, L_ * 1.04, 12.6)], .5, .5, V((0, 1, 0))))
for zt, ini in ((.44, .10), (.80, .20)):                   # dois conveses, comidos na quebra
    for i in range(3, 30):
        s = .012 + i * .032
        if s < ini: continue
        p = casco(s, zt); nav(viga([(x, p.y, p.z + .10 * (1 - (x / p.x) ** 2)) for x in [-p.x + .2 + (2 * p.x - .4) * q / 8 for q in range(9)]], .20, .24))
    for q in range(30):
        x = -5.2 + q * .36; s = ini + .02 + .10 * abs(math.sin(q * 2.3)); 
        while s < .95:
            f = min(.95, s + R(.10, .18)); pm = casco((s + f) / 2, zt)
            if abs(x) < pm.x - .3 and R(0, 1) > (.34 if s < .5 else .10): nav(viga([(x, (s + (f - s) * w) * L_ + .02, casco(s + (f - s) * w, zt).z + .17 + .10 * (1 - (x / pm.x) ** 2)) for w in (0, .33, .66, .995)], .335, .06))
            s = f
for i in range(4): nav(viga([(casco(.34 + .16 * i, .44).x * -.35, casco(.34 + .16 * i, 0).y, .4), (casco(.34 + .16 * i, .44).x * -.35, casco(.34 + .16 * i, 0).y, casco(.34 + .16 * i, .8).z)], .30, .30, V((0, 1, 0))))
def mastro(a, b, r0, r1):
    a, b = V(a), V(b); me = tubo([a.lerp(b, i / 40) + V((.04 * math.sin(i), .03 * math.cos(i * 1.3), 0)) for i in range(41)], lambda t: r0 + (r1 - r0) * t, 20); L = (b - a).length; d = (b - a) / L; x = d.orthogonal().normalized(); y = d.cross(x)
    uv_metros(me, lambda p, l: ((p - a).dot(d), math.atan2((p - a).dot(y), (p - a).dot(x)) * r0)); G['navio'].add(amassar(me, lambda p, n: .010 * mnoise.noise(p * 3)), madeira, None, 60)
    for t in (.12, .3, .5, .7): o = a.lerp(b, t); r = r0 + (r1 - r0) * t; q = d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); G['navio'].add(torno([(r - .02, -.07), (r + .025, -.07), (r + .025, .07), (r - .02, .07), (r - .02, -.07)], 24), ferro, T(*o) @ q, 40)
mb, mt = NV @ V((-.4, 13.5, 6)), NV @ V((-3.0, 11.0, 25.5)); mastro(mb, mt, .38, .20); vb, vt = NV @ V((-9.2, 10.0, 17.2)), NV @ V((5.6, 13.6, 19.6)); mastro(vb, vt, .17, .13); m2 = (NV @ V((.3, 25.5, 7)), NV @ V((.0, 26.6, 21.0))); mastro(*m2, .34, .22); mastro((-14.5, 23.5, -.3), (-5.2, 17.6, 3.1), .30, .17); OBST += [(-8.2, 19.6, .4), (-6.6, 18.5, .4)]
def cabo(a, b, cai, r=.030):
    a, b = V(a), V(b); G['navio'].add(tubo([a.lerp(b, i / 24) - V((0, 0, cai * 4 * (i / 24) * (1 - i / 24))) for i in range(25)], r, 6), corda, None, 180)
for a, b, c in ((mt, NV @ V((4.6, 3.5, 7.4)), 1.0), (mt, NV @ V((-5.2, 5.5, 7.6)), .7), (mt, m2[1], 1.8), (vb, NV @ V((-5.4, 13, 7.9)), 1.2), (vt, NV @ V((5.0, 18, 8.0)), .6), (m2[1], NV @ V((4.8, 30, 9.0)), .8), (m2[1], NV @ V((-4.8, 31, 9.2)), .8), (mt, vb, .3), (mt, vt, .3)): cabo(a, b, c)

# ---------- panos ao vento: vela rasgada e algas secas (peso do vento em 'vento') ----------
def pano(fn, nu, nv, fura, mat):
    bm = bmesh.new(); la = bm.verts.layers.float.new('vento'); g = []
    for j in range(nv + 1):
        l = []
        for i in range(nu + 1): p, w = fn(i / nu, j / nv); v = bm.verts.new(p); v[la] = w; l.append(v)
        g.append(l)
    for j in range(nv):
        for i in range(nu):
            if not fura(i / nu, j / nv): bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); G['pano'].add(de_bm(bm), mat, None, 180)
def fvela(u, v):
    a = vb.lerp(vt, .06 + .88 * u); p = a - V((0, 0, .15 + 8.6 * v * (1 - .14 * math.sin(u * 3.1)))); p += V((.4, -1.5, 0)) * math.sin(v * 2.6) * math.sin(u * 3.1) + V((.10, .34, 0)) * math.sin(u * 31 + v * 3) * (.25 + v * .5); return p, v ** 1.3
pano(fvela, 210, 150, lambda u, v: mnoise.fractal(V((u * 6, v * 3.2, 3)), 1., 2., 7) > .42 - .50 * v ** 2.2 + .25 * math.exp(-(v / .10) ** 2), vela)
def alga_em(p, L, larg, ang, sem):
    p = V(p); d = V((math.cos(ang), math.sin(ang), 0)); f = R(0, 6)
    pano(lambda u, v: (p + d * (u - .5) * larg * (1 - .75 * v ** 2) * (1 + .4 * math.sin(v * 9 + f)) + V((.05 * math.sin(v * 7 + f), .06 * math.cos(v * 5 + f), 0)) - V((0, 0, L * v)), v ** 1.4 * .55), 2, 16, lambda u, v: False, alga)
for (c, s), fim in zip(COST, [{(2, 1): 27, (5, -1): 21, (7, 1): 31, (8, -1): 36, (0, -1): 18}.get((i, s), 47) for i in range(len(YS)) for s in (-1, 1)]):
    for _ in range(random.randint(3, 8)):
        p = c[random.randint(min(14, fim - 5), fim - 2)] + V((0, R(-.12, .12), -.10)); alga_em(p, min(max(.2, p.z - .5), R(.4, 2.2)), R(.05, .13), R(0, 6), 0)
for _ in range(60): u = R(0, 1); p = vb.lerp(vt, u) if R(0, 1) < .35 else mt.lerp(m2[1], u) - V((0, 0, 7.2 * u * (1 - u))) if R(0, 1) < .4 else NV @ (lambda q: V((-q.x - .1, q.y, q.z)))(casco(R(.02, .8), R(.72, 1))); alga_em(p, R(.6, 2.8), R(.05, .14), R(0, 6), 0)

# ---------- miudezas: corrente gigante, âncoras, tábuas, corais, cristais, conchas ----------
mi = G['miudo']
def elo_g(a, b, giro, L=1.15, W=.34, r=.105):
    pts = [(math.cos(q) * W, 0, L / 2 - W * .7 + math.sin(q) * W) for q in [math.pi * k / 12 for k in range(13)]] + [(math.cos(q) * W, 0, -(L / 2 - W * .7) + math.sin(q) * W) for q in [math.pi + math.pi * k / 12 for k in range(13)]]; me = tubo(pts, r, 14, True); amassar(me, lambda p, n: .014 * mnoise.noise(p * 5)); d = V(b) - V(a); me.transform(T(*((V(a) + V(b)) / 2)) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Rotation(giro, 4, 'Z')); mi.add(me, ferro, None, 180)
P = [V((-17 + 34 * i / 60, 24.2 - 3.4 * math.sin(i / 60 * 3.14) + 1.3 * math.sin(i * .21), 0)) for i in range(61)]; ac = 0; pos = []
for a, b in zip(P, P[1:]): pos.append((ac, a, b)); ac += (b - a).length
def ponto(d):
    for s0, a, b in reversed(pos):
        if d >= s0: q = a.lerp(b, min(1, (d - s0) / (b - a).length)); return V((q.x, q.y, alt(q.x, q.y) + .06 + .10 * math.sin(d * .5)))
for k in range(int(ac / .86)): elo_g(ponto(k * .86), ponto(k * .86 + .9), math.pi / 2 * (k % 2) + .5)
def ancora_g(o, rot, e):
    b = [tubo([(0, 0, -1.6 + 3.2 * i / 12) for i in range(13)], lambda t: .11 + .04 * t, 14), tubo([(0, 1.05 * math.sin(a), 1.65 - .95 * (1 - math.cos(a))) for a in [math.radians(-72 + 144 * i / 30) for i in range(31)]], lambda t: .13 - .06 * abs(2 * t - 1), 14), tubo([(-1.0 + 2 * i / 8, 0, -1.25) for i in range(9)], .085, 12), tubo([(.24 * math.cos(a), 0, -1.82 + .24 * math.sin(a)) for a in [i / 24 * math.tau for i in range(24)]], .055, 10, True)]
    for s in (-1, 1): bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=4, radius1=.36, radius2=.02, depth=.75); bmesh.ops.scale(bm, vec=(1, .24, 1), verts=bm.verts); bmesh.ops.transform(bm, matrix=T(0, s * 1.02, .98) @ Matrix.Rotation(s * -.25, 4, 'X'), verts=bm.verts); b.append(de_bm(bm))
    me = fundir(b, .045, 2); amassar(me, lambda p, n: .018 * mnoise.noise(p * 5)); mi.add(me, ferro, T(*o) @ rot.to_matrix().to_4x4() @ Matrix.Scale(e, 4), 60)
ancora_g((-11.8, 9.6, .75), Euler((.95, .5, .4)), 1.25); OBST.append((-11.8, 9.6, 1.1)); ancora_g((8.8, -29.5, .55), Euler((1.15, -.3, 2.2)), 1.0); OBST.append((8.8, -29.5, .9))
def espalha(n, f):
    for _ in range(n):
        x, y = R(-15, 15), R(-40, 24); 
        if y < -5 and abs(x) > 12: continue
        f(x, y, alt(x, y))
livre = lambda x, y: (abs(x) > 3.2 if y < -4 else math.hypot(x, y - 9) > 9.5)
def tabua_solta(x, y, z):
    if not livre(x, y): return
    L, a = R(.7, 3.2), R(0, 6.28); d = V((math.cos(a), math.sin(a), R(-.10, .16))); p = V((x, y, z + .05)); me = viga([p + d * L * (q / 5 - .5) + V((0, 0, .03 * math.sin(q))) for q in range(6)], R(.14, .30), R(.04, .08), V((R(-.3, .3), R(-.3, .3), 1))); mi.add(me, madeira, None, 35)
espalha(120, tabua_solta)
def cristais(x, y, z, n=None, e=1.):
    bms = []
    for _ in range(n or random.randint(4, 11)):
        h = R(.10, .55) * e; w = h * R(.10, .20); d = V((random.gauss(0, .42), random.gauss(0, .42), 1)).normalized(); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=w, radius2=w * .85, depth=h); t = [f for f in bm.faces if f.normal.z > .9]
        for v in bmesh.ops.poke(bm, faces=t)['verts']: v.co.z += w * R(.9, 1.7); v.co.x += w * R(-.3, .3)
        me = de_bm(bm); me.transform(T(x + random.gauss(0, .16) * e, y + random.gauss(0, .16) * e, z + h * .30) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()); mi.add(me, sal, None, 20)
espalha(150, lambda x, y, z: cristais(x, y, z, None, R(.5, 1.3)) if livre(x, y) else None)
for x, y, r in OBST:
    for _ in range(int(3 + r * 4)): a = R(0, 6.28); q = r + R(.0, .35); cristais(x + math.cos(a) * q, y + math.sin(a) * q, alt(x + math.cos(a) * q, y + math.sin(a) * q), random.randint(2, 6), R(.4, 1.1))
def galho(p, d, L, g, prof, mat):
    pts = [V(p)]; d = V(d).normalized()
    for _ in range(5): d = (d + V((random.gauss(0, .22), random.gauss(0, .22), random.gauss(.08, .16)))).normalized(); pts.append(pts[-1] + d * L / 5)
    mi.add(tubo(pts, lambda t: g * (1 - .5 * t), 8), mat, None, 180)
    if prof:
        for _ in range(random.choice((2, 3))): galho(pts[random.randint(2, 5)], d + V((random.gauss(0, .8), random.gauss(0, .8), random.gauss(.2, .4))), L * R(.55, .8), g * .68, prof - 1, mat)
for _ in range(34):
    x, y = R(-15, 15), R(-40, 24)
    if not livre(x, y) or (y < -5 and abs(x) > 12): continue
    e = R(.6, 1.5); mt_ = random.choice((coralA, coralB, coralB))
    for _ in range(random.randint(2, 4)): galho((x + R(-.1, .1), y + R(-.1, .1), alt(x, y) - .05), (random.gauss(0, .5), random.gauss(0, .5), 1), .42 * e, .045 * e, 2, mt_)
def pedrinha(x, y, z):
    if math.hypot(x, y - 9) < 11 and R(0, 1) < .6: return
    r = .02 + .13 * R(0, 1) ** 3.; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3 if r > .05 else 2, radius=r); s = R(0, 99)
    for v in bm.verts: v.co = V((v.co.x * 1.2, v.co.y, v.co.z * .65)) * (1 + .45 * mnoise.noise(v.co / r * .9 + V((s, 0, 0))) + .10 * mnoise.noise(v.co / r * 2.7 + V((0, s, 0))))
    mi.add(de_bm(bm), random.choice((osso, osso, sal, osso)), T(x, y, z + r * .2) @ Matrix.Rotation(R(0, 6), 4, "Z"), 180)
espalha(1100, pedrinha)

# ---------- ao longe: ilhotas, outro naufrágio e o farol ----------
for k, (x, y, r, h) in enumerate([(-95, 150, 26, 34), (-48, 205, 16, 27), (30, 240, 34, 22), (92, 165, 22, 46), (140, 90, 30, 30), (-150, 60, 34, 40), (-120, -60, 40, 26), (110, -90, 36, 30), (10, -170, 60, 34)]): rochedo((x, y, 0), (r, r * .8, h), 50 + k, 7 if k >= 4 else 6, -2, 'longe')
fx, fy = 92, 165; G['longe'].add(torno([(0, 0), (4.2, 0), (3.6, 9), (3.1, 20), (4.3, 20.4), (4.3, 21.2), (2.4, 21.4), (2.4, 24.6), (3.0, 24.8), (.4, 27.4), (0, 27.6)], 28), osso, T(fx - 2, fy, 38), 40)
for i in range(16):                                        # costelas de um navio distante
    for s in (-1, 1): G['longe'].add(tubo([(-52 + i * 1.5 + s * 5.2 * math.sin(q) ** .7, 108 + i * 2.4 - s * 3.2 * math.sin(q) ** .7, 9.5 * (1 - math.cos(q)) + .3 * i * .2 - 1) for q in [.1 + 1.45 * k / 8 for k in range(9)]], .30, 6), madeira, None, 60)
for x, h in ((-45, 19), (-38, 13), (-31, 22)): G['longe'].add(tubo([(x, 108 + (x + 52) * 1.6, 0), (x + h * .12, 108 + (x + 52) * 1.6, h)], .35, 6), madeira, None, 60)
for n, g in G.items(): g.juntar(); log(n, len(g.ob.data.polygons), 'faces')

# ---------- chão ----------
def malha_chao():
    xs = np.unique(np.concatenate([np.linspace(-19, 19, 253), np.linspace(-32, -19, 30), np.linspace(19, 32, 30)])); ys = np.unique(np.concatenate([np.linspace(-44, 36, 455)])); gx, gy = np.meshgrid(xs, ys); gz = terreno.altura(gx, gy); n, k = len(xs), len(ys); idx = np.arange(n * k).reshape(k, n); f = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new('chao'); me.from_pydata(np.stack([gx, gy, gz], -1).reshape(-1, 3).tolist(), [], f.tolist()); uv = me.uv_layers.new(name='UV'); vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', vi); u = (gx.ravel()[vi] - terreno.X0) / (terreno.X1 - terreno.X0); v = (gy.ravel()[vi] - terreno.Y0) / (terreno.Y1 - terreno.Y0); uv.data.foreach_set('uv', np.stack([u, v], 1).astype(np.float32).ravel()); suave(me, 180); return me
NCH = 4096 if MODO == 'assar' else 2048; cache = os.path.join(AQUI, '..', 'out', f'chao{NCH}.npz')
if os.path.exists(cache) and os.path.getmtime(cache) > os.path.getmtime(terreno.__file__): z = np.load(cache); Hc, Cc, Nc, Oc = (z[k].astype(np.float32) for k in 'hcno')
else: Hc, Cc, Nc, Oc = terreno.texturas(NCH); np.savez(cache, h=Hc.astype(np.float16), c=Cc.astype(np.float16), n=Nc.astype(np.float16), o=Oc.astype(np.float16))
log('chão', Hc.min(), Hc.max(), 'água', float((Hc < 0).mean()))
chao = objeto(malha_chao(), 'chao'); mch = Mat('chao'); uvn = mch.no('ShaderNodeUVMap', uv_map='UV').outputs[0]; b = mch.no('ShaderNodeBsdfPrincipled', {'Base Color': mch.no('ShaderNodeTexImage', {0: uvn}, image=imagem('cc', Cc)).outputs[0], 'Roughness': mch.no('ShaderNodeSeparateColor', {0: mch.no('ShaderNodeTexImage', {0: uvn}, image=imagem('co', Oc)).outputs[0]}).outputs[1], 'Normal': mch.no('ShaderNodeNormalMap', {1: mch.no('ShaderNodeTexImage', {0: uvn}, image=imagem('cn', Nc)).outputs[0]}).outputs[0]})
mch.saida = mch.no('ShaderNodeOutputMaterial'); mch.bsdf = b.outputs[0]; mch.emi = {}; mch.alvo = mch.no('ShaderNodeTexImage'); mch.nt.links.new(mch.bsdf, mch.saida.inputs[0]); chao.data.materials.append(mch.m); MATS.append(mch)
me = caixa((0, 0, -.75), (1600, 1600, 1)); longe_ch = objeto(me); mm = Mat('planicie'); mm.fim((.40, .385, .36), .8); me.materials.append(mm.m)

# ---------- luz: o panorama do céu e o sol baixo ----------
CEU = np.load(os.path.join(AQUI, '..', 'out', 'ceu.npy')).astype(np.float32); HH, WW = CEU.shape[:2]; tot = round(WW / 2); pan = np.zeros((tot, WW, 3), np.float32); pan[:] = (1.05, 1.0, .95); y0 = round(tot * (90 - 6) / 180); pan[y0:y0 + HH] = CEU[:tot - y0]
hor = y0 + round(tot * 6 / 180); pan[:hor] = pan[hor + 6].mean(0) * .5
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; im = imagem('ceu', pan[::2, ::2]); e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = im; fundo = nt.nodes['Background']; nt.links.new(e.outputs[0], fundo.inputs[0])
mp = nt.nodes.new('ShaderNodeMapping'); tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], e.inputs[0]); mp.inputs['Rotation'].default_value = (0, 0, math.radians(90)); mp.inputs['Rotation'].default_value = (0, 0, math.radians(0))
S = json.load(open(os.path.join(OUT, 'ceu.json')))['sol']; SOL_E = 30.; sol = bpy.data.lights.new('sol', 'SUN'); sol.angle = math.radians(.9); sol.color = (1., .66, .38); os_ = bpy.data.objects.new('sol', sol); sc.collection.objects.link(os_); os_.rotation_mode = 'QUATERNION'; os_.rotation_quaternion = (-V(S)).to_track_quat('-Z', 'Y')
def luz(ceu, s): fundo.inputs[1].default_value = ceu; sol.energy = SOL_E * s
if MODO == 'previa':
    luz(1, 1); agua = objeto(caixa((0, 0, -.5), (64, 90, 1.0))); ma = Mat('agua'); ma.fim((.05, .06, .06), .02); agua.data.materials.append(ma.m)
    sc.render.resolution_x, sc.render.resolution_y = 1400, 788; sc.cycles.samples = 40; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = -1.7; cam = bpy.data.cameras.new('c'); cam.lens = 26; oc = bpy.data.objects.new('c', cam); sc.collection.objects.link(oc); sc.camera = oc; cam.clip_end = 3000
    CAMS = {'c1': ((.9, -39, 1.9), (0, -10, 3.0)), 'c2': ((1.5, -3, 1.9), (0, 22, 4.0)), 'c3': ((-7, 20, 2.2), (4, -8, 2.0)), 'c4': ((0, -14, 20), (0, 14, 0))}
    for nome in QUAIS or CAMS:
        p, al = CAMS[nome]; oc.location = p; oc.rotation_mode = 'QUATERNION'; oc.rotation_quaternion = (V(al) - V(p)).to_track_quat('-Z', 'Y'); sc.render.filepath = os.path.join(AQUI, '..', 'out', nome + '.jpg'); sc.render.image_settings.file_format = 'JPEG'; bpy.ops.render.render(write_still=True); log('render', nome)
if MODO == 'assar':
    from bpy import ops
    esc = {}
    def ativo(ob): ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    def atlas(ob, n):
        me = ob.data
        if n == 'chao': return
        if not me.uv_layers: me.uv_layers.new(name='UV')
        at = me.uv_layers.new(name='atlas'); me.uv_layers.active = at; me.uv_layers['UV'].active_render = True; ativo(ob)
        if n in ('rocha', 'longe') and n == 'rocha':
            a = np.empty(len(me.loops) * 2, np.float32); me.uv_layers['UV'].data.foreach_get('uv', a); me.uv_layers['atlas'].data.foreach_set('uv', a); ops.object.mode_set(mode='EDIT'); ops.mesh.select_all(action='SELECT'); ops.uv.select_all(action='SELECT'); ops.uv.pack_islands(rotate=False, scale=True, margin=.0015, shape_method='AABB'); ops.object.mode_set(mode='OBJECT')
        else: uv_auto(ob, .00022, 78) if n in ('miudo', 'longe') else uv_auto(ob, .0008)
        log('atlas', n)
    def bake_luz(ob, n, l, am):
        luz(1, 0); mg = 2 if n == 'miudo' else 6; a = assar(ob, MATS, 'dir', l, am, margem=mg); luz(1, 1); b = assar(ob, MATS, 'ind', l, am, margem=mg, tapar=n == 'miudo'); a = borrar(a + b, 1); e = float(np.percentile(a.max(2), 99.8)); esc[n] = e; gravar(np.power(np.clip(a / e, 0, 1), 1 / 2.2), n + '_luz.jpg', 95)
    for n, l, lo, ll, am in (('rocha', 4096, 2048, 2048, 110), ('osso', 4096, 2048, 2048, 130), ('navio', 4096, 2048, 2048, 130), ('miudo', 4096, 4096, 4096, 80), ('pano', 2048, 1024, 1024, 110), ('longe', 4096, 0, 1024, 90), ('chao', 0, 0, 2048, 170)):
        if QUAIS and n not in QUAIS: continue
        ob = chao if n == 'chao' else G[n].ob; atlas(ob, n)
        if n == 'chao': gravar(srgb(Cc), 'chao_cor.jpg', 93); gravar(Nc, 'chao_nor.jpg', 94); gravar(np.stack([Oc[..., 0], Oc[..., 1], np.clip(Hc * 2.5 + .5, 0, 1)], -1), 'chao_orm.jpg', 95)
        elif n == 'longe': c = assar(ob, MATS, 'cor', l, 8, margem=3, tapar=True); luz(1, 1); q = assar(ob, MATS, 'luz', l, 36, margem=3, tapar=True); c = c * q; e = float(np.percentile(c, 99.8)); esc[n] = e; gravar(np.power(np.clip(c / e, 0, 1), 1 / 2.2), 'longe_luz.jpg', 93)
        else: tp = dict(tapar=True, margem=3) if n == 'miudo' else {}; gravar(srgb(assar(ob, MATS, 'cor', l, 14, **tp)), n + '_cor.jpg', 91); gravar(assar(ob, MATS, 'normal', l, 5, **tp), n + '_nor.jpg', 92); gravar(assar(ob, MATS, 'orm', lo, 24 if n == 'miudo' else 40, **tp), n + '_orm.jpg', 91)
        if n != 'longe': bake_luz(ob, n, ll, am)
        ex = None
        if n == 'pano': ex = np.empty(len(ob.data.vertices), np.float32); ob.data.attributes['vento'].data.foreach_get('value', ex)
        exportar(ob.data, n, ex)
    gx, gy = np.meshgrid(np.linspace(-32, 32, 257), np.linspace(-44, 36, 321)); terreno.altura(gx, gy, False).astype(np.float32).tofile(os.path.join(OUT, 'altura.bin'))
    f = os.path.join(OUT, 'cena.json'); velho = json.load(open(f))['escalas'] if os.path.exists(f) else {}; velho.update(esc)
    json.dump({'escalas': velho, 'sol': S, 'solE': SOL_E, 'solCor': [1., .66, .38], 'obst': OBST, 'ret': [-32, 32, -44, 36], 'grade': [257, 321]}, open(f, 'w'))
log('fim')
