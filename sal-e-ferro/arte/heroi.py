# Sal e Ferro — o velho marinheiro (corpo com ossos), a âncora e o elo da corrente. blender -b -P arte/heroi.py -- previa|assar
# Referencial: x = direita do personagem, y = frente, z = cima. Pose de repouso: braços a ~40 graus do corpo.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comum import *
MODO = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'previa'
sc = limpar(); random.seed(11); R = random.uniform; V = Vector
T = lambda *p: Matrix.Translation(p)

# ---------- esqueleto ----------
J = {'pelve': V((0, 0, 1.00)), 'peito': V((0, .00, 1.22)), 'pescoco': V((0, .015, 1.56)), 'cabeca': V((0, .035, 1.66)), 'topo': V((0, .04, 1.92))}
for s, n in ((-1, 'E'), (1, 'D')):
    J['ombro' + n] = V((s * .236, .0, 1.490)); J['cotovelo' + n] = J['ombro' + n] + V((s * .195, -.02, -.235)); J['punho' + n] = J['cotovelo' + n] + V((s * .165, .05, -.215)); J['ponta' + n] = J['punho' + n] + V((s * .062, .022, -.082))
    J['quadril' + n] = V((s * .105, .0, .95)); J['joelho' + n] = V((s * .125, .025, .51)); J['tornozelo' + n] = V((s * .135, -.02, .09)); J['pe' + n] = V((s * .145, .20, .03))
OSSOS = [('pelve', 'pelve', 'peito'), ('peito', 'peito', 'pescoco'), ('cabeca', 'cabeca', 'topo')]
for n in 'ED': OSSOS += [('braco' + n, 'ombro' + n, 'cotovelo' + n), ('ante' + n, 'cotovelo' + n, 'punho' + n), ('mao' + n, 'punho' + n, 'ponta' + n), ('coxa' + n, 'quadril' + n, 'joelho' + n), ('canela' + n, 'joelho' + n, 'tornozelo' + n), ('pe' + n, 'tornozelo' + n, 'pe' + n)]
IDX = {o[0]: k for k, o in enumerate(OSSOS)}

# ---------- materiais ----------
def couro_oleado():
    m = Mat('oleado'); g = m.ruido(7, 8, .62); f = m.ruido(38, 8, .68); r = m.faixa(m.ruido(16, 9, .72), .50, .64)
    cor = m.mix(m.faixa(g, .32, .70), (.335, .150, .020), (.165, .068, .013)); cor = m.mix(m.mul(r, .75), cor, (.060, .030, .012)); cor = m.mix(m.mul(m.faixa(m.ruido(2.6, 6, .6), .46, .66), .55), cor, (.085, .048, .022))
    cor = m.mix(m.mul(m.faixa(m.som(m.mul(m.inv(m.faixa(m.z, .9, 1.35)), .32), f), .52, .78), .72), cor, (.12, .085, .055))       # barra e mangas encardidas
    sal = m.faixa(m.som(m.ruido(22, 10, .74), m.mul(m.no('ShaderNodeSeparateXYZ', {0: m.no('ShaderNodeNewGeometry').outputs['Normal']}).outputs[2], .10)), .575, .74)
    cor = m.mix(m.mul(sal, .42), cor, (.52, .49, .44))
    rac = m.mul(m.racha(85, .06), m.faixa(m.ruido(9, 5, .6), .48, .62))
    return m.fim(m.sujo(cor, .06, (.030, .014, .004), .8), m.mixf(sal, m.mixf(f, .26, .52), .80), 0., m.som(m.som(m.mul(m.ruido(240, 4, .6), .16), m.mul(f, .55)), m.mul(rac, -.28)), .0022)
def tecido(nome, a, b, esc=300., rug=.88, alt=.0016, xadrez=0.):
    m = Mat(nome); t1 = m.no('ShaderNodeTexWave', {'Vector': m.pos, 'Scale': esc / 6.28 * 1.0, 'Distortion': 1.5}, bands_direction='DIAGONAL').outputs[1]; f = m.ruido(30, 8, .7)
    cor = m.mix(f, a, b); sal = m.faixa(m.ruido(18, 10, .75), .60, .78); cor = m.mix(m.mul(sal, .5), cor, (.60, .58, .54))
    return m.fim(m.sujo(cor, .05, (.012, .010, .008), .85), rug, 0., m.som(m.mul(t1, .5), m.mul(f, .7)), alt)
def ferro(nome, cor, claro, rug, ox=.5, met=1., esc=1.):
    m = Mat(nome); v = m.ruido(26 * esc, 10, .72); p = m.ruido(110 * esc, 6, .7); gasto = m.faixa(m.som(m.mul(v, .5), m.mul(m.inv(m.faixa(m.ao(.012), .35, .95)), -.4)), .22, .33)
    f = m.faixa(m.som(v, m.mul(m.som(p, -.5), .3)), 1 - ox - .10, 1 - ox + .10); c = m.mix(f, m.mix(gasto, cor, claro), m.mix(p, (.21, .070, .020), (.075, .026, .010)))
    return m.fim(m.sujo(c, .02, (.012, .008, .005), .9), m.mixf(f, rug, .84), m.mixf(f, met, .12), m.som(m.mul(v, .9), m.mul(p, .45)), .0016)
oleado = couro_oleado(); la = tecido('la', (.030, .045, .066), (.060, .078, .100), 520, .92, .0022); calca = tecido('calca', (.036, .031, .026), (.066, .056, .045), 260, .9)
cachecol = tecido('cachecol', (.235, .030, .022), (.13, .016, .014), 330, .93, .0030)
m = Mat('couro'); g = m.ruido(150, 5, .62); v = m.ruido(24, 9, .7); couro = m.fim(m.sujo(m.mix(m.faixa(v, .42, .62), (.042, .021, .011), (.125, .066, .034)), .025, (.008, .005, .003)), m.mixf(m.faixa(v, .42, .62), .42, .68), 0., m.som(m.mul(g, .4), m.mul(m.racha(42, .05), -.5)), .0016)
latao = ferro('latao', (.33, .195, .062), (.78, .54, .22), .30, .34); aco = ferro('aco', (.085, .080, .078), (.46, .44, .42), .36, .50); elo = ferro('elo', (.10, .094, .09), (.52, .50, .47), .34, .46, esc=2.)
m = Mat('pele'); v = m.ruido(60, 8, .65); pele = m.fim(m.sujo(m.mix(v, (.34, .165, .10), (.20, .085, .050)), .02, (.05, .018, .010)), .55, 0., m.som(m.mul(m.racha(70, .06), -.5), m.mul(v, .5)), .0016)
m = Mat('barba'); g = m.no('ShaderNodeTexWave', {'Vector': m.vec((1, 1, .12)), 'Scale': 60., 'Distortion': 9., 'Detail': 4.}).outputs[1]; barba = m.fim(m.sujo(m.mix(g, (.42, .40, .37), (.20, .185, .17)), .02), .7, 0., g, .004)
m = Mat('corda'); g = m.no('ShaderNodeTexWave', {'Vector': m.pos, 'Scale': 70., 'Distortion': 1.}, bands_direction='DIAGONAL').outputs[1]; corda = m.fim(m.sujo(m.mix(m.mul(g, m.ruido(40, 6, .7)), (.10, .068, .036), (.36, .27, .165)), .012), .9, 0., g, .004)
MATS = [oleado, la, calca, cachecol, couro, latao, aco, elo, pele, barba, corda]

def esfera(c, r, e=(1, 1, 1), rot=None, n=24):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=n * 2 // 3, radius=r); M = T(*c) @ ((rot or Euler()).to_matrix().to_4x4()) @ Matrix.Diagonal((*e, 1)); bmesh.ops.transform(bm, matrix=M, verts=bm.verts); return de_bm(bm)
def amassar(me, f, onde=None):
    """Desloca cada vértice pela normal, com f(posição) em metros."""
    me.update(); no = [v.normal.copy() for v in me.vertices]
    for v, n in zip(me.vertices, no): v.co += n * f(v.co)
    me.update(); return me
def dobras(p, a, b, raio, forca):
    """Rugas de tecido grosso concentradas numa junta: anéis tortos em volta do eixo a->b."""
    d = (b - a); L = d.length; d /= L; q = p - a; t = q.dot(d); r = q - d * t; ang = math.atan2(r.x * d.y - r.y * d.x + r.z * .4, r.z + r.x * .3 + .001)
    fase = t * 95 + 2.2 * math.sin(ang * 2 + t * 21) + 3.2 * mnoise.noise(p * 7); return forca * (abs(math.sin(fase * .5)) ** .7 - .55) * math.exp(-(t / raio) ** 2)

if MODO == 'aba':                                           # só a textura das abas do casaco (a malha é pano simulado no jogo)
    W_, H_ = 1.7, .78; bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=220, y_segments=110, size=.5, calc_uvs=True); uv = bm.loops.layers.uv.verify()
    for v in bm.verts: u, w = v.co.x + .5, v.co.y + .5; v.co = V(((u - .5) * W_, 0, .28 + w * H_)); q = v.co.copy(); v.co.y = -.004 * mnoise.noise(V((q.x * 5, q.z * 2, 1))) - .0035 * math.sin(q.x * 38 + 4 * mnoise.noise(V((q.x * 3, q.z * 3, 0)))) * (1 - w) + (.004 if min(u, 1 - u) * W_ < .022 or w * H_ < .026 else 0) * -1
    for f in bm.faces:
        for l in f.loops: l[uv].uv = (l.vert.co.x / W_ + .5, (l.vert.co.z - .28) / H_)
    g = Grupo('aba'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.normal_update()
    if sum(f.normal.y for f in bm.faces) > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    g.add(de_bm(bm), oleado, None, 180); g.juntar(); gravar(srgb(assar(g.ob, MATS, 'cor', 2048, 24)), 'aba_cor.jpg', 92); gravar(assar(g.ob, MATS, 'normal', 2048, 8), 'aba_nor.jpg', 93); gravar(assar(g.ob, MATS, 'orm', 1024, 32), 'aba_orm.jpg', 92); log('fim'); sys.exit()
corpo = Grupo('heroi')
# ---------- casaco: tronco e mangas num volume só ----------
tronco = [esfera((0, .005, 1.10), .20, (.98, .74, .95)), esfera((0, .02, 1.24), .215, (1.02, .80, .9)), esfera((0, .012, 1.39), .245, (1.10, .84, .78)), esfera((0, -.055, 1.44), .16, (1.35, .75, .7)), esfera((0, -.01, 1.02), .205, (1.02, .80, .55))]
tronco += capsulas([(-.235, -.005, 1.478), (-.11, -.015, 1.545), (.11, -.015, 1.545), (.235, -.005, 1.478)], .104)
for n in 'ED':
    s = -1 if n == 'E' else 1
    tronco += capsulas([J['ombro' + n] + V((0, 0, -.01)), J['ombro' + n].lerp(J['cotovelo' + n], .5), J['cotovelo' + n]], lambda t: .112 - .022 * t); tronco += capsulas([J['cotovelo' + n], J['cotovelo' + n].lerp(J['punho' + n], .5), J['cotovelo' + n].lerp(J['punho' + n], .86)], lambda t: .089 + .003 * t)
casaco = fundir(tronco, .0085, 10)
def rug_casaco(p):
    f = .0055 * mnoise.noise(p * 6.5) + .0030 * mnoise.noise(p * 15)
    for n in 'ED':
        o, c, u = J['ombro' + n], J['cotovelo' + n], J['punho' + n]
        if abs(p.x) > .19: f += dobras(p, c, u, .10, .0105) + dobras(p, c, o, .10, .0090) + dobras(p, c.lerp(u, .85), c, .08, .0080)
        f += .010 * math.exp(-((p - (o + V((-math.copysign(.10, p.x), .0, -.12)))).length / .10) ** 2) * math.sin(p.z * 80 + p.x * 95 + 2 * mnoise.noise(p * 6))
    if p.z < 1.32: f += .0085 * math.exp(-((p.z - 1.10) / .10) ** 2) * math.sin(p.z * 62 + 2.4 * math.sin(math.atan2(p.x, p.y) * 2) + 3 * mnoise.noise(p * 5))
    f -= .017 * math.exp(-((p.z - 1.055) / .022) ** 2) * (abs(p.x) < .28)                                                 # cintura apertada pelo cinto
    return f
amassar(casaco, rug_casaco); corpo.add(casaco, oleado, None, 180)
# pala dupla sobre os ombros (a capinha dos capotes de chuva), com barra grossa
def anel(fn, nv, nu, esp=.004):
    bm = bmesh.new(); g = []
    for lado in (1, 0):
        for j in range(nv + 1): g.append([bm.verts.new(fn(i / nu * math.tau, j / nv, lado * esp)) for i in range(nu)])
    k = nv + 1; g = g[:k] + g[k:][::-1]
    for a, b in zip(g, g[1:]):
        for i in range(nu): bm.faces.new((a[i], a[(i + 1) % nu], b[(i + 1) % nu], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return de_bm(bm)
def pala(a, t, e):
    x, y = math.sin(a), math.cos(a); o = 1 + .10 * abs(x) ** 3
    r = .086 + (.292 * o - .05 * abs(y) ** 2) * t ** .80 + e; z = 1.590 - .045 * t - (.215 + .075 * max(0, -y)) * t ** 2.2 + .030 * mnoise.noise(V((x * 5, y * 5, 3))) * t ** 6
    onda = (.013 * math.sin(a * 9 + 1.2) + .010 * math.sin(a * 14 + .4)) * t ** 2.2; r += onda + .006 * mnoise.noise(V((x * 3, y * 3, t * 5)))
    return V((x * r, y * (r * .84) - .004, z - .35 * onda + (e * .8)))
pl = anel(pala, 34, 150, .0045); corpo.add(pl, oleado, None, 180)
corpo.add(tubo([pala(i / 150 * math.tau, 1, .002) for i in range(150)], .0050, 8, True), couro, None, 180)
for a in (.0, .10, -.10): pass
# gola levantada, cachecol e nó
def gola(a, t, e): x, y = math.sin(a), math.cos(a); r = .100 + .030 * t + e + .006 * math.sin(a * 5) * t; return V((x * r, y * r * .95 + .010, 1.550 + (.105 + .030 * max(0, -y)) * t * (1 - .45 * max(0, y) ** 4)))
corpo.add(anel(gola, 10, 90, .006), oleado, None, 180)
for k, (z, r, inc) in enumerate(((1.590, .096, .10), (1.622, .099, -.13), (1.652, .094, .07))):
    pts = [(math.sin(a) * r, math.cos(a) * r * 1.02 + .022, z + inc * .12 * math.sin(a + k) + .006 * math.sin(3 * a + k)) for a in [i / 60 * math.tau for i in range(60)]]
    me = tubo(pts, lambda t, k=k: .023 + .004 * math.sin(t * 25 + k), 20, True); amassar(me, lambda p: .0055 * math.sin(p.z * 230 + 3 * mnoise.noise(p * 14)) + .004 * mnoise.noise(p * 24)); corpo.add(me, cachecol, None, 180)
# ---------- cabeça: rosto na sombra, barba e chapéu de aba larga caída atrás ----------
C = J['cabeca']
cab = fundir([esfera(C + V((0, .012, .095)), .092, (.88, 1.02, 1.12)), esfera(C + V((0, .058, .040)), .062, (.95, .92, 1.0)), esfera(C + V((0, .104, .078)), .017, (.85, 1.25, 1.5)), esfera(C + V((-.031, .083, .098)), .020), esfera(C + V((.031, .083, .098)), .020), esfera(C + V((0, .088, .121)), .026, (1.9, .7, .5)), esfera(C + V((-.045, .062, .066)), .026), esfera(C + V((.045, .062, .066)), .026)], .0045, 5)
amassar(cab, lambda p: -.014 * (math.exp(-((p - C - V((-.032, .108, .101))).length / .013) ** 2) + math.exp(-((p - C - V((.032, .108, .101))).length / .013) ** 2)) + .0014 * mnoise.noise(p * 60)); corpo.add(cab, pele, None, 180)
bb = fundir([esfera(C + V((0, .076, .012)), .058, (1.05, .85, 1.1)), esfera(C + V((-.045, .052, .035)), .036), esfera(C + V((.045, .052, .035)), .036), esfera(C + V((0, .105, .048)), .024, (1.7, .8, .6)), esfera(C + V((0, .080, -.045)), .046, (.95, .8, 1.3))], .0045, 4)
amassar(bb, lambda p: .0060 * math.sin(p.x * 260 + 5 * mnoise.noise(V((p.x * 9, p.y * 9, p.z * 4)))) + .005 * mnoise.noise(p * 40)); corpo.add(bb, barba, None, 180)
def chapeu(a, t, e):
    x, y = math.sin(a), math.cos(a)                       # t<.5 = copa, t>.5 = aba
    if t < .46: q = t / .46; r = .006 + .108 * math.sin(q * math.pi / 2) ** .8; z = .245 - .115 * q ** 2.4
    else:
        q = (t - .46) / .54; atras = max(0, -y); r = .114 + (.062 + .105 * atras ** 1.2 + .012 * abs(x)) * q; z = .130 - .026 * q - (.105 * atras ** 1.3 + .030 * abs(x) ** 2) * q ** 1.6 + .020 * max(0, y) ** 2 * q
        r += (.006 * math.sin(a * 5 + 1) + .012 * mnoise.noise(V((x * 4, y * 4, 1)))) * q; z += (.010 * math.sin(a * 4 + .5) + .016 * mnoise.noise(V((x * 2.4, y * 2.4, 7)))) * q
    n = mnoise.noise(V((x * r * 14, y * r * 14, z * 14))); return C + V((x * (r * .95 + e * .4), y * (r * 1.06 + e * .4) + .010, z + e + .009 * n + .010 * mnoise.noise(V((x * r * 7, y * r * 7, 5 + z * 7)))))
corpo.add(anel(chapeu, 46, 110, .0045), oleado, None, 180); corpo.add(tubo([chapeu(i / 110 * math.tau, 1, .002) for i in range(110)], .0042, 8, True), couro, None, 180); corpo.add(tubo([chapeu(i / 110 * math.tau, .475, .006) for i in range(110)], .0055, 8, True), couro, None, 180)
# ---------- cinto, fivela, corrente enrolada no corpo e lampião ----------
def cinto(a, t, e): x, y = math.sin(a), math.cos(a); return V((x * (.190 + e), y * (.152 + e) + .004, 1.082 - .052 * t))
corpo.add(anel(cinto, 5, 90, .008), couro, None, 60); corpo.add(caixa((0, .166, 1.056), (.068, .014, .062), .006, 2), latao, None, 40); corpo.add(caixa((0, .172, 1.056), (.040, .012, .034), .003, 1), couro, None, 40)
def elo_malha(L=.074, W=.026, r=.0085, ns=10, na=10):
    pts = [];
    for k in range(na): a = math.pi * k / (na - 1); pts.append((math.cos(a) * W, 0, L / 2 - W * .6 + math.sin(a) * W))
    for k in range(na): a = math.pi + math.pi * k / (na - 1); pts.append((math.cos(a) * W, 0, -(L / 2 - W * .6) + math.sin(a) * W))
    return tubo(pts, r, ns, True)
def corrente(pts, passo=.062, esc=1.):
    """Elos alternados ao longo de uma linha."""
    pts = [V(p) for p in pts]; ac = [0]
    for a, b in zip(pts, pts[1:]): ac.append(ac[-1] + (b - a).length)
    n = max(2, int(ac[-1] / passo))
    def em(d):
        for k in range(len(pts) - 1):
            if d <= ac[k + 1] or k == len(pts) - 2: return pts[k].lerp(pts[k + 1], (d - ac[k]) / max(1e-6, ac[k + 1] - ac[k]))
    for k in range(n):
        a, b = em((k + .1) * ac[-1] / n), em((k + .9) * ac[-1] / n); q = (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4()
        corpo.add(elo_malha(), elo, T(*((a + b) / 2)) @ q @ Matrix.Rotation(math.pi / 2 * (k % 2) + .4 + R(-.15, .15), 4, 'Z') @ Matrix.Scale(esc, 4), 180)
def volta(fase, z0, z1, giro, folga=0.):
    pts = []
    for i in range(90):
        a = giro * i / 89 + fase; x, y = math.sin(a), math.cos(a); t = i / 89; z = z0 + (z1 - z0) * (.5 - .5 * math.cos(t * math.tau)); r = .208 + folga + .030 * max(0, 1 - abs(z - 1.36) / .16) + .012 * max(0, (z - 1.42) / .1); pts.append((x * (r * 1.02), y * r * .80 + .006, z))
    return pts
corrente(volta(math.radians(120), 1.10, 1.485, math.tau, .010)); corrente(volta(math.radians(112), 1.055, 1.425, math.tau, .018))
lam = V((-.225, -.075, .985))
corpo.add(torno([(0, -.085), (.036, -.085), (.040, -.075), (.040, -.052), (.030, -.046), (.030, .040), (.041, .046), (.036, .058), (.018, .072), (.016, .084), (0, .086)], 20), latao, T(*lam), 40)
for k in range(5): a = k / 5 * math.tau; corpo.add(tubo([lam + V((.038 * math.cos(a), .038 * math.sin(a), -.055)), lam + V((.043 * math.cos(a), .043 * math.sin(a), -.002)), lam + V((.039 * math.cos(a), .039 * math.sin(a), .046))], .0030, 6), latao, None, 60)
corpo.add(tubo([lam + V((.036 * math.cos(a), 0, .070 + .050 * math.sin(a))) for a in [math.pi * i / 14 for i in range(15)]], .0030, 6), aco, None, 60)
# ---------- mãos enluvadas fechadas, com punho virado ----------
for n in 'ED':
    s = -1 if n == 'E' else 1; a, b = J['punho' + n], J['ponta' + n]; d = (b - a).normalized(); lat = V((0, 1, 0)); lat = (lat - d * lat.dot(d)).normalized(); palma = d.cross(lat) * s            # palma virada para o corpo
    P = lambda f, l, p: a + d * f + lat * l + palma * p
    q = capsulas([P(.010, 0, -.004), P(.045, .004, -.006), P(.080, .004, -.004)], lambda t: .036 - .001 * t); q += [esfera(P(.070, -.022, -.004), .026), esfera(P(.070, .026, -.004), .026)]
    for k in range(4): l = .036 - .0235 * k; q += capsulas([P(.082, l, -.008), P(.112 - .004 * abs(k - 1), l, .010), P(.104, l, .036), P(.078, l, .044), P(.062, l, .034)], lambda t: .0140 - .0022 * t)
    q += capsulas([P(.030, .034, .006), P(.058, .050, .026), P(.082, .040, .050), P(.092, .018, .054)], lambda t: .0165 - .003 * t)
    corpo.add(amassar(fundir(q, .0032, 6), lambda p: .0012 * mnoise.noise(p * 90)), couro, None, 180)
    c = J['cotovelo' + n]; ei = (a - c).normalized(); u = ei.cross(V((0, 1, 0))).normalized(); w = ei.cross(u)
    def punho(ang, t, e, a=a, ei=ei, u=u, w=w): r = .094 + .016 * (1 - t) - .020 * max(0, t - .8) * 5 + e + .003 * math.sin(ang * 6); return a + ei * (-.115 + .125 * t) + (u * math.cos(ang) + w * math.sin(ang)) * r
    corpo.add(anel(punho, 14, 60, .005), couro, None, 180)
    for t in (.12, .82): corpo.add(tubo([punho(i / 60 * math.tau, t, .008) for i in range(60)], .0040, 8, True), corda, None, 180)
# ombreira: escotilha de latão no ombro esquerdo, com vidro grosso
o = J['ombroE'] + V((-.075, .0, .035)); q = V((-.80, .06, .60)).normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()
corpo.add(torno([(0, .004), (.074, .004), (.078, .012), (.084, .020), (.104, .020), (.112, .010), (.112, -.012), (.106, -.022), (0, -.022)], 48), latao, T(*o) @ q, 35)
for k in range(8): a = k / 8 * math.tau; corpo.add(torno([(0, .010), (.0075, .009), (.0095, .004), (.0095, 0), (0, 0)], 6), aco, T(*o) @ q @ T(.094 * math.cos(a), .094 * math.sin(a), .019), 40)
# ---------- pernas e botas ----------
pern = []
for n in 'ED': pern += capsulas([J['quadril' + n], J['quadril' + n].lerp(J['joelho' + n], .5), J['joelho' + n], J['joelho' + n].lerp(J['tornozelo' + n], .4)], lambda t: .105 - .030 * t)
pern.append(esfera((0, 0, .96), .165, (1, .82, .7)))
per = fundir(pern, .0085, 7); amassar(per, lambda p: .005 * mnoise.noise(p * 9) + sum(dobras(p, J['joelho' + n], J['quadril' + n], .13, .009) * (p.x * (-1 if n == 'E' else 1) > 0) for n in 'ED')); corpo.add(per, calca, None, 180)
for n in 'ED':
    s = -1 if n == 'E' else 1; t0, j0, pt = J['tornozelo' + n], J['joelho' + n], J['pe' + n]
    b = capsulas([j0 + V((0, -.008, -.075)), j0.lerp(t0, .5) + V((0, -.012, 0)), t0 + V((0, .0, .03))], lambda t: .079 - .018 * t) + [esfera(t0 + V((0, -.030, -.030)), .052, (.95, 1.1, 1))] + [esfera(t0.lerp(pt, q) + V((0, -.01, .030 - .026 * q)), .058 - .010 * q + .006 * math.sin(q * 3.1), (.92 + .16 * q, 1.2, 1.02 - .16 * q)) for q in (.12, .25, .38, .5, .62, .74, .86, .97)]
    me = fundir(b, .0060, 7)
    for v in me.vertices: v.co.z = max(v.co.z, .018)
    amassar(me, lambda p: (dobras(p, t0 + V((0, .02, .03)), j0, .10, .0085) + .003 * mnoise.noise(p * 14)) * (p.z > .05)); corpo.add(me, couro, None, 180)
    def cano(ang, t, e, j0=j0): r = .082 + .010 * t + e + .003 * math.sin(ang * 3 + s); return j0 + V((math.sin(ang) * r, math.cos(ang) * r - .008, -.115 + .060 * t))
    corpo.add(anel(cano, 8, 60, .006), couro, None, 180)
    sola = [(0, -.082), (.030, -.078), (.040, -.045), (.036, .0), (.040, .07), (.050, .14), (.050, .20), (.034, .245), (0, .258)]; bm = bmesh.new(); cont = [(x, y) for x, y in sola] + [(-x, y) for x, y in sola[-2:0:-1]]
    ax = math.atan2(pt.x - t0.x, pt.y - t0.y); top = [bm.verts.new((t0.x + x * math.cos(ax) + y * math.sin(ax), t0.y + .004 + y * .98, .026)) for x, y in cont]; f = bm.faces.new(top); r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, -.024), verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.004, segments=2, affect='EDGES'); corpo.add(de_bm(bm), couro, None, 40)
    corpo.add(tubo([t0 + V((math.sin(a) * .058, math.cos(a) * .066 - .004, .035 + .012 * math.cos(a))) for a in [i / 40 * math.tau for i in range(40)]], .0068, 8, True), corda, None, 180)

# ---------- âncora (haste no eixo +z a partir do punho; origem onde a mão direita segura) ----------
anc = Grupo('ancora')
def barra(pts, rx, ry, n=20, eixo=V((1, 0, 0))):
    bm = bmesh.new(); an = []; pts = [V(p) for p in pts]; N = len(pts)
    for k, p in enumerate(pts):
        d = (pts[min(N - 1, k + 1)] - pts[max(0, k - 1)]).normalized(); y = d.cross(eixo).normalized(); x = y.cross(d); t = k / (N - 1); a, b = (rx(t) if callable(rx) else rx), (ry(t) if callable(ry) else ry)
        an.append([bm.verts.new(p + x * a * math.copysign(abs(math.cos(q)) ** .65, math.cos(q)) + y * b * math.copysign(abs(math.sin(q)) ** .65, math.sin(q))) for q in [i / n * math.tau for i in range(n)]])
    for a, b in zip(an, an[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    for q in (an[0], an[-1]): bm.faces.new(q)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return de_bm(bm)
gas = lambda p: .0018 * mnoise.noise(p * 38) - .0035 * max(0, mnoise.noise(p * 13) - .25)
def pondo(me, mat, liso=40): amassar(me, gas); anc.add(me, mat, None, liso)
pondo(barra([(0, 0, -.34 + 1.24 * k / 40) for k in range(41)], lambda t: .0165 + .0125 * t, lambda t: .0185 + .0145 * t), aco, 60)
bracos = [(0, .34 * math.sin(a) * 1.02, .915 - .30 * (1 - math.cos(a)) * 1.05) for a in [math.radians(-76 + 152 * k / 56) for k in range(57)]]
pondo(barra(bracos, lambda t: .024 - .009 * abs(2 * t - 1) ** 2, lambda t: .037 - .016 * abs(2 * t - 1)), aco, 60)
pondo(fundir([esfera((0, 0, .905), .052, (.80, 1.25, .95)), esfera((0, 0, .855), .040, (.8, 1, 1.2))], .005, 6), aco, 180)
for s in (-1, 1):                                          # unhas em folha, afiadas
    a = math.radians(68); c = V((0, s * .34 * math.sin(a) * 1.02, .915 - .30 * (1 - math.cos(a)) * 1.05)); tg = V((0, s * math.cos(a) * .34, -.315 * math.sin(a))).normalized(); fora = V((0, s * math.sin(a), math.cos(a))); fora = (fora - tg * fora.dot(tg)).normalized()
    bm = bmesh.new(); L = []; perf = [(-.095, .030), (-.075, .060), (-.03, .083), (.02, .074), (.07, .043), (.115, .012), (.135, .0015)]
    for u, w_ in perf: L.append([bm.verts.new(c + tg * u + V((1, 0, 0)) * w_ * q + fora * ((.010 if abs(q) < .1 else .0015) - .018 - .010 * abs(q)) * (1 if k_ else -1) * .9 + fora * .004) for k_ in (1, 0) for q in ((-1, -.5, 0, .5, 1) if k_ else (1, .5, 0, -.5, -1))])
    for p, q in zip(L, L[1:]):
        for i in range(10): bm.faces.new((p[i], p[(i + 1) % 10], q[(i + 1) % 10], q[i]))
    bm.faces.new(L[0]); bm.faces.new(L[-1][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=3, use_grid_fill=True); pondo(de_bm(bm), aco, 35)
pondo(barra([(-.215 + .43 * k / 30, 0, -.245) for k in range(31)], lambda t: .013 + .006 * (1 - abs(2 * t - 1)), lambda t: .013 + .006 * (1 - abs(2 * t - 1)), eixo=V((0, 0, 1))), aco, 60)      # cepo
for s in (-1, 1): anc.add(esfera((s * .222, 0, -.245), .025), aco, None, 180)
anc.add(tubo([(.050 * math.cos(a), 0, -.375 + .050 * math.sin(a)) for a in [i / 40 * math.tau for i in range(40)]], .0105, 14, True), elo, None, 180)
helice = [(.0265 * math.cos(k * .5), .0290 * math.sin(k * .5), -.15 + .30 * k / 520) for k in range(521)]; anc.add(tubo(helice, .0052, 8), corda, None, 180); anc.add(tubo([(x * 1.0, y * 1.0, .50 + z * .30) for x, y, z in helice[::3]], .0055, 8), corda, None, 180)
for z in (.30, .345, .73): anc.add(torno([(.024, -.014), (.034, -.012), (.036, 0), (.034, .012), (.024, .014)], 28), latao, T(0, 0, z), 40)

# elo solto, em escala real, ao longo de z
el = Grupo('elo'); el.add(elo_malha(ns=10, na=8), elo, None, 180)
corpo.juntar(); anc.juntar(); el.juntar(); log('faces', len(corpo.ob.data.polygons), len(anc.ob.data.polygons), len(el.ob.data.polygons))

if MODO == 'previa':
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.22, .30, .42, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .9
    s = bpy.data.lights.new('s', 'SUN'); s.energy = 5; s.color = (1, .72, .46); s.angle = .01; o = bpy.data.objects.new('s', s); sc.collection.objects.link(o); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = V((.75, .35, -.42)).to_track_quat('-Z', 'Y')
    objeto(caixa((0, 0, -.05), (30, 30, .1))); anc.ob.location = (.78, 0, .45); el.ob.location = (.4, .4, .3)
    d2 = corpo.ob.copy(); d2.data = corpo.ob.data; sc.collection.objects.link(d2); d2.location = (-1.15, 0, 0); d2.rotation_euler = (0, 0, math.radians(150)); d3 = d2.copy(); sc.collection.objects.link(d3); d3.location = (-2.2, 0, 0); d3.rotation_euler = (0, 0, math.radians(-105))
    sc.render.resolution_x, sc.render.resolution_y = 1500, 900; sc.cycles.samples = 28; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast' if 'AgX - Medium High Contrast' in [] else 'None'
    cam = bpy.data.cameras.new('c'); oc = bpy.data.objects.new('c', cam); sc.collection.objects.link(oc); sc.camera = oc
    for nome, p, al, le in (('h1', (-.7, -4.6, 1.35), (-.7, 0, .98), 46), ('h2', (.55, -1.5, 1.95), (0, 0, 1.38), 42)):
        cam.lens = le; oc.location = p; oc.rotation_mode = 'QUATERNION'; oc.rotation_quaternion = (V(al) - V(p)).to_track_quat('-Z', 'Y'); sc.render.filepath = os.path.join(AQUI, '..', 'out', nome + '.png'); bpy.ops.render.render(write_still=True); log('render', nome)
else:
    # pesos: cada vértice pertence aos ossos mais próximos, com transição suave nas juntas; peças rígidas seguem um osso só
    json.dump({'juntas': {k: [v.x, v.z, -v.y] for k, v in J.items()}, 'ossos': OSSOS}, open(os.path.join(OUT, 'esqueleto.json'), 'w'))
    me = corpo.ob.data; nv = len(me.vertices); P = np.empty(nv * 3, np.float32); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3)
    D = np.zeros((nv, len(OSSOS)), np.float32)
    for k, (n, a, b) in enumerate(OSSOS):
        a, b = np.array(J[a]), np.array(J[b]); ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1); D[:, k] = np.linalg.norm(P - a - t[:, None] * ab, axis=1)
    raio = np.array([.17 if n == 'pelve' else .21 if n == 'peito' else .13 if n == 'cabeca' else .10 if n.startswith(('braco', 'coxa')) else .075 for n, *_ in OSSOS]); Q = D / raio
    x, z = P[:, 0], P[:, 2]
    for k, (n, *_) in enumerate(OSSOS):                    # um lado nunca puxa o outro
        if n.endswith('E') and n != 'pelve': Q[:, k] += np.clip((x + .02) * 40, 0, 9)
        if n.endswith('D'): Q[:, k] += np.clip((.02 - x) * 40, 0, 9)
        if n.startswith(('braco', 'ante', 'mao')): Q[:, k] += np.clip((.17 - np.abs(x)) * 30, 0, 9)
        if n.startswith(('coxa', 'canela', 'pe')) and n != 'pelve' and n != 'peito': Q[:, k] += np.clip((z - .98) * 30, 0, 9)
        if n == 'cabeca': Q[:, k] += np.clip((1.64 - z) * 25, 0, 9)
        if n in ('peito', 'pelve'): Q[:, k] += np.clip((z - 1.665) * 60, 0, 9)
        if n == 'pelve': Q[:, k] += np.clip((np.abs(x) - .24) * 40, 0, 9)
    W = np.exp(-(Q - Q.min(1, keepdims=True)) * 7.); W[W < .02] = 0
    # ilhas pequenas (rebites, fivela, lampião, elos) viram rígidas
    import collections
    pai = np.arange(nv); 
    def raiz(i):
        while pai[i] != i: pai[i] = pai[pai[i]]; i = pai[i]
        return i
    for e in me.edges: a, b = raiz(e.vertices[0]), raiz(e.vertices[1]); pai[a] = b
    rz = np.array([raiz(i) for i in range(nv)])
    for r in np.unique(rz):
        s_ = np.where(rz == r)[0]; ext = P[s_].max(0) - P[s_].min(0)
        if ext.max() < .24: W[s_] = W[s_].mean(0)
    W /= W.sum(1, keepdims=True); ordem = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, ordem, 1); w4 /= w4.sum(1, keepdims=True); np.savez(os.path.join(AQUI, '..', 'out', 'pesos.npz'), i=ordem, w=w4)
    for g, l in ((corpo, 4096), (anc, 2048), (el, 256)):
        for q in (corpo, anc, el): q.ob.location.x = 0 if q is g else 30
        bpy.context.view_layer.update(); uv_auto(g.ob, .0016 if g is corpo else .004)
        gravar(srgb(assar(g.ob, MATS, 'cor', l, 24)), g.nome + '_cor.jpg', 92); gravar(assar(g.ob, MATS, 'normal', l, 8), g.nome + '_nor.jpg', 93); gravar(assar(g.ob, MATS, 'orm', l // 2 if g is corpo else l, 48), g.nome + '_orm.jpg', 92)
        exportar(g.ob.data, g.nome, pele=(ordem, w4) if g is corpo else None)
log('fim')
