# Sal e Ferro: the old sailor (body with bones), the anchor and the chain link. blender -b -P art/hero.py -- preview|bake
# Frame of reference: x = right of the character, y = front, z = up. Rest pose: arms at ~40 degrees from the body.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shared import *
MODE_OF = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'preview'
sc = wipe(); random.seed(11); R = random.uniform; V = Vector
T = lambda *p: Matrix.Translation(p)

# ---------- skeleton ----------
J = {'pelvis': V((0, 0, 1.00)), 'chest': V((0, .00, 1.22)), 'neck': V((0, .015, 1.56)), 'head': V((0, .035, 1.66)), 'top': V((0, .04, 1.92))}
for s, n in ((-1, 'L'), (1, 'R')):
    J['shoulder' + n] = V((s * .236, .0, 1.490)); J['elbow' + n] = J['shoulder' + n] + V((s * .195, -.02, -.235)); J['fist' + n] = J['elbow' + n] + V((s * .165, .05, -.215)); J['tip' + n] = J['fist' + n] + V((s * .062, .022, -.082))
    J['hip' + n] = V((s * .105, .0, .95)); J['knee' + n] = V((s * .125, .025, .51)); J['ankle' + n] = V((s * .135, -.02, .09)); J['foot' + n] = V((s * .145, .20, .03))
BONES = [('pelvis', 'pelvis', 'chest'), ('chest', 'chest', 'neck'), ('head', 'head', 'top')]
for n in 'LR': BONES += [('arm' + n, 'shoulder' + n, 'elbow' + n), ('fore' + n, 'elbow' + n, 'fist' + n), ('hand' + n, 'fist' + n, 'tip' + n), ('thigh' + n, 'hip' + n, 'knee' + n), ('shin' + n, 'knee' + n, 'ankle' + n), ('foot' + n, 'ankle' + n, 'foot' + n)]
IDX = {o[0]: k for k, o in enumerate(BONES)}

# ---------- materials ----------
def leather_oilskin():
    m = Mat('oilskin'); g = m.noise(7, 8, .62); f = m.noise(38, 8, .68); r = m.strip(m.noise(16, 9, .72), .50, .64)
    color = m.mix(m.strip(g, .32, .70), (.335, .150, .020), (.165, .068, .013)); color = m.mix(m.mul(r, .75), color, (.060, .030, .012)); color = m.mix(m.mul(m.strip(m.noise(2.6, 6, .6), .46, .66), .55), color, (.085, .048, .022))
    color = m.mix(m.mul(m.strip(m.sound(m.mul(m.inv(m.strip(m.z, .9, 1.35)), .32), f), .52, .78), .72), color, (.12, .085, .055))       # grimy hem and sleeves
    salt = m.strip(m.sound(m.noise(22, 10, .74), m.mul(m.no('ShaderNodeSeparateXYZ', {0: m.no('ShaderNodeNewGeometry').outputs['Normal']}).outputs[2], .10)), .575, .74)
    color = m.mix(m.mul(salt, .42), color, (.52, .49, .44))
    rac = m.mul(m.cracks(85, .06), m.strip(m.noise(9, 5, .6), .48, .62))
    return m.end(m.dirty(color, .06, (.030, .014, .004), .8), m.mixf(salt, m.mixf(f, .26, .52), .80), 0., m.sound(m.sound(m.mul(m.noise(240, 4, .6), .16), m.mul(f, .55)), m.mul(rac, -.28)), .0022)
def fabric(name, a, b, esc=300., rug=.88, alt=.0016, checkered=0.):
    m = Mat(name); t1 = m.no('ShaderNodeTexWave', {'Vector': m.pos, 'Scale': esc / 6.28 * 1.0, 'Distortion': 1.5}, bands_direction='DIAGONAL').outputs[1]; f = m.noise(30, 8, .7)
    color = m.mix(f, a, b); salt = m.strip(m.noise(18, 10, .75), .60, .78); color = m.mix(m.mul(salt, .5), color, (.60, .58, .54))
    return m.end(m.dirty(color, .05, (.012, .010, .008), .85), rug, 0., m.sound(m.mul(t1, .5), m.mul(f, .7)), alt)
def iron(name, color, bright, rug, ox=.5, met=1., esc=1.):
    m = Mat(name); v = m.noise(26 * esc, 10, .72); p = m.noise(110 * esc, 6, .7); worn = m.strip(m.sound(m.mul(v, .5), m.mul(m.inv(m.strip(m.ao(.012), .35, .95)), -.4)), .22, .33)
    f = m.strip(m.sound(v, m.mul(m.sound(p, -.5), .3)), 1 - ox - .10, 1 - ox + .10); c = m.mix(f, m.mix(worn, color, bright), m.mix(p, (.21, .070, .020), (.075, .026, .010)))
    return m.end(m.dirty(c, .02, (.012, .008, .005), .9), m.mixf(f, rug, .84), m.mixf(f, met, .12), m.sound(m.mul(v, .9), m.mul(p, .45)), .0016)
oilskin = leather_oilskin(); la = fabric('la', (.030, .045, .066), (.060, .078, .100), 520, .92, .0022); trousers = fabric('trousers', (.036, .031, .026), (.066, .056, .045), 260, .9)
scarf = fabric('scarf', (.235, .030, .022), (.13, .016, .014), 330, .93, .0030)
m = Mat('leather'); g = m.noise(150, 5, .62); v = m.noise(24, 9, .7); leather = m.end(m.dirty(m.mix(m.strip(v, .42, .62), (.042, .021, .011), (.125, .066, .034)), .025, (.008, .005, .003)), m.mixf(m.strip(v, .42, .62), .42, .68), 0., m.sound(m.mul(g, .4), m.mul(m.cracks(42, .05), -.5)), .0016)
brass = iron('brass', (.33, .195, .062), (.78, .54, .22), .30, .34); steel = iron('steel', (.085, .080, .078), (.46, .44, .42), .36, .50); link = iron('link', (.10, .094, .09), (.52, .50, .47), .34, .46, esc=2.)
m = Mat('skin'); v = m.noise(60, 8, .65); skin = m.end(m.dirty(m.mix(v, (.34, .165, .10), (.20, .085, .050)), .02, (.05, .018, .010)), .55, 0., m.sound(m.mul(m.cracks(70, .06), -.5), m.mul(v, .5)), .0016)
m = Mat('beard'); g = m.no('ShaderNodeTexWave', {'Vector': m.vec((1, 1, .12)), 'Scale': 60., 'Distortion': 9., 'Detail': 4.}).outputs[1]; beard = m.end(m.dirty(m.mix(g, (.42, .40, .37), (.20, .185, .17)), .02), .7, 0., g, .004)
m = Mat('rope'); g = m.no('ShaderNodeTexWave', {'Vector': m.pos, 'Scale': 70., 'Distortion': 1.}, bands_direction='DIAGONAL').outputs[1]; rope = m.end(m.dirty(m.mix(m.mul(g, m.noise(40, 6, .7)), (.10, .068, .036), (.36, .27, .165)), .012), .9, 0., g, .004)
MATS = [oilskin, la, trousers, scarf, leather, brass, steel, link, skin, beard, rope]

def sphere(c, r, e=(1, 1, 1), rot=None, n=24):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=n * 2 // 3, radius=r); M = T(*c) @ ((rot or Euler()).to_matrix().to_4x4()) @ Matrix.Diagonal((*e, 1)); bmesh.ops.transform(bm, matrix=M, verts=bm.verts); return de_bm(bm)
def squash(me, f, where=None):
    """Moves each vertex along its normal, with f(position) in meters."""
    me.update(); no = [v.normal.copy() for v in me.vertices]
    for v, n in zip(me.vertices, no): v.co += n * f(v.co)
    me.update(); return me
def folds(p, a, b, radius, force):
    """Thick-fabric wrinkles concentrated at a joint: crooked rings around the a->b axis."""
    d = (b - a); L = d.length; d /= L; q = p - a; t = q.dot(d); r = q - d * t; ang = math.atan2(r.x * d.y - r.y * d.x + r.z * .4, r.z + r.x * .3 + .001)
    phase = t * 95 + 2.2 * math.sin(ang * 2 + t * 21) + 3.2 * mnoise.noise(p * 7); return force * (abs(math.sin(phase * .5)) ** .7 - .55) * math.exp(-(t / radius) ** 2)

if MODE_OF == 'flap':                                           # only the texture of the coat flaps (the mesh is cloth simulated in the game)
    W_, H_ = 1.7, .78; bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=220, y_segments=110, size=.5, calc_uvs=True); uv = bm.loops.layers.uv.verify()
    for v in bm.verts: u, w = v.co.x + .5, v.co.y + .5; v.co = V(((u - .5) * W_, 0, .28 + w * H_)); q = v.co.copy(); v.co.y = -.004 * mnoise.noise(V((q.x * 5, q.z * 2, 1))) - .0035 * math.sin(q.x * 38 + 4 * mnoise.noise(V((q.x * 3, q.z * 3, 0)))) * (1 - w) + (.004 if min(u, 1 - u) * W_ < .022 or w * H_ < .026 else 0) * -1
    for f in bm.faces:
        for l in f.loops: l[uv].uv = (l.vert.co.x / W_ + .5, (l.vert.co.z - .28) / H_)
    g = Group('flap'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.normal_update()
    if sum(f.normal.y for f in bm.faces) > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    g.add(de_bm(bm), oilskin, None, 180); g.joinAll(); record(srgb(bake(g.ob, MATS, 'color', 2048, 24)), 'flap_color.jpg', 92); record(bake(g.ob, MATS, 'normal', 2048, 8), 'flap_nor.jpg', 93); record(bake(g.ob, MATS, 'orm', 1024, 32), 'flap_orm.jpg', 92); log('end'); sys.exit()
body = Group('hero')
# ---------- coat: trunk and sleeves in a single volume ----------
trunk = [sphere((0, .005, 1.10), .20, (.98, .74, .95)), sphere((0, .02, 1.24), .215, (1.02, .80, .9)), sphere((0, .012, 1.39), .245, (1.10, .84, .78)), sphere((0, -.055, 1.44), .16, (1.35, .75, .7)), sphere((0, -.01, 1.02), .205, (1.02, .80, .55))]
trunk += capsules([(-.235, -.005, 1.478), (-.11, -.015, 1.545), (.11, -.015, 1.545), (.235, -.005, 1.478)], .104)
for n in 'LR':
    s = -1 if n == 'L' else 1
    trunk += capsules([J['shoulder' + n] + V((0, 0, -.01)), J['shoulder' + n].lerp(J['elbow' + n], .5), J['elbow' + n]], lambda t: .112 - .022 * t); trunk += capsules([J['elbow' + n], J['elbow' + n].lerp(J['fist' + n], .5), J['elbow' + n].lerp(J['fist' + n], .86)], lambda t: .089 + .003 * t)
coat = weld(trunk, .0085, 10)
def coat_rough(p):
    f = .0055 * mnoise.noise(p * 6.5) + .0030 * mnoise.noise(p * 15)
    for n in 'LR':
        o, c, u = J['shoulder' + n], J['elbow' + n], J['fist' + n]
        if abs(p.x) > .19: f += folds(p, c, u, .10, .0105) + folds(p, c, o, .10, .0090) + folds(p, c.lerp(u, .85), c, .08, .0080)
        f += .010 * math.exp(-((p - (o + V((-math.copysign(.10, p.x), .0, -.12)))).length / .10) ** 2) * math.sin(p.z * 80 + p.x * 95 + 2 * mnoise.noise(p * 6))
    if p.z < 1.32: f += .0085 * math.exp(-((p.z - 1.10) / .10) ** 2) * math.sin(p.z * 62 + 2.4 * math.sin(math.atan2(p.x, p.y) * 2) + 3 * mnoise.noise(p * 5))
    f -= .017 * math.exp(-((p.z - 1.055) / .022) ** 2) * (abs(p.x) < .28)                                                 # waist tightened by the belt
    return f
squash(coat, coat_rough); body.add(coat, oilskin, None, 180)
# double yoke over the shoulders (the little cape of raincoats), with a thick hem
def ring(fn, nv, nu, esp=.004):
    bm = bmesh.new(); g = []
    for side in (1, 0):
        for j in range(nv + 1): g.append([bm.verts.new(fn(i / nu * math.tau, j / nv, side * esp)) for i in range(nu)])
    k = nv + 1; g = g[:k] + g[k:][::-1]
    for a, b in zip(g, g[1:]):
        for i in range(nu): bm.faces.new((a[i], a[(i + 1) % nu], b[(i + 1) % nu], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return de_bm(bm)
def visor(a, t, e):
    x, y = math.sin(a), math.cos(a); o = 1 + .10 * abs(x) ** 3
    r = .086 + (.292 * o - .05 * abs(y) ** 2) * t ** .80 + e; z = 1.590 - .045 * t - (.215 + .075 * max(0, -y)) * t ** 2.2 + .030 * mnoise.noise(V((x * 5, y * 5, 3))) * t ** 6
    wave = (.013 * math.sin(a * 9 + 1.2) + .010 * math.sin(a * 14 + .4)) * t ** 2.2; r += wave + .006 * mnoise.noise(V((x * 3, y * 3, t * 5)))
    return V((x * r, y * (r * .84) - .004, z - .35 * wave + (e * .8)))
pl = ring(visor, 34, 150, .0045); body.add(pl, oilskin, None, 180)
body.add(tube([visor(i / 150 * math.tau, 1, .002) for i in range(150)], .0050, 8, True), leather, None, 180)
for a in (.0, .10, -.10): pass
# raised collar, scarf and knot
def collar(a, t, e): x, y = math.sin(a), math.cos(a); r = .100 + .030 * t + e + .006 * math.sin(a * 5) * t; return V((x * r, y * r * .95 + .010, 1.550 + (.105 + .030 * max(0, -y)) * t * (1 - .45 * max(0, y) ** 4)))
body.add(ring(collar, 10, 90, .006), oilskin, None, 180)
for k, (z, r, inc) in enumerate(((1.590, .096, .10), (1.622, .099, -.13), (1.652, .094, .07))):
    pts = [(math.sin(a) * r, math.cos(a) * r * 1.02 + .022, z + inc * .12 * math.sin(a + k) + .006 * math.sin(3 * a + k)) for a in [i / 60 * math.tau for i in range(60)]]
    me = tube(pts, lambda t, k=k: .023 + .004 * math.sin(t * 25 + k), 20, True); squash(me, lambda p: .0055 * math.sin(p.z * 230 + 3 * mnoise.noise(p * 14)) + .004 * mnoise.noise(p * 24)); body.add(me, scarf, None, 180)
# ---------- head: face in the shadow, beard, and a wide-brimmed hat drooping at the back ----------
C = J['head']
cab = weld([sphere(C + V((0, .012, .095)), .092, (.88, 1.02, 1.12)), sphere(C + V((0, .058, .040)), .062, (.95, .92, 1.0)), sphere(C + V((0, .104, .078)), .017, (.85, 1.25, 1.5)), sphere(C + V((-.031, .083, .098)), .020), sphere(C + V((.031, .083, .098)), .020), sphere(C + V((0, .088, .121)), .026, (1.9, .7, .5)), sphere(C + V((-.045, .062, .066)), .026), sphere(C + V((.045, .062, .066)), .026)], .0045, 5)
squash(cab, lambda p: -.014 * (math.exp(-((p - C - V((-.032, .108, .101))).length / .013) ** 2) + math.exp(-((p - C - V((.032, .108, .101))).length / .013) ** 2)) + .0014 * mnoise.noise(p * 60)); body.add(cab, skin, None, 180)
bb = weld([sphere(C + V((0, .076, .012)), .058, (1.05, .85, 1.1)), sphere(C + V((-.045, .052, .035)), .036), sphere(C + V((.045, .052, .035)), .036), sphere(C + V((0, .105, .048)), .024, (1.7, .8, .6)), sphere(C + V((0, .080, -.045)), .046, (.95, .8, 1.3))], .0045, 4)
squash(bb, lambda p: .0060 * math.sin(p.x * 260 + 5 * mnoise.noise(V((p.x * 9, p.y * 9, p.z * 4)))) + .005 * mnoise.noise(p * 40)); body.add(bb, beard, None, 180)
def hat(a, t, e):
    x, y = math.sin(a), math.cos(a)                       # t<.5 = crown, t>.5 = brim
    if t < .46: q = t / .46; r = .006 + .108 * math.sin(q * math.pi / 2) ** .8; z = .245 - .115 * q ** 2.4
    else:
        q = (t - .46) / .54; behind = max(0, -y); r = .114 + (.062 + .105 * behind ** 1.2 + .012 * abs(x)) * q; z = .130 - .026 * q - (.105 * behind ** 1.3 + .030 * abs(x) ** 2) * q ** 1.6 + .020 * max(0, y) ** 2 * q
        r += (.006 * math.sin(a * 5 + 1) + .012 * mnoise.noise(V((x * 4, y * 4, 1)))) * q; z += (.010 * math.sin(a * 4 + .5) + .016 * mnoise.noise(V((x * 2.4, y * 2.4, 7)))) * q
    n = mnoise.noise(V((x * r * 14, y * r * 14, z * 14))); return C + V((x * (r * .95 + e * .4), y * (r * 1.06 + e * .4) + .010, z + e + .009 * n + .010 * mnoise.noise(V((x * r * 7, y * r * 7, 5 + z * 7)))))
body.add(ring(hat, 46, 110, .0045), oilskin, None, 180); body.add(tube([hat(i / 110 * math.tau, 1, .002) for i in range(110)], .0042, 8, True), leather, None, 180); body.add(tube([hat(i / 110 * math.tau, .475, .006) for i in range(110)], .0055, 8, True), leather, None, 180)
# ---------- belt, buckle, chain wrapped around the body and lantern ----------
def belt(a, t, e): x, y = math.sin(a), math.cos(a); return V((x * (.190 + e), y * (.152 + e) + .004, 1.082 - .052 * t))
body.add(ring(belt, 5, 90, .008), leather, None, 60); body.add(box((0, .166, 1.056), (.068, .014, .062), .006, 2), brass, None, 40); body.add(box((0, .172, 1.056), (.040, .012, .034), .003, 1), leather, None, 40)
def link_mesh(L=.074, W=.026, r=.0085, ns=10, na=10):
    pts = [];
    for k in range(na): a = math.pi * k / (na - 1); pts.append((math.cos(a) * W, 0, L / 2 - W * .6 + math.sin(a) * W))
    for k in range(na): a = math.pi + math.pi * k / (na - 1); pts.append((math.cos(a) * W, 0, -(L / 2 - W * .6) + math.sin(a) * W))
    return tube(pts, r, ns, True)
def chain(pts, tick=.062, esc=1.):
    """Alternating links along a line."""
    pts = [V(p) for p in pts]; ac = [0]
    for a, b in zip(pts, pts[1:]): ac.append(ac[-1] + (b - a).length)
    n = max(2, int(ac[-1] / tick))
    def em(d):
        for k in range(len(pts) - 1):
            if d <= ac[k + 1] or k == len(pts) - 2: return pts[k].lerp(pts[k + 1], (d - ac[k]) / max(1e-6, ac[k + 1] - ac[k]))
    for k in range(n):
        a, b = em((k + .1) * ac[-1] / n), em((k + .9) * ac[-1] / n); q = (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4()
        body.add(link_mesh(), link, T(*((a + b) / 2)) @ q @ Matrix.Rotation(math.pi / 2 * (k % 2) + .4 + R(-.15, .15), 4, 'Z') @ Matrix.Scale(esc, 4), 180)
def lap(phase, z0, z1, spin, slack=0.):
    pts = []
    for i in range(90):
        a = spin * i / 89 + phase; x, y = math.sin(a), math.cos(a); t = i / 89; z = z0 + (z1 - z0) * (.5 - .5 * math.cos(t * math.tau)); r = .208 + slack + .030 * max(0, 1 - abs(z - 1.36) / .16) + .012 * max(0, (z - 1.42) / .1); pts.append((x * (r * 1.02), y * r * .80 + .006, z))
    return pts
chain(lap(math.radians(120), 1.10, 1.485, math.tau, .010)); chain(lap(math.radians(112), 1.055, 1.425, math.tau, .018))
lam = V((-.225, -.075, .985))
body.add(lathe([(0, -.085), (.036, -.085), (.040, -.075), (.040, -.052), (.030, -.046), (.030, .040), (.041, .046), (.036, .058), (.018, .072), (.016, .084), (0, .086)], 20), brass, T(*lam), 40)
for k in range(5): a = k / 5 * math.tau; body.add(tube([lam + V((.038 * math.cos(a), .038 * math.sin(a), -.055)), lam + V((.043 * math.cos(a), .043 * math.sin(a), -.002)), lam + V((.039 * math.cos(a), .039 * math.sin(a), .046))], .0030, 6), brass, None, 60)
body.add(tube([lam + V((.036 * math.cos(a), 0, .070 + .050 * math.sin(a))) for a in [math.pi * i / 14 for i in range(15)]], .0030, 6), steel, None, 60)
# ---------- closed gloved hands, with turned-up cuffs ----------
for n in 'LR':
    s = -1 if n == 'L' else 1; a, b = J['fist' + n], J['tip' + n]; d = (b - a).normalized(); lat = V((0, 1, 0)); lat = (lat - d * lat.dot(d)).normalized(); palm = d.cross(lat) * s            # palm turned to the body
    P = lambda f, l, p: a + d * f + lat * l + palm * p
    q = capsules([P(.010, 0, -.004), P(.045, .004, -.006), P(.080, .004, -.004)], lambda t: .036 - .001 * t); q += [sphere(P(.070, -.022, -.004), .026), sphere(P(.070, .026, -.004), .026)]
    for k in range(4): l = .036 - .0235 * k; q += capsules([P(.082, l, -.008), P(.112 - .004 * abs(k - 1), l, .010), P(.104, l, .036), P(.078, l, .044), P(.062, l, .034)], lambda t: .0140 - .0022 * t)
    q += capsules([P(.030, .034, .006), P(.058, .050, .026), P(.082, .040, .050), P(.092, .018, .054)], lambda t: .0165 - .003 * t)
    body.add(squash(weld(q, .0032, 6), lambda p: .0012 * mnoise.noise(p * 90)), leather, None, 180)
    c = J['elbow' + n]; ei = (a - c).normalized(); u = ei.cross(V((0, 1, 0))).normalized(); w = ei.cross(u)
    def fist(ang, t, e, a=a, ei=ei, u=u, w=w): r = .094 + .016 * (1 - t) - .020 * max(0, t - .8) * 5 + e + .003 * math.sin(ang * 6); return a + ei * (-.115 + .125 * t) + (u * math.cos(ang) + w * math.sin(ang)) * r
    body.add(ring(fist, 14, 60, .005), leather, None, 180)
    for t in (.12, .82): body.add(tube([fist(i / 60 * math.tau, t, .008) for i in range(60)], .0040, 8, True), rope, None, 180)
# shoulder guard: brass porthole on the left shoulder, with thick glass
o = J['shoulderL'] + V((-.075, .0, .035)); q = V((-.80, .06, .60)).normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()
body.add(lathe([(0, .004), (.074, .004), (.078, .012), (.084, .020), (.104, .020), (.112, .010), (.112, -.012), (.106, -.022), (0, -.022)], 48), brass, T(*o) @ q, 35)
for k in range(8): a = k / 8 * math.tau; body.add(lathe([(0, .010), (.0075, .009), (.0095, .004), (.0095, 0), (0, 0)], 6), steel, T(*o) @ q @ T(.094 * math.cos(a), .094 * math.sin(a), .019), 40)
# ---------- legs and boots ----------
pern = []
for n in 'LR': pern += capsules([J['hip' + n], J['hip' + n].lerp(J['knee' + n], .5), J['knee' + n], J['knee' + n].lerp(J['ankle' + n], .4)], lambda t: .105 - .030 * t)
pern.append(sphere((0, 0, .96), .165, (1, .82, .7)))
per = weld(pern, .0085, 7); squash(per, lambda p: .005 * mnoise.noise(p * 9) + sum(folds(p, J['knee' + n], J['hip' + n], .13, .009) * (p.x * (-1 if n == 'L' else 1) > 0) for n in 'LR')); body.add(per, trousers, None, 180)
for n in 'LR':
    s = -1 if n == 'L' else 1; t0, j0, pt = J['ankle' + n], J['knee' + n], J['foot' + n]
    b = capsules([j0 + V((0, -.008, -.075)), j0.lerp(t0, .5) + V((0, -.012, 0)), t0 + V((0, .0, .03))], lambda t: .079 - .018 * t) + [sphere(t0 + V((0, -.030, -.030)), .052, (.95, 1.1, 1))] + [sphere(t0.lerp(pt, q) + V((0, -.01, .030 - .026 * q)), .058 - .010 * q + .006 * math.sin(q * 3.1), (.92 + .16 * q, 1.2, 1.02 - .16 * q)) for q in (.12, .25, .38, .5, .62, .74, .86, .97)]
    me = weld(b, .0060, 7)
    for v in me.vertices: v.co.z = max(v.co.z, .018)
    squash(me, lambda p: (folds(p, t0 + V((0, .02, .03)), j0, .10, .0085) + .003 * mnoise.noise(p * 14)) * (p.z > .05)); body.add(me, leather, None, 180)
    def pipe(ang, t, e, j0=j0): r = .082 + .010 * t + e + .003 * math.sin(ang * 3 + s); return j0 + V((math.sin(ang) * r, math.cos(ang) * r - .008, -.115 + .060 * t))
    body.add(ring(pipe, 8, 60, .006), leather, None, 180)
    sole = [(0, -.082), (.030, -.078), (.040, -.045), (.036, .0), (.040, .07), (.050, .14), (.050, .20), (.034, .245), (0, .258)]; bm = bmesh.new(); cont = [(x, y) for x, y in sole] + [(-x, y) for x, y in sole[-2:0:-1]]
    ax = math.atan2(pt.x - t0.x, pt.y - t0.y); top = [bm.verts.new((t0.x + x * math.cos(ax) + y * math.sin(ax), t0.y + .004 + y * .98, .026)) for x, y in cont]; f = bm.faces.new(top); r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, -.024), verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.004, segments=2, affect='EDGES'); body.add(de_bm(bm), leather, None, 40)
    body.add(tube([t0 + V((math.sin(a) * .058, math.cos(a) * .066 - .004, .035 + .012 * math.cos(a))) for a in [i / 40 * math.tau for i in range(40)]], .0068, 8, True), rope, None, 180)

# ---------- anchor (shaft on the +z axis from the fist; origin where the right hand holds it) ----------
anc = Group('anchor')
def bar(pts, rx, ry, n=20, axis=V((1, 0, 0))):
    bm = bmesh.new(); an = []; pts = [V(p) for p in pts]; N = len(pts)
    for k, p in enumerate(pts):
        d = (pts[min(N - 1, k + 1)] - pts[max(0, k - 1)]).normalized(); y = d.cross(axis).normalized(); x = y.cross(d); t = k / (N - 1); a, b = (rx(t) if callable(rx) else rx), (ry(t) if callable(ry) else ry)
        an.append([bm.verts.new(p + x * a * math.copysign(abs(math.cos(q)) ** .65, math.cos(q)) + y * b * math.copysign(abs(math.sin(q)) ** .65, math.sin(q))) for q in [i / n * math.tau for i in range(n)]])
    for a, b in zip(an, an[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    for q in (an[0], an[-1]): bm.faces.new(q)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return de_bm(bm)
gas = lambda p: .0018 * mnoise.noise(p * 38) - .0035 * max(0, mnoise.noise(p * 13) - .25)
def putting(me, mat, sleek=40): squash(me, gas); anc.add(me, mat, None, sleek)
putting(bar([(0, 0, -.34 + 1.24 * k / 40) for k in range(41)], lambda t: .0165 + .0125 * t, lambda t: .0185 + .0145 * t), steel, 60)
arms = [(0, .34 * math.sin(a) * 1.02, .915 - .30 * (1 - math.cos(a)) * 1.05) for a in [math.radians(-76 + 152 * k / 56) for k in range(57)]]
putting(bar(arms, lambda t: .024 - .009 * abs(2 * t - 1) ** 2, lambda t: .037 - .016 * abs(2 * t - 1)), steel, 60)
putting(weld([sphere((0, 0, .905), .052, (.80, 1.25, .95)), sphere((0, 0, .855), .040, (.8, 1, 1.2))], .005, 6), steel, 180)
for s in (-1, 1):                                          # leaf-shaped flukes, sharpened
    a = math.radians(68); c = V((0, s * .34 * math.sin(a) * 1.02, .915 - .30 * (1 - math.cos(a)) * 1.05)); tg = V((0, s * math.cos(a) * .34, -.315 * math.sin(a))).normalized(); outside = V((0, s * math.sin(a), math.cos(a))); outside = (outside - tg * outside.dot(tg)).normalized()
    bm = bmesh.new(); L = []; perf = [(-.095, .030), (-.075, .060), (-.03, .083), (.02, .074), (.07, .043), (.115, .012), (.135, .0015)]
    for u, w_ in perf: L.append([bm.verts.new(c + tg * u + V((1, 0, 0)) * w_ * q + outside * ((.010 if abs(q) < .1 else .0015) - .018 - .010 * abs(q)) * (1 if k_ else -1) * .9 + outside * .004) for k_ in (1, 0) for q in ((-1, -.5, 0, .5, 1) if k_ else (1, .5, 0, -.5, -1))])
    for p, q in zip(L, L[1:]):
        for i in range(10): bm.faces.new((p[i], p[(i + 1) % 10], q[(i + 1) % 10], q[i]))
    bm.faces.new(L[0]); bm.faces.new(L[-1][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=3, use_grid_fill=True); putting(de_bm(bm), steel, 35)
putting(bar([(-.215 + .43 * k / 30, 0, -.245) for k in range(31)], lambda t: .013 + .006 * (1 - abs(2 * t - 1)), lambda t: .013 + .006 * (1 - abs(2 * t - 1)), axis=V((0, 0, 1))), steel, 60)      # stock
for s in (-1, 1): anc.add(sphere((s * .222, 0, -.245), .025), steel, None, 180)
anc.add(tube([(.050 * math.cos(a), 0, -.375 + .050 * math.sin(a)) for a in [i / 40 * math.tau for i in range(40)]], .0105, 14, True), link, None, 180)
helix = [(.0265 * math.cos(k * .5), .0290 * math.sin(k * .5), -.15 + .30 * k / 520) for k in range(521)]; anc.add(tube(helix, .0052, 8), rope, None, 180); anc.add(tube([(x * 1.0, y * 1.0, .50 + z * .30) for x, y, z in helix[::3]], .0055, 8), rope, None, 180)
for z in (.30, .345, .73): anc.add(lathe([(.024, -.014), (.034, -.012), (.036, 0), (.034, .012), (.024, .014)], 28), brass, T(0, 0, z), 40)

# loose link, at real scale, along z
el = Group('link'); el.add(link_mesh(ns=10, na=8), link, None, 180)
body.joinAll(); anc.joinAll(); el.joinAll(); log('faces', len(body.ob.data.polygons), len(anc.ob.data.polygons), len(el.ob.data.polygons))

if MODE_OF == 'preview':
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.22, .30, .42, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .9
    s = bpy.data.lights.new('s', 'SUN'); s.energy = 5; s.color = (1, .72, .46); s.angle = .01; o = bpy.data.objects.new('s', s); sc.collection.objects.link(o); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = V((.75, .35, -.42)).to_track_quat('-Z', 'Y')
    item(box((0, 0, -.05), (30, 30, .1))); anc.ob.location = (.78, 0, .45); el.ob.location = (.4, .4, .3)
    d2 = body.ob.copy(); d2.data = body.ob.data; sc.collection.objects.link(d2); d2.location = (-1.15, 0, 0); d2.rotation_euler = (0, 0, math.radians(150)); d3 = d2.copy(); sc.collection.objects.link(d3); d3.location = (-2.2, 0, 0); d3.rotation_euler = (0, 0, math.radians(-105))
    sc.render.resolution_x, sc.render.resolution_y = 1500, 900; sc.cycles.samples = 28; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast' if 'AgX - Medium High Contrast' in [] else 'None'
    cam = bpy.data.cameras.new('c'); oc = bpy.data.objects.new('c', cam); sc.collection.objects.link(oc); sc.camera = oc
    for name, p, al, le in (('h1', (-.7, -4.6, 1.35), (-.7, 0, .98), 46), ('h2', (.55, -1.5, 1.95), (0, 0, 1.38), 42)):
        cam.lens = le; oc.location = p; oc.rotation_mode = 'QUATERNION'; oc.rotation_quaternion = (V(al) - V(p)).to_track_quat('-Z', 'Y'); sc.render.filepath = os.path.join(HERE, '..', 'out', name + '.png'); bpy.ops.render.render(write_still=True); log('render', name)
else:
    # weights: each vertex belongs to the closest bones, with a soft transition at the joints; rigid parts follow a single bone
    json.dump({'joints': {k: [v.x, v.z, -v.y] for k, v in J.items()}, 'bones': BONES}, open(os.path.join(OUT, 'skeleton.json'), 'w'))
    me = body.ob.data; nv = len(me.vertices); P = np.empty(nv * 3, np.float32); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3)
    D = np.zeros((nv, len(BONES)), np.float32)
    for k, (n, a, b) in enumerate(BONES):
        a, b = np.array(J[a]), np.array(J[b]); ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1); D[:, k] = np.linalg.norm(P - a - t[:, None] * ab, axis=1)
    radius = np.array([.17 if n == 'pelvis' else .21 if n == 'chest' else .13 if n == 'head' else .10 if n.startswith(('arm', 'thigh')) else .075 for n, *_ in BONES]); Q = D / radius
    x, z = P[:, 0], P[:, 2]
    for k, (n, *_) in enumerate(BONES):                    # one side never pulls the other
        if n.endswith('L') and n != 'pelvis': Q[:, k] += np.clip((x + .02) * 40, 0, 9)
        if n.endswith('R'): Q[:, k] += np.clip((.02 - x) * 40, 0, 9)
        if n.startswith(('arm', 'fore', 'hand')): Q[:, k] += np.clip((.17 - np.abs(x)) * 30, 0, 9)
        if n.startswith(('thigh', 'shin', 'foot')) and n != 'pelvis' and n != 'chest': Q[:, k] += np.clip((z - .98) * 30, 0, 9)
        if n == 'head': Q[:, k] += np.clip((1.64 - z) * 25, 0, 9)
        if n in ('chest', 'pelvis'): Q[:, k] += np.clip((z - 1.665) * 60, 0, 9)
        if n == 'pelvis': Q[:, k] += np.clip((np.abs(x) - .24) * 40, 0, 9)
    W = np.exp(-(Q - Q.min(1, keepdims=True)) * 7.); W[W < .02] = 0
    # small islands (rivets, buckle, lantern, links) become rigid
    import collections
    pai = np.arange(nv); 
    def root(i):
        while pai[i] != i: pai[i] = pai[pai[i]]; i = pai[i]
        return i
    for e in me.edges: a, b = root(e.vertices[0]), root(e.vertices[1]); pai[a] = b
    rz = np.array([root(i) for i in range(nv)])
    for r in np.unique(rz):
        s_ = np.where(rz == r)[0]; ext = P[s_].max(0) - P[s_].min(0)
        if ext.max() < .24: W[s_] = W[s_].mean(0)
    W /= W.sum(1, keepdims=True); order = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, order, 1); w4 /= w4.sum(1, keepdims=True); np.savez(os.path.join(HERE, '..', 'out', 'weights.npz'), i=order, w=w4)
    for g, l in ((body, 4096), (anc, 2048), (el, 256)):
        for q in (body, anc, el): q.ob.location.x = 0 if q is g else 30
        bpy.context.view_layer.update(); uv_auto(g.ob, .0016 if g is body else .004)
        record(srgb(bake(g.ob, MATS, 'color', l, 24)), g.name + '_color.jpg', 92); record(bake(g.ob, MATS, 'normal', l, 8), g.name + '_nor.jpg', 93); record(bake(g.ob, MATS, 'orm', l // 2 if g is body else l, 48), g.name + '_orm.jpg', 92)
        exportMesh(g.ob.data, g.name, skin=(order, w4) if g is body else None)
log('end')
