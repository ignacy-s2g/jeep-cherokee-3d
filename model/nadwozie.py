"""Nadwozie Cherokee XJ 1999, 4 drzwi, kierownica po lewej.

Obrysy boczne: rysunek ze s. 26 (skala z rozstawu osi 2576 mm). Przód, tył, żebra
dachu i listwy: s. 1811. Szerokości: s. 1812, 1818, 1819. Wysokość łuków kół i wystawanie
zderzaków są dobrane na oko tak, żeby zgadzała się długość 4255 mm.
"""
import math

import bmesh
import numpy as np

import podwozie
from geo import (Mesh, V, area, bm_box, bm_cyl, bm_lathe, bm_prism, bm_tube, curve, densify,
                 empty, fillet, join, lerp, material, mirror_y, offset, panel, rect, rim, rotm,
                 sheet, soft, solid, spline, step, surf_normal, sweep, unit)

LEFT = V(0, 1, 0)
UP = V(0, 0, 1)
FRONT = V(-1, 0, 0)
REAR = V(1, 0, 0)
G = 3.6          # połowa szczeliny między blachami
OBJ = {}


# --- powierzchnie -------------------------------------------------------------

W = curve([(-760, 700), (-600, 772), (-500, 797), (-300, 820), (0, 838), (400, 849), (900, 856),
           (1600, 859), (2400, 856), (2900, 846), (3200, 834), (3460, 814)])
ZD = curve([(1030, 1500), (1600, 1519), (2350, 1532), (3190, 1549)])       # rynienka dachu
ZC = curve([(1030, 1541), (1080, 1557), (1170, 1568), (1600, 1586), (2200, 1606), (2895, 1620),
            (3030, 1611), (3110, 1592), (3155, 1572), (3190, 1551)])                     # szczyt dachu
XR = curve([(478, 3424), (660, 3430), (945, 3428), (1089, 3392), (1244, 3334), (1388, 3270),
            (1520, 3203), (1560, 3180)])                                   # tył od z


def z_belt(x):
    return 1037 + (x - 820) * 0.0204


def side_y(x, z):
    y = W(x) - 0.00045 * soft(620 - z, 20) ** 2 - 0.215 * soft(z - 936, 7)
    t = z - z_belt(x)
    return y - 0.08 * soft(t, 10) - 0.00012 * max(t, 0) ** 2


def side(x, z):
    return V(x, side_y(x, z), z)


ZH = curve([(-500, 988), (-470, 1003), (-300, 1031), (0, 1066), (250, 1092), (600, 1114)])


def drop(y):
    """Opadanie maski i pasa przedniego na boki."""
    return 0.000035 * y * y + 0.20 * soft(abs(y) - 600, 14)


def hood_z(x, y):
    a = abs(y)
    yb = lerp(240, 335, (x + 480) / 1000)
    return (ZH(x) - 8 - drop(y)
            + 8 * (1 - step(a, yb - 13, yb + 13)))


def hood_w(x):
    return 705 + (x + 470) * 0.0612


def hood_front(y):
    return -490 + 40 * (y / 705) ** 2


def hood_rear(y):
    return 512 + 52 * (y / 768) ** 2


HP = [(-606, 688), (-592, 760), (-568, 860), (-549, 930), (-536, 962), (-518, 982), (-497, 990)]
_s = [0.0]
for _a, _b in zip(HP, HP[1:]):
    _s.append(_s[-1] + math.dist(_a, _b))
HX = curve(list(zip(_s, [p[0] for p in HP])))
HZ = curve(list(zip(_s, [p[1] for p in HP])))
HV = curve(list(zip([p[1] for p in HP], _s)))        # z -> długość po łuku
HL = _s[-1]
YE, RF = 712.0, 56.0        # bok pasa przedniego i promień narożnika błotnika


def header(u, v):
    """Pas przedni z atrapą i lampami: u w poprzek, v w górę po łuku."""
    z = HZ(v)
    y = u * side_y(-500, z) / W(-500)
    return V(HX(v) + 36 * (u / 705) ** 2, y, z - drop(u) * min(1.0, max(0.0, (z - 925) / 65)))


def fender_top(x):
    """Górna krawędź błotnika, początek zawinięcia, narożnik i długość zawinięcia."""
    y = hood_w(x) + 2 * G
    e = (y, hood_z(x, y) - 1)
    zs = e[1] - 52
    c = (side_y(x, e[1] - 5), e[1] - 5)
    return e, zs, c, 52 + c[0] - e[0]


def section(x, v):
    """Przekrój błotnika: v to wysokość, a powyżej zs droga po zawinięciu na maskę."""
    e, zs, c, L = fender_top(x)
    if v <= zs:
        return side_y(x, v), v
    t = (v - zs) / L
    s = (side_y(x, zs), zs)
    return tuple((1 - t) ** 2 * s[i] + 2 * t * (1 - t) * c[i] + t * t * e[i] for i in (0, 1))


_, ZS0, _, LS0 = fender_top(-440)


def corner(v):
    """Przód narożnika błotnika na poziomie v i jego promień (u góry maleje)."""
    t = min(1.0, max(0.0, (v - ZS0) / LS0))
    hv = HV(v) if v <= ZS0 else lerp(HV(ZS0), HL, t)
    return HX(hv) + 36 * (YE / 705) ** 2, lerp(RF, 9, t * t * (3 - 2 * t))


def fender(u, v):
    """Przedni błotnik: bok, zawinięcie na maskę i narożnik aż do lampy (s. 1811)."""
    xf, r = corner(v)
    xc = xf + r
    if u >= xc:
        return V(u, *section(u, v))
    y, z = section(xc, v)
    a = (xc - u) / r
    if a <= math.pi / 2:
        return V(xc - r * math.sin(a), y - r * (1 - math.cos(a)), z)
    d = xc - u - r * math.pi / 2
    return V(xf - 0.1 * d, y - r - d, z)


def fender_u(v, yt):
    """Parametr u, przy którym narożnik błotnika ma szerokość yt."""
    xf, r = corner(v)
    y, _ = section(xf + r, v)
    if y <= yt:
        return xf + r
    if y - yt <= r:
        return xf + r - r * math.acos(1 - (y - yt) / r)
    return xf + r - r * math.pi / 2 - (y - r - yt)


RC = 55.0


def quarter(u, z):
    """Tylny błotnik z zawinięciem za narożnik."""
    xr = XR(z) - 6
    x0 = xr - RC
    if u <= x0:
        return side(u, z)
    y0 = side_y(x0, z)
    a = (u - x0) / RC
    if a <= math.pi / 2:
        return V(x0 + RC * math.sin(a), y0 - RC * (1 - math.cos(a)), z)
    d = u - x0 - RC * math.pi / 2
    return V(xr + d * 0.05, y0 - RC - d, z)


def corner_grid(f0, r, zs):
    """Zagęszczenie siatki na narożniku o promieniu r, który zaczyna się w u = f0(z)."""
    return [(f0(z) + r * a, z) for z in zs for a in np.linspace(0, math.pi / 2, 6)]


def quarter_u(z, y):
    """Parametr u, przy którym tył błotnika ma szerokość y."""
    x0 = XR(z) - 6 - RC
    return x0 + RC * math.pi / 2 + side_y(x0, z) - RC - y


GATE = curve([(640, 655), (945, 652), (1060, 634), (1250, 603), (1400, 580), (1540, 558)])


def gate(y, z):
    return V(XR(z) - 4 + 20 * (1 - (y / 650) ** 2), y, z)


YR = side_y(3130, ZD(3130)) - 2


def roof(u, th):
    """u: 0 przód, 1 tył; th: kąt przekroju -90..90 stopni."""
    t = math.sin(math.radians(th))
    xf, xr = 1034 + 34 * t * t, 3187 - 8 * t * t
    a = abs(t) * YR - (YR - RC)
    if a > 0:                                               # tylne naroże jak w blasze pod nim
        xr -= RC - math.sqrt(max(0.0, RC * RC - a * a))
    x = lerp(xf, xr, u)
    yd = side_y(x, ZD(x)) - 2
    y = yd * t
    h = ZC(x) - ZD(x)
    z = ZD(x) + 6 + (h - 6) * max(0.0, 1 - abs(t) ** 4) ** 0.6
    for k in range(6):                                      # sześć żeber, s. 1811
        c = -500 + 200 * k
        d = abs(y - c)
        if d < 20:
            z += 7 * (1 - step(d, 8, 19)) * step(x, xf + 150, xf + 185) * step(-x, -xr + 105, -xr + 140)
    return V(x, y, z)


def glass_front(u, w):
    """Szyba przednia: u w poprzek -1..1, w od dołu do góry."""
    b = V(604 + 62 * u * u, 716 * u, 1150 - 26 * u * u)
    t = V(1026 + 40 * u * u, 624 * u, 1534 - 34 * u * u)
    return b + (t - b) * w


# --- obrysy boczne --------------------------------------------------------------

FD_F = spline([(622, 443), (613, 590), (611, 760), (613, 900), (621, 967), (650, 1014),
               (704, 1072), (770, 1140), (1100, 1476)], 5)
FD_R = spline([(1625, 443), (1614, 620), (1611, 780), (1612, 920), (1617, 1060), (1641, 1290),
               (1666, 1512)], 5)
RD_R = spline([(2068, 443), (2120, 535), (2186, 657), (2242, 757), (2300, 808), (2350, 826),
               (2405, 836), (2432, 866), (2434, 920), (2418, 1010), (2390, 1166), (2372, 1330),
               (2353, 1522)], 5)
ARCH_F = fillet([(-456, 366), (-300, 700), (-238, 774), (176, 774), (240, 716), (432, 388)],
                [0, 130, 110, 110, 130, 0], 5)
ARCH_R = fillet([(2136, 396), (2262, 652), (2356, 766), (2800, 766), (2872, 690), (2987, 442)],
                [0, 130, 110, 110, 130, 0], 5)
WIN_F = [(782, 1057), (1556, 1066), (1608, 1477), (1136, 1460)]
WIN_R = [(1711, 1066), (2333, 1079), (2297, 1496), (1711, 1486)]
WIN_Q = [(2492, 1080), (3186, 1098), (3072, 1512), (2410, 1499)]


def shift(p, dx):
    return [(a[0] + dx, a[1]) for a in p]


def both(name, M, mats, L='L', R='P'):
    a = M.build(f'{name}_{L}', mats)
    b = mirror_y(M).build(f'{name}_{R}', mats)
    OBJ[a.name], OBJ[b.name] = a, b
    return a, b


def one(name, M, mats):
    OBJ[name] = M.build(name, mats)
    return OBJ[name]


def window(M, hole, f, r, mg, mr, frame_out=LEFT):
    """Szyba z gumową ramką w otworze blachy."""
    h = fillet(hole, r, 5)
    if area(h) < 0:
        h = h[::-1]
    panel(M, offset(h, -14), f, frame_out, grid=170, hem=False, off=-11, mat=mg)
    loop = densify(offset(h, 2.5), 60)
    pts = [f(*p) for p in loop]
    nor = [surf_normal(f, p[0], p[1], frame_out) for p in loop]
    m = len(loop)

    def fr(i):
        t = unit(pts[(i + 1) % m] - pts[i - 1])
        n = nor[i]
        a = unit(np.cross(t, n))
        c = sum(pts) / m
        return (a if float(a @ (pts[i] - c)) < 0 else -a), n

    sweep(M, pts, [(-6, -13), (9, -13), (9, -5), (4, 0), (-6, 0)], fr, closed=True, mat=mr)


def bay_mats():
    return {
        'lakier': material('lakier', (0.05, 0.12, 0.35), 0.32),
        'grill': material('grill', (0.05, 0.12, 0.35), 0.35),
        'plastik': material('plastik', (0.055, 0.058, 0.062), 0.62),
        'czarny': material('czarny', (0.018, 0.019, 0.021), 0.55),
        'guma': material('guma', (0.022, 0.022, 0.024), 0.8),
        'szklo': material('szklo', (0.05, 0.065, 0.07), 0.05, 0, 0.55, double=True),
        'wnetrze': material('wnetrze', (0.085, 0.082, 0.078), 0.85, double=True),
        'chrom': material('chrom', (0.8, 0.8, 0.82), 0.16, 1.0),
        'felga': material('felga', (0.52, 0.53, 0.55), 0.34, 0.85),
        'klosz': material('klosz', (0.86, 0.9, 0.93), 0.08, 0, 0.32),
        'czerwony': material('lampa_czerwona', (0.42, 0.012, 0.014), 0.16),
        'pomarancz': material('lampa_pomaranczowa', (0.75, 0.2, 0.01), 0.18),
        'bialy': material('lampa_biala', (0.72, 0.74, 0.76), 0.18),
        'tablica': material('tablica', (0.75, 0.75, 0.73), 0.5),
    }


def build():
    m = bay_mats()
    pt, pl, gu, sz, cz, wn = (m[k] for k in ('lakier', 'plastik', 'guma', 'szklo', 'czarny',
                                              'wnetrze'))

    # --- maska: poszycie i wytłoczka od spodu (s. 1715) ---
    hinge = empty('maska', (556, 0, 1086))
    OBJ['maska'] = hinge
    M = Mesh()
    hf = lambda u, v: V(lerp(hood_front(v * 735), hood_rear(v * 765), u),
                        v * lerp(705, 767, u),
                        hood_z(lerp(hood_front(v * 735), hood_rear(v * 765), u), v * lerp(705, 767, u)))
    ys = sorted({round(s * k, 4) for s in (-1, 1) for k in
                 (0, .12, .24, .31, .34, .37, .40, .43, .46, .49, .58, .68, .77, .80, .83, .86, .89, .95, 1)})
    us = [k / 16 for k in range(17)]
    sheet(M, us, ys, hf, UP, e=0.002)
    rim(M, us, ys, hf, UP, r=5, depth=17)
    skin = M.build('maska_poszycie', pt)
    M = Mesh()
    inner = lambda x, y: V(x, y, hood_z(x, y) - 24)
    b = [(hood_front(y) + 14, y) for y in np.linspace(-690, 690, 11)]
    b += [(x, hood_w(x) - 14) for x in np.linspace(-380, 480, 6)]
    b += [(hood_rear(y) - 14, y) for y in np.linspace(735, -735, 11)]
    b += [(x, -hood_w(x) + 14) for x in np.linspace(480, -380, 6)]
    cut = lambda s: fillet([(-330, 95 * s), (-330, 560 * s), (20, 600 * s)], 45)
    cut2 = lambda s: fillet([(-230, 65 * s), (120, 560 * s), (380, 620 * s), (380, 65 * s)], 45)
    panel(M, b, inner, -UP, [cut(1), cut(-1), cut2(1), cut2(-1)], grid=150, r=7, depth=-16)
    sheet(M, np.linspace(-430, 480, 7), np.linspace(-660, 660, 9),
          lambda x, y: V(x, y, hood_z(x, y) - 7), -UP)
    under = M.build('maska_spod', m['lakier'])
    for o in (skin, under):
        o.parent = hinge
        o.matrix_parent_inverse = hinge.matrix_basis.inverted()

    # --- pas przedni z siedmioma szczelinami i gniazdami lamp ---
    M = Mesh()
    slots = [fillet(rect(118 * k - 44, HV(712), 118 * k + 44, HV(926)), 24) for k in range(-3, 4)]
    lamps = [fillet(rect(min(s * 428, s * 706), HV(706), max(s * 428, s * 706), HV(930)), 24)
             for s in (-1, 1)]
    panel(M, rect(-YE, 0, YE, HL), header, FRONT, slots + lamps, grid=60, r=5, depth=34)
    one('pas_przedni', M, m['grill'])
    M = Mesh()
    sheet(M, np.linspace(-420, 420, 9), [HV(700), HV(800), HV(938)],
          lambda u, v: header(u, v) + V(42, 0, 0), FRONT, 0)
    for k in range(-3, 4):                                 # pionowe żebra atrapy w głębi
        for d in (-22, 0, 22):
            sheet(M, [118 * k + d - 1.5, 118 * k + d + 1.5], [HV(712), HV(820), HV(926)],
                  lambda u, v: header(u, v) + V(26, 0, 0), FRONT, 0)
    one('atrapa', M, cz)

    # --- reflektory: lampa 200x142 i kierunkowskaz pod nią ---
    M = Mesh()
    for s in (-1, 1):
        q = lambda a, b, c, d: rect(min(s * a, s * c), HV(b), max(s * a, s * c), HV(d))
        panel(M, q(424, 702, 710, 934), header, FRONT,
              [fillet(q(462, 780, 668, 919), 16), fillet(q(444, 714, 692, 764), 12)],
              grid=80, r=4, depth=30, off=-9, mat=0)
        panel(M, q(455, 773, 675, 926), header, FRONT, grid=70, hem=False, off=-46, mat=1)
        for i in range(12):                                # ryflowanie klosza
            y0 = 462 + 206 * i / 12
            panel(M, q(y0 + 0.8, 781, y0 + 206 / 12 - 0.8, 918), header, FRONT, grid=90, r=2.2,
                  depth=2, off=-10, mat=2)
        panel(M, fillet(q(447, 717, 689, 761), 10), header, FRONT, grid=80, r=4, depth=14, off=-8,
              mat=3)
    o = one('lampy_przod', M, [m['czarny'], m['chrom'], m['klosz'], m['pomarancz']])

    # --- błotnik przedni z narożnikiem ---
    M = Mesh()
    ye = lambda v: YE * side_y(-500, min(v, 950)) / W(-500) + 2 * G
    top = [(x, fender_top(x)[1] + fender_top(x)[3]) for x in np.linspace(-430, 640, 14)]
    vt = ZS0 + LS0
    front = [(fender_u(v, ye(v)), v) for v in (704, 760, 820, 870, ZS0, ZS0 + .25 * LS0, ZS0 + .5 * LS0,
                                               ZS0 + .72 * LS0, ZS0 + .9 * LS0)]
    rear = [p for p in shift(FD_F, -2 * G) if p[1] < 1062]
    out = (front + [(corner(vt)[0] + 6, vt)] + top + [(682, fender_top(660)[1] + 45)] + rear[::-1]
           + [(441, 443)] + ARCH_F[::-1] + [(-475, 392), (-545, 560)])
    fo = V(-0.7, 1, 0.5)
    lv = [704 + 25 * k for k in range(9)] + [ZS0 + LS0 * k / 6 for k in range(1, 6)]
    ex = [(corner(v)[0] + corner(v)[1] * (1 - a), v) for v in lv for a in np.linspace(0, math.pi / 2, 6)]
    panel(M, out, fender, fo, grid=78, extra=ex)
    b = [(sum(corner(z)) + d, z) for d, z in ((-26, 722), (22, 722), (22, 912), (-26, 912))]
    panel(M, fillet(b, 7), fender, fo, grid=30, r=4, depth=6, off=5, mat=1)
    panel(M, fillet(rect(470, 868, 536, 894), 9), side, LEFT, grid=60, r=4, depth=6, off=8, mat=1)
    both('blotnik_przod', M, [pt, m['pomarancz']])         # boczny kierunkowskaz W3W, s. 445

    # --- drzwi ---
    top_f = [(1150, ZD(1150) - 9), (1400, ZD(1400) - 9), (1664, ZD(1664) - 9)]
    door = FD_F + [(1118, 1489)] + top_f + FD_R[::-1][1:]
    trim = {}
    for name, o_, win, r, xs in (
            ('drzwi_przod', door, WIN_F, [22, 24, 26, 60], (640, 1602)),
            ('drzwi_tyl', shift(FD_R, 2 * G) + [(1674, ZD(1674) - 9), (2000, ZD(2000) - 9),
                                                (2352, ZD(2352) - 9)] + RD_R[::-1][1:],
             WIN_R, [24, 24, 26, 24], (1640, 2116))):
        M = Mesh()
        hole = fillet(win, r, 5)
        panel(M, o_, side, LEFT, [hole], grid=78, mat=0)
        panel(M, offset(o_[::1] if area(o_) > 0 else o_[::-1], 12), side, LEFT, [hole], grid=200,
              hem=False, off=-52, mat=1, flip=True)
        window(M, win, side, r, 2, 3)
        x0, x1 = xs
        slant = 26 if name == 'drzwi_tyl' else 0
        panel(M, fillet([(x0, 500), (x1 - slant, 500), (x1 + slant * 0.4, 566), (x0, 566)], 8), side,
              LEFT, grid=140, r=5, depth=6, off=9, mat=4)
        both(name, M, [pt, wn, sz, gu, pl])

    # --- klamki, zamki, lusterka ---
    for name, xh, xl in (('klamka_przod', 1505, 1572), ('klamka_tyl', 2262, None)):
        M = Mesh()
        panel(M, fillet(rect(xh - 105, 968, xh + 95, 1012), 14), side, LEFT, grid=90, r=3, depth=4,
              off=2, mat=0)
        panel(M, fillet([(xh - 96, 990), (xh + 40, 984), (xh + 88, 975), (xh + 88, 1006), (xh - 90, 1006)],
                        8), side, LEFT, grid=90, r=6, depth=9, off=15, mat=0)
        both(name, M, [cz])
    bms = []
    for s in (1, -1):
        bm = bmesh.new()
        c = V(792, s * 948, 1122)
        bm_box(bm, c, (104, 205, 134), rotm('z', 10 * s) @ rotm('y', 6), (0.72, 0.94))
        bm_box(bm, V(798, s * 828, 1086), (60, 90, 44), None)
        o = solid(f'lusterko_{"L" if s > 0 else "P"}', bm, cz, 26, 5, angle=20, smooth=60)
        bm = bmesh.new()
        r = rotm('z', 10 * s) @ rotm('y', 6)
        bm_box(bm, c + r @ V(50, 0, -4), (5, 176, 100), r)
        g = solid('lustro', bm, m['chrom'], 2, 2)
        OBJ[o.name] = join(o.name, [o, g])

    # --- tylny błotnik ---
    M = Mesh()
    zt = lambda x: ZD(x) - 3
    fr = shift(RD_R, 2 * G)
    lamp_z = (654, 948)
    rearline = [(quarter_u(z, GATE(z) + 2 * G), z) for z in (1545, 1480, 1400, 1300, 1200, 1100, 1010, 951)]
    lampx = 3326
    out = ([(2360, zt(2360)), (2700, zt(2700)), (3040, zt(3040)), (3150, zt(3150))] + rearline
           + [(lampx, 951), (lampx, 651)]
           + [(quarter_u(651, GATE(651) + 2 * G), 651), (quarter_u(640, 600), 560), (3300, 470),
              (2996, 442)] + ARCH_R[::-1] + [(2130, 443)] + fr)
    panel(M, out, quarter, lambda u, z: LEFT if u < XR(z) - RC * 0.7 else REAR,
          [fillet(WIN_Q, [26, 26, 30, 26], 5)], grid=74,
          extra=corner_grid(lambda z: XR(z) - 6 - RC, RC, range(960, 1540, 48)))
    window(M, WIN_Q, side, [26, 26, 30, 26], 1, 2)
    panel(M, offset([(2370, 1500), (2450, 1090), (2450, 840), (2900, 800), (3300, 640), (3300, 1100),
                     (3110, 1516)][::1], 4), side, LEFT, [fillet(WIN_Q, 26, 5)], grid=220, hem=False,
          off=-52, mat=3, flip=True)
    both('blotnik_tyl', M, [pt, sz, gu, wn])
    M = Mesh()                                             # klapka wlewu paliwa, tylko z lewej
    panel(M, fillet(rect(3014, 772, 3200, 906), 24), quarter, LEFT, grid=80, r=4, depth=5, off=2.5)
    one('wlew_paliwa', M, pt)

    # --- lampy tylne: czerwony, pomarańczowy, biały ---
    M = Mesh()
    for z0, z1, k in ((777, 946, 0), (717, 774, 1), (656, 714, 2)):
        b = [(lampx + 3, z0), (quarter_u(z0, GATE(z0) + 3 * G), z0), (quarter_u(z1, GATE(z1) + 3 * G), z1),
             (lampx + 3, z1)]
        panel(M, b, quarter, lambda u, z: LEFT if u < 3390 else REAR, grid=26, r=5, depth=26, off=6,
              mat=k)
    both('lampa_tyl', M, [m['czerwony'], m['pomarancz'], m['bialy']])

    # --- klapa ---
    M = Mesh()
    e = [(GATE(z) - 1, z) for z in (652, 800, 945, 1060, 1200, 1350, 1470, 1530)]
    out = e + [(-y, z) for y, z in e[::-1]]
    hole = [(552, 1096), (-552, 1096), (-496, 1470), (496, 1470)]
    plate = fillet(rect(-285, 762, 285, 902), 16)
    panel(M, out, gate, REAR, [fillet(hole, 42, 6), plate], grid=80)
    window(M, hole, gate, 42, 1, 2, REAR)
    panel(M, offset(plate, -6), gate, REAR, grid=150, hem=False, off=-14, mat=0)
    panel(M, fillet(rect(-262, 778, 262, 888), 8), gate, REAR, grid=150, r=2, depth=4, off=-9, mat=3)
    panel(M, fillet(rect(-92, 700, 92, 742), 12), gate, REAR, grid=60, r=6, depth=10, off=10, mat=4)
    panel(M, fillet(rect(-60, 1492, 60, 1520), 8), gate, REAR, grid=60, r=3, depth=5, off=5, mat=5)
    panel(M, offset(out if area(out) > 0 else out[::-1], 20), gate, REAR, [fillet(hole, 42, 6)],
          grid=220, hem=False, off=-50, mat=6, flip=True)
    one('klapa', M, [pt, sz, gu, m['tablica'], cz, m['czerwony'], wn])
    bm = bmesh.new()                                       # tylna wycieraczka
    a = gate(0, 1080) + V(16, 0, 0)
    bm_cyl(bm, a - V(12, 0, 0), a + V(16, 0, 0), 17, 16)
    b_ = gate(-330, 1150) + V(20, 0, 0)
    bm_tube(bm, [a + V(12, 0, 0), (a + b_) / 2 + V(16, 0, 0), b_ + V(8, 0, 0)], 6, 6, 4)
    bm_tube(bm, [gate(-120, 1128) + V(10, 0, 0), gate(-330, 1150) + V(12, 0, 0),
                 gate(-500, 1166) + V(10, 0, 0)], 6, 6, 4)
    OBJ['wycieraczka_tyl'] = solid('wycieraczka_tyl', bm, cz, 0)

    # --- dach, rynienki, słupki ---
    M = Mesh()
    ths = sorted({round(s * t, 2) for s in (-1, 1) for t in
                  (0, 4, 6.5, 8, 9.2, 10.5, 12, 15, 20, 24, 25.8, 27.2, 28.6, 30.5, 34, 40, 45, 47.5,
                   49.6, 51.8, 54.5, 60, 66, 72, 78, 84, 88.5)})
    us = [0, .02, .045, .068, .085, .11, .2, .32, .45, .58, .7, .82, .91, .938, .955, .975, .99, 1]
    sheet(M, us, ths, roof, UP, e=0.004)
    rim(M, us, ths, lambda u, v: roof(u, v), UP, r=4, depth=14)
    sheet(M, np.linspace(0.02, 0.985, 8), np.linspace(-86, 86, 11), roof, UP, mat=1, flip=True, off=-22,
          e=0.004)
    one('dach', M, [pt, wn])
    M = Mesh()
    xs = list(np.linspace(1044, 3080, 20)) + [3108, 3126, 3140]
    dip = [0] * 20 + [2, 7, 15]                            # tył chowa się za narożnik
    pts = [side(x, ZD(x) + 2) - V(0, d, 0) for x, d in zip(xs, dip)]
    sweep(M, pts, [(-10, -7), (9, -7), (11, -4), (11, 5), (7, 5), (6, -1), (-10, 1)],
          lambda i: (LEFT, UP))
    both('rynienka', M, [pt])
    M = Mesh()
    ea = [(p[0], p[1]) for p in FD_F if p[1] > 1062] + [(1118, 1489)]
    rows = []
    n = 14
    zs = np.linspace(1064, 1492, n)
    fx = curve([(p[1], p[0]) for p in ea])
    for z in zs:
        w = (z - 1112) / 392
        p3 = side(fx(z) - 2 * G, z)
        k = max(w, -0.12)
        p0 = glass_front(1, k) + V(-2, 5, 2)
        d = np.linalg.norm(p3 - p0)
        p1 = p0 + V(-0.10, 0.52, -0.03) * d
        nx = unit(side(p3[0] - 5, z) - p3)
        p2 = p3 + nx * d * 0.52
        rows.append([p0, p1, p2, p3])
    ts = np.linspace(0, 1, 9)
    bez = lambda r, t: ((1 - t) ** 3 * r[0] + 3 * t * (1 - t) ** 2 * r[1] + 3 * t * t * (1 - t) * r[2]
                        + t**3 * r[3])

    def pil(u, v):
        i = min(max(int(u), 0), n - 2)
        return bez(rows[i], v) * (1 - (u - i)) + bez(rows[i + 1], v) * (u - i)

    sheet(M, list(range(n)), ts, pil, V(-0.5, 0.8, 0.3), e=0.01)
    rim(M, list(range(n)), ts, pil, V(-0.5, 0.8, 0.3), r=3, depth=12)
    both('slupek_A', M, [pt])

    # --- antena: stały maszt na prawym przednim błotniku (rozdz. 8F) ---
    bm = bmesh.new()
    a = V(470, -(hood_w(470) + 44), hood_z(470, hood_w(470)) - 4)
    up = unit(V(0.16, 0, 1))
    bm_lathe(bm, a, up, [(0, 21), (10, 19), (26, 9), (34, 5), (34, 0)], 14)
    bm_cyl(bm, a + up * 30, a + up * 800, 2.6, 6)
    OBJ['antena'] = solid('antena', bm, cz, 0)

    # --- szyba przednia, podszybie, wycieraczki ---
    M = Mesh()
    us = np.linspace(-1, 1, 13)
    sheet(M, us, np.linspace(0, 1, 6), glass_front, V(-0.6, 0, 0.7), 0, e=0.01)
    loop = ([glass_front(u, 0) for u in us] + [glass_front(1, w) for w in (.25, .5, .75)]
            + [glass_front(u, 1) for u in us[::-1]] + [glass_front(-1, w) for w in (.75, .5, .25)])
    nn = surf_normal(glass_front, 0, 0.5, V(-0.6, 0, 0.7), 0.01)
    c = sum(loop) / len(loop)

    def fr(i):
        t = unit(loop[(i + 1) % len(loop)] - loop[i - 1])
        a = unit(np.cross(t, nn))
        return (a if float(a @ (loop[i] - c)) < 0 else -a), nn

    sweep(M, loop, [(-13, -8), (13, -8), (13, 1), (6, 5), (-13, 5)], fr, closed=True, mat=1)
    one('szyba_przod', M, [sz, gu])
    M = Mesh()

    def cowl(y, t):
        a = V(hood_rear(y) + 10, y, hood_z(hood_rear(y), y) - 16)
        g = glass_front(max(-1.06, min(1.06, y / 716)), -0.02) + V(-4, 0, -4)
        return a + (V(g[0], y, g[2]) - a) * t

    sheet(M, np.linspace(-752, 752, 17), np.linspace(0, 1, 5), cowl, UP, e=0.02)
    for k in range(-14, 15):                               # kratka wlotu powietrza
        y = 46 * k
        sheet(M, [y - 13, y + 13], [0.22, 0.5, 0.62], lambda a, t: cowl(a, t) + V(0, 0, 3), UP, 1,
              e=0.02)
    one('podszybie', M, [cz, gu])
    bm = bmesh.new()
    for y0, y1 in ((560, -70), (-60, -640)):
        a = glass_front(y0 / 716, 0.0) + V(-34, 0, 14)
        tip = glass_front((y0 * 0.35 + y1 * 0.65) / 690, 0.13) + nn * 16
        bm_cyl(bm, a - V(0, 0, 18), a + V(0, 0, 10), 13, 12)
        bm_tube(bm, [a + V(0, 0, 8), (a + tip) / 2 + nn * 12, tip], 5, 6, 4)
        bl = [glass_front(lerp(y0 - 90, y1, k / 5) / 690, 0.05 + 0.10 * k / 5) + nn * 8 for k in range(6)]
        bm_tube(bm, bl, 6, 6, 2)
    OBJ['wycieraczki'] = solid('wycieraczki', bm, cz, 0)

    # --- progi, nadkola (poszerzenia), listwy na błotniku ---
    M = Mesh()
    panel(M, [(444, 437), (2128, 437), (2142, 404), (2142, 356), (436, 356), (436, 396)], side, LEFT,
          grid=120, r=4, depth=40, mat=0)
    both('prog', M, pt)
    M = Mesh()
    for arch_ in (ARCH_F, ARCH_R):
        path = densify([tuple(p) for p in arch_], 45)
        path = path[: path.index(min(path, key=lambda p: math.dist(p, arch_[-1]))) + 1]
        pts = [side(*p) for p in path]
        k = len(path)

        def fr(i, path=path, k=k):
            a, b_ = path[max(i - 1, 0)], path[min(i + 1, k - 1)]
            t = unit(V(b_[0] - a[0], 0, b_[1] - a[1]))
            return V(-t[2], 0, t[0]), LEFT

        sweep(M, pts, [(-3, -45), (-3, 14), (2, 24), (14, 28), (48, 20), (57, 12), (59, -4)], fr, mat=0,
              sharp=50)
    panel(M, fillet([(320, 500), (600, 500), (600, 566), (284, 566)], 8), side, LEFT, grid=140, r=5,
          depth=6, off=9, mat=0)
    both('nadkole', M, [pl])

    # --- zderzaki ---
    def bumper(path, sgn, name, zc, caps_from, beam, cap, extra):
        P_ = [V(x, y, 0) for x, y in path]
        full = P_ + [V(p[0], -p[1], 0) for p in P_[::-1][1:]]
        full = spline(full, 5)
        nrm = []
        for i in range(len(full)):
            t = unit(full[min(i + 1, len(full) - 1)] - full[max(i - 1, 0)])
            a = V(t[1], -t[0], 0)
            nrm.append(a if a[0] * sgn > 0 or (abs(a[0]) < 0.2 and a[1] * full[i][1] > 0) else -a)
        M_ = Mesh()
        base = [p + V(0, 0, zc) for p in full]
        mid = [i for i, p in enumerate(full) if abs(p[1]) <= caps_from]
        sweep(M_, [base[i] for i in mid], beam, lambda i: (nrm[mid[i]], UP), mat=0, sharp=40)
        for s in (1, -1):
            ids = [i for i, p in enumerate(full) if p[1] * s >= caps_from - 30]
            sweep(M_, [base[i] for i in ids], cap, lambda i, ids=ids: (nrm[ids[i]], UP), mat=1, sharp=40)
            c_ = min(ids, key=lambda i: abs(abs(full[i][1]) - caps_from))
            if extra:
                q = [base[c_] + V(0, d, 0) for d in (-44, -36, 36, 44)]
                sweep(M_, q, extra, lambda i: (V(sgn, 0, 0), UP), mat=1, sharp=40)
        one(name, M_, [m['czarny'], pl])

    beam = [(-95, -72), (-6, -72), (0, -64), (0, -26), (-7, -21), (-7, -9), (0, -4), (0, 34), (-7, 39),
            (-7, 50), (0, 55), (-4, 66), (-14, 74), (-95, 74)]
    cap = [(-95, -108), (-26, -108), (-2, -92), (4, -60), (5, 30), (-1, 36), (-1, 46), (4, 52), (0, 74),
           (-12, 90), (-30, 96), (-95, 96)]
    guard = [(-60, -96), (8, -96), (22, -84), (26, -40), (26, 56), (20, 84), (4, 98), (-60, 98)]
    bumper([(-462, 868), (-580, 864), (-664, 826), (-708, 740), (-724, 600), (-731, 400), (-735, 0)], -1,
           'zderzak_przod', 598, 440, beam, cap, guard)
    beam = [(-85, -70), (-8, -70), (0, -60), (0, 30), (-3, 58), (-12, 70), (-85, 70)]
    cap = [(-85, -88), (-22, -88), (0, -74), (5, -50), (5, 26), (-1, 32), (-1, 42), (4, 48), (0, 66),
           (-12, 78), (-85, 78)]
    bumper([(3000, 868), (3200, 862), (3400, 838), (3478, 776), (3508, 660), (3517, 460), (3520, 0)], 1,
           'zderzak_tyl', 562, 560, beam, cap, None)
    M = Mesh()                                             # fartuch pod przednim zderzakiem
    pts = spline([V(-452, 838, 420), V(-560, 828, 420), V(-634, 780, 420), V(-664, 600, 420),
                  V(-672, 0, 420), V(-664, -600, 420), V(-634, -780, 420), V(-560, -828, 420),
                  V(-452, -838, 420)], 4)
    nr = []
    for i in range(len(pts)):
        t = unit(pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)])
        nr.append(V(-t[1], t[0], 0) if -t[1] < 0 or t[0] * pts[i][1] > 0 else V(t[1], -t[0], 0))
    sweep(M, pts, [(-60, -46), (-12, -46), (0, -34), (6, 80), (-60, 80)], lambda i: (nr[i], UP))
    one('fartuch', M, [cz])

    wheels(m)
    interior(m)
    return OBJ


def wheels(m):
    """Koło 15 cali, opona 225/75 R15 (s. 1690): promień 359 mm, w modelu lekko ugięta."""
    R, w = 354, 112
    M = Mesh()
    prof = [(-86, 196), (-104, 214), (-114, 250), (-117, 285), (-112, 318), (-101, 338), (-92, 346),
            (-84, 350), (84, 350), (92, 346), (101, 338), (112, 318), (117, 285), (114, 250), (104, 214),
            (86, 196)]
    n = 40
    rows = []
    for k in range(n):
        t = 2 * math.pi * k / n
        c, s = math.cos(t), math.sin(t)
        row = []
        for i, (y, r) in enumerate(prof):
            a, b = prof[max(i - 1, 0)], prof[min(i + 1, len(prof) - 1)]
            d = unit(V(b[0] - a[0], b[1] - a[1]))
            row.append(M.add((c * r, y, s * r), V(c * d[0], -d[1], s * d[0])))
        rows.append(row)
    M.grid(rows, 0, close_u=True)
    tyre = M.build('opona', m['guma'])
    bm = bmesh.new()                                       # klocki bieżnika
    nb = 36
    for k in range(nb):
        for j, (y, wy, da, tw) in enumerate(((-88, 34, 0, 14), (-46, 36, .5, -20), (0, 34, .15, 20),
                                             (46, 36, .65, -20), (88, 34, 0, -14))):
            t = 2 * math.pi * (k + da) / nb
            rot = rotm('y', math.degrees(-t)) @ rotm('x', 0) @ rotm('x', tw * 0)
            r = R - (5 if abs(y) > 80 else 1)
            c = V(math.cos(t) * r, y, math.sin(t) * r)
            tilt = rotm('z', 9 * np.sign(y)) if abs(y) > 80 else np.eye(3)
            bm_box(bm, c, (12, wy, 43), rot @ tilt, None, bez=(5,))      # spód klocka i tak tkwi w oponie
    tread = solid('bieznik', bm, m['guma'], 0)
    parts = [tyre, tread]
    bm = bmesh.new()                                       # obręcz
    bm_lathe(bm, (0, -100, 0), (0, 1, 0),
             [(0, 178), (8, 190), (16, 190), (24, 176), (90, 158), (150, 168), (176, 184), (184, 198),
              (194, 204), (200, 202), (202, 196), (192, 190), (176, 176)], 36, 0, caps=False)
    parts.append(solid('obrecz', bm, m['felga'], 0, smooth=45))
    bm = bmesh.new()
    face = lambda a, r: None
    for k in range(5):                                     # pięć szerokich ramion
        t0 = 2 * math.pi * k / 5 + math.pi / 2
        q = []
        for a, r in ((-0.30, 62), (-0.235, 110), (-0.27, 176), (0.27, 176), (0.235, 110), (0.30, 62)):
            q.append((math.cos(t0 + a) * r, math.sin(t0 + a) * r))
        bm_prism(bm, q, lambda x, z: V(x, 52, z),
                 lambda x, z: V(x, 84 - 0.10 * max(0, 120 - math.hypot(x, z)), z))
    bm_cyl(bm, (0, 40, 0), (0, 86, 0), 74, 32)
    parts.append(solid('ramiona', bm, m['felga'], 5, 2))
    bm = bmesh.new()
    bm_cyl(bm, (0, 84, 0), (0, 98, 0), 33, 28, r2=30)
    parts.append(solid('dekielek', bm, m['plastik'], 3, 2))
    bm = bmesh.new()
    for k in range(5):
        t = 2 * math.pi * k / 5 + math.pi / 2 + math.pi / 5
        c = V(math.cos(t) * 54, 80, math.sin(t) * 54)
        bm_cyl(bm, c, c + V(0, 18, 0), 10, 6)
    parts.append(solid('nakretki', bm, m['chrom'], 2, 2))
    w0 = join('kolo_LP', parts)
    import bpy
    for name, x, s in (('kolo_LP', 0, 1), ('kolo_PP', 0, -1), ('kolo_LT', 2576, 1), ('kolo_PT', 2576, -1)):
        o = w0 if name == 'kolo_LP' else bpy.data.objects.new(name, w0.data)
        if o is not w0:
            bpy.context.scene.collection.objects.link(o)
        o.location = (s * 0.7365, x * 0.001, 0.351)
        o.rotation_euler = (0, 0, 0 if s > 0 else math.pi)
        OBJ[name] = o


def interior(m):
    wn, cz = m['wnetrze'], m['czarny']
    parts = []
    bm = bmesh.new()
    podwozie.platy_podlogi(bm, 450, 20)                    # podłoga po bokach tunelu
    bm_box(bm, (2790, 0, 640), (1160, 1060, 20))
    for y, h, w in ((-463, 640, 574), (482, 640, 536), (19, 430, 390)):       # gródź z otworem na skrzynię
        bm_box(bm, (640, y, 1080 - h / 2), (20, w, h))
    bm_box(bm, (1440, 0, 545), (1580, 372, 210), None, (1, 0.78))            # tunel
    bm_box(bm, (1305, 226, 540), (270, 112, 200))
    parts.append(solid('podloga', bm, wn, 0))
    bm = bmesh.new()                                       # deska rozdzielcza
    prof = [(660, 1118), (760, 1110), (880, 1096), (985, 1066), (1010, 1010), (985, 900), (930, 800),
            (700, 780), (660, 800)]
    bm_prism(bm, prof, lambda x, z: V(x, -735, z), lambda x, z: V(x, 735, z))
    bm_box(bm, (960, 372, 1104), (150, 400, 56), rotm('y', -10), (0.8, 0.94))
    parts.append(solid('deska', bm, wn, 16, 3))
    bm = bmesh.new()                                       # kierownica po lewej
    ax = unit(V(0.86, 0, 0.42))
    c = V(1126, 372, 1048)
    from geo import basis
    a, b = basis(ax)
    ring = [c + (a * math.cos(t) + b * math.sin(t)) * 186 for t in np.linspace(0, 2 * math.pi, 37)]
    bm_tube(bm, ring, 14, 8, 1, caps=False)
    bm_cyl(bm, c - ax * 210, c - ax * 18, 34, 14)
    bm_cyl(bm, c - ax * 28, c + ax * 4, 74, 20)
    for t in (0.0, math.pi / 2, math.pi):
        e = c + (a * math.cos(t) + b * math.sin(t)) * 180
        bm_cyl(bm, c - ax * 10, e, 13, 8)
    parts.append(solid('kierownica', bm, cz, 0))
    for y in (372, -372):
        bm = bmesh.new()
        bm_box(bm, (1500, y, 640), (500, 500, 170), rotm('y', 6))
        bm_box(bm, (1742, y, 930), (150, 480, 600), rotm('y', 16), (0.8, 0.86))
        bm_box(bm, (1846, y, 1290), (100, 250, 170), rotm('y', 14), (0.8, 0.9))
        parts.append(solid('fotel', bm, wn, 44, 3, angle=20, smooth=60))
    bm = bmesh.new()
    bm_box(bm, (2300, 0, 660), (480, 1230, 170), rotm('y', 6))
    bm_box(bm, (2540, 0, 930), (140, 1230, 540), rotm('y', 16), (0.8, 0.96))
    parts.append(solid('kanapa', bm, wn, 44, 3, angle=20, smooth=60))
    OBJ['wnetrze'] = join('wnetrze', parts)
