"""Narzędzia do budowy bryły.

Układ auta (milimetry): X do tyłu od przedniej osi, Y w lewo (strona kierowcy),
Z w górę od ziemi. Blender dostaje metry, a przód auta patrzy w -Y.
"""
import math

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.geometry import delaunay_2d_cdt

MM = 0.001
GLADKO = 0.3         # o tyle milimetrów bok wielokąta może odejść od łuku, który zastępuje


def odcinki(r, kat=90.0, maks=30.0):
    """Na ile odcinków podzielić łuk o promieniu r (mm), żeby z bliska nie było widać kantów."""
    d = 2 * math.degrees(math.acos(1 - min(0.3, GLADKO / max(r, 0.01))))
    return max(1, math.ceil(kat / min(d, 17.5 if r > 10 else maks) - 1e-6))


def boki(r):
    """Z ilu boków zrobić okrąg o promieniu r (mm)."""
    return odcinki(r, 360, 17.5 if r > 4 else 30)


def P(p):
    return Vector((p[1] * MM, p[0] * MM, p[2] * MM))


def D(d):
    return Vector((d[1], d[0], d[2]))


def V(*a):
    return np.array(a, dtype=float)


def unit(v):
    n = np.linalg.norm(v)
    return v / n if n > 1e-12 else v


# --- krzywe -----------------------------------------------------------------

def curve(pts):
    """Gładka krzywa przez punkty (PCHIP), poza zakresem przedłużona prostą."""
    xs = np.array([p[0] for p in pts], float)
    ys = np.array([p[1] for p in pts], float)
    h = np.diff(xs)
    d = np.diff(ys) / h
    m = np.zeros(len(xs))
    m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(xs) - 1):
        if d[i - 1] * d[i] > 0:
            w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
            m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])

    def f(x):
        if x <= xs[0]:
            return ys[0] + m[0] * (x - xs[0])
        if x >= xs[-1]:
            return ys[-1] + m[-1] * (x - xs[-1])
        i = int(np.searchsorted(xs, x)) - 1
        t = (x - xs[i]) / h[i]
        return ((2 * t**3 - 3 * t**2 + 1) * ys[i] + (t**3 - 2 * t**2 + t) * h[i] * m[i]
                + (-2 * t**3 + 3 * t**2) * ys[i + 1] + (t**3 - t**2) * h[i] * m[i + 1])

    return f


def soft(t, r):
    """0 poniżej -r, t powyżej r, łagodne przejście pomiędzy (zaokrąglone załamanie)."""
    if t <= -r:
        return 0.0
    if t >= r:
        return float(t)
    return (t + r) ** 2 / (4 * r)


def step(t, a, b):
    t = min(1.0, max(0.0, (t - a) / (b - a)))
    return t * t * (3 - 2 * t)


def lerp(a, b, t):
    return a + (b - a) * t


def spline(points, n=8, closed=False):
    """Punkty łamanej wygładzone krzywą Catmulla-Roma."""
    p = [np.array(q, float) for q in points]
    out = []
    m = len(p)
    for i in range(m if closed else m - 1):
        p0 = p[(i - 1) % m] if closed or i > 0 else 2 * p[0] - p[1]
        p1, p2 = p[i], p[(i + 1) % m]
        p3 = p[(i + 2) % m] if closed or i + 2 < m else 2 * p[-1] - p[-2]
        for k in range(n):
            t = k / n
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                              + (-p0 + 3 * p1 - 3 * p2 + p3) * t**3))
    if not closed:
        out.append(p[-1])
    return out


def rowno(points, krok, n=12):
    """Ta sama krzywa podzielona co równy odcinek (harmonijki i karbowane osłony)."""
    p = spline(points, n)
    s = np.concatenate([[0], np.cumsum([np.linalg.norm(b - a) for a, b in zip(p, p[1:])])])
    q = np.array(p)
    return [V(*(np.interp(t, s, q[:, i]) for i in range(3))) for t in np.linspace(0, s[-1], max(2, round(s[-1] / krok)) + 1)]


def fillet(poly, r, n=None):
    """Zaokrągla narożniki wielokąta. r: liczba albo lista promieni; n: na ile odcinków, zwykle z promienia."""
    out = []
    m = len(poly)
    for i in range(m):
        a, b, c = (np.array(poly[(i + k) % m][:2], float) for k in (-1, 0, 1))
        ri = r[i] if isinstance(r, (list, tuple)) else r
        u, v = a - b, c - b
        lu, lv = np.linalg.norm(u), np.linalg.norm(v)
        if ri <= 0 or lu < 1e-6 or lv < 1e-6:
            out.append(tuple(b))
            continue
        u, v = u / lu, v / lv
        ang = math.acos(max(-1, min(1, float(u @ v))))
        if ang > math.radians(172):
            out.append(tuple(b))
            continue
        t = min(ri / math.tan(ang / 2), lu * 0.48, lv * 0.48)
        p, q = b + u * t, b + v * t
        m_ = n or odcinki(ri, 180 - math.degrees(ang))
        for k in range(m_ + 1):
            s = k / m_
            out.append(tuple((1 - s) ** 2 * p + 2 * s * (1 - s) * b + s**2 * q))
    return out


def rect(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def area(poly):
    a = 0
    for (x0, y0), (x1, y1) in zip(poly, poly[1:] + poly[:1]):
        a += x0 * y1 - x1 * y0
    return a / 2


def inside(p, poly):
    x, y = p
    r = False
    j = len(poly) - 1
    for i in range(len(poly)):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            r = not r
        j = i
    return r


def densify(poly, step_len):
    out = []
    for a, b in zip(poly, poly[1:] + poly[:1]):
        L = math.dist(a, b)
        k = max(1, int(math.ceil(L / step_len)))
        for i in range(k):
            out.append((lerp(a[0], b[0], i / k), lerp(a[1], b[1], i / k)))
    clean = []
    for p in out:
        if not clean or math.dist(p, clean[-1]) > 0.5:
            clean.append(p)
    if math.dist(clean[0], clean[-1]) <= 0.5:
        clean.pop()
    return clean


def offset(poly, d):
    """Przesuwa wielokąt (przeciwnie do ruchu wskazówek) do środka o d."""
    out = []
    m = len(poly)
    for i in range(m):
        a, b, c = (np.array(poly[(i + k) % m], float) for k in (-1, 0, 1))
        e1, e2 = unit(b - a), unit(c - b)
        n1, n2 = V(-e1[1], e1[0]), V(-e2[1], e2[0])
        n = unit(n1 + n2)
        c0 = max(0.5, float(n @ n1))
        out.append(tuple(b + n * d / c0))
    return out


def dist_poly(p, poly):
    best = 1e9
    for a, b in zip(poly, poly[1:] + poly[:1]):
        ax, ay = a
        bx, by = b
        dx, dy = bx - ax, by - ay
        L = dx * dx + dy * dy
        t = 0 if L < 1e-9 else max(0, min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / L))
        best = min(best, math.hypot(p[0] - ax - t * dx, p[1] - ay - t * dy))
    return best


# --- obiekty ----------------------------------------------------------------

MATS = {}


def material(name, color=(0.8, 0.8, 0.8), rough=0.5, metal=0.0, alpha=1.0, double=False):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Alpha'].default_value = alpha
    if alpha < 1:
        m.surface_render_method = 'BLENDED'
    m.use_backface_culling = not double
    MATS[name] = m
    return m


class Mesh:
    """Zbiera wierzchołki z gotowymi normalnymi i ściany (współrzędne auta)."""

    def __init__(self):
        self.v, self.n, self.f, self.m = [], [], [], []

    def add(self, p, n):
        self.v.append(np.array(p, float))
        self.n.append(unit(np.array(n, float)))
        return len(self.v) - 1

    def face(self, idx, mat=0):
        a, b, c = (self.v[i] for i in idx[:3])
        g = np.cross(b - a, c - a)
        ref = sum(self.n[i] for i in idx)
        if float(g @ ref) > 0:
            idx = idx[::-1]
        self.f.append(tuple(idx))
        self.m.append(mat)

    def grid(self, rows, mat=0, close_u=False, close_v=False):
        nu, nv = len(rows), len(rows[0])
        for i in range(nu if close_u else nu - 1):
            for j in range(nv if close_v else nv - 1):
                a, b = rows[i][j], rows[(i + 1) % nu][j]
                c, d = rows[(i + 1) % nu][(j + 1) % nv], rows[i][(j + 1) % nv]
                self.face([a, b, c, d], mat)

    def build(self, name, mats, parent=None):
        me = bpy.data.meshes.new(name)
        me.from_pydata([P(p) for p in self.v], [], self.f)
        for m in (mats if isinstance(mats, (list, tuple)) else [mats]):
            me.materials.append(m)
        me.polygons.foreach_set('material_index', self.m)
        me.polygons.foreach_set('use_smooth', [True] * len(self.f))
        me.update()
        me.normals_split_custom_set_from_vertices([D(n) for n in self.n])
        o = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(o)
        if parent:
            o.parent = parent
        return o


def surf_normal(f, u, v, out, e=1.5):
    du = f(u + e, v) - f(u - e, v)
    dv = f(u, v + e) - f(u, v - e)
    n = unit(np.cross(du, dv))
    ref = out(u, v) if callable(out) else out
    return n if float(n @ np.array(ref, float)) >= 0 else -n


def dogesc(loop, f, ile=3):
    """Dodaje punkty obrysu tam, gdzie prosta między sąsiednimi odchodzi od powierzchni f(u, v)."""
    def miedzy(a, b, k):
        c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        if k == 0 or math.dist(a, b) < 4 or np.linalg.norm(f(*c) - (f(*a) + f(*b)) / 2) < GLADKO:
            return []
        return miedzy(a, c, k - 1) + [c] + miedzy(c, b, k - 1)

    return [p for a, b in zip(loop, loop[1:] + loop[:1]) for p in [a, *miedzy(a, b, ile)]]


def zagiecia(us, vs, normalna, kat=8.0, ile=2):
    """Punkty dzielące oczka siatki us x vs, w których powierzchnia skręca o więcej niż `kat` stopni."""
    n, prog = {}, math.cos(math.radians(kat))

    def nor(p):
        if p not in n:
            n[p] = normalna(*p)
        return n[p]

    def oczko(a, b, c, d, k):
        s = ((a + c) / 2, (b + d) / 2)
        rogi = ((a, b), (c, b), (c, d), (a, d))
        if min(float(nor(s) @ nor(p)) for p in rogi) > prog:
            return []
        nowe = [s, (s[0], b), (s[0], d), (a, s[1]), (c, s[1])]
        return nowe if k == 1 else nowe + [q for p in rogi for q in oczko(
            min(p[0], s[0]), min(p[1], s[1]), max(p[0], s[0]), max(p[1], s[1]), k - 1)]

    return sorted({p for a, c in zip(us, us[1:]) for b, d in zip(vs, vs[1:]) for p in oczko(a, b, c, d, ile)})


def panel(M, outline, f, out, holes=(), grid=80, r=4, depth=16, off=0.0, mat=0, hem=True,
          edge=None, flip=False, extra=()):
    """Blacha o obrysie `outline` (u, v) na powierzchni f(u, v) z zaokrągloną krawędzią.

    Siatka gęstnieje sama tam, gdzie blacha się zawija. `extra`: punkty dodane ręcznie.
    """
    edge = edge or grid * 0.6
    loops = []
    for k, L in enumerate([outline] + list(holes)):
        L = [tuple(map(float, q[:2])) for q in L]
        if (area(L) < 0) != (k > 0):
            L = L[::-1]
        loops.append(dogesc(densify(L, edge), f))
    ins = [offset(L, r) if hem else L for L in loops]
    pts, edges = [], []
    for L in ins:
        s = len(pts)
        pts += L
        edges += [(s + i, s + (i + 1) % len(L)) for i in range(len(L))]
    nb = len(pts)
    us = [p[0] for p in ins[0]]
    vs = [p[1] for p in ins[0]]
    u0, u1, v0, v1 = min(us), max(us), min(vs), max(vs)
    nu, nv = max(1, round((u1 - u0) / grid)), max(1, round((v1 - v0) / grid))
    free = lambda p: inside(p, ins[0]) and not any(inside(p, h) for h in ins[1:])
    siatka = lambda a, b, n: [lerp(a, b, i / n) for i in range(n + 1)]
    zag = zagiecia(siatka(u0, u1, nu), siatka(v0, v1, nv), lambda u, v: surf_normal(f, u, v, out))
    extra = list(extra)                                    # dwa układy punktów w jednym miejscu strzępią odbicia
    extra += [p for p in zag if not extra or min(math.dist(p, q) for q in extra) > grid * 0.5]
    extra = [p for p in extra if free(p) and min(dist_poly(p, L) for L in ins) > 5]
    pts += extra
    for i in range(1, nu):
        for j in range(1, nv):
            p = (lerp(u0, u1, i / nu), lerp(v0, v1, j / nv))
            if free(p) and min(dist_poly(p, L) for L in ins) > grid * 0.33:
                if not extra or min(math.dist(p, q) for q in extra) > grid * 0.4:
                    pts.append(p)
    res = delaunay_2d_cdt([Vector(p) for p in pts], edges, [], 0, 0.01)
    vv, faces = res[0], res[2]

    def pos(u, v):
        n = surf_normal(f, u, v, out)
        return f(u, v) + n * off, n

    idx = {}

    def vert(i):
        if i not in idx:
            p, n = pos(vv[i].x, vv[i].y)
            idx[i] = M.add(p, -n if flip else n)
        return idx[i]

    for t in faces:
        c = (sum(vv[i].x for i in t) / len(t), sum(vv[i].y for i in t) / len(t))
        if inside(c, ins[0]) and not any(inside(c, h) for h in ins[1:]):
            M.face([vert(i) for i in t], mat)
    if not hem:
        return
    for L, I in zip(loops, ins):
        rows = []
        for (u, v), (iu, iv) in zip(L, I):
            p, n = pos(iu, iv)
            q, _ = pos(u, v)
            e = q - p
            e = unit(e - n * float(e @ n))
            row = []
            for a in np.linspace(0, math.pi / 2, odcinki(r) + 1):
                s, c = math.sin(a), math.cos(a)
                row.append(M.add(p + e * r * s - n * r * (1 - c), n * c + e * s))
            row.append(M.add(p + e * r - n * (r + depth), e))
            rows.append(row)
        M.grid(rows, mat, close_u=True)


def gesciej(us, vs, f, ile=4):
    """Podziały us, vs regularnej siatki dogęszczone tam, gdzie powierzchnia odchodzi od płaskich oczek."""
    def os_(a, b, g):
        nowe = [a[0]]
        for p, q in zip(a, a[1:]):
            d = max(float(np.linalg.norm(g((p + q) / 2, t) - (g(p, t) + g(q, t)) / 2)) for t in b)
            k = min(ile, max(1, math.ceil(math.sqrt(d / GLADKO))))
            nowe += [lerp(p, q, i / k) for i in range(1, k + 1)]
        return nowe

    us, vs = list(us), list(vs)
    return os_(us, vs, f), os_(vs, us, lambda v, u: f(u, v))


def sheet(M, us, vs, f, out, mat=0, flip=False, off=0.0, e=1.5):
    """Regularna siatka na powierzchni f(u, v)."""
    rows = []
    for u in us:
        row = []
        for v in vs:
            n = surf_normal(f, u, v, out, e)
            row.append(M.add(f(u, v) + n * off, -n if flip else n))
        rows.append(row)
    M.grid(rows, mat)
    return rows


def rim(M, us, vs, f, out, r=4, depth=16, mat=0):
    """Zawinięta krawędź wokół regularnej siatki."""
    loop = ([(u, vs[0]) for u in us[:-1]] + [(us[-1], v) for v in vs[:-1]]
            + [(u, vs[-1]) for u in us[:0:-1]] + [(us[0], v) for v in vs[:0:-1]])
    pts = [f(u, v) for u, v in loop]
    nor = [surf_normal(f, u, v, out) for u, v in loop]
    c = sum(pts) / len(pts)
    rows = []
    m = len(loop)
    for i in range(m):
        t = unit(pts[(i + 1) % m] - pts[i - 1])
        n = nor[i]
        e = unit(np.cross(t, n))
        if float(e @ (pts[i] - c)) < 0:
            e = -e
        row = []
        for a in np.linspace(0, math.pi / 2, odcinki(r) + 1):
            s, k = math.sin(a), math.cos(a)
            row.append(M.add(pts[i] + e * r * s - n * r * (1 - k), n * k + e * s))
        row.append(M.add(pts[i] + e * r - n * (r + depth), e))
        rows.append(row)
    M.grid(rows, mat, close_u=True)


# --- bryły pomocnicze (bmesh, fazowanie, normalne ważone) ---------------------

def solid(name, bm, mat, bevel=2.0, parent=None, angle=46, smooth=38):
    """Zamienia bmesh (metry, układ Blendera) w obiekt z fazowanymi krawędziami."""
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in (mat if isinstance(mat, (list, tuple)) else [mat]):
        me.materials.append(m)
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    if bevel > 0:
        b = o.modifiers.new('faza', 'BEVEL')
        b.width, b.segments = bevel * MM, 1 if bevel <= 3 else odcinki(bevel)     # małe fazy: jeden segment
        b.limit_method, b.angle_limit = 'ANGLE', math.radians(angle)
        b.harden_normals = False
    me.set_sharp_from_angle(angle=math.radians(smooth))
    if bevel > 0:
        w = o.modifiers.new('normalne', 'WEIGHTED_NORMAL')
        w.keep_sharp = True
        w.weight = 60
    if parent:
        o.parent = parent
    return o


def bm_box(bm, c, s, rot=None, taper=None, mat=0, bez=()):
    """Prostopadłościan: środek c, wymiary s w (X, Y, Z) auta. taper: skala góry (x, y). bez: pominięte ściany."""
    hx, hy, hz = (k / 2 for k in s)
    vs = []
    for sx, sy, sz in ((-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1),
                       (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)):
        tx, ty = (taper if taper and sz > 0 else (1, 1))
        p = V(sx * hx * tx, sy * hy * ty, sz * hz)
        if rot is not None:
            p = rot @ p
        vs.append(bm.verts.new(P(p + np.array(c, float))))
    for k, q in enumerate(((0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))):
        if k not in bez:
            bm.faces.new([vs[i] for i in q]).material_index = mat


def bm_prism(bm, poly, f0, f1, mat=0):
    """Graniastosłup: wielokąt 2D, f0 i f1 przenoszą (a, b) do punktów auta."""
    a = [bm.verts.new(P(f0(*p))) for p in poly]
    b = [bm.verts.new(P(f1(*p))) for p in poly]
    bm.faces.new(a).material_index = mat
    bm.faces.new(b).material_index = mat
    m = len(poly)
    for i in range(m):
        bm.faces.new((a[i], a[(i + 1) % m], b[(i + 1) % m], b[i])).material_index = mat


def bm_loft(bm, rings, mat=0, caps=(True, True)):
    """Łączy kolejne zamknięte obrysy o tej samej liczbie punktów (współrzędne auta)."""
    R = [[bm.verts.new(P(p)) for p in ring] for ring in rings]
    n = len(R[0])
    for A, B in zip(R, R[1:]):
        for k in range(n):
            bm.faces.new((A[k], A[(k + 1) % n], B[(k + 1) % n], B[k])).material_index = mat
    for ring, cap in ((R[0], caps[0]), (R[-1], caps[1])):
        if cap:
            bm.faces.new(ring).material_index = mat


def bm_puszka(bm, dol, gora, z0, z1, r=12.0, R=8.0, T=None, mat=0, caps=(True, True)):
    """Skrzynka o zaokrąglonych narożach i górnej krawędzi.

    dol, gora: obrysy (x, y) z tą samą liczbą punktów; T przenosi (x, y, z) na punkt auta.
    """
    n, k = odcinki(max(r) if isinstance(r, (list, tuple)) else r), odcinki(R)
    a, b = fillet(dol, r, n), fillet(gora, r, n)
    if area([tuple(q) for q in b]) < 0:
        a, b = a[::-1], b[::-1]
    T = T or V
    rings = [[T(x, y, z0) for x, y in a]]
    for i in range(k + 1):
        t = math.pi / 2 * i / k
        z = z1 - R * (1 - math.sin(t))
        s = (z - z0) / (z1 - z0)
        q = [(lerp(p[0], w[0], s), lerp(p[1], w[1], s)) for p, w in zip(a, b)]
        rings.append([T(x, y, z) for x, y in offset(q, R * (1 - math.cos(t)))])
    bm_loft(bm, rings, mat, caps)


def basis(d):
    """Dwa wektory prostopadłe do kierunku d."""
    d = unit(np.array(d, float))
    h = V(0, 0, 1) if abs(d[2]) < 0.9 else V(0, 1, 0)
    a = unit(np.cross(h, d))
    return a, np.cross(d, a)


def bm_lathe(bm, c, d, prof, n=0, mat=0, caps=True):
    """Bryła obrotowa: prof = [(wzdłuż osi, promień)], c punkt początkowy, d kierunek osi; n=6 daje sześciokąt."""
    d = unit(np.array(d, float))
    n = n or boki(max(r for _, r in prof))
    a, b = basis(d)
    c = np.array(c, float)
    rings = []
    for h, r in prof:
        if r < 1e-6:
            rings.append([bm.verts.new(P(c + d * h))])
            continue
        rings.append([bm.verts.new(P(c + d * h + (a * math.cos(t) + b * math.sin(t)) * r))
                      for t in (2 * math.pi * k / n for k in range(n))])
    for A, B in zip(rings, rings[1:]):
        for k in range(n):
            q = [A[k % len(A)], A[(k + 1) % len(A)], B[(k + 1) % len(B)], B[k % len(B)]]
            u = []
            for v in q:
                if v not in u:
                    u.append(v)
            if len(u) > 2:
                bm.faces.new(u).material_index = mat
    if caps:
        for R in (rings[0], rings[-1]):
            if len(R) > 2:
                bm.faces.new(R).material_index = mat


def bm_cyl(bm, a, b, r, n=0, mat=0, r2=None):
    a, b = np.array(a, float), np.array(b, float)
    bm_lathe(bm, a, b - a, [(0, r), (float(np.linalg.norm(b - a)), r2 or r)], n, mat)


def frames(path):
    """Układy współrzędnych wzdłuż łamanej (bez skręcania)."""
    t = [unit(path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]) for i in range(len(path))]
    a, _ = basis(t[0])
    res = []
    for d in t:
        a = unit(a - d * float(a @ d))
        res.append((d, a, np.cross(d, a)))
    return res


def przerzedz(path, r, krok=90.0):
    """Zostawia z gęstej krzywej tylko punkty potrzebne przewodowi o promieniu r, ale nie rzadziej niż co `krok` mm."""
    out, i = [path[0]], 0
    while i < len(path) - 1:
        j = i + 1
        while j + 1 < len(path):
            a, b = path[i], path[j + 1]
            d = unit(b - a)
            w = [p - a for p in path[i + 1:j + 1]]
            odch = max(float(np.linalg.norm(q - d * float(q @ d))) for q in w)
            skret = float(unit(path[i + 1] - a) @ unit(b - path[j]))
            L = float(np.linalg.norm(b - a))
            if odch * (1 + 8 * odch * r / (L * L)) > GLADKO or skret < 0.95 or L > krok:      # 0,95: 18 stopni
                break
            j += 1
        out.append(path[j])
        i = j
    return out


def bm_tube(bm, pts, r, n=0, mat=0, rib=0.0, caps=True, gladko=True):
    """Przewód wzdłuż punktów. gladko=False zostawia punkty bez zmian, rib > 0 daje karbowanie, n=4 płaskownik."""
    path = [np.array(p, float) for p in pts]
    if gladko:
        path = przerzedz(spline(path, 12), r)
    n = n or boki(r)
    fr = frames(path)
    rings = []
    for i, (p, (d, a, b)) in enumerate(zip(path, fr)):
        rr = r * (1 + (rib if i % 2 else 0))
        rings.append([bm.verts.new(P(p + (a * math.cos(t) + b * math.sin(t)) * rr))
                      for t in (2 * math.pi * k / n for k in range(n))])
    for A, B in zip(rings, rings[1:]):
        for k in range(n):
            bm.faces.new((A[k], A[(k + 1) % n], B[(k + 1) % n], B[k])).material_index = mat
    if caps:
        bm.faces.new(rings[0]).material_index = mat
        bm.faces.new(rings[-1]).material_index = mat


def sweep(M, path, sec, frame, closed=False, mat=0, caps=True, sharp=30):
    """Przekrój sec = [(a, b)] ciągnięty wzdłuż path; frame(i) -> (os_a, os_b).

    Normalne liczone z przekroju, ostre naroża przekroju zostają ostre.
    """
    m = len(sec)
    parts = []
    for j in range(m):
        a, b = sec[j], sec[(j + 1) % m]
        t = unit(V(b[0] - a[0], b[1] - a[1]))
        parts.append(V(t[1], -t[0]))
    if area([tuple(s) for s in sec]) < 0:
        parts = [-p for p in parts]
    lines = []
    for j in range(m):
        n0, n1 = parts[j - 1], parts[j]
        if float(n0 @ n1) > math.cos(math.radians(sharp)):
            n = unit(n0 + n1)
            lines.append((sec[j], n, n))
        else:
            lines.append((sec[j], n0, n1))
    rows0, rows1 = [], []
    for i, p in enumerate(path):
        A, B = frame(i)
        r0, r1 = [], []
        for s, n0, n1 in lines:
            q = p + A * s[0] + B * s[1]
            i1 = M.add(q, A * n1[0] + B * n1[1])
            i0 = i1 if n0 is n1 else M.add(q, A * n0[0] + B * n0[1])
            r0.append(i0)
            r1.append(i1)
        rows0.append(r0)
        rows1.append(r1)
    k = len(path)
    for i in range(k if closed else k - 1):
        q = (i + 1) % k
        for j in range(m):
            M.face([rows1[i][j], rows1[q][j], rows0[q][(j + 1) % m], rows0[i][(j + 1) % m]], mat)
    if caps and not closed:
        for i, s in ((0, -1), (k - 1, 1)):
            j = 1 if i == 0 else k - 1
            n = unit(path[j] - path[j - 1]) * s
            A, B = frame(i)
            M.face([M.add(path[i] + A * q[0] + B * q[1], n) for q in sec], mat)


def rotm(axis, deg):
    """Macierz obrotu w układzie auta (oś 'x', 'y' albo 'z')."""
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    if axis == 'x':
        return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
    if axis == 'y':
        return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


def empty(name, p=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None)
    o.location = P(p)
    bpy.context.scene.collection.objects.link(o)
    if parent:
        o.parent = parent
    return o


def join(name, objs, parent=None):
    """Łączy obiekty w jeden, wcześniej utrwalając modyfikatory."""
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    for o in objs:
        if o.modifiers:
            me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True,
                                                 depsgraph=dg)
            o.modifiers.clear()
            o.data = me
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = name
    o.data.name = name
    if parent:
        o.parent = parent
    return o


def mirror_y(M):
    """Lustrzane odbicie na prawą stronę auta."""
    R = Mesh()
    R.v = [p * V(1, -1, 1) for p in M.v]
    R.n = [n * V(1, -1, 1) for n in M.n]
    R.f = [tuple(reversed(f)) for f in M.f]
    R.m = list(M.m)
    return R
