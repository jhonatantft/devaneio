# Sal e Ferro — objetos que se quebram: barril e caixote, montados com peças de verdade. blender -b -P arte/objetos.py -- previa|assar
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comum import *
MODO = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'previa'
sc = limpar(); random.seed(8); R = random.uniform; V = Vector; T = lambda *p: Matrix.Translation(p)
m = Mat('madeira'); o = m.no('ShaderNodeCombineXYZ', {0: m.mul(m.ilha, 37.), 1: m.mul(m.ilha, 91.), 2: m.mul(m.ilha, 17.)}).outputs[0]; v = m.no('ShaderNodeVectorMath', {0: m.vec((26, 26, 2.2)), 1: o}, operation='ADD').outputs[0]
veio = m.ruido(1., 9, .64, v, 1.); f = m.ruido(12, 9, .7); cor = m.mix(m.faixa(veio, .34, .66), (.060, .040, .026), (.205, .145, .095)); cor = m.mix(m.mul(m.ilha, .4), cor, (.120, .100, .080)); cor = m.mix(m.mul(m.faixa(f, .52, .72), .55), cor, (.44, .42, .38)); madeira = m.fim(m.sujo(cor, .05, (.010, .008, .006), .9), .85, 0., m.som(veio, m.mul(f, .4)), .006)
m = Mat('ferro'); f = m.ruido(20, 10, .72); ferro = m.fim(m.sujo(m.mix(f, (.050, .034, .026), (.23, .085, .028)), .03, (.01, .007, .005), .9), .74, .15, f, .003); MATS = [madeira, ferro]
class Obj:
    def __init__(s, nome): s.nome, s.g, s.pecas = nome, Grupo(nome), []
    def peca(s, partes):
        k = len(s.pecas); pts = []
        for me, mat, liso in partes: ob = s.g.add(me, mat, None, liso); a = me.attributes.new('peca', 'INT', 'POINT'); a.data.foreach_set('value', [k] * len(me.vertices)); pts += [q.co.copy() for q in me.vertices]
        lo = V([min(p[i] for p in pts) for i in range(3)]); hi = V([max(p[i] for p in pts) for i in range(3)]); c = (lo + hi) / 2; s.pecas.append({'c': [c.x, c.z, -c.y], 'h': [(hi.x - lo.x) / 2, (hi.z - lo.z) / 2, (hi.y - lo.y) / 2]})
def amassar(me, f):
    me.update(); no = [q.normal.copy() for q in me.vertices]
    for q, n in zip(me.vertices, no): q.co += n * f(q.co)
    return me
b = Obj('barril'); N, H = 14, .92; raio = lambda z: .275 + .075 * (1 - (2 * z / H - 1) ** 2)
for k in range(N):                                         # aduelas
    a0, a1 = (k + .02) / N * math.tau, (k + .98) / N * math.tau; bm = bmesh.new(); g = []; dz = R(-.008, .008)
    for j in range(11):
        z = H * j / 10; r = raio(z); g.append([bm.verts.new(((r + e) * math.cos(a0 + (a1 - a0) * t), (r + e) * math.sin(a0 + (a1 - a0) * t), z + dz)) for e, t in ((0, 0), (0, .5), (0, 1), (-.026, 1), (-.026, .5), (-.026, 0))])
    for p, q in zip(g, g[1:]):
        for i in range(6): bm.faces.new((p[i], p[(i + 1) % 6], q[(i + 1) % 6], q[i]))
    bm.faces.new(g[0]); bm.faces.new(g[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > .9], offset=.003, segments=1, affect='EDGES'); b.peca([(amassar(de_bm(bm), lambda p: .003 * mnoise.noise(p * 14)), madeira, 35)])
for z in (.07, .30, H - .30, H - .07):                     # aros
    r = raio(z) + .002; b.peca([(torno([(r - .003, z - .026), (r + .006, z - .026), (r + .007, z + .026), (r - .003, z + .026), (r - .003, z - .026)], 32), ferro, 40)] + [(torno([(0, .012), (.007, .009), (.009, 0), (0, 0)], 8), ferro, 60)])
    b.g.obs[-1].data.transform(T(r + .003, 0, z) @ Matrix.Rotation(math.pi / 2, 4, 'Y'))
for z in (.045, H - .045):                                 # tampas, em duas metades
    for s in (-1, 1): bm = bmesh.new(); r = raio(z) - .028; vs = [bm.verts.new((s * r * math.cos(a), r * math.sin(a), z - .011)) for a in [-math.pi / 2 + math.pi * i / 12 for i in range(13)]]; f_ = bm.faces.new(vs); q = bmesh.ops.extrude_face_region(bm, geom=[f_]); bmesh.ops.translate(bm, vec=(0, 0, .022), verts=[x for x in q['geom'] if isinstance(x, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); b.peca([(de_bm(bm), madeira, 35)])
c = Obj('caixote'); S = .74
for ax in range(3):                                        # seis faces de tábuas
    for lado in (0, 1):
        for k in range(4):
            w = S / 4; p = [0, 0, 0]; t = [0, 0, 0]; u, vv = [i for i in range(3) if i != ax]; t[ax] = .024; t[u] = w * .965; t[vv] = S * (1.0 if ax != 2 else .998) - R(0, .012); p[ax] = (lado - .5) * (S - .024 * (1 if ax == 0 else 1.02)); p[u] = -S / 2 + w * (k + .5); p[2] += S / 2; me = caixa(p, t, .004, 1); c.peca([(amassar(me, lambda q: .003 * mnoise.noise(q * 9)), madeira, 35)])
for sx in (-1, 1):
    for sy in (-1, 1): c.peca([(caixa((sx * (S / 2 - .012), sy * (S / 2 - .012), S / 2), (.062, .062, S + .02), .005, 1), madeira, 35)])
for ax in (0, 1):
    for lado in (-1, 1):
        for z in (.06, S - .06): p = [0, 0, z]; t = [S * .92, S * .92, .075]; t[ax] = .022; p[ax] = lado * (S / 2 + .008); c.peca([(caixa(p, t, .005, 1), madeira, 35)])
OB = [b, c]
for q in OB: q.g.juntar(); log(q.nome, len(q.pecas), len(q.g.ob.data.polygons))
if MODO == 'previa':
    c.g.ob.location = (1.1, 0, 0); w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.4, .45, .55, 1); s = bpy.data.lights.new('s', 'SUN'); s.energy = 4; o = bpy.data.objects.new('s', s); o.rotation_euler = (.9, .2, .6); sc.collection.objects.link(o); objeto(caixa((0, 0, -.05), (9, 9, .1)))
    cam = bpy.data.cameras.new('c'); oc = bpy.data.objects.new('c', cam); sc.collection.objects.link(oc); sc.camera = oc; oc.location = (.6, -3, 1.6); oc.rotation_euler = (1.18, 0, 0); sc.render.resolution_x, sc.render.resolution_y = 800, 500; sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.render.filepath = os.path.join(AQUI, '..', 'out', 'o1.png'); bpy.ops.render.render(write_still=True)
else:
    for q in OB:
        for z in OB: z.g.ob.location.x = 0 if z is q else 30
        bpy.context.view_layer.update(); ob = q.g.ob; uv_auto(ob, .003); gravar(srgb(assar(ob, MATS, 'cor', 1024, 24)), q.nome + '_cor.jpg', 92); gravar(assar(ob, MATS, 'normal', 1024, 8), q.nome + '_nor.jpg', 93); gravar(assar(ob, MATS, 'orm', 1024, 32), q.nome + '_orm.jpg', 92)
        ex = np.empty(len(ob.data.vertices), np.int32); ob.data.attributes['peca'].data.foreach_get('value', ex); exportar(ob.data, q.nome, ex.astype(np.float32)); json.dump({'pecas': q.pecas}, open(os.path.join(OUT, q.nome + '_pecas.json'), 'w'))
# céu em RGB9E5 cru, para o navegador
a = np.load(os.path.join(AQUI, '..', 'out', 'ceu.npy')).astype(np.float32)[::1]; H_, W_ = a.shape[:2]; a = np.clip(a, 0, 60000); mx = np.maximum(a.max(-1), 1e-9); e = np.clip(np.floor(np.log2(mx)) + 1, -15, 16); d = 2. ** (e - 9); mm = np.round(mx / d) >= 512; e = np.where(mm, e + 1, e); d = 2. ** (e - 9); r = np.clip(np.round(a / d[..., None]), 0, 511).astype(np.uint32)
((e + 15).astype(np.uint32) << 27 | r[..., 2] << 18 | r[..., 1] << 9 | r[..., 0]).tofile(os.path.join(OUT, 'ceu.bin')); q = json.load(open(os.path.join(OUT, 'ceu.json'))); q.update(w=W_, h=H_); json.dump(q, open(os.path.join(OUT, 'ceu.json'), 'w')); log('fim')
