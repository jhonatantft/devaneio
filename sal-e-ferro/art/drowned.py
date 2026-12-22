# Sal e Ferro: the drowned: bodies of salt and coral made of rigid pieces that come loose and break. blender -b -P art/drowned.py -- preview|bake
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shared import *
MODE_OF = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'preview'
sc = wipe(); random.seed(23); R = random.uniform; V = Vector; T = lambda *p: Matrix.Translation(p)

def skeleton(wid=1., curve=.0):
    J = {'pelvis': V((0, 0, .98)), 'chest': V((0, .02, 1.20)), 'neck': V((0, .05 + curve, 1.50)), 'head': V((0, .10 + curve, 1.58)), 'top': V((0, .13 + curve, 1.84))}
    for s, n in ((-1, 'L'), (1, 'R')):
        J['shoulder' + n] = V((s * .235 * wid, .02 + curve * .6, 1.43)); J['elbow' + n] = J['shoulder' + n] + V((s * .17, -.02, -.27)); J['fist' + n] = J['elbow' + n] + V((s * .13, .06, -.27)); J['tip' + n] = J['fist' + n] + V((s * .05, .03, -.15))
        J['hip' + n] = V((s * .115 * wid, 0, .93)); J['knee' + n] = V((s * .14 * wid, .04, .50)); J['ankle' + n] = V((s * .15 * wid, -.03, .09)); J['foot' + n] = V((s * .16 * wid, .17, .03))
    return J
BONES = [('pelvis', 'pelvis', 'chest'), ('chest', 'chest', 'neck'), ('head', 'head', 'top')]
for n in 'LR': BONES += [('arm' + n, 'shoulder' + n, 'elbow' + n), ('fore' + n, 'elbow' + n, 'fist' + n), ('hand' + n, 'fist' + n, 'tip' + n), ('thigh' + n, 'hip' + n, 'knee' + n), ('shin' + n, 'knee' + n, 'ankle' + n), ('foot' + n, 'ankle' + n, 'foot' + n)]
IDX = {o[0]: k for k, o in enumerate(BONES)}

# ---------- materials: the blue channel of the ORM holds the glow of the water embers in the gaps, not metal ----------
def nz(m): return m.no('ShaderNodeSeparateXYZ', {0: m.no('ShaderNodeNewGeometry').outputs['Normal']}).outputs[2]
def mat_salt():
    m = Mat('salt'); g = m.noise(5, 9, .62); f = m.noise(45, 9, .70); cr = m.no('ShaderNodeTexVoronoi', {'Vector': m.pos, 'Scale': 62.}, feature='F1', distance='CHEBYCHEV').outputs[0]
    color = m.mix(m.strip(g, .36, .64), (.60, .58, .54), (.36, .37, .36)); color = m.mix(m.mul(m.strip(m.noise(11, 9, .7), .50, .66), .8), color, (.20, .155, .105)); color = m.mix(m.mul(m.strip(f, .52, .7), .4), color, (.70, .69, .66))
    a = m.sound(m.mul(f, .8), m.mul(cr, .55)); return m.end(m.dirty(color, .09, (.030, .040, .040), .9), m.mixf(f, .52, .86), 0., a, .0060)
def mat_coral():
    m = Mat('coral'); d = m.no('ShaderNodeTexVoronoi', {'Vector': m.pos, 'Scale': 75.}).outputs[0]; g = m.noise(6, 8, .6); p = m.strip(d, .12, .42)
    color = m.mix(m.strip(g, .38, .62), (.27, .085, .060), (.10, .115, .105)); color = m.mix(m.mul(m.inv(p), .8), color, (.018, .022, .022)); color = m.mix(m.mul(m.strip(m.noise(16, 9, .7), .55, .68), .7), color, (.58, .56, .50))
    return m.end(m.dirty(color, .06, (.012, .016, .018), .9), .72, 0., m.sound(m.mul(p, .9), m.mul(m.noise(120, 5), .3)), .0060)
def mat_core():
    m = Mat('core'); f = m.noise(28, 9, .7)
    def gap(esc, wid, tr):
        w = m.no('ShaderNodeVectorMath', {0: m.pos, 1: m.no('ShaderNodeVectorMath', {0: m.no('ShaderNodeTexNoise', {'Vector': m.pos, 'Scale': 14., 'Detail': 4.}).outputs[1], 1: (tr, tr, tr)}, operation='MULTIPLY').outputs[0]}, operation='ADD').outputs[0]
        return m.inv(m.strip(m.no('ShaderNodeTexVoronoi', {'Vector': w, 'Scale': esc}, feature='DISTANCE_TO_EDGE').outputs[0], 0., wid))
    where = m.strip(m.noise(4.2, 3, .5), .47, .63); br = m.op('MAXIMUM', m.mul(gap(6.5, .055, .07), where), m.mul(m.mul(gap(17., .06, .04), .55), m.strip(m.noise(5.5, 3, .5, None, .4), .55, .68)))
    color = m.mix(f, (.034, .042, .044), (.105, .108, .098)); color = m.mix(m.mul(m.strip(m.noise(9, 9, .7), .47, .63), .85), color, (.44, .43, .39))
    return m.end(m.dirty(color, .07, (.006, .010, .012), .9), m.mixf(f, .28, .62), br, m.sound(m.mul(f, .7), m.mul(br, -.9)), .0075)
def mat_barnacle():
    m = Mat('barnacle'); g = m.no('ShaderNodeTexWave', {'Vector': m.pos, 'Scale': 45., 'Distortion': 4.}).outputs[1]; return m.end(m.dirty(m.mix(g, (.58, .55, .48), (.30, .27, .22)), .02, (.02, .02, .018), .9), .8, 0., g, .002)
def mat_plank():
    m = Mat('plank'); g = m.noise(1, 9, .62, m.vec((70, 70, 5)), 1.4); f = m.noise(20, 8, .7); color = m.mix(g, (.050, .034, .022), (.17, .125, .085)); color = m.mix(m.mul(m.strip(f, .52, .68), .7), color, (.46, .44, .40)); return m.end(m.dirty(color, .05, (.008, .008, .007), .9), .85, 0., g, .006)
def mat_iron():
    m = Mat('rust'); f = m.noise(26, 10, .72); return m.end(m.dirty(m.mix(f, (.045, .026, .018), (.21, .078, .026)), .03, (.01, .007, .005), .9), .8, 0., f, .0035)
salt, coral, core, barnacle, plank, ferr = mat_salt(), mat_coral(), mat_core(), mat_barnacle(), mat_plank(), mat_iron(); MATS = [salt, coral, core, barnacle, plank, ferr]

def sphere(c, r, e=(1, 1, 1), n=20):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=n * 2 // 3, radius=r); bmesh.ops.transform(bm, matrix=T(*c) @ Matrix.Diagonal((*e, 1)), verts=bm.verts); return de_bm(bm)
def squash(me, f):
    me.update(); no = [v.normal.copy() for v in me.vertices]
    for v, n in zip(me.vertices, no): v.co += n * f(v.co, n)
    me.update(); return me
def stone(p, s=0., g=.028, m=.013):
    """Rock relief: broken planes + grit."""
    q = p + V((s, s * 1.7, -s)); c, _ = mnoise.voronoi(q * 7.5); return -g * min(1, (c[1] - c[0]) < .10) * (1 - (c[1] - c[0]) / .10) + m * mnoise.noise(q * 9) + .006 * mnoise.noise(q * 24) + g * .5 * mnoise.cell(q * 6)
def slices(me, n=7, f=.86, s=0):
    """Cuts the piece with planes, to make it look like broken crystal."""
    bm = bmesh.new(); bm.from_mesh(me); c = sum((v.co for v in bm.verts), V()) / len(bm.verts); rd = random.Random(s)
    for _ in range(n):
        d = V((rd.gauss(0, 1), rd.gauss(0, 1), rd.gauss(0, 1))).normalized(); alc = max((v.co - c).dot(d) for v in bm.verts); r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=c + d * alc * rd.uniform(f - .10, f + .06), plane_no=d, clear_outer=True)
        bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary])
    bmesh.ops.triangulate(bm, faces=bm.faces); return de_bm(bm)

class Creature:
    """Each piece is a rigid body: the piece index goes in 'extra'; bone, center and size go to the json."""
    def __init__(s, name, J): s.g, s.J, s.pieces, s.name = Group(name), J, [], name
    def piece(s, bone, parts_, shell=False):
        k = len(s.pieces); pts = []
        for me, mat, sleek in parts_:
            ob = s.g.add(me, mat, None, sleek); a = me.attributes.new('piece', 'INT', 'POINT'); a.data.foreach_set('value', [k] * len(me.vertices)); pts += [v.co.copy() for v in me.vertices]
        lo = V([min(p[i] for p in pts) for i in range(3)]); hi = V([max(p[i] for p in pts) for i in range(3)]); c = (lo + hi) / 2
        s.pieces.append({'bone': IDX[bone], 'c': [c.x, c.z, -c.y], 'h': [(hi.x - lo.x) / 2, (hi.z - lo.z) / 2, (hi.y - lo.y) / 2], 'shell': shell})
    def limb(s, bone, a, b, ra, rb, sem, voxel=.013, extra=()):
        a, b = V(a), V(b); me = weld(capsules([a, a.lerp(b, .35), a.lerp(b, .7), b], lambda t: (ra + (rb - ra) * t) * (1 + .22 * math.sin(t * math.pi))) + list(extra), voxel, 3)
        squash(me, lambda p, n: stone(p, sem)); s.piece(bone, [(me, core, 38)])
    def crust(s, bone, c, r, e, sem, mat=None, barnacles=5, thorns=0, voxel=.013, turnDir=None, cut=6):
        c = V(c); me = weld([slices(sphere(c, r, e, 24), cut, .84, sem * 13 + 1)], voxel, 1); squash(me, lambda p, n: stone(p, sem * 3.1, .020, .010)); parts_ = [(me, mat or salt, 34)]
        vs = [v for v in me.vertices if turnDir is None or v.normal.dot(V(turnDir)) > .25] or list(me.vertices); rd = random.Random(sem * 7)
        for _ in range(barnacles):
            v = rd.choice(vs); q = v.normal.to_track_quat('Z', 'Y').to_matrix().to_4x4(); t = rd.uniform(.010, .026) * (r / .14) ** .5; parts_.append((lathe([(t, -.3 * t), (t * .92, .35 * t), (t * .55, t), (t * .42, t * .98), (t * .30, .3 * t), (0, .25 * t)], 9), barnacle, 50)); parts_[-1][0].transform(T(*(v.co - v.normal * t * .1)) @ q)
        for _ in range(thorns):                          # pointed salt crystals
            v = rd.choice(vs); d = (v.normal + V((rd.gauss(0, .35), rd.gauss(0, .35), rd.gauss(0, .35) + .2))).normalized(); L = rd.uniform(.07, .19) * (r / .14); w = L * rd.uniform(.14, .24); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=w, radius2=w * .72, depth=L); top = [f for f in bm.faces if f.normal.z > .9]; r_ = bmesh.ops.poke(bm, faces=top)
            for x in r_['verts']: x.co.z += w * 1.3
            me2 = de_bm(bm); me2.transform(T(*(v.co + d * L * .30)) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()); parts_.append((me2, salt, 20))
        s.piece(bone, parts_, True)
    def branch(s, p, d, L, g, prof, rd):
        """Branched coral."""
        p, d = V(p), V(d).normalized(); pts = [p]; dd = d.copy()
        for _ in range(5): dd = (dd + V((rd.gauss(0, .22), rd.gauss(0, .22), rd.gauss(0, .18) + .10))).normalized(); pts.append(pts[-1] + dd * L / 5)
        ms = [(tube(pts, lambda t: g * (1 - .5 * t), 8), coral, 180)]
        if prof: 
            for _ in range(rd.choice((2, 2, 3))): ms += s.branch(pts[rd.randint(2, 5)], dd + V((rd.gauss(0, .9), rd.gauss(0, .9), rd.gauss(0, .5) + .2)), L * rd.uniform(.5, .8), g * .66, prof - 1, rd)
        return ms

def skullTop(J, sem, esc=1.):
    c = J['head'].lerp(J['top'], .45); e = esc
    b = [sphere(c + V((0, -.01, .02)) * e, .098 * e, (.92, 1.08, 1.02)), sphere(c + V((0, .062, -.055)) * e, .058 * e, (1, .95, .9)), sphere(c + V((0, .055, -.125)) * e, .045 * e, (1.05, 1.1, .7)), sphere(c + V((-.052, .062, -.028)) * e, .032 * e), sphere(c + V((.052, .062, -.028)) * e, .032 * e)]; me = weld(b, .0065 * e, 3)
    ol = [c + V((q * .040, .104, .012)) * e for q in (-1, 1)]; na = c + V((0, .125, -.035)) * e; bo = c + V((0, .118, -.092)) * e
    squash(me, lambda p, n: -.050 * e * sum(math.exp(-((p - o).length / (.027 * e)) ** 2) for o in ol) - .025 * e * math.exp(-((p - na).length / (.014 * e)) ** 2) - .045 * e * math.exp(-(((p.x - bo.x) / (.040 * e)) ** 2 + ((p.y - bo.y) / (.05 * e)) ** 2 + ((p.z - bo.z) / (.012 * e)) ** 2)) + .35 * stone(p, sem, .018 * e, .010 * e)); return me, ol

def tiny(name='drowned'):
    J = skeleton(1., .06); c = Creature(name, J); rd = random.Random(5)
    # core: the cracked body that glows
    c.piece('pelvis', [(squash(weld([sphere((0, 0, .97), .155, (1.12, .88, .8)), sphere((0, .01, 1.09), .135, (1, .82, 1.1))], .013, 3), lambda p, n: stone(p, 1)), core, 38)])
    cx = [sphere((0, .03, 1.30), .195, (1.05, .84, 1.0)), sphere((0, .03, 1.42), .185, (1.32, .86, .72))] + capsules([J['shoulderL'], J['neck'] + V((0, 0, -.05)), J['shoulderR']], .080) + capsules([J['neck'] + V((0, 0, -.04)), J['head'] + V((0, .02, .05))], .052); me = weld(cx, .013, 3)
    def ribs(p, n): f = max(0, p.y - .03) * 9 * math.exp(-((p.z - 1.27) / .13) ** 2); return stone(p, 2) - .024 * min(1, f) * max(0, math.sin(p.z * 118 + abs(p.x) * 13))
    c.piece('chest', [(squash(me, ribs), core, 38)])
    cr, ol = skullTop(J, 3); c.piece('head', [(cr, core, 45)] + [(sphere(o + V((0, -.034, 0)), .014), core, 180) for o in ol])
    for s, n in ((-1, 'L'), (1, 'R')):
        g = 1.25 if n == 'R' else .92                      # right arm swollen with salt, like a club
        c.limb('arm' + n, J['shoulder' + n], J['elbow' + n], .088 * g, .070 * g, 4 + s); c.limb('fore' + n, J['elbow' + n], J['fist' + n], .074 * g, .062 * g, 6 + s)
        a, b = J['fist' + n], J['tip' + n]; d = (b - a).normalized(); l = V((0, 1, 0)); l = (l - d * l.dot(d)).normalized(); hand = capsules([a, a.lerp(b, .6)], .046 * g)
        for k in range(4): q = a.lerp(b, .55) + l * (.040 - .027 * k); hand += capsules([q, q + d * .055 + l * (.012 - .008 * k), q + d * (.120 + R(-.02, .02)) - V((s * .035, 0, 0))], lambda t: .0165 - .010 * t)
        c.piece('hand' + n, [(squash(weld(hand, .0075, 1), lambda p, n_: .4 * stone(p, 8)), core, 38)])
        c.limb('thigh' + n, J['hip' + n], J['knee' + n], .108, .078, 9 + s); c.limb('shin' + n, J['knee' + n], J['ankle' + n], .080, .056, 12 + s)
        c.piece('foot' + n, [(squash(weld(capsules([J['ankle' + n], J['ankle' + n].lerp(J['foot' + n], .5), J['foot' + n] + V((0, 0, .012))], lambda t: .055 - .008 * t), .010, 2), lambda p, n_: .5 * stone(p, 14)), core, 38)])
    # crust: plates of salt and coral that come loose with the blows
    c.crust('chest', (.02, -.075, 1.37), .205, (1.05, .62, .95), 21, None, 12, 7, turnDir=(0, -1, .5)); c.crust('chest', (-.115, .115, 1.36), .115, (1, .55, 1.1), 22, None, 6, 2, turnDir=(0, 1, 0)); c.crust('pelvis', (.06, .02, 1.0), .150, (1.05, .92, .62), 23, coral, 8, 0, turnDir=(1, 0, 0))
    c.crust('armR', J['shoulderR'] + V((.035, 0, .035)), .148, (1.05, 1, .85), 24, None, 9, 6, turnDir=(.5, 0, 1)); c.crust('foreR', J['elbowR'].lerp(J['fistR'], .62), .118, (.95, 1.0, 1.35), 25, None, 9, 6, turnDir=(1, 0, -.2)); c.crust('armL', J['shoulderL'] + V((-.02, 0, .02)), .108, (1, 1, .9), 26, coral, 6, 0, turnDir=(-1, 0, 1)); c.crust('foreL', J['elbowL'].lerp(J['fistL'], .3), .080, (1, 1, 1.4), 27, None, 5, 1, turnDir=(-1, 0, 0))
    c.crust('thighL', J['hipL'].lerp(J['kneeL'], .42) + V((-.02, .02, 0)), .108, (1, 1, 1.55), 28, None, 7, 0, turnDir=(-1, .5, 0)); c.crust('shinR', J['kneeR'].lerp(J['ankleR'], .25) + V((0, .02, 0)), .094, (1, 1, 1.6), 29, None, 6, 1, turnDir=(.5, 1, 0))
    c.crust('thighR', J['hipR'].lerp(J['kneeR'], .35) + V((.03, -.02, 0)), .125, (1, 1, 1.35), 81, None, 7, 2, turnDir=(1, 0, 0)); c.crust('shinL', J['kneeL'].lerp(J['ankleL'], .45), .088, (1, 1, 1.7), 82, coral, 5, 0, turnDir=(-1, .3, 0)); c.crust('chest', (.09, .12, 1.24), .105, (1.1, .5, .8), 83, coral, 5, 0, turnDir=(0, 1, 0))
    tp = J['top']; cab = [m for k in range(5) for m in c.branch(tp + V((rd.uniform(-.05, .05), -.05 + rd.uniform(-.05, .03), -.035)), (rd.gauss(0, .7), -.35 + rd.gauss(0, .4), 1), .15, .017, 2, rd)]; c.piece('head', [(squash(weld([slices(sphere(tp + V((.02, -.05, -.065)), .092, (1.05, 1.05, .75)), 5, .86, 3)], .010, 1), lambda p, n: .7 * stone(p, 31)), coral, 36)] + cab, True)
    return c

def isBoss(name='bosun'):
    """The Bosun: ship planking as a cuirass, a mast stump on the right arm. Modeled at 1.8 m and scaled in the game."""
    J = skeleton(1.38, .10); c = Creature(name, J); rd = random.Random(9)
    c.piece('pelvis', [(squash(weld([sphere((0, 0, .97), .185, (1.1, .85, .75)), sphere((0, .01, 1.09), .165, (1.1, .85, .95))], .013, 3), lambda p, n: stone(p, 41)), core, 38)])
    cx = [sphere((0, .05, 1.30), .25, (1.10, .85, .85)), sphere((0, .04, 1.40), .22, (1.45, .9, .72))] + capsules([J['shoulderL'], J['neck'] + V((0, 0, -.05)), J['shoulderR']], .125) + capsules([J['neck'] + V((0, 0, -.04)), J['head'] + V((0, .02, .05))], .075); me = weld(cx, .013, 3); c.piece('chest', [(squash(me, lambda p, n: stone(p, 42, .036, .016)), core, 38)])
    cr, ol = skullTop(J, 43, 1.0); c.piece('head', [(cr, core, 45)] + [(sphere(o + V((0, -.034, 0)), .015), core, 180) for o in ol])
    for s, n in ((-1, 'L'), (1, 'R')):
        g = 1.55 if n == 'R' else 1.35; c.limb('arm' + n, J['shoulder' + n], J['elbow' + n], .085 * g, .066 * g, 44 + s); c.limb('fore' + n, J['elbow' + n], J['fist' + n], .070 * g, .062 * g, 46 + s)
        a, b = J['fist' + n], J['tip' + n]; d = (b - a).normalized(); l = V((0, 1, 0)); l = (l - d * l.dot(d)).normalized(); hand = capsules([a, a.lerp(b, .6)], .062 * g)
        for k in range(4): q = a.lerp(b, .6) + l * (.060 - .040 * k) * 1.2; hand += capsules([q, q + d * .07, q + d * .115 - V((s * .05, 0, 0))], lambda t: .027 - .012 * t)
        c.piece('hand' + n, [(squash(weld(hand, .009, 1), lambda p, n_: .5 * stone(p, 48)), core, 38)])
        c.limb('thigh' + n, J['hip' + n], J['knee' + n], .125, .092, 49 + s); c.limb('shin' + n, J['knee' + n], J['ankle' + n], .092, .072, 52 + s)
        c.piece('foot' + n, [(squash(weld(capsules([J['ankle' + n], J['ankle' + n].lerp(J['foot' + n], .5), J['foot' + n] + V((0, 0, .02))], .072), .011, 2), lambda p, n_: .5 * stone(p, 54)), core, 38)])
    def planks(c0, u, v, n, L, wid, esp, curve):
        """Piece of hull: curved planks held by iron ribs."""
        c0, u, v = V(c0), V(u).normalized(), V(v).normalized(); w = u.cross(v); ps = []
        for k in range(n):
            y = (k - (n - 1) / 2) * wid * 1.03; l0, l1 = -L * rd.uniform(.34, .56), L * rd.uniform(.34, .56); bm = bmesh.new(); an = []
            for i in range(9):
                t = l0 + (l1 - l0) * i / 8; h = -curve * (t * t + y * y * .7); o = c0 + u * t + v * y + w * h; ww = wid / 2 * (1 if 0 < i < 8 else .86); jt = rd.uniform(-.012, .012) * (i in (0, 8)); an.append([bm.verts.new(o + v * ww * a_ + w * esp * b_ + u * jt) for a_, b_ in ((-1, -.5), (1, -.5), (1, .5), (-1, .5))])
            for a_, b_ in zip(an, an[1:]):
                for i in range(4): bm.faces.new((a_[i], a_[(i + 1) % 4], b_[(i + 1) % 4], b_[i]))
            bm.faces.new(an[0]); bm.faces.new(an[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.004, segments=1, affect='EDGES'); me = de_bm(bm); squash(me, lambda p, n_: .004 * mnoise.noise(p * 20)); ps.append((me, plank, 30))
        for q in (-.24, .24):
            pts = [c0 + u * L * q + v * y + w * (esp * .75 - curve * ((L * q) ** 2 + y * y * .7)) for y in [(-.56 + 1.12 * i / 12) * n * wid for i in range(13)]]; ps.append((tube(pts, .014, 6), ferr, 40)); ps += [(sphere(p + w * .010, .014), ferr, 180) for p in pts[1::3]]
        return ps
    oD, oE = J['shoulderR'], J['shoulderL']
    c.piece('armR', planks(oD + V((.075, 0, .125)), (0, 1, 0), (-.80, 0, .60), 5, .46, .090, .026, 1.25), True); c.piece('armL', planks(oE + V((-.075, 0, .115)), (0, -1, 0), (.80, 0, .60), 4, .40, .088, .026, 1.3), True); c.piece('chest', planks((.03, .275, 1.29), (.10, .10, 1), (1, 0, 0), 7, .50, .080, .024, 1.7), True)
    c.crust('chest', (0, -.12, 1.42), .285, (1.20, .66, .85), 61, None, 18, 12, turnDir=(0, -1, .6)); c.crust('pelvis', (-.05, .02, 1.0), .205, (1.10, .95, .55), 62, coral, 10, 0)
    # mast stump with iron rings, fused to the right hand
    a, b = J['fistR'], J['tip' + 'R']; d = (b - a).normalized(); axis = V((0, 1, -.12)).normalized(); o = a.lerp(b, .7); mast = bar = []
    pts = [o + axis * (-.42 + 1.52 * i / 24) for i in range(25)]; me = tube(pts, lambda t: .062 + .040 * t, 20); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .03], cuts=1, use_grid_fill=True); me = de_bm(bm); squash(me, lambda p, n_: .010 * mnoise.noise(V((p.x * 26, p.y * 4, p.z * 26))) + .006 * mnoise.noise(p * 14)); ps = [(me, plank, 40)]
    q = axis.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    for t, r in ((.50, .098), (.80, .106), (1.04, .112)): ps.append((lathe([(r - .010, -.035), (r + .006, -.035), (r + .006, .035), (r - .010, .035), (r - .010, -.035)], 24), ferr, 40)); ps[-1][0].transform(T(*(o + axis * t)) @ q)
    for k in range(9): an = rd.uniform(0, 6.28); t = rd.uniform(.72, 1.06); u = axis.orthogonal().normalized(); v = axis.cross(u); dd = u * math.cos(an) + v * math.sin(an); ps.append((tube([o + axis * t + dd * .08, o + axis * t + dd * .17 + V((0, 0, rd.uniform(-.02, .02)))], lambda t_: .011 * (1 - .7 * t_), 6), ferr, 40))
    c.piece('handR', ps); c.crust('foreL', J['elbowL'].lerp(J['fistL'], .5), .150, (1, 1, 1.25), 64, None, 9, 5, turnDir=(-1, 0, 0)); c.crust('thighR', J['hipR'].lerp(J['kneeR'], .45), .160, (1, 1, 1.4), 65, None, 8, 2, turnDir=(1, .5, 0)); c.crust('shinL', J['kneeL'].lerp(J['ankleL'], .3), .130, (1, 1, 1.5), 66, coral, 8, 0, turnDir=(-1, .5, 0)); c.crust('thighL', J['hipL'].lerp(J['kneeL'], .5), .150, (1, 1, 1.3), 67, None, 6, 0, turnDir=(-1, .5, 0))
    c.crust('foreR', J['elbowR'].lerp(J['fistR'], .45), .165, (1, 1, 1.2), 84, None, 9, 3, turnDir=(1, 0, 0)); c.crust('armL', J['shoulderL'].lerp(J['elbowL'], .55), .150, (1, 1, 1.1), 85, coral, 6, 0, turnDir=(-1, 0, 0)); c.crust('shinR', J['kneeR'].lerp(J['ankleR'], .4), .135, (1, 1, 1.5), 86, None, 6, 1, turnDir=(1, .5, 0)); c.crust('chest', (-.17, .13, 1.45), .15, (1.1, .7, .8), 87, None, 8, 4, turnDir=(-.3, 1, .4))
    tp = J['top']; cab = [m for k in range(9) for m in c.branch(tp + V((rd.uniform(-.075, .075), -.05 + rd.uniform(-.06, .03), -.045)), (rd.gauss(0, .9), -.3 + rd.gauss(0, .5), 1), .20, .021, 2, rd)]; c.piece('head', [(squash(weld([slices(sphere(tp + V((0, -.05, -.06)), .108, (1.1, 1.05, .75)), 5, .86, 8)], .010, 1), lambda p, n: .7 * stone(p, 71)), coral, 36)] + cab, True)
    return c

CR = [tiny(), isBoss()]
for c in CR: c.g.joinAll(); log(c.name, len(c.pieces), 'pieces', len(c.g.ob.data.polygons), 'faces')
if MODE_OF == 'preview':
    for m in (core,):                                    # in the preview, lights up the gaps
        b = [n for n in m.nt.nodes if n.type == 'BSDF_PRINCIPLED'][0]; l = b.inputs['Metallic'].links[0].from_socket; m.nt.links.remove(b.inputs['Metallic'].links[0]); b.inputs['Metallic'].default_value = 0; m.nt.links.new(m.mul(l, 7.), b.inputs['Emission Strength']); b.inputs['Emission Color'].default_value = (.08, .85, .62, 1)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.16, .22, .32, 1)
    s = bpy.data.lights.new('s', 'SUN'); s.energy = 4; s.color = (1, .72, .46); s.angle = .01; o = bpy.data.objects.new('s', s); sc.collection.objects.link(o); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = V((.75, -.45, -.45)).to_track_quat('-Z', 'Y')
    item(box((0, 0, -.05), (30, 30, .1))); A, B = CR[0].g.ob, CR[1].g.ob; B.scale = (1.75,) * 3; B.location = (2.1, .6, 0); B.rotation_euler = (0, 0, math.radians(160)); A.rotation_euler = (0, 0, math.radians(195)); A2 = A.copy(); sc.collection.objects.link(A2); A2.location = (-1.25, 0, 0); A2.rotation_euler = (0, 0, math.radians(35))
    sc.render.resolution_x, sc.render.resolution_y = 1500, 900; sc.cycles.samples = 28; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'; cam = bpy.data.cameras.new('c'); cam.lens = 36; oc = bpy.data.objects.new('c', cam); sc.collection.objects.link(oc); sc.camera = oc
    p, al = (.5, -6.2, 1.6), (.65, 0, 1.45); oc.location = p; oc.rotation_mode = 'QUATERNION'; oc.rotation_quaternion = (V(al) - V(p)).to_track_quat('-Z', 'Y'); sc.render.filepath = os.path.join(HERE, '..', 'out', 'a1.png'); bpy.ops.render.render(write_still=True); log('render')
else:
    for c, l in zip(CR, (2048, 3072)):
        for q in CR: q.g.ob.location.x = 0 if q is c else 30
        bpy.context.view_layer.update(); ob = c.g.ob; uv_auto(ob, .003); record(srgb(bake(ob, MATS, 'color', l, 24)), c.name + '_color.jpg', 92); record(bake(ob, MATS, 'normal', l, 8), c.name + '_nor.jpg', 93); record(bake(ob, MATS, 'orm', l, 32), c.name + '_orm.jpg', 93)
        ex = np.empty(len(ob.data.vertices), np.int32); ob.data.attributes['piece'].data.foreach_get('value', ex); exportMesh(ob.data, c.name, ex.astype(np.float32)); json.dump({'joints': {k: [v.x, v.z, -v.y] for k, v in c.J.items()}, 'bones': BONES, 'pieces': c.pieces}, open(os.path.join(OUT, c.name + '_pieces.json'), 'w'))
log('end')
