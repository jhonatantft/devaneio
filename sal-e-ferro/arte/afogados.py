# Sal e Ferro — os afogados: corpos de sal e coral feitos de peças rígidas, que se soltam e se quebram. blender -b -P arte/afogados.py -- previa|assar
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comum import *
MODO = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'previa'
sc = limpar(); random.seed(23); R = random.uniform; V = Vector; T = lambda *p: Matrix.Translation(p)

def esqueleto(larg=1., curva=.0):
    J = {'pelve': V((0, 0, .98)), 'peito': V((0, .02, 1.20)), 'pescoco': V((0, .05 + curva, 1.50)), 'cabeca': V((0, .10 + curva, 1.58)), 'topo': V((0, .13 + curva, 1.84))}
    for s, n in ((-1, 'E'), (1, 'D')):
        J['ombro' + n] = V((s * .235 * larg, .02 + curva * .6, 1.43)); J['cotovelo' + n] = J['ombro' + n] + V((s * .17, -.02, -.27)); J['punho' + n] = J['cotovelo' + n] + V((s * .13, .06, -.27)); J['ponta' + n] = J['punho' + n] + V((s * .05, .03, -.15))
        J['quadril' + n] = V((s * .115 * larg, 0, .93)); J['joelho' + n] = V((s * .14 * larg, .04, .50)); J['tornozelo' + n] = V((s * .15 * larg, -.03, .09)); J['pe' + n] = V((s * .16 * larg, .17, .03))
    return J
OSSOS = [('pelve', 'pelve', 'peito'), ('peito', 'peito', 'pescoco'), ('cabeca', 'cabeca', 'topo')]
for n in 'ED': OSSOS += [('braco' + n, 'ombro' + n, 'cotovelo' + n), ('ante' + n, 'cotovelo' + n, 'punho' + n), ('mao' + n, 'punho' + n, 'ponta' + n), ('coxa' + n, 'quadril' + n, 'joelho' + n), ('canela' + n, 'joelho' + n, 'tornozelo' + n), ('pe' + n, 'tornozelo' + n, 'pe' + n)]
IDX = {o[0]: k for k, o in enumerate(OSSOS)}

# ---------- materiais: o canal azul do ORM guarda o brilho das brasas-d'água nas frestas, não metal ----------
def nz(m): return m.no('ShaderNodeSeparateXYZ', {0: m.no('ShaderNodeNewGeometry').outputs['Normal']}).outputs[2]
def mat_sal():
    m = Mat('sal'); g = m.ruido(5, 9, .62); f = m.ruido(45, 9, .70); cr = m.no('ShaderNodeTexVoronoi', {'Vector': m.pos, 'Scale': 62.}, feature='F1', distance='CHEBYCHEV').outputs[0]
    cor = m.mix(m.faixa(g, .36, .64), (.60, .58, .54), (.36, .37, .36)); cor = m.mix(m.mul(m.faixa(m.ruido(11, 9, .7), .50, .66), .8), cor, (.20, .155, .105)); cor = m.mix(m.mul(m.faixa(f, .52, .7), .4), cor, (.70, .69, .66))
    a = m.som(m.mul(f, .8), m.mul(cr, .55)); return m.fim(m.sujo(cor, .09, (.030, .040, .040), .9), m.mixf(f, .52, .86), 0., a, .0060)
def mat_coral():
    m = Mat('coral'); d = m.no('ShaderNodeTexVoronoi', {'Vector': m.pos, 'Scale': 75.}).outputs[0]; g = m.ruido(6, 8, .6); p = m.faixa(d, .12, .42)
    cor = m.mix(m.faixa(g, .38, .62), (.27, .085, .060), (.10, .115, .105)); cor = m.mix(m.mul(m.inv(p), .8), cor, (.018, .022, .022)); cor = m.mix(m.mul(m.faixa(m.ruido(16, 9, .7), .55, .68), .7), cor, (.58, .56, .50))
    return m.fim(m.sujo(cor, .06, (.012, .016, .018), .9), .72, 0., m.som(m.mul(p, .9), m.mul(m.ruido(120, 5), .3)), .0060)
def mat_miolo():
    m = Mat('miolo'); f = m.ruido(28, 9, .7)
    def fresta(esc, larg, tr):
        w = m.no('ShaderNodeVectorMath', {0: m.pos, 1: m.no('ShaderNodeVectorMath', {0: m.no('ShaderNodeTexNoise', {'Vector': m.pos, 'Scale': 14., 'Detail': 4.}).outputs[1], 1: (tr, tr, tr)}, operation='MULTIPLY').outputs[0]}, operation='ADD').outputs[0]
        return m.inv(m.faixa(m.no('ShaderNodeTexVoronoi', {'Vector': w, 'Scale': esc}, feature='DISTANCE_TO_EDGE').outputs[0], 0., larg))
    onde = m.faixa(m.ruido(4.2, 3, .5), .47, .63); br = m.op('MAXIMUM', m.mul(fresta(6.5, .055, .07), onde), m.mul(m.mul(fresta(17., .06, .04), .55), m.faixa(m.ruido(5.5, 3, .5, None, .4), .55, .68)))
    cor = m.mix(f, (.034, .042, .044), (.105, .108, .098)); cor = m.mix(m.mul(m.faixa(m.ruido(9, 9, .7), .47, .63), .85), cor, (.44, .43, .39))
    return m.fim(m.sujo(cor, .07, (.006, .010, .012), .9), m.mixf(f, .28, .62), br, m.som(m.mul(f, .7), m.mul(br, -.9)), .0075)
def mat_craca():
    m = Mat('craca'); g = m.no('ShaderNodeTexWave', {'Vector': m.pos, 'Scale': 45., 'Distortion': 4.}).outputs[1]; return m.fim(m.sujo(m.mix(g, (.58, .55, .48), (.30, .27, .22)), .02, (.02, .02, .018), .9), .8, 0., g, .002)
def mat_tabua():
    m = Mat('tabua'); g = m.ruido(1, 9, .62, m.vec((70, 70, 5)), 1.4); f = m.ruido(20, 8, .7); cor = m.mix(g, (.050, .034, .022), (.17, .125, .085)); cor = m.mix(m.mul(m.faixa(f, .52, .68), .7), cor, (.46, .44, .40)); return m.fim(m.sujo(cor, .05, (.008, .008, .007), .9), .85, 0., g, .006)
def mat_ferro():
    m = Mat('ferrugem'); f = m.ruido(26, 10, .72); return m.fim(m.sujo(m.mix(f, (.045, .026, .018), (.21, .078, .026)), .03, (.01, .007, .005), .9), .8, 0., f, .0035)
sal, coral, miolo, craca, tabua, ferr = mat_sal(), mat_coral(), mat_miolo(), mat_craca(), mat_tabua(), mat_ferro(); MATS = [sal, coral, miolo, craca, tabua, ferr]

def esfera(c, r, e=(1, 1, 1), n=20):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=n * 2 // 3, radius=r); bmesh.ops.transform(bm, matrix=T(*c) @ Matrix.Diagonal((*e, 1)), verts=bm.verts); return de_bm(bm)
def amassar(me, f):
    me.update(); no = [v.normal.copy() for v in me.vertices]
    for v, n in zip(me.vertices, no): v.co += n * f(v.co, n)
    me.update(); return me
def pedra(p, s=0., g=.028, m=.013):
    """Relevo de rocha: planos quebrados + grão."""
    q = p + V((s, s * 1.7, -s)); c, _ = mnoise.voronoi(q * 7.5); return -g * min(1, (c[1] - c[0]) < .10) * (1 - (c[1] - c[0]) / .10) + m * mnoise.noise(q * 9) + .006 * mnoise.noise(q * 24) + g * .5 * mnoise.cell(q * 6)
def fatias(me, n=7, f=.86, s=0):
    """Corta a peça com planos, para dar cara de cristal quebrado."""
    bm = bmesh.new(); bm.from_mesh(me); c = sum((v.co for v in bm.verts), V()) / len(bm.verts); rd = random.Random(s)
    for _ in range(n):
        d = V((rd.gauss(0, 1), rd.gauss(0, 1), rd.gauss(0, 1))).normalized(); alc = max((v.co - c).dot(d) for v in bm.verts); r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=c + d * alc * rd.uniform(f - .10, f + .06), plane_no=d, clear_outer=True)
        bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary])
    bmesh.ops.triangulate(bm, faces=bm.faces); return de_bm(bm)

class Criatura:
    """Cada peça é um corpo rígido: índice da peça vai em 'extra'; osso, centro e tamanho vão para o json."""
    def __init__(s, nome, J): s.g, s.J, s.pecas, s.nome = Grupo(nome), J, [], nome
    def peca(s, osso, partes, casca=False):
        k = len(s.pecas); pts = []
        for me, mat, liso in partes:
            ob = s.g.add(me, mat, None, liso); a = me.attributes.new('peca', 'INT', 'POINT'); a.data.foreach_set('value', [k] * len(me.vertices)); pts += [v.co.copy() for v in me.vertices]
        lo = V([min(p[i] for p in pts) for i in range(3)]); hi = V([max(p[i] for p in pts) for i in range(3)]); c = (lo + hi) / 2
        s.pecas.append({'osso': IDX[osso], 'c': [c.x, c.z, -c.y], 'h': [(hi.x - lo.x) / 2, (hi.z - lo.z) / 2, (hi.y - lo.y) / 2], 'casca': casca})
    def membro(s, osso, a, b, ra, rb, sem, voxel=.013, extra=()):
        a, b = V(a), V(b); me = fundir(capsulas([a, a.lerp(b, .35), a.lerp(b, .7), b], lambda t: (ra + (rb - ra) * t) * (1 + .22 * math.sin(t * math.pi))) + list(extra), voxel, 3)
        amassar(me, lambda p, n: pedra(p, sem)); s.peca(osso, [(me, miolo, 38)])
    def crosta(s, osso, c, r, e, sem, mat=None, cracas=5, espinhos=0, voxel=.013, dirv=None, corte=6):
        c = V(c); me = fundir([fatias(esfera(c, r, e, 24), corte, .84, sem * 13 + 1)], voxel, 1); amassar(me, lambda p, n: pedra(p, sem * 3.1, .020, .010)); partes = [(me, mat or sal, 34)]
        vs = [v for v in me.vertices if dirv is None or v.normal.dot(V(dirv)) > .25] or list(me.vertices); rd = random.Random(sem * 7)
        for _ in range(cracas):
            v = rd.choice(vs); q = v.normal.to_track_quat('Z', 'Y').to_matrix().to_4x4(); t = rd.uniform(.010, .026) * (r / .14) ** .5; partes.append((torno([(t, -.3 * t), (t * .92, .35 * t), (t * .55, t), (t * .42, t * .98), (t * .30, .3 * t), (0, .25 * t)], 9), craca, 50)); partes[-1][0].transform(T(*(v.co - v.normal * t * .1)) @ q)
        for _ in range(espinhos):                          # cristais de sal pontudos
            v = rd.choice(vs); d = (v.normal + V((rd.gauss(0, .35), rd.gauss(0, .35), rd.gauss(0, .35) + .2))).normalized(); L = rd.uniform(.07, .19) * (r / .14); w = L * rd.uniform(.14, .24); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=w, radius2=w * .72, depth=L); topo = [f for f in bm.faces if f.normal.z > .9]; r_ = bmesh.ops.poke(bm, faces=topo)
            for x in r_['verts']: x.co.z += w * 1.3
            me2 = de_bm(bm); me2.transform(T(*(v.co + d * L * .30)) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()); partes.append((me2, sal, 20))
        s.peca(osso, partes, True)
    def galho(s, p, d, L, g, prof, rd):
        """Coral ramificado."""
        p, d = V(p), V(d).normalized(); pts = [p]; dd = d.copy()
        for _ in range(5): dd = (dd + V((rd.gauss(0, .22), rd.gauss(0, .22), rd.gauss(0, .18) + .10))).normalized(); pts.append(pts[-1] + dd * L / 5)
        ms = [(tubo(pts, lambda t: g * (1 - .5 * t), 8), coral, 180)]
        if prof: 
            for _ in range(rd.choice((2, 2, 3))): ms += s.galho(pts[rd.randint(2, 5)], dd + V((rd.gauss(0, .9), rd.gauss(0, .9), rd.gauss(0, .5) + .2)), L * rd.uniform(.5, .8), g * .66, prof - 1, rd)
        return ms

def cranio(J, sem, esc=1.):
    c = J['cabeca'].lerp(J['topo'], .45); e = esc
    b = [esfera(c + V((0, -.01, .02)) * e, .098 * e, (.92, 1.08, 1.02)), esfera(c + V((0, .062, -.055)) * e, .058 * e, (1, .95, .9)), esfera(c + V((0, .055, -.125)) * e, .045 * e, (1.05, 1.1, .7)), esfera(c + V((-.052, .062, -.028)) * e, .032 * e), esfera(c + V((.052, .062, -.028)) * e, .032 * e)]; me = fundir(b, .0065 * e, 3)
    ol = [c + V((q * .040, .104, .012)) * e for q in (-1, 1)]; na = c + V((0, .125, -.035)) * e; bo = c + V((0, .118, -.092)) * e
    amassar(me, lambda p, n: -.050 * e * sum(math.exp(-((p - o).length / (.027 * e)) ** 2) for o in ol) - .025 * e * math.exp(-((p - na).length / (.014 * e)) ** 2) - .045 * e * math.exp(-(((p.x - bo.x) / (.040 * e)) ** 2 + ((p.y - bo.y) / (.05 * e)) ** 2 + ((p.z - bo.z) / (.012 * e)) ** 2)) + .35 * pedra(p, sem, .018 * e, .010 * e)); return me, ol

def pequeno(nome='afogado'):
    J = esqueleto(1., .06); c = Criatura(nome, J); rd = random.Random(5)
    # miolo: o corpo rachado que brilha
    c.peca('pelve', [(amassar(fundir([esfera((0, 0, .97), .155, (1.12, .88, .8)), esfera((0, .01, 1.09), .135, (1, .82, 1.1))], .013, 3), lambda p, n: pedra(p, 1)), miolo, 38)])
    cx = [esfera((0, .03, 1.30), .195, (1.05, .84, 1.0)), esfera((0, .03, 1.42), .185, (1.32, .86, .72))] + capsulas([J['ombroE'], J['pescoco'] + V((0, 0, -.05)), J['ombroD']], .080) + capsulas([J['pescoco'] + V((0, 0, -.04)), J['cabeca'] + V((0, .02, .05))], .052); me = fundir(cx, .013, 3)
    def costelas(p, n): f = max(0, p.y - .03) * 9 * math.exp(-((p.z - 1.27) / .13) ** 2); return pedra(p, 2) - .024 * min(1, f) * max(0, math.sin(p.z * 118 + abs(p.x) * 13))
    c.peca('peito', [(amassar(me, costelas), miolo, 38)])
    cr, ol = cranio(J, 3); c.peca('cabeca', [(cr, miolo, 45)] + [(esfera(o + V((0, -.034, 0)), .014), miolo, 180) for o in ol])
    for s, n in ((-1, 'E'), (1, 'D')):
        g = 1.25 if n == 'D' else .92                      # braço direito inchado de sal, como uma clava
        c.membro('braco' + n, J['ombro' + n], J['cotovelo' + n], .088 * g, .070 * g, 4 + s); c.membro('ante' + n, J['cotovelo' + n], J['punho' + n], .074 * g, .062 * g, 6 + s)
        a, b = J['punho' + n], J['ponta' + n]; d = (b - a).normalized(); l = V((0, 1, 0)); l = (l - d * l.dot(d)).normalized(); mao = capsulas([a, a.lerp(b, .6)], .046 * g)
        for k in range(4): q = a.lerp(b, .55) + l * (.040 - .027 * k); mao += capsulas([q, q + d * .055 + l * (.012 - .008 * k), q + d * (.120 + R(-.02, .02)) - V((s * .035, 0, 0))], lambda t: .0165 - .010 * t)
        c.peca('mao' + n, [(amassar(fundir(mao, .0075, 1), lambda p, n_: .4 * pedra(p, 8)), miolo, 38)])
        c.membro('coxa' + n, J['quadril' + n], J['joelho' + n], .108, .078, 9 + s); c.membro('canela' + n, J['joelho' + n], J['tornozelo' + n], .080, .056, 12 + s)
        c.peca('pe' + n, [(amassar(fundir(capsulas([J['tornozelo' + n], J['tornozelo' + n].lerp(J['pe' + n], .5), J['pe' + n] + V((0, 0, .012))], lambda t: .055 - .008 * t), .010, 2), lambda p, n_: .5 * pedra(p, 14)), miolo, 38)])
    # crosta: placas de sal e coral que se soltam nas pancadas
    c.crosta('peito', (.02, -.075, 1.37), .205, (1.05, .62, .95), 21, None, 12, 7, dirv=(0, -1, .5)); c.crosta('peito', (-.115, .115, 1.36), .115, (1, .55, 1.1), 22, None, 6, 2, dirv=(0, 1, 0)); c.crosta('pelve', (.06, .02, 1.0), .150, (1.05, .92, .62), 23, coral, 8, 0, dirv=(1, 0, 0))
    c.crosta('bracoD', J['ombroD'] + V((.035, 0, .035)), .148, (1.05, 1, .85), 24, None, 9, 6, dirv=(.5, 0, 1)); c.crosta('anteD', J['cotoveloD'].lerp(J['punhoD'], .62), .118, (.95, 1.0, 1.35), 25, None, 9, 6, dirv=(1, 0, -.2)); c.crosta('bracoE', J['ombroE'] + V((-.02, 0, .02)), .108, (1, 1, .9), 26, coral, 6, 0, dirv=(-1, 0, 1)); c.crosta('anteE', J['cotoveloE'].lerp(J['punhoE'], .3), .080, (1, 1, 1.4), 27, None, 5, 1, dirv=(-1, 0, 0))
    c.crosta('coxaE', J['quadrilE'].lerp(J['joelhoE'], .42) + V((-.02, .02, 0)), .108, (1, 1, 1.55), 28, None, 7, 0, dirv=(-1, .5, 0)); c.crosta('canelaD', J['joelhoD'].lerp(J['tornozeloD'], .25) + V((0, .02, 0)), .094, (1, 1, 1.6), 29, None, 6, 1, dirv=(.5, 1, 0))
    c.crosta('coxaD', J['quadrilD'].lerp(J['joelhoD'], .35) + V((.03, -.02, 0)), .125, (1, 1, 1.35), 81, None, 7, 2, dirv=(1, 0, 0)); c.crosta('canelaE', J['joelhoE'].lerp(J['tornozeloE'], .45), .088, (1, 1, 1.7), 82, coral, 5, 0, dirv=(-1, .3, 0)); c.crosta('peito', (.09, .12, 1.24), .105, (1.1, .5, .8), 83, coral, 5, 0, dirv=(0, 1, 0))
    tp = J['topo']; cab = [m for k in range(5) for m in c.galho(tp + V((rd.uniform(-.05, .05), -.05 + rd.uniform(-.05, .03), -.035)), (rd.gauss(0, .7), -.35 + rd.gauss(0, .4), 1), .15, .017, 2, rd)]; c.peca('cabeca', [(amassar(fundir([fatias(esfera(tp + V((.02, -.05, -.065)), .092, (1.05, 1.05, .75)), 5, .86, 3)], .010, 1), lambda p, n: .7 * pedra(p, 31)), coral, 36)] + cab, True)
    return c

def chefe(nome='contramestre'):
    """O Contramestre: costado de navio como couraça, cepo de mastro no braço direito. Modelado em 1,8 m e escalado no jogo."""
    J = esqueleto(1.38, .10); c = Criatura(nome, J); rd = random.Random(9)
    c.peca('pelve', [(amassar(fundir([esfera((0, 0, .97), .185, (1.1, .85, .75)), esfera((0, .01, 1.09), .165, (1.1, .85, .95))], .013, 3), lambda p, n: pedra(p, 41)), miolo, 38)])
    cx = [esfera((0, .05, 1.30), .25, (1.10, .85, .85)), esfera((0, .04, 1.40), .22, (1.45, .9, .72))] + capsulas([J['ombroE'], J['pescoco'] + V((0, 0, -.05)), J['ombroD']], .125) + capsulas([J['pescoco'] + V((0, 0, -.04)), J['cabeca'] + V((0, .02, .05))], .075); me = fundir(cx, .013, 3); c.peca('peito', [(amassar(me, lambda p, n: pedra(p, 42, .036, .016)), miolo, 38)])
    cr, ol = cranio(J, 43, 1.0); c.peca('cabeca', [(cr, miolo, 45)] + [(esfera(o + V((0, -.034, 0)), .015), miolo, 180) for o in ol])
    for s, n in ((-1, 'E'), (1, 'D')):
        g = 1.55 if n == 'D' else 1.35; c.membro('braco' + n, J['ombro' + n], J['cotovelo' + n], .085 * g, .066 * g, 44 + s); c.membro('ante' + n, J['cotovelo' + n], J['punho' + n], .070 * g, .062 * g, 46 + s)
        a, b = J['punho' + n], J['ponta' + n]; d = (b - a).normalized(); l = V((0, 1, 0)); l = (l - d * l.dot(d)).normalized(); mao = capsulas([a, a.lerp(b, .6)], .062 * g)
        for k in range(4): q = a.lerp(b, .6) + l * (.060 - .040 * k) * 1.2; mao += capsulas([q, q + d * .07, q + d * .115 - V((s * .05, 0, 0))], lambda t: .027 - .012 * t)
        c.peca('mao' + n, [(amassar(fundir(mao, .009, 1), lambda p, n_: .5 * pedra(p, 48)), miolo, 38)])
        c.membro('coxa' + n, J['quadril' + n], J['joelho' + n], .125, .092, 49 + s); c.membro('canela' + n, J['joelho' + n], J['tornozelo' + n], .092, .072, 52 + s)
        c.peca('pe' + n, [(amassar(fundir(capsulas([J['tornozelo' + n], J['tornozelo' + n].lerp(J['pe' + n], .5), J['pe' + n] + V((0, 0, .02))], .072), .011, 2), lambda p, n_: .5 * pedra(p, 54)), miolo, 38)])
    def tabuas(c0, u, v, n, L, larg, esp, curva):
        """Pedaço de costado: tábuas curvas presas por cavernas de ferro."""
        c0, u, v = V(c0), V(u).normalized(), V(v).normalized(); w = u.cross(v); ps = []
        for k in range(n):
            y = (k - (n - 1) / 2) * larg * 1.03; l0, l1 = -L * rd.uniform(.34, .56), L * rd.uniform(.34, .56); bm = bmesh.new(); an = []
            for i in range(9):
                t = l0 + (l1 - l0) * i / 8; h = -curva * (t * t + y * y * .7); o = c0 + u * t + v * y + w * h; ww = larg / 2 * (1 if 0 < i < 8 else .86); jt = rd.uniform(-.012, .012) * (i in (0, 8)); an.append([bm.verts.new(o + v * ww * a_ + w * esp * b_ + u * jt) for a_, b_ in ((-1, -.5), (1, -.5), (1, .5), (-1, .5))])
            for a_, b_ in zip(an, an[1:]):
                for i in range(4): bm.faces.new((a_[i], a_[(i + 1) % 4], b_[(i + 1) % 4], b_[i]))
            bm.faces.new(an[0]); bm.faces.new(an[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.004, segments=1, affect='EDGES'); me = de_bm(bm); amassar(me, lambda p, n_: .004 * mnoise.noise(p * 20)); ps.append((me, tabua, 30))
        for q in (-.24, .24):
            pts = [c0 + u * L * q + v * y + w * (esp * .75 - curva * ((L * q) ** 2 + y * y * .7)) for y in [(-.56 + 1.12 * i / 12) * n * larg for i in range(13)]]; ps.append((tubo(pts, .014, 6), ferr, 40)); ps += [(esfera(p + w * .010, .014), ferr, 180) for p in pts[1::3]]
        return ps
    oD, oE = J['ombroD'], J['ombroE']
    c.peca('bracoD', tabuas(oD + V((.075, 0, .125)), (0, 1, 0), (-.80, 0, .60), 5, .46, .090, .026, 1.25), True); c.peca('bracoE', tabuas(oE + V((-.075, 0, .115)), (0, -1, 0), (.80, 0, .60), 4, .40, .088, .026, 1.3), True); c.peca('peito', tabuas((.03, .275, 1.29), (.10, .10, 1), (1, 0, 0), 7, .50, .080, .024, 1.7), True)
    c.crosta('peito', (0, -.12, 1.42), .285, (1.20, .66, .85), 61, None, 18, 12, dirv=(0, -1, .6)); c.crosta('pelve', (-.05, .02, 1.0), .205, (1.10, .95, .55), 62, coral, 10, 0)
    # cepo de mastro com argolas de ferro, fundido na mão direita
    a, b = J['punhoD'], J['ponta' + 'D']; d = (b - a).normalized(); eixo = V((0, 1, -.12)).normalized(); o = a.lerp(b, .7); mast = barra = []
    pts = [o + eixo * (-.42 + 1.52 * i / 24) for i in range(25)]; me = tubo(pts, lambda t: .062 + .040 * t, 20); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .03], cuts=1, use_grid_fill=True); me = de_bm(bm); amassar(me, lambda p, n_: .010 * mnoise.noise(V((p.x * 26, p.y * 4, p.z * 26))) + .006 * mnoise.noise(p * 14)); ps = [(me, tabua, 40)]
    q = eixo.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    for t, r in ((.50, .098), (.80, .106), (1.04, .112)): ps.append((torno([(r - .010, -.035), (r + .006, -.035), (r + .006, .035), (r - .010, .035), (r - .010, -.035)], 24), ferr, 40)); ps[-1][0].transform(T(*(o + eixo * t)) @ q)
    for k in range(9): an = rd.uniform(0, 6.28); t = rd.uniform(.72, 1.06); u = eixo.orthogonal().normalized(); v = eixo.cross(u); dd = u * math.cos(an) + v * math.sin(an); ps.append((tubo([o + eixo * t + dd * .08, o + eixo * t + dd * .17 + V((0, 0, rd.uniform(-.02, .02)))], lambda t_: .011 * (1 - .7 * t_), 6), ferr, 40))
    c.peca('maoD', ps); c.crosta('anteE', J['cotoveloE'].lerp(J['punhoE'], .5), .150, (1, 1, 1.25), 64, None, 9, 5, dirv=(-1, 0, 0)); c.crosta('coxaD', J['quadrilD'].lerp(J['joelhoD'], .45), .160, (1, 1, 1.4), 65, None, 8, 2, dirv=(1, .5, 0)); c.crosta('canelaE', J['joelhoE'].lerp(J['tornozeloE'], .3), .130, (1, 1, 1.5), 66, coral, 8, 0, dirv=(-1, .5, 0)); c.crosta('coxaE', J['quadrilE'].lerp(J['joelhoE'], .5), .150, (1, 1, 1.3), 67, None, 6, 0, dirv=(-1, .5, 0))
    c.crosta('anteD', J['cotoveloD'].lerp(J['punhoD'], .45), .165, (1, 1, 1.2), 84, None, 9, 3, dirv=(1, 0, 0)); c.crosta('bracoE', J['ombroE'].lerp(J['cotoveloE'], .55), .150, (1, 1, 1.1), 85, coral, 6, 0, dirv=(-1, 0, 0)); c.crosta('canelaD', J['joelhoD'].lerp(J['tornozeloD'], .4), .135, (1, 1, 1.5), 86, None, 6, 1, dirv=(1, .5, 0)); c.crosta('peito', (-.17, .13, 1.45), .15, (1.1, .7, .8), 87, None, 8, 4, dirv=(-.3, 1, .4))
    tp = J['topo']; cab = [m for k in range(9) for m in c.galho(tp + V((rd.uniform(-.075, .075), -.05 + rd.uniform(-.06, .03), -.045)), (rd.gauss(0, .9), -.3 + rd.gauss(0, .5), 1), .20, .021, 2, rd)]; c.peca('cabeca', [(amassar(fundir([fatias(esfera(tp + V((0, -.05, -.06)), .108, (1.1, 1.05, .75)), 5, .86, 8)], .010, 1), lambda p, n: .7 * pedra(p, 71)), coral, 36)] + cab, True)
    return c

CR = [pequeno(), chefe()]
for c in CR: c.g.juntar(); log(c.nome, len(c.pecas), 'peças', len(c.g.ob.data.polygons), 'faces')
if MODO == 'previa':
    for m in (miolo,):                                    # na prévia, acende as frestas
        b = [n for n in m.nt.nodes if n.type == 'BSDF_PRINCIPLED'][0]; l = b.inputs['Metallic'].links[0].from_socket; m.nt.links.remove(b.inputs['Metallic'].links[0]); b.inputs['Metallic'].default_value = 0; m.nt.links.new(m.mul(l, 7.), b.inputs['Emission Strength']); b.inputs['Emission Color'].default_value = (.08, .85, .62, 1)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.16, .22, .32, 1)
    s = bpy.data.lights.new('s', 'SUN'); s.energy = 4; s.color = (1, .72, .46); s.angle = .01; o = bpy.data.objects.new('s', s); sc.collection.objects.link(o); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = V((.75, -.45, -.45)).to_track_quat('-Z', 'Y')
    objeto(caixa((0, 0, -.05), (30, 30, .1))); A, B = CR[0].g.ob, CR[1].g.ob; B.scale = (1.75,) * 3; B.location = (2.1, .6, 0); B.rotation_euler = (0, 0, math.radians(160)); A.rotation_euler = (0, 0, math.radians(195)); A2 = A.copy(); sc.collection.objects.link(A2); A2.location = (-1.25, 0, 0); A2.rotation_euler = (0, 0, math.radians(35))
    sc.render.resolution_x, sc.render.resolution_y = 1500, 900; sc.cycles.samples = 28; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'; cam = bpy.data.cameras.new('c'); cam.lens = 36; oc = bpy.data.objects.new('c', cam); sc.collection.objects.link(oc); sc.camera = oc
    p, al = (.5, -6.2, 1.6), (.65, 0, 1.45); oc.location = p; oc.rotation_mode = 'QUATERNION'; oc.rotation_quaternion = (V(al) - V(p)).to_track_quat('-Z', 'Y'); sc.render.filepath = os.path.join(AQUI, '..', 'out', 'a1.png'); bpy.ops.render.render(write_still=True); log('render')
else:
    for c, l in zip(CR, (2048, 3072)):
        for q in CR: q.g.ob.location.x = 0 if q is c else 30
        bpy.context.view_layer.update(); ob = c.g.ob; uv_auto(ob, .003); gravar(srgb(assar(ob, MATS, 'cor', l, 24)), c.nome + '_cor.jpg', 92); gravar(assar(ob, MATS, 'normal', l, 8), c.nome + '_nor.jpg', 93); gravar(assar(ob, MATS, 'orm', l, 32), c.nome + '_orm.jpg', 93)
        ex = np.empty(len(ob.data.vertices), np.int32); ob.data.attributes['peca'].data.foreach_get('value', ex); exportar(ob.data, c.nome, ex.astype(np.float32)); json.dump({'juntas': {k: [v.x, v.z, -v.y] for k, v in c.J.items()}, 'ossos': OSSOS, 'pecas': c.pecas}, open(os.path.join(OUT, c.nome + '_pecas.json'), 'w'))
log('fim')
