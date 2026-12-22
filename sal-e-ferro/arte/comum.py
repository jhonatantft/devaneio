# Sal e Ferro — apoio aos scripts de arte (Blender 5): materiais procedurais, malhas, tecido, bake e exportação.
import bpy, bmesh, math, random, os, json, time
import numpy as np
from mathutils import Vector, Matrix, Euler, noise as mnoise

AQUI = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(AQUI, '..', 'assets')
os.makedirs(OUT, exist_ok=True)
T0 = time.time()
def log(*a): print(f'[arte {time.time()-T0:6.1f}s]', *a, flush=True)

def limpar():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences
    p.compute_device_type = 'METAL'; p.get_devices()
    for d in p.devices: d.use = d.type == 'METAL'
    sc.cycles.device = 'GPU'
    sc.cycles.max_bounces = 8; sc.cycles.diffuse_bounces = 6
    sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False
    return sc

# ---------- imagens de padrão ----------
def imagem(nome, arr, cor=False):
    h, w = arr.shape[:2]
    im = bpy.data.images.new(nome, w, h, alpha=False, float_buffer=True)
    im.colorspace_settings.name = 'Non-Color'
    px = np.ones((h, w, 4), np.float32)
    px[..., :3] = arr if arr.ndim == 3 else arr[..., None]
    im.pixels.foreach_set(px.ravel()); im.update(); im.pack()
    return im

def padrao_leque(n=1024):
    y, x = np.mgrid[0:n, 0:n] / n
    m = np.zeros((n, n), np.float32)
    R = .5
    for j in range(7, -5, -1):              # de cima para baixo: a fileira da frente cobre a de trás
        cy = j * .25
        for i in range(-1, 3):
            cx = i + (.5 if j % 2 else 0)
            dx, dy = x - cx, y - cy
            d = np.hypot(dx, dy) / R; a = np.arctan2(dy, dx)
            dentro = d < 1
            raios = (np.abs(((a / math.pi * 14) % 1) - .5) < .11) & (d > .34) & (d < .70)
            l = (d > .93) | (np.abs(d - .76) < .022) | (np.abs(d - .30) < .03) | raios | (d < .15)
            m[dentro] = l[dentro]
    return m

def padrao_ladrilho(n=512):
    y, x = np.mgrid[0:n, 0:n] / n - .5
    c = np.zeros((n, n, 3), np.float32); c[:] = (.50, .43, .31)
    xr, yr = (x + y) * .7071, (x - y) * .7071
    ves = lambda a, b: a * a + (np.abs(b) + .35) ** 2 < .25
    c[ves(xr, yr) | ves(yr, xr)] = (.035, .085, .065)
    q = np.hypot(np.abs(x) - .5, np.abs(y) - .5)
    c[q < .25] = (.06, .05, .045); c[q < .22] = (.30, .085, .035); c[q < .09] = (.50, .43, .31)
    c[np.abs(x) + np.abs(y) < .085] = (.42, .25, .06)
    return c

# ---------- materiais ----------
class Mat:
    def __init__(s, nome):
        s.m = bpy.data.materials.new(nome); s.m.use_nodes = True
        s.nt = s.m.node_tree; s.nt.nodes.clear(); s.canais = {}
        g = s.nt.nodes.new('ShaderNodeNewGeometry'); s.pos = g.outputs['Position']; s.ilha = g.outputs['Random Per Island']
        sp = s.nt.nodes.new('ShaderNodeSeparateXYZ'); s.nt.links.new(s.pos, sp.inputs[0]); s.x, s.y, s.z = sp.outputs
    def _l(s, inp, v):
        if isinstance(v, bpy.types.NodeSocket): s.nt.links.new(v, inp)
        elif isinstance(v, (tuple, list)):
            v = tuple(v); n = len(inp.default_value); inp.default_value = (v + (1,))[:n] if len(v) < n else v[:n]
        else:
            try: inp.default_value = v
            except TypeError: inp.default_value = (v, v, v, 1)[:len(inp.default_value)]
    def no(s, tipo, entradas=None, **props):
        n = s.nt.nodes.new(tipo)
        for k, v in props.items(): setattr(n, k, v)
        for k, v in (entradas or {}).items(): s._l(n.inputs[k], v)
        return n
    def op(s, o, a, b=0., clamp=False): return s.no('ShaderNodeMath', {0: a, 1: b}, operation=o, use_clamp=clamp).outputs[0]
    def mul(s, a, b): return s.op('MULTIPLY', a, b)
    def som(s, a, b, clamp=False): return s.op('ADD', a, b, clamp)
    def inv(s, a): return s.op('SUBTRACT', 1., a, True)
    def vec(s, esc, v=None, off=(0, 0, 0)):
        a = s.no('ShaderNodeVectorMath', {0: v or s.pos, 1: esc}, operation='MULTIPLY').outputs[0]
        return s.no('ShaderNodeVectorMath', {0: a, 1: off}, operation='ADD').outputs[0]
    def ruido(s, escala, det=6., rug=.58, v=None, dist=0.):
        return s.no('ShaderNodeTexNoise', {'Vector': v or s.pos, 'Scale': escala, 'Detail': det, 'Roughness': rug, 'Distortion': dist}).outputs[0]
    def racha(s, escala, larg, v=None):
        w = s.no('ShaderNodeVectorMath', {0: v or s.pos, 1: s.no('ShaderNodeVectorMath', {0: s.no('ShaderNodeTexNoise', {'Vector': s.pos, 'Scale': 3.}).outputs[1], 1: (.35, .35, .35)}, operation='MULTIPLY').outputs[0]}, operation='ADD').outputs[0]
        d = s.no('ShaderNodeTexVoronoi', {'Vector': w, 'Scale': escala}, feature='DISTANCE_TO_EDGE').outputs[0]
        return s.inv(s.faixa(d, 0., larg))
    def faixa(s, v, a, b): return s.no('ShaderNodeMapRange', {'Value': v, 'From Min': a, 'From Max': b}, interpolation_type='SMOOTHSTEP').outputs[0]
    def mix(s, f, a, b):
        n = s.no('ShaderNodeMix', data_type='RGBA'); s._l(n.inputs[0], f); s._l(n.inputs[6], a); s._l(n.inputs[7], b); return n.outputs[2]
    def mixf(s, f, a, b):
        n = s.no('ShaderNodeMix', data_type='FLOAT'); s._l(n.inputs[0], f); s._l(n.inputs[2], a); s._l(n.inputs[3], b); return n.outputs[0]
    def img(s, im, u, v):
        c = s.no('ShaderNodeCombineXYZ', {0: u, 1: v}).outputs[0]
        return s.no('ShaderNodeTexImage', {0: c}, image=im, extension='REPEAT').outputs[0]
    def ao(s, dist=.25): return s.no('ShaderNodeAmbientOcclusion', {'Distance': dist}, samples=8).outputs['AO']
    def sujo(s, cor, dist=.18, tinta=(.022, .017, .011), forca=.85):
        f = s.mul(s.inv(s.faixa(s.ao(dist), .25, .95)), forca)
        return s.mix(f, cor, tinta)
    def fim(s, cor, rug, metal=0., altura=None, dist=.003):
        n = s.nt
        b = s.no('ShaderNodeBsdfPrincipled', {'Base Color': cor, 'Roughness': rug, 'Metallic': metal})
        if altura is not None:
            s.nt.links.new(s.no('ShaderNodeBump', {'Height': altura, 'Distance': dist, 'Strength': 1.}).outputs[0], b.inputs['Normal'])
        s.saida = s.no('ShaderNodeOutputMaterial'); s.bsdf = b.outputs[0]
        orm = s.no('ShaderNodeCombineColor', {0: s.ao(.45), 1: rug, 2: metal}).outputs[0]
        s.emi = {'cor': s.no('ShaderNodeEmission', {0: cor}).outputs[0], 'orm': s.no('ShaderNodeEmission', {0: orm}).outputs[0]}
        s.alvo = s.no('ShaderNodeTexImage')
        s.modo('pbr'); return s
    def modo(s, qual):
        s.nt.links.new(s.bsdf if qual == 'pbr' else s.emi[qual], s.saida.inputs[0])

# ---------- malhas ----------
class Grupo:
    """Acumula malhas (em coordenadas do mundo) para virar um objeto só, com um atlas."""
    def __init__(s, nome): s.nome, s.obs = nome, []
    def add(s, me, mat, mtx=None, liso=None):
        if mtx is not None: me.transform(mtx)
        ob = bpy.data.objects.new(s.nome, me); bpy.context.scene.collection.objects.link(ob)
        me.materials.clear(); me.materials.append(mat.m)
        for p in me.polygons: p.material_index = 0
        if liso is not None: suave(me, liso)
        s.obs.append(ob); return ob
    def juntar(s):
        bpy.ops.object.select_all(action='DESELECT')
        for o in s.obs: o.select_set(True)
        bpy.context.view_layer.objects.active = s.obs[0]
        bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = s.nome; s.ob = o; return o

def suave(me, graus=35):
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if graus < 180: me.set_sharp_from_angle(angle=math.radians(graus))

def de_bm(bm, nome='m'):
    me = bpy.data.meshes.new(nome); bm.to_mesh(me); bm.free(); return me

def caixa(c, t, chanfro=0., seg=1):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=t, verts=bm.verts)
    if chanfro: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(chanfro, min(t) * .45), segments=seg, affect='EDGES', profile=.6)
    bmesh.ops.translate(bm, vec=c, verts=bm.verts); return de_bm(bm)

def torno(perfil, n=24, eixo='Z'):
    """Revolução de [(raio, altura)...]"""
    bm = bmesh.new(); an = []
    for r, h in perfil:
        an.append([bm.verts.new((r * math.cos(k * math.tau / n), r * math.sin(k * math.tau / n), h)) for k in range(n)])
    for a, b in zip(an, an[1:]):
        for k in range(n): bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if eixo == 'Y': bmesh.ops.rotate(bm, matrix=Matrix.Rotation(-math.pi / 2, 3, 'X'), verts=bm.verts)
    if eixo == 'X': bmesh.ops.rotate(bm, matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'), verts=bm.verts)
    return de_bm(bm)

def tubo(pts, r, lados=8, ciclico=False):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1.; cu.bevel_resolution = max(0, lados // 4 - 1); cu.use_fill_caps = True
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1); sp.use_cyclic_u = ciclico
    for k, p in enumerate(pts):
        sp.points[k].co = (*p, 1); sp.points[k].radius = r(k / max(1, len(pts) - 1)) if callable(r) else r
    ob = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(ob)
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(ob); return me

def objeto(me, nome='o'):
    o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o); return o

def aplicado(ob):
    dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); me.transform(ob.matrix_world); return me

def fundir(malhas, voxel, suavizar=4):
    """Une várias malhas num volume único (remesh)."""
    obs = [objeto(m) for m in malhas]
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel
    if suavizar: s = o.modifiers.new('s', 'SMOOTH'); s.iterations = suavizar; s.factor = .5
    me = aplicado(o); bpy.data.objects.remove(o); return me

def capsulas(pts, r):
    """Esferas e cones ao longo de um caminho; serve para dedos e membros."""
    ms = []
    raio = r if callable(r) else (lambda t: r)
    n = len(pts)
    for k, p in enumerate(pts):
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=raio(k / (n - 1))); bmesh.ops.translate(bm, vec=p, verts=bm.verts); ms.append(de_bm(bm))
        if k < n - 1:
            a, b = Vector(p), Vector(pts[k + 1]); d = b - a
            bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=raio(k / (n - 1)), radius2=raio((k + 1) / (n - 1)), depth=d.length)
            bmesh.ops.transform(bm, matrix=Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4(), verts=bm.verts); ms.append(de_bm(bm))
    return ms

def lencol(colisores, lado, res, topo, centro=(0, 0), quadros=90, giro=0., dobra=.12):
    """Solta um pano quadrado sobre os colisores, com o simulador de tecido, e devolve a malha final."""
    sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = quadros; sc.frame_set(1)
    chao = objeto(caixa((centro[0], centro[1], -.1), (6, 6, .2)))
    # um volume único: malhas que se cruzam confundem a colisão e o pano atravessa as partes finas
    cols = [objeto(fundir([m.copy() for m in colisores], .018, 2)), chao]
    for c in cols:
        c.modifiers.new('c', 'COLLISION'); c.collision.thickness_outer = .022; c.collision.thickness_inner = .10; c.collision.cloth_friction = 12
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=res, y_segments=res, size=lado / 2, calc_uvs=True)
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for l in f.loops: l[uv].uv = (l.vert.co.x / lado * .98 + .5, l.vert.co.y / lado * .98 + .5)
    for v in bm.verts: v.co.z += .004 * mnoise.noise(v.co * 5)
    bmesh.ops.rotate(bm, matrix=Matrix.Rotation(giro, 3, 'Z'), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(*centro, topo), verts=bm.verts)
    o = objeto(de_bm(bm)); m = o.modifiers.new('t', 'CLOTH'); s = m.settings
    s.quality = 10; s.mass = .35; s.tension_stiffness = s.compression_stiffness = 18; s.shear_stiffness = 6; s.bending_stiffness = dobra; s.air_damping = 1.2
    m.collision_settings.collision_quality = 5; m.collision_settings.distance_min = .015
    m.collision_settings.use_self_collision = True; m.collision_settings.self_distance_min = .010
    m.point_cache.frame_end = quadros
    for f in range(1, quadros + 1): sc.frame_set(f)
    a = o.modifiers.new('a', 'SMOOTH'); a.factor = .5; a.iterations = 5      # tira o serrilhado das dobras apertadas
    me = aplicado(o)
    bpy.data.objects.remove(o)
    for c in cols: bpy.data.objects.remove(c)
    sc.frame_set(1); return me

# ---------- UV, bake e exportação ----------
def uv_auto(ob, margem=.0012, angulo=55):
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    if not ob.data.uv_layers: ob.data.uv_layers.new(name='UV')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(angulo), island_margin=margem, correct_aspect=False)
    bpy.ops.object.mode_set(mode='OBJECT')

def assar(ob, mats, tipo, lado, amostras, filtro=None, margem=10, tapar=False):
    sc = bpy.context.scene; sc.cycles.samples = amostras; sc.cycles.use_adaptive_sampling = False
    im = bpy.data.images.new('b', lado, lado, alpha=False, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    usados = [m for m in mats if m.m.name in {s.material.name for s in ob.material_slots}]
    for m in usados:
        m.modo(tipo if tipo in ('cor', 'orm') else 'pbr'); m.alvo.image = im
        for n in m.nt.nodes: n.select = False
        m.alvo.select = True; m.nt.nodes.active = m.alvo
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    kw = dict(margin=margem, margin_type='EXTEND', use_clear=True)
    if tipo in ('cor', 'orm'): bpy.ops.object.bake(type='EMIT', **kw)
    elif tipo == 'normal': bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT', **kw)
    elif tipo in ('dir', 'ind'): bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT' if tipo == 'dir' else 'INDIRECT'}, **kw)
    elif tipo == 'luz': bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, **kw)
    a = np.empty(lado * lado * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(lado, lado, 4)[..., :3].copy()
    if tapar: a = preencher(a)
    for m in usados: m.modo('pbr'); m.alvo.image = None
    bpy.data.images.remove(im); log('assado', ob.name, tipo, lado); return a

def preencher(a):
    # Texels que o bake não alcançou (preto puro) recebem a média dos vizinhos, de uma pirâmide de médias.
    niveis = [(a, (a.max(2) > 0).astype(np.float32))]
    while niveis[-1][0].shape[0] > 8:
        c, w = niveis[-1]; h = c.shape[0] // 2; q = lambda x: x.reshape(h, 2, h, 2, -1).sum((1, 3))
        ws = q(w[..., None]); niveis.append((q(c * w[..., None]) / np.maximum(ws, 1e-6), (ws[..., 0] > 0).astype(np.float32)))
    r = niveis[-1][0]
    for c, w in niveis[-2::-1]: r = np.where(w[..., None] > 0, c, r.repeat(2, 0).repeat(2, 1))
    return r.astype(np.float32)

def srgb(a): a = np.clip(a, 0, 1); return np.where(a <= .0031308, a * 12.92, 1.055 * np.power(np.maximum(a, 1e-8), 1 / 2.4) - .055)

def gravar(arr, nome, q=90):
    h, w = arr.shape[:2]
    im = bpy.data.images.new('g', w, h, alpha=False, float_buffer=False); im.colorspace_settings.name = 'Non-Color'
    px = np.ones((h, w, 4), np.float32); px[..., :3] = np.clip(arr, 0, 1); im.pixels.foreach_set(px.ravel())
    im.file_format = 'JPEG'; im.save(filepath=os.path.join(OUT, nome), quality=q); bpy.data.images.remove(im)

def borrar(a, k=1):
    for _ in range(k):
        a = (a + np.roll(a, 1, 0) + np.roll(a, -1, 0)) / 3; a = (a + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 3
    return a

def exportar(me, nome, extra=None, morfos=None, pele=None):
    me.calc_loop_triangles()
    nl = len(me.loops); vi = np.empty(nl, np.int32); me.loops.foreach_get('vertex_index', vi)
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    no = np.empty(nl * 3, np.float32); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3)
    uv = np.empty(nl * 2, np.float32); me.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    tr = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', tr)
    chave = np.concatenate([vi[:, None], np.round(no * 200).astype(np.int32), np.round(uv * 32768).astype(np.int32)], 1)
    _, prim, inv = np.unique(chave, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
    eixo = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
    at = {'position': (eixo(co[vi[prim]]), 3), 'normal': (eixo(no[prim]), 3), 'uv': (uv[prim], 2)}
    if extra is not None: at['extra'] = (extra[vi[prim]].reshape(-1, 1), 1)
    if pele is not None: at['skinIndex'] = (pele[0][vi[prim]].astype(np.float32), 4); at['skinWeight'] = (pele[1][vi[prim]].astype(np.float32), 4)
    for k, m2 in enumerate(morfos or []):
        c2 = np.empty(len(m2.vertices) * 3, np.float32); m2.vertices.foreach_get('co', c2)
        n2 = np.empty(len(m2.vertices) * 3, np.float32); m2.vertex_normals.foreach_get('vector', n2)
        at[f'position{k+1}'] = (eixo(c2.reshape(-1, 3)[vi[prim]]), 3); at[f'normal{k+1}'] = (eixo(n2.reshape(-1, 3)[vi[prim]]), 3)
    cab, off = {'attrs': {}, 'n': len(prim)}, 0
    with open(os.path.join(OUT, nome + '.bin'), 'wb') as f:
        for k, (a, d) in at.items():
            b = np.ascontiguousarray(a, np.float32).tobytes(); cab['attrs'][k] = [off, d]; f.write(b); off += len(b)
        cab['index'] = [off, len(tr)]; f.write(inv[tr].astype(np.uint32).tobytes())
    json.dump(cab, open(os.path.join(OUT, nome + '.json'), 'w')); log('malha', nome, len(prim), 'vértices', len(tr) // 3, 'triângulos')
