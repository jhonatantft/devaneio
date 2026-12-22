# Sal e Ferro: the salt ground: relief, color, dampness and normals computed in numpy (no Blender)
import numpy as np, math
X0, X1, Y0, Y1 = -32., 32., -44., 36.                        # rectangle with a single texture (x, y = front)
def _h(ix, iy, s):
    h = (ix.astype(np.int64) * 374761393 + iy.astype(np.int64) * 668265263 + s * 974634777) & 0xffffffff
    h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff; return ((h ^ (h >> 16)) & 0xffffff) / 16777216.
def noise(x, y, s=0):
    ix, iy = np.floor(x), np.floor(y); fx, fy = x - ix, y - iy; u, v = fx ** 3 * (fx * (fx * 6 - 15) + 10), fy ** 3 * (fy * (fy * 6 - 15) + 10)
    def g(a, b): an = _h(ix + a, iy + b, s) * 2 * math.pi; return np.cos(an) * (fx - a) + np.sin(an) * (fy - b)
    return (g(0, 0) * (1 - u) + g(1, 0) * u) * (1 - v) + (g(0, 1) * (1 - u) + g(1, 1) * u) * v
def fbm(x, y, o=5, s=0, r=.5):
    t, a, n = 0., 1., 0.
    for k in range(o): t = t + a * noise(x, y, s + k * 17); n += a; x, y, a = x * 2.03 + 3.1, y * 2.03 - 1.7, a * r
    return t / n * 1.6
def cells(x, y, s=0):
    """Voronoi: distance to the edge, in cell units, and one number per cell."""
    ix, iy = np.floor(x), np.floor(y); d1 = np.full(x.shape, 9.); d2 = d1.copy(); idc = np.zeros(x.shape)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            px, py = ix + a + .12 + .76 * _h(ix + a, iy + b, s), iy + b + .12 + .76 * _h(ix + a, iy + b, s + 5); d = np.hypot(px - x, py - y); q = d < d1
            d2 = np.where(q, d1, np.minimum(d2, d)); idc = np.where(q, _h(ix + a, iy + b, s + 9), idc); d1 = np.where(q, d, d1)
    return d2 - d1, idc
ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
PUDDLES = [(-3.6, -31, 5.2, 4.2), (6.5, -21, 3.2, 6.0), (-6.6, 4, 4.8, 3.6), (5.8, 12.5, 4.4, 4.0), (-2.2, 19.5, 5.0, 2.4), (1.6, -8, 2.3, 2.6), (-9.5, 14, 2.5, 3.0), (9.5, 1.5, 2.6, 2.4)]
def height(x, y, thin=True):
    x, y = np.asarray(x, float), np.asarray(y, float)
    r = np.hypot(x, y - 9); outside = np.minimum(ss(15.5, 26, r), ss(6.5, 17, np.abs(x)) + ss(-30, -44, y) * .4)
    h = .085 + .10 * fbm(x / 8, y / 8, 4, 3) + .035 * fbm(x / 2.2, y / 2.2, 3, 8) + outside * (1.15 + .9 * fbm(x / 9, y / 9, 4, 21))
    for cx, cy, a, b in PUDDLES: h = h - .155 * np.exp(-(((x - cx) / a) ** 2 + ((y - cy) / b) ** 2) ** 1.4)
    if thin:
        wx, wy = x + .30 * fbm(x / 1.4, y / 1.4, 3, 40), y + .30 * fbm(x / 1.4 + 9, y / 1.4, 3, 41); e, _ = cells(wx / 1.35, wy / 1.35, 2); cr = np.exp(-(e / .055) ** 2) * (.55 + .8 * ss(-.4, .5, fbm(x / 3, y / 3, 3, 50)))
        h = h + .030 * cr * (1 - ss(.35, .9, h))
    return h
def textures(N=4096):
    x, y = np.meshgrid(X0 + (np.arange(N) + .5) / N * (X1 - X0), Y0 + (np.arange(N) + .5) / N * (Y1 - Y0)); px, py = (X1 - X0) / N, (Y1 - Y0) / N
    base = height(x, y, False); wx, wy = x + .30 * fbm(x / 1.4, y / 1.4, 3, 40), y + .30 * fbm(x / 1.4 + 9, y / 1.4, 3, 41)
    e, idc = cells(wx / 1.35, wy / 1.35, 2); bench = ss(.35, .9, base); crest = np.exp(-(e / .055) ** 2) * (.55 + .8 * ss(-.4, .5, fbm(x / 3, y / 3, 3, 50))) * (1 - bench)
    e2, _ = cells(wx / .33, wy / .33, 12); cracks = np.exp(-(e2 / .07) ** 2) * ss(-.1, .35, fbm(x / 1.8, y / 1.8, 3, 60)) * (1 - bench)
    f1, f2 = fbm(x / .22, y / .22, 5, 70, .62), fbm(x / .06, y / .06, 3, 80, .6); wave = np.sin((y * .8 + x * .35) * 34 + 5 * fbm(x / 1.6, y / 1.6, 3, 90)) * bench
    clump = ss(.12, .55, fbm(x / .11, y / .11, 4, 95, .6)) * (crest * .8 + .22)
    h = base + .030 * crest - .010 * cracks * (1 - crest) + .010 * f1 + .0028 * f2 + .0065 * wave + .014 * clump
    dx = np.gradient(h, axis=1) / px; dy = np.gradient(h, axis=0) / py; k = 1.15; n = np.stack([-dx * k, -dy * k, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    grimy = ss(-.25, .45, fbm(x / 5, y / 5, 5, 100, .6) + .35 * f1); white = np.array([.66, .645, .615]); gray = np.array([.40, .385, .355]); mud = np.array([.155, .125, .095]); sand = np.array([.40, .335, .255])
    c = white * (1 - grimy[..., None]) + gray * grimy[..., None]; valley = (1 - np.exp(-(e / .20) ** 2)) * ss(-.30, .30, fbm(x / 3.4, y / 3.4, 4, 110) - .10)
    M = lambda c, d, w: c + (d - c) * w[..., None]
    c = M(c, mud, .62 * valley * (1 - clump * .8)); c = M(c, sand * (1 + .22 * f1[..., None]), bench * .88); c = M(c, white * 1.10, np.clip(crest * .85 + clump * .35, 0, 1) * (1 - bench * .6)); c = M(c, mud * .55, cracks * .45)
    c = c * (1 + .13 * f2 + .10 * (idc - .5))[..., None]; wet = 1 - ss(.0, .065, h); c = c * (1 - .50 * wet)[..., None]
    rug = .80 - .10 * clump + .06 * f2; rug = rug + (.24 - rug) * wet * .85; rug = rug - .22 * valley * (1 - wet) * ss(.0, .16, .16 - h)
    ao = np.clip(1 - .5 * cracks - .25 * (1 - ss(0, .10, e)) * (1 - crest), .3, 1)
    return h, np.clip(c, .01, 1), n * .5 + .5, np.stack([ao, np.clip(rug, .05, 1), np.zeros_like(h)], -1)
