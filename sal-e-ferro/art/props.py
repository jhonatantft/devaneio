# Sal e Ferro: objects that break: barrel and crate, built from real parts. blender -b -P art/props.py -- preview|bake
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shared import *
MODE_OF = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'preview'
sc = wipe(); random.seed(8); R = random.uniform; V = Vector; T = lambda *p: Matrix.Translation(p)
m = Mat('wood'); o = m.no('ShaderNodeCombineXYZ', {0: m.mul(m.island, 37.), 1: m.mul(m.island, 91.), 2: m.mul(m.island, 17.)}).outputs[0]; v = m.no('ShaderNodeVectorMath', {0: m.vec((26, 26, 2.2)), 1: o}, operation='ADD').outputs[0]
cameIn = m.noise(1., 9, .64, v, 1.); f = m.noise(12, 9, .7); color = m.mix(m.strip(cameIn, .34, .66), (.060, .040, .026), (.205, .145, .095)); color = m.mix(m.mul(m.island, .4), color, (.120, .100, .080)); color = m.mix(m.mul(m.strip(f, .52, .72), .55), color, (.44, .42, .38)); wood = m.end(m.dirty(color, .05, (.010, .008, .006), .9), .85, 0., m.sound(cameIn, m.mul(f, .4)), .006)
m = Mat('iron'); f = m.noise(20, 10, .72); iron = m.end(m.dirty(m.mix(f, (.050, .034, .026), (.23, .085, .028)), .03, (.01, .007, .005), .9), .74, .15, f, .003); MATS = [wood, iron]
class Obj:
    def __init__(s, name): s.name, s.g, s.pieces = name, Group(name), []
    def piece(s, parts_):
        k = len(s.pieces); pts = []
        for me, mat, sleek in parts_: ob = s.g.add(me, mat, None, sleek); a = me.attributes.new('piece', 'INT', 'POINT'); a.data.foreach_set('value', [k] * len(me.vertices)); pts += [q.co.copy() for q in me.vertices]
        lo = V([min(p[i] for p in pts) for i in range(3)]); hi = V([max(p[i] for p in pts) for i in range(3)]); c = (lo + hi) / 2; s.pieces.append({'c': [c.x, c.z, -c.y], 'h': [(hi.x - lo.x) / 2, (hi.z - lo.z) / 2, (hi.y - lo.y) / 2]})
def squash(me, f):
    me.update(); no = [q.normal.copy() for q in me.vertices]
    for q, n in zip(me.vertices, no): q.co += n * f(q.co)
    return me
b = Obj('barrel'); N, H = 14, .92; radius = lambda z: .275 + .075 * (1 - (2 * z / H - 1) ** 2)
for k in range(N):                                         # staves
    a0, a1 = (k + .02) / N * math.tau, (k + .98) / N * math.tau; bm = bmesh.new(); g = []; dz = R(-.008, .008)
    for j in range(11):
        z = H * j / 10; r = radius(z); g.append([bm.verts.new(((r + e) * math.cos(a0 + (a1 - a0) * t), (r + e) * math.sin(a0 + (a1 - a0) * t), z + dz)) for e, t in ((0, 0), (0, .5), (0, 1), (-.026, 1), (-.026, .5), (-.026, 0))])
    for p, q in zip(g, g[1:]):
        for i in range(6): bm.faces.new((p[i], p[(i + 1) % 6], q[(i + 1) % 6], q[i]))
    bm.faces.new(g[0]); bm.faces.new(g[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > .9], offset=.003, segments=1, affect='EDGES'); b.piece([(squash(de_bm(bm), lambda p: .003 * mnoise.noise(p * 14)), wood, 35)])
for z in (.07, .30, H - .30, H - .07):                     # hoops
    r = radius(z) + .002; b.piece([(lathe([(r - .003, z - .026), (r + .006, z - .026), (r + .007, z + .026), (r - .003, z + .026), (r - .003, z - .026)], 32), iron, 40)] + [(lathe([(0, .012), (.007, .009), (.009, 0), (0, 0)], 8), iron, 60)])
    b.g.obs[-1].data.transform(T(r + .003, 0, z) @ Matrix.Rotation(math.pi / 2, 4, 'Y'))
for z in (.045, H - .045):                                 # lids, in two halves
    for s in (-1, 1): bm = bmesh.new(); r = radius(z) - .028; vs = [bm.verts.new((s * r * math.cos(a), r * math.sin(a), z - .011)) for a in [-math.pi / 2 + math.pi * i / 12 for i in range(13)]]; f_ = bm.faces.new(vs); q = bmesh.ops.extrude_face_region(bm, geom=[f_]); bmesh.ops.translate(bm, vec=(0, 0, .022), verts=[x for x in q['geom'] if isinstance(x, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); b.piece([(de_bm(bm), wood, 35)])
c = Obj('crate'); S = .74
for ax in range(3):                                        # six plank faces
    for side in (0, 1):
        for k in range(4):
            w = S / 4; p = [0, 0, 0]; t = [0, 0, 0]; u, vv = [i for i in range(3) if i != ax]; t[ax] = .024; t[u] = w * .965; t[vv] = S * (1.0 if ax != 2 else .998) - R(0, .012); p[ax] = (side - .5) * (S - .024 * (1 if ax == 0 else 1.02)); p[u] = -S / 2 + w * (k + .5); p[2] += S / 2; me = box(p, t, .004, 1); c.piece([(squash(me, lambda q: .003 * mnoise.noise(q * 9)), wood, 35)])
for sx in (-1, 1):
    for sy in (-1, 1): c.piece([(box((sx * (S / 2 - .012), sy * (S / 2 - .012), S / 2), (.062, .062, S + .02), .005, 1), wood, 35)])
for ax in (0, 1):
    for side in (-1, 1):
        for z in (.06, S - .06): p = [0, 0, z]; t = [S * .92, S * .92, .075]; t[ax] = .022; p[ax] = side * (S / 2 + .008); c.piece([(box(p, t, .005, 1), wood, 35)])
OB = [b, c]
for q in OB: q.g.joinAll(); log(q.name, len(q.pieces), len(q.g.ob.data.polygons))
if MODE_OF == 'preview':
    c.g.ob.location = (1.1, 0, 0); w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.4, .45, .55, 1); s = bpy.data.lights.new('s', 'SUN'); s.energy = 4; o = bpy.data.objects.new('s', s); o.rotation_euler = (.9, .2, .6); sc.collection.objects.link(o); item(box((0, 0, -.05), (9, 9, .1)))
    cam = bpy.data.cameras.new('c'); oc = bpy.data.objects.new('c', cam); sc.collection.objects.link(oc); sc.camera = oc; oc.location = (.6, -3, 1.6); oc.rotation_euler = (1.18, 0, 0); sc.render.resolution_x, sc.render.resolution_y = 800, 500; sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.render.filepath = os.path.join(HERE, '..', 'out', 'o1.png'); bpy.ops.render.render(write_still=True)
else:
    for q in OB:
        for z in OB: z.g.ob.location.x = 0 if z is q else 30
        bpy.context.view_layer.update(); ob = q.g.ob; uv_auto(ob, .003); record(srgb(bake(ob, MATS, 'color', 1024, 24)), q.name + '_color.jpg', 92); record(bake(ob, MATS, 'normal', 1024, 8), q.name + '_nor.jpg', 93); record(bake(ob, MATS, 'orm', 1024, 32), q.name + '_orm.jpg', 92)
        ex = np.empty(len(ob.data.vertices), np.int32); ob.data.attributes['piece'].data.foreach_get('value', ex); exportMesh(ob.data, q.name, ex.astype(np.float32)); json.dump({'pieces': q.pieces}, open(os.path.join(OUT, q.name + '_pieces.json'), 'w'))
# sky as raw RGB9E5, for the browser
a = np.load(os.path.join(HERE, '..', 'out', 'sky.npy')).astype(np.float32)[::1]; H_, W_ = a.shape[:2]; a = np.clip(a, 0, 60000); mx = np.maximum(a.max(-1), 1e-9); e = np.clip(np.floor(np.log2(mx)) + 1, -15, 16); d = 2. ** (e - 9); mm = np.round(mx / d) >= 512; e = np.where(mm, e + 1, e); d = 2. ** (e - 9); r = np.clip(np.round(a / d[..., None]), 0, 511).astype(np.uint32)
((e + 15).astype(np.uint32) << 27 | r[..., 2] << 18 | r[..., 1] << 9 | r[..., 0]).tofile(os.path.join(OUT, 'sky.bin')); q = json.load(open(os.path.join(OUT, 'sky.json'))); q.update(w=W_, h=H_); json.dump(q, open(os.path.join(OUT, 'sky.json'), 'w')); log('end')
