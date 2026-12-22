# Sal e Ferro: support for the art scripts (Blender 5): procedural materials, meshes, cloth, baking and export.
import bpy, bmesh, math, random, os, json, time
import numpy as np
from mathutils import Vector, Matrix, Euler, noise as mnoise

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'assets')
os.makedirs(OUT, exist_ok=True)
T0 = time.time()
def log(*a): print(f'[art {time.time()-T0:6.1f}s]', *a, flush=True)

def wipe():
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

# ---------- pattern images ----------
def image(name, arr, color=False):
    h, w = arr.shape[:2]
    im = bpy.data.images.new(name, w, h, alpha=False, float_buffer=True)
    im.colorspace_settings.name = 'Non-Color'
    px = np.ones((h, w, 4), np.float32)
    px[..., :3] = arr if arr.ndim == 3 else arr[..., None]
    im.pixels.foreach_set(px.ravel()); im.update(); im.pack()
    return im

def fan_pattern(n=1024):
    y, x = np.mgrid[0:n, 0:n] / n
    m = np.zeros((n, n), np.float32)
    R = .5
    for j in range(7, -5, -1):              # from top to bottom: the front row covers the one behind
        cy = j * .25
        for i in range(-1, 3):
            cx = i + (.5 if j % 2 else 0)
            dx, dy = x - cx, y - cy
            d = np.hypot(dx, dy) / R; a = np.arctan2(dy, dx)
            inside = d < 1
            rays = (np.abs(((a / math.pi * 14) % 1) - .5) < .11) & (d > .34) & (d < .70)
            l = (d > .93) | (np.abs(d - .76) < .022) | (np.abs(d - .30) < .03) | rays | (d < .15)
            m[inside] = l[inside]
    return m

def tile_pattern(n=512):
    y, x = np.mgrid[0:n, 0:n] / n - .5
    c = np.zeros((n, n, 3), np.float32); c[:] = (.50, .43, .31)
    xr, yr = (x + y) * .7071, (x - y) * .7071
    ves = lambda a, b: a * a + (np.abs(b) + .35) ** 2 < .25
    c[ves(xr, yr) | ves(yr, xr)] = (.035, .085, .065)
    q = np.hypot(np.abs(x) - .5, np.abs(y) - .5)
    c[q < .25] = (.06, .05, .045); c[q < .22] = (.30, .085, .035); c[q < .09] = (.50, .43, .31)
    c[np.abs(x) + np.abs(y) < .085] = (.42, .25, .06)
    return c

# ---------- materials ----------
class Mat:
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True
        s.nt = s.m.node_tree; s.nt.nodes.clear(); s.channels = {}
        g = s.nt.nodes.new('ShaderNodeNewGeometry'); s.pos = g.outputs['Position']; s.island = g.outputs['Random Per Island']
        sp = s.nt.nodes.new('ShaderNodeSeparateXYZ'); s.nt.links.new(s.pos, sp.inputs[0]); s.x, s.y, s.z = sp.outputs
    def _l(s, inp, v):
        if isinstance(v, bpy.types.NodeSocket): s.nt.links.new(v, inp)
        elif isinstance(v, (tuple, list)):
            v = tuple(v); n = len(inp.default_value); inp.default_value = (v + (1,))[:n] if len(v) < n else v[:n]
        else:
            try: inp.default_value = v
            except TypeError: inp.default_value = (v, v, v, 1)[:len(inp.default_value)]
    def no(s, kind, inputs=None, **props):
        n = s.nt.nodes.new(kind)
        for k, v in props.items(): setattr(n, k, v)
        for k, v in (inputs or {}).items(): s._l(n.inputs[k], v)
        return n
    def op(s, o, a, b=0., clamp=False): return s.no('ShaderNodeMath', {0: a, 1: b}, operation=o, use_clamp=clamp).outputs[0]
    def mul(s, a, b): return s.op('MULTIPLY', a, b)
    def sound(s, a, b, clamp=False): return s.op('ADD', a, b, clamp)
    def inv(s, a): return s.op('SUBTRACT', 1., a, True)
    def vec(s, esc, v=None, off=(0, 0, 0)):
        a = s.no('ShaderNodeVectorMath', {0: v or s.pos, 1: esc}, operation='MULTIPLY').outputs[0]
        return s.no('ShaderNodeVectorMath', {0: a, 1: off}, operation='ADD').outputs[0]
    def noise(s, scaleOf, det=6., rug=.58, v=None, dist=0.):
        return s.no('ShaderNodeTexNoise', {'Vector': v or s.pos, 'Scale': scaleOf, 'Detail': det, 'Roughness': rug, 'Distortion': dist}).outputs[0]
    def cracks(s, scaleOf, wid, v=None):
        w = s.no('ShaderNodeVectorMath', {0: v or s.pos, 1: s.no('ShaderNodeVectorMath', {0: s.no('ShaderNodeTexNoise', {'Vector': s.pos, 'Scale': 3.}).outputs[1], 1: (.35, .35, .35)}, operation='MULTIPLY').outputs[0]}, operation='ADD').outputs[0]
        d = s.no('ShaderNodeTexVoronoi', {'Vector': w, 'Scale': scaleOf}, feature='DISTANCE_TO_EDGE').outputs[0]
        return s.inv(s.strip(d, 0., wid))
    def strip(s, v, a, b): return s.no('ShaderNodeMapRange', {'Value': v, 'From Min': a, 'From Max': b}, interpolation_type='SMOOTHSTEP').outputs[0]
    def mix(s, f, a, b):
        n = s.no('ShaderNodeMix', data_type='RGBA'); s._l(n.inputs[0], f); s._l(n.inputs[6], a); s._l(n.inputs[7], b); return n.outputs[2]
    def mixf(s, f, a, b):
        n = s.no('ShaderNodeMix', data_type='FLOAT'); s._l(n.inputs[0], f); s._l(n.inputs[2], a); s._l(n.inputs[3], b); return n.outputs[0]
    def img(s, im, u, v):
        c = s.no('ShaderNodeCombineXYZ', {0: u, 1: v}).outputs[0]
        return s.no('ShaderNodeTexImage', {0: c}, image=im, extension='REPEAT').outputs[0]
    def ao(s, dist=.25): return s.no('ShaderNodeAmbientOcclusion', {'Distance': dist}, samples=8).outputs['AO']
    def dirty(s, color, dist=.18, ink=(.022, .017, .011), force=.85):
        f = s.mul(s.inv(s.strip(s.ao(dist), .25, .95)), force)
        return s.mix(f, color, ink)
    def end(s, color, rug, metal=0., height=None, dist=.003):
        n = s.nt
        b = s.no('ShaderNodeBsdfPrincipled', {'Base Color': color, 'Roughness': rug, 'Metallic': metal})
        if height is not None:
            s.nt.links.new(s.no('ShaderNodeBump', {'Height': height, 'Distance': dist, 'Strength': 1.}).outputs[0], b.inputs['Normal'])
        s.outlet = s.no('ShaderNodeOutputMaterial'); s.bsdf = b.outputs[0]
        orm = s.no('ShaderNodeCombineColor', {0: s.ao(.45), 1: rug, 2: metal}).outputs[0]
        s.emi = {'color': s.no('ShaderNodeEmission', {0: color}).outputs[0], 'orm': s.no('ShaderNodeEmission', {0: orm}).outputs[0]}
        s.target = s.no('ShaderNodeTexImage')
        s.modeOf('pbr'); return s
    def modeOf(s, which):
        s.nt.links.new(s.bsdf if which == 'pbr' else s.emi[which], s.outlet.inputs[0])

# ---------- meshes ----------
class Group:
    """Collects meshes (in world coordinates) to become a single object, with one atlas."""
    def __init__(s, name): s.name, s.obs = name, []
    def add(s, me, mat, mtx=None, sleek=None):
        if mtx is not None: me.transform(mtx)
        ob = bpy.data.objects.new(s.name, me); bpy.context.scene.collection.objects.link(ob)
        me.materials.clear(); me.materials.append(mat.m)
        for p in me.polygons: p.material_index = 0
        if sleek is not None: soft(me, sleek)
        s.obs.append(ob); return ob
    def joinAll(s):
        bpy.ops.object.select_all(action='DESELECT')
        for o in s.obs: o.select_set(True)
        bpy.context.view_layer.objects.active = s.obs[0]
        bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = s.name; s.ob = o; return o

def soft(me, degrees=35):
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if degrees < 180: me.set_sharp_from_angle(angle=math.radians(degrees))

def de_bm(bm, name='m'):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return me

def box(c, t, bevel=0., seg=1):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=t, verts=bm.verts)
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(t) * .45), segments=seg, affect='EDGES', profile=.6)
    bmesh.ops.translate(bm, vec=c, verts=bm.verts); return de_bm(bm)

def lathe(profile, n=24, axis='Z'):
    """Revolution of [(radius, height)...]"""
    bm = bmesh.new(); an = []
    for r, h in profile:
        an.append([bm.verts.new((r * math.cos(k * math.tau / n), r * math.sin(k * math.tau / n), h)) for k in range(n)])
    for a, b in zip(an, an[1:]):
        for k in range(n): bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if axis == 'Y': bmesh.ops.rotate(bm, matrix=Matrix.Rotation(-math.pi / 2, 3, 'X'), verts=bm.verts)
    if axis == 'X': bmesh.ops.rotate(bm, matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'), verts=bm.verts)
    return de_bm(bm)

def tube(pts, r, sides=8, cyclic=False):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1.; cu.bevel_resolution = max(0, sides // 4 - 1); cu.use_fill_caps = True
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1); sp.use_cyclic_u = cyclic
    for k, p in enumerate(pts):
        sp.points[k].co = (*p, 1); sp.points[k].radius = r(k / max(1, len(pts) - 1)) if callable(r) else r
    ob = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(ob)
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(ob); return me

def item(me, name='o'):
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o

def applied(ob):
    dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); me.transform(ob.matrix_world); return me

def weld(meshes, voxel, soften=4):
    """Unites several meshes into a single volume (remesh)."""
    obs = [item(m) for m in meshes]
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel
    if soften: s = o.modifiers.new('s', 'SMOOTH'); s.iterations = soften; s.factor = .5
    me = applied(o); bpy.data.objects.remove(o); return me

def capsules(pts, r):
    """Spheres and cones along a path; good for fingers and limbs."""
    ms = []
    radius = r if callable(r) else (lambda t: r)
    n = len(pts)
    for k, p in enumerate(pts):
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=radius(k / (n - 1))); bmesh.ops.translate(bm, vec=p, verts=bm.verts); ms.append(de_bm(bm))
        if k < n - 1:
            a, b = Vector(p), Vector(pts[k + 1]); d = b - a
            bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=radius(k / (n - 1)), radius2=radius((k + 1) / (n - 1)), depth=d.length)
            bmesh.ops.transform(bm, matrix=Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4(), verts=bm.verts); ms.append(de_bm(bm))
    return ms

def bedsheet(colliders, side, res, top, center=(0, 0), frames=90, spin=0., fold=.12):
    """Drops a square cloth over the colliders, with the cloth simulator, and returns the final mesh."""
    sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = frames; sc.frame_set(1)
    ground = item(box((center[0], center[1], -.1), (6, 6, .2)))
    # a single volume: meshes that cross each other confuse the collision and the cloth goes through the thin parts
    cols = [item(weld([m.copy() for m in colliders], .018, 2)), ground]
    for c in cols:
        c.modifiers.new('c', 'COLLISION'); c.collision.thickness_outer = .022; c.collision.thickness_inner = .10; c.collision.cloth_friction = 12
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=res, y_segments=res, size=side / 2, calc_uvs=True)
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for l in f.loops: l[uv].uv = (l.vert.co.x / side * .98 + .5, l.vert.co.y / side * .98 + .5)
    for v in bm.verts: v.co.z += .004 * mnoise.noise(v.co * 5)
    bmesh.ops.rotate(bm, matrix=Matrix.Rotation(spin, 3, 'Z'), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(*center, top), verts=bm.verts)
    o = item(de_bm(bm)); m = o.modifiers.new('t', 'CLOTH'); s = m.settings
    s.quality = 10; s.mass = .35; s.tension_stiffness = s.compression_stiffness = 18; s.shear_stiffness = 6; s.bending_stiffness = fold; s.air_damping = 1.2
    m.collision_settings.collision_quality = 5; m.collision_settings.distance_min = .015
    m.collision_settings.use_self_collision = True; m.collision_settings.self_distance_min = .010
    m.point_cache.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    a = o.modifiers.new('a', 'SMOOTH'); a.factor = .5; a.iterations = 5      # removes the jaggedness of the tight folds
    me = applied(o)
    bpy.data.objects.remove(o)
    for c in cols: bpy.data.objects.remove(c)
    sc.frame_set(1); return me

# ---------- UV, baking and export ----------
def uv_auto(ob, gutter=.0012, angle=55):
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    if not ob.data.uv_layers: ob.data.uv_layers.new(name='UV')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=gutter, correct_aspect=False)
    bpy.ops.object.mode_set(mode='OBJECT')

def bake(ob, mats, kind, side, sampleCount, filterNode=None, gutter=10, plug=False):
    sc = bpy.context.scene; sc.cycles.samples = sampleCount; sc.cycles.use_adaptive_sampling = False
    im = bpy.data.images.new('b', side, side, alpha=False, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    usedOnes = [m for m in mats if m.m.name in {s.material.name for s in ob.material_slots}]
    for m in usedOnes:
        m.modeOf(kind if kind in ('color', 'orm') else 'pbr'); m.target.image = im
        for n in m.nt.nodes: n.select = False
        m.target.select = True; m.nt.nodes.active = m.target
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    kw = dict(margin=gutter, margin_type='EXTEND', use_clear=True)
    if kind in ('color', 'orm'): bpy.ops.object.bake(type='EMIT', **kw)
    elif kind == 'normal': bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT', **kw)
    elif kind in ('dir', 'ind'): bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT' if kind == 'dir' else 'INDIRECT'}, **kw)
    elif kind == 'light': bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, **kw)
    a = np.empty(side * side * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(side, side, 4)[..., :3].copy()
    if plug: a = fillIn(a)
    for m in usedOnes: m.modeOf('pbr'); m.target.image = None
    bpy.data.images.remove(im); log('baked', ob.name, kind, side); return a

def fillIn(a):
    # Texels the bake did not reach (pure black) receive the average of their neighbors, from a pyramid of averages.
    levels = [(a, (a.max(2) > 0).astype(np.float32))]
    while levels[-1][0].shape[0] > 8:
        c, w = levels[-1]; h = c.shape[0] // 2; q = lambda x: x.reshape(h, 2, h, 2, -1).sum((1, 3))
        ws = q(w[..., None]); levels.append((q(c * w[..., None]) / np.maximum(ws, 1e-6), (ws[..., 0] > 0).astype(np.float32)))
    r = levels[-1][0]
    for c, w in levels[-2::-1]: r = np.where(w[..., None] > 0, c, r.repeat(2, 0).repeat(2, 1))
    return r.astype(np.float32)

def srgb(a): a = np.clip(a, 0, 1); return np.where(a <= .0031308, a * 12.92, 1.055 * np.power(np.maximum(a, 1e-8), 1 / 2.4) - .055)

def record(arr, name, q=90):
    h, w = arr.shape[:2]
    im = bpy.data.images.new('g', w, h, alpha=False, float_buffer=False); im.colorspace_settings.name = 'Non-Color'
    px = np.ones((h, w, 4), np.float32); px[..., :3] = np.clip(arr, 0, 1); im.pixels.foreach_set(px.ravel())
    im.file_format = 'JPEG'; im.save(filepath=os.path.join(OUT, name), quality=q); bpy.data.images.remove(im)

def blurPass(a, k=1):
    for _ in range(k):
        a = (a + np.roll(a, 1, 0) + np.roll(a, -1, 0)) / 3; a = (a + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 3
    return a

def exportMesh(me, name, extra=None, morphs=None, skin=None):
    me.calc_loop_triangles()
    nl = len(me.loops); vi = np.empty(nl, np.int32); me.loops.foreach_get('vertex_index', vi)
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    no = np.empty(nl * 3, np.float32); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3)
    uv = np.empty(nl * 2, np.float32); me.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    tr = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', tr)
    keyName = np.concatenate([vi[:, None], np.round(no * 200).astype(np.int32), np.round(uv * 32768).astype(np.int32)], 1)
    _, prim, inv = np.unique(keyName, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
    axis = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
    at = {'position': (axis(co[vi[prim]]), 3), 'normal': (axis(no[prim]), 3), 'uv': (uv[prim], 2)}
    if extra is not None: at['extra'] = (extra[vi[prim]].reshape(-1, 1), 1)
    if skin is not None: at['skinIndex'] = (skin[0][vi[prim]].astype(np.float32), 4); at['skinWeight'] = (skin[1][vi[prim]].astype(np.float32), 4)
    for k, m2 in enumerate(morphs or []):
        c2 = np.empty(len(m2.vertices) * 3, np.float32); m2.vertices.foreach_get('co', c2)
        n2 = np.empty(len(m2.vertices) * 3, np.float32); m2.vertex_normals.foreach_get('vector', n2)
        at[f'position{k+1}'] = (axis(c2.reshape(-1, 3)[vi[prim]]), 3); at[f'normal{k+1}'] = (axis(n2.reshape(-1, 3)[vi[prim]]), 3)
    cab, off = {'attrs': {}, 'n': len(prim)}, 0
    with open(os.path.join(OUT, name + '.bin'), 'wb') as f:
        for k, (a, d) in at.items():
            b = np.ascontiguousarray(a, np.float32).tobytes(); cab['attrs'][k] = [off, d]; f.write(b); off += len(b)
        cab['index'] = [off, len(tr)]; f.write(inv[tr].astype(np.uint32).tobytes())
    json.dump(cab, open(os.path.join(OUT, name + '.json'), 'w')); log('mesh', name, len(prim), 'vertices', len(tr) // 3, 'triangles')
