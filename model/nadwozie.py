"""Nadwozie Cherokee XJ 1999, 4 drzwi, kierownica po lewej.

Obrysy boczne: rysunek ze s. 26 (skala z rozstawu osi 2576 mm). Przód, tył, żebra
dachu i listwy: s. 1811. Szerokości: s. 1812, 1818, 1819. Wystawanie zderzaków jest dobrane
na oko tak, żeby zgadzała się długość 4255 mm.

Łuki kół, listwy, kierunkowskaz boczny, tylna szyba, relingi, obręcze i podział na lakier
i szary plastik są zmierzone na zdjęciach auta: z par punktów o znanych wymiarach wychodzi
położenie aparatu, a z niego miejsce reszty (błąd około 2 cm).
"""
import math

import bmesh
import numpy as np

import podwozie
from geo import (Mesh, V, area, bm_box, bm_cyl, bm_lathe, bm_prism, bm_puszka, bm_tube, curve, densify,
                 empty, fillet, gesciej, join, lerp, material, mirror_y, offset, panel, rect, rim, rotm,
                 sheet, soft, solid, spline, step, surf_normal, sweep, unit)

LEFT = V(0, 1, 0)
UP = V(0, 0, 1)
FRONT = V(-1, 0, 0)
REAR = V(1, 0, 0)
G = 3.6          # połowa szczeliny między blachami
OBJ = {}


# --- powierzchnie -------------------------------------------------------------

W = curve([(-760, 662), (-600, 742), (-500, 761), (-300, 801), (0, 833), (400, 849), (900, 856),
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
YE, RF = 712.0, 26.0        # bok pasa przedniego i promień narożnika błotnika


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
    return HX(hv) + 36 * (YE / 705) ** 2 - 14 * (1 - t), lerp(RF, 9, t * t * (3 - 2 * t))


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


GATE = curve([(640, 684), (945, 684), (1060, 650), (1250, 612), (1400, 584), (1540, 560)])
# Nad lampami klapa zachodzi na bok auta: szczelina od lampy w górę.
XS = curve([(940, 3326), (1065, 3316), (1166, 3297), (1267, 3272), (1370, 3240), (1474, 3193), (1545, 3150)])


def gate_flat(z):
    """Połowa szerokości płaskiej części klapy, dalej zaczyna się narożnik."""
    return side_y(XR(z) - 6 - RC, z) - RC


def gate(y, z):
    """Klapa: y to droga w poprzek, a poza płaską częścią dalej po zawinięciu na bok."""
    yb = gate_flat(z)
    if abs(y) > yb:
        p = quarter(quarter_u(z, abs(y)), z)
        return V(p[0], math.copysign(p[1], y), z)
    return V(XR(z) - 6 + 22 * (1 - (y / yb) ** 2), y, z)


def seam(z, d=0.0):
    """Parametr u powierzchni quarter na szczelinie klapy, odsunięty o d do tyłu."""
    x0, x = XR(z) - 6 - RC, XS(z)
    return d + (x if x <= x0 else x0 + RC * math.asin(min(1.0, (x - x0) / RC)))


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
ARCH_F = fillet([(-462, 366), (-308, 700), (-246, 787), (225, 787), (298, 718), (512, 388)],
                [0, 130, 110, 110, 130, 0])
ARCH_R = fillet([(2136, 396), (2262, 652), (2356, 766), (2800, 766), (2872, 690), (2987, 442)],
                [0, 130, 110, 110, 130, 0])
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
    h = fillet(hole, r)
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
        'plastik': material('plastik', (0.062, 0.066, 0.071), 0.62),       # zderzaki, relingi
        'listwa': material('listwa', (0.15, 0.16, 0.167), 0.66),           # wyblakłe listwy boczne
        'czarny': material('czarny', (0.018, 0.019, 0.021), 0.55),
        'guma': material('guma', (0.022, 0.022, 0.024), 0.8),
        'szklo': material('szklo', (0.05, 0.065, 0.07), 0.05, 0, 0.55, double=True),
        'wnetrze': material('wnetrze', (0.085, 0.082, 0.078), 0.85, double=True),
        'fotele': material('fotele', (0.36, 0.31, 0.24), 0.9),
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
    pt, pl, li, gu, sz, cz, wn = (m[k] for k in ('lakier', 'plastik', 'listwa', 'guma', 'szklo',
                                                  'czarny', 'wnetrze'))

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
    slots = [fillet(rect(128 * k - 46, HV(703), 128 * k + 46, HV(917)), 24) for k in range(-3, 4)]
    lamps = [fillet(rect(min(s * 456, s * 706), HV(699), max(s * 456, s * 706), HV(924)), 24)
             for s in (-1, 1)]
    panel(M, rect(-YE, 0, YE, HL), header, FRONT, slots + lamps, grid=60, r=5, depth=34)
    one('pas_przedni', M, m['grill'])
    M = Mesh()
    sheet(M, np.linspace(-448, 448, 9), [HV(694), HV(800), HV(930)],
          lambda u, v: header(u, v) + V(42, 0, 0), FRONT, 0)
    for k in range(-3, 4):                                 # pionowe żebra atrapy w głębi
        for d in (-22, 0, 22):
            sheet(M, [128 * k + d - 1.5, 128 * k + d + 1.5], [HV(703), HV(810), HV(917)],
                  lambda u, v: header(u, v) + V(26, 0, 0), FRONT, 0)
    one('atrapa', M, cz)

    # --- reflektory: lampa 200x142 i kierunkowskaz pod nią ---
    M = Mesh()
    for s in (-1, 1):
        q = lambda a, b, c, d: rect(min(s * a, s * c), HV(b), max(s * a, s * c), HV(d))
        panel(M, q(452, 686, 710, 928), header, FRONT,
              [fillet(q(475, 775, 675, 917), 16), fillet(q(468, 698, 700, 746), 12)],
              grid=80, r=4, depth=30, off=-9, mat=0)
        panel(M, q(468, 768, 682, 924), header, FRONT, grid=70, hem=False, off=-46, mat=1)
        for i in range(12):                                # ryflowanie klosza
            y0 = 475 + 200 * i / 12
            panel(M, q(y0 + 0.8, 776, y0 + 200 / 12 - 0.8, 916), header, FRONT, grid=90, r=2.2,
                  depth=2, off=-10, mat=2)
        panel(M, fillet(q(471, 701, 697, 743), 10), header, FRONT, grid=80, r=4, depth=14, off=-8,
              mat=3)
    o = one('lampy_przod', M, [m['grill'], m['chrom'], m['klosz'], m['pomarancz']])

    # --- błotnik przedni z narożnikiem ---
    M = Mesh()
    ye = lambda v: YE * side_y(-500, min(v, 950)) / W(-500) + 2 * G
    top = [(x, fender_top(x)[1] + fender_top(x)[3]) for x in np.linspace(-430, 640, 14)]
    vt = ZS0 + LS0
    lv = [704 + (ZS0 - 704) * k / 8 for k in range(8)] + [ZS0 + LS0 * k / 10 for k in range(10)]
    front = [(fender_u(v, ye(v)), v) for v in lv]
    rear = [p for p in shift(FD_F, -2 * G) if p[1] < 1062]
    out = (front + [(corner(vt)[0] + 6, vt)] + top + [(682, fender_top(660)[1] + 45)] + rear[::-1]
           + [(441, 443)] + ARCH_F[::-1] + [(-475, 392), (-545, 560)])
    fo = V(-0.7, 1, 0.5)
    ex = [(corner(v)[0] + corner(v)[1] * (1 - a), v) for v in lv for a in np.linspace(0, math.pi / 2, 13)]
    panel(M, out, fender, fo, grid=78, extra=ex)
    b = [(sum(corner(z)) + d, z) for d, z in ((-20, 692), (26, 692), (26, 880), (-20, 880))]
    panel(M, fillet(b, 7), fender, fo, grid=20, r=4, depth=6, off=5, mat=1)
    panel(M, fillet(rect(12, 862, 93, 888), 7), side, LEFT, grid=60, r=4, depth=6, off=8, mat=1)
    both('blotnik_przod', M, [pt, m['pomarancz']])         # boczny kierunkowskaz W3W, s. 445

    # --- drzwi ---
    top_f = [(1150, ZD(1150) - 9), (1400, ZD(1400) - 9), (1664, ZD(1664) - 9)]
    door = FD_F + [(1118, 1489)] + top_f + FD_R[::-1][1:]
    trim = {}
    for name, o_, win, r, xs in (
            ('drzwi_przod', door, WIN_F, [22, 24, 26, 60], (640, 1602, 1602)),
            ('drzwi_tyl', shift(FD_R, 2 * G) + [(1674, ZD(1674) - 9), (2000, ZD(2000) - 9),
                                                (2352, ZD(2352) - 9)] + RD_R[::-1][1:],
             WIN_R, [24, 24, 26, 24], (1640, 2118, 2147))):
        M = Mesh()
        hole = fillet(win, r)
        panel(M, o_, side, LEFT, [hole], grid=78, mat=0)
        panel(M, offset(o_[::1] if area(o_) > 0 else o_[::-1], 12), side, LEFT, [hole], grid=200,
              hem=False, off=-52, mat=1, flip=True)
        window(M, win, side, r, 2, 3)
        x0, x1, x2 = xs
        panel(M, fillet([(x0, 590), (x1, 590), (x2, 657), (x0, 657)], 8), side, LEFT, grid=140, r=5,
              depth=6, off=9, mat=4)
        both(name, M, [pt, wn, sz, gu, li])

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
        c, r = V(848, s * 896, 1152), rotm('z', -25 * s) @ rotm('y', 4)      # zewnętrzny koniec dalej z tyłu
        ob = fillet([(91, -40), (91, 38), (45, 71), (-35, 71), (-92, 22), (-92, -80), (-20, -77), (66, -64)],
                    [40, 52, 78, 90, 70, 24, 0, 50])             # zarys od przodu: (na zewnątrz, w górę)
        at = lambda x, k: (lambda a, b: c + r @ V(x, s * a * k * 1.08, b * k * 0.9))
        bm_puszka(bm, ob, [(a * 0.8, b * 0.8) for a, b in ob], -42, 48, 0, 18, lambda a, b, x: at(-x, 1)(a, b))
        bm_box(bm, V(812, s * 800, 1092), (64, 110, 44), None)
        o = solid(f'lusterko_{"L" if s > 0 else "P"}', bm, cz, 0)
        bm = bmesh.new()
        bm_prism(bm, ob, at(43.5, 0.86), at(40, 0.86))
        g = solid('lustro', bm, m['chrom'], 0)
        OBJ[o.name] = join(o.name, [o, g])

    # --- tylny błotnik ---
    M = Mesh()
    zt = lambda x: ZD(x) - 3
    fr = shift(RD_R, 2 * G)
    lamp_z = (654, 948)
    rearline = [(seam(z, -G), z) for z in (1541, 1480, 1400, 1300, 1200, 1100, 1010, 953)]
    lampx = 3322
    out = ([(2360, zt(2360)), (2700, zt(2700)), (3040, zt(3040)), (3100, zt(3100))] + rearline
           + [(lampx, 951), (lampx, 651)]
           + [(quarter_u(651, GATE(651) + 2 * G), 651), (quarter_u(640, 600), 560), (3300, 470),
              (2996, 442)] + ARCH_R[::-1] + [(2130, 443)] + fr)
    panel(M, out, quarter, lambda u, z: LEFT if u < XR(z) - RC * 0.7 else REAR,
          [fillet(WIN_Q, [26, 26, 30, 26])], grid=74,
          extra=corner_grid(lambda z: XR(z) - 6 - RC, RC, range(960, 1540, 48)))
    window(M, WIN_Q, side, [26, 26, 30, 26], 1, 2)
    panel(M, offset([(2370, 1500), (2450, 1090), (2450, 840), (2900, 800), (3300, 640), (3300, 1100),
                     (3110, 1516)][::1], 4), side, LEFT, [fillet(WIN_Q, 26)], grid=220, hem=False,
          off=-52, mat=3, flip=True)
    both('blotnik_tyl', M, [pt, sz, gu, wn])
    M = Mesh()                                             # klapka wlewu paliwa, tylko z lewej
    panel(M, fillet(rect(3014, 772, 3200, 906), 24), quarter, LEFT, grid=80, r=4, depth=5, off=2.5)
    one('wlew_paliwa', M, pt)

    # --- lampy tylne od góry: czerwony, pomarańczowy, biały, duży czerwony ---
    M = Mesh()
    for z0, z1, k in ((898, 946, 0), (845, 895, 1), (797, 842, 2), (656, 794, 0)):
        b = [(lampx + 3, z0), (quarter_u(z0, GATE(z0) + 3 * G), z0), (quarter_u(z1, GATE(z1) + 3 * G), z1),
             (lampx + 3, z1)]
        panel(M, b, quarter, lambda u, z: LEFT if u < 3390 else REAR, grid=26, r=5, depth=26, off=6,
              mat=k)
    both('lampa_tyl', M, [m['czerwony'], m['pomarancz'], m['bialy']])

    # --- klapa ---
    M = Mesh()
    rx = lambda z: XR(z) - 6 - RC + RC * math.pi / 2 + side_y(XR(z) - 6 - RC, z) - RC   # y + u na klapie
    e = [(GATE(z) - 1, z) for z in (652, 800, 944)]
    e += [(rx(z) - seam(z, G), z) for z in (951, 1010, 1100, 1200, 1300, 1400, 1480, 1530)]
    out = e + [(-y, z) for y, z in e[::-1]]
    hole = [(677, 1056), (-677, 1056), (-588, 1502), (588, 1502)]
    glass = fillet([(602, 1099), (-602, 1099), (-551, 1484), (551, 1484)], 50)
    plate = fillet(rect(-345, 764, 345, 903), 16)
    bend = [(s * (side_y(XR(z) - 6 - RC, z) - RC + RC * a), z) for s in (1, -1) for z in range(985, 1530, 60)
            for a in np.linspace(0, math.pi / 2, 5)]
    panel(M, out, gate, lambda y, z: REAR + V(0, math.copysign(0.8, y) if abs(y) > 560 else 0, 0),
          [fillet(hole, 30), plate], grid=80, extra=bend)
    window(M, hole, gate, 30, 1, 2, REAR)
    panel(M, fillet(hole, 30), gate, REAR, [glass], grid=220, hem=False, off=-8, mat=4)
    panel(M, offset(plate, -6), gate, REAR, grid=150, hem=False, off=-14, mat=0)
    panel(M, fillet(rect(-262, 787, 262, 897), 8), gate, REAR, grid=150, r=2, depth=4, off=-9, mat=3)
    panel(M, fillet(rect(-360, 909, 360, 955), 12), gate, REAR, grid=110, r=8, depth=16, off=20, mat=0)
    panel(M, fillet(rect(-92, 706, 92, 752), 12), gate, REAR, grid=60, r=6, depth=10, off=10, mat=4)
    panel(M, fillet(rect(-104, 1517, 104, 1562), 9), lambda y, z: V(XR(1540) + 24 - (z - 1540) * 0.45, y, z),
          REAR, grid=110, r=5, depth=30, mat=5)
    back = [(664, 672), (664, 1000), (690, 1050), (648, 1280), (600, 1512)]
    panel(M, back + [(-y, z) for y, z in back[::-1]], gate, REAR, [glass],
          grid=220, hem=False, off=-50, mat=6, flip=True)
    one('klapa', M, [pt, sz, gu, m['tablica'], cz, m['czerwony'], wn])
    bm = bmesh.new()                                       # tylna wycieraczka
    a = gate(0, 1022) + V(16, 0, 0)
    bm_cyl(bm, a - V(12, 0, 0), a + V(16, 0, 0), 17)
    b_ = gate(-240, 1088) + V(20, 0, 0)
    bm_tube(bm, [a + V(12, 0, 0), (a + b_) / 2 + V(16, 0, 0), b_ + V(8, 0, 0)], 6)
    bm_tube(bm, [gate(-95, 1098) + V(10, 0, 0), gate(-240, 1088) + V(12, 0, 0),
                 gate(-465, 1068) + V(10, 0, 0)], 6)
    OBJ['wycieraczka_tyl'] = solid('wycieraczka_tyl', bm, cz, 0)

    # --- dach, rynienki, słupki ---
    M = Mesh()
    ths = sorted({round(s * t, 2) for s in (-1, 1) for t in
                  (0, 4, 6.5, 8, 9.2, 10.5, 12, 15, 20, 24, 25.8, 27.2, 28.6, 30.5, 34, 40, 45, 47.5,
                   49.6, 51.8, 54.5, 60, 66, 72, 78, 84, 88.5)})
    us = [0, .02, .045, .068, .085, .11, .2, .32, .45, .58, .7, .82, .91, .938, .955, .975, .99, 1]
    us, ths = gesciej(us, ths, roof, 2)
    sheet(M, us, ths, roof, UP, e=0.004)
    rim(M, us, ths, roof, UP, r=4, depth=14)
    sheet(M, np.linspace(0.02, 0.985, 8), np.linspace(-86, 86, 11), roof, UP, mat=1, flip=True, off=-22,
          e=0.004)
    one('dach', M, [pt, wn])

    # --- relingi z dwiema poprzeczkami, na dachu między tylnymi drzwiami a klapą ---
    def on_roof(x, y):
        lo, hi = 0.0, 88.0
        for _ in range(24):
            th = (lo + hi) / 2
            lo, hi = (th, hi) if roof((x - 1034) / 2153, th)[1] < abs(y) else (lo, th)
        return V(x, y, roof((x - 1034) / 2153, lo)[2])

    M = Mesh()
    bars = (1766, 2676)
    for s in (1, -1):
        xs = [1594, 1612, 1650, 1700, *np.linspace(1850, 2800, 6), 2935, 2985, 3022, 3040]
        ht = [2, 14, 25, 29] + [29] * 6 + [29, 25, 14, 2]                 # końce schodzą do blachy
        rows = []
        for x, h in zip(xs, ht):
            o_ = on_roof(x, s * 586)
            q = fillet([(25, -12), (22, h), (-22, h), (-25, -12)], [0, 13, 13, 0], 5)
            rows.append([M.add(o_ + V(0, s * dy, dz), V(0, s * (b[1] - a[1]), a[0] - b[0])) for (dy, dz), a, b in
                         zip(q, [q[0]] + q[:-1], q[1:] + [q[-1]])])
        M.grid(rows, 0)
        for x in bars:                                                    # łapy z otworem pod spodem
            top = 1648 + (x - 1766) * 0.011
            foot = on_roof(x, s * 586)[2] + 22
            path = spline([V(x + dx, s * y, lerp(foot, top, t)) for dx, y, t in
                           ((-100, 590, 0), (-62, 572, .62), (-34, 552, .96), (0, 546, 1), (62, 546, 1),
                            (84, 560, .9), (98, 590, 0))], 3)

            def fr(i, path=path, s=s):
                t = unit(path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)])
                return V(0, s, 0), unit(np.cross(V(0, 1, 0), t) * -1)

            sweep(M, path, fillet([(-19, -7), (18, -7), (18, 6), (-18, 7)], 4), fr, mat=1)
    for x in bars:
        top = 1648 + (x - 1766) * 0.011
        pts = [V(x + 6, y, top - 4 + 9 * (1 - (y / 546) ** 2)) for y in (-548, -400, -200, 0, 200, 400, 548)]
        sweep(M, pts, fillet([(-26, -3), (-18, -9), (18, -9), (26, -3), (20, 6), (-16, 7)], 8),
              lambda i: (V(1, 0, 0), UP))
    one('relingi', M, [pl, li])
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
    bm_lathe(bm, a, up, [(0, 21), (10, 19), (26, 9), (34, 5), (34, 0)])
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
        bm_cyl(bm, a - V(0, 0, 18), a + V(0, 0, 10), 13)
        bm_tube(bm, [a + V(0, 0, 8), (a + tip) / 2 + nn * 12, tip], 5)
        bl = [glass_front(lerp(y0 - 90, y1, k / 5) / 690, 0.05 + 0.10 * k / 5) + nn * 8 for k in range(6)]
        bm_tube(bm, bl, 6)
    OBJ['wycieraczki'] = solid('wycieraczki', bm, cz, 0)

    # --- progi, nadkola (poszerzenia), listwy na błotniku ---
    M = Mesh()
    panel(M, [(444, 437), (2128, 437), (2142, 404), (2142, 356), (436, 356), (436, 396)], side, LEFT,
          grid=120, r=4, depth=40, mat=0)
    both('prog', M, pt)
    M = Mesh()
    for arch_, front in ((ARCH_F, True), (ARCH_R, False)):
        path = densify([tuple(p) for p in arch_], 45)
        path = path[: path.index(min(path, key=lambda p: math.dist(p, arch_[-1]))) + 1]
        q = path if front else path[::-1]                  # od strony zderzaka: do 655 mm szary plastik
        c = next(i for i, p in enumerate(q) if p[1] > 655)
        t = (655 - q[c - 1][1]) / (q[c][1] - q[c - 1][1])
        q.insert(c, (lerp(q[c - 1][0], q[c][0], t), 655.0))
        path = q if front else q[::-1]
        k = len(path)
        c = c if front else k - 1 - c

        def fr(i, path=path, k=k):
            a, b_ = path[max(i - 1, 0)], path[min(i + 1, k - 1)]
            t = unit(V(b_[0] - a[0], 0, b_[1] - a[1]))
            return V(-t[2], 0, t[0]), LEFT

        for ids, mat in ((range(c + 1), 1 if front else 0), (range(c, k), 0 if front else 1)):
            sweep(M, [side(*path[i]) for i in ids],
                  fillet([(-24, -45), (-24, 28), (56, 20), (66, -4)], [0, 20, 24, 0]),
                  lambda i, ids=ids, fr=fr: fr(ids[i]), mat=mat)
    panel(M, fillet([(462, 590), (600, 590), (600, 657), (420, 657)], 8), side, LEFT, grid=140, r=5,
          depth=6, off=9, mat=2)
    both('nadkole', M, [pt, pl, li])

    # --- zderzaki ---
    def bumper(path, sgn, name, zc, caps_from, beam, cap, extra):
        P_ = [V(x, y, 0) for x, y in path]
        full = P_ + [V(p[0], -p[1], 0) for p in P_[::-1][1:]]
        full = spline(full, 8)
        beam, cap = (fillet(q, [0, *[10] * (len(q) - 2), 0]) for q in (beam, cap))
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
                q = [base[c_] + V(0, d, 0) for d in (-65, -54, 54, 65)]
                sweep(M_, q, fillet(extra, 10), lambda i: (V(sgn, 0, 0), UP), mat=1, sharp=40)
        one(name, M_, [pt, pl])                            # belka z blachy, reszta z plastiku

    beam = [(-95, -34), (-8, -34), (0, -24), (0, 44), (-4, 57), (-15, 70), (-95, 74)]
    cap = [(-95, -82), (-24, -82), (-2, -66), (4, -34), (5, 14), (-1, 19), (-1, 27), (4, 32), (1, 58),
           (-10, 76), (-28, 84), (-95, 86)]
    guard = [(-60, -64), (10, -64), (24, -52), (28, -20), (28, 48), (21, 76), (4, 90), (-60, 94)]
    bumper([(-458, 834), (-560, 789), (-640, 742), (-690, 680), (-715, 600), (-730, 400), (-735, 0)], -1,
           'zderzak_przod', 606, 440, beam, cap, guard)
    beam = [(-85, -54), (-8, -54), (0, -44), (0, 34), (-3, 54), (-14, 68), (-85, 73)]
    cap = [(-85, -92), (-22, -92), (0, -76), (5, -50), (5, 38), (1, 62), (-10, 82), (-28, 92), (-85, 96)]
    bumper([(3000, 868), (3200, 862), (3400, 838), (3478, 776), (3508, 660), (3517, 460), (3520, 0)], 1,
           'zderzak_tyl', 562, 684, beam, cap, None)
    M = Mesh()                                             # fartuch pod przednim zderzakiem
    pts = spline([V(-452, 780, 524), V(-560, 742, 524), V(-622, 696, 524), V(-660, 580, 524),
                  V(-672, 0, 524), V(-660, -580, 524), V(-622, -696, 524), V(-560, -742, 524),
                  V(-452, -780, 524)], 4)
    nr = []
    for i in range(len(pts)):
        t = unit(pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)])
        nr.append(V(-t[1], t[0], 0) if -t[1] < 0 or t[0] * pts[i][1] > 0 else V(t[1], -t[0], 0))
    sweep(M, pts, [(-60, -46), (-12, -46), (0, -34), (4, 62), (-60, 62)], lambda i: (nr[i], UP))
    one('fartuch', M, [cz])

    wheels(m)
    interior(m)
    return OBJ


OBWOD = 72           # na tyle odcinków dzieli się obwód opony i obręczy


def wheels(m):
    """Koło 15 cali, opona 225/75 R15 (s. 1690): promień 359 mm, w modelu lekko ugięta."""
    R, w = 354, 112
    M = Mesh()
    prof = [(-86, 196), (-104, 214), (-114, 250), (-117, 285), (-112, 318), (-101, 338), (-92, 346),
            (-84, 350), (84, 350), (92, 346), (101, 338), (112, 318), (117, 285), (114, 250), (104, 214),
            (86, 196)]
    prof = fillet(prof, [0, 30, 0, 0, 30, 20, 0, 16, 16, 0, 20, 30, 0, 0, 30, 0], 1)      # łagodzi większe załamania
    n = OBWOD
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
    nb = 32
    for k in range(nb):
        for y, wy, da in ((-85, 42, 0), (-28, 46, .5), (28, 46, .1), (85, 42, .6)):
            t = 2 * math.pi * (k + da) / nb
            rot = rotm('y', math.degrees(-t))
            r = R - (5 if abs(y) > 80 else 1)
            c = V(math.cos(t) * r, y, math.sin(t) * r)
            tilt = rotm('z', 9 * np.sign(y)) if abs(y) > 80 else np.eye(3)
            bm_box(bm, c, (12, wy, 49), rot @ tilt, None, bez=(5,))      # spód klocka i tak tkwi w oponie
    tread = solid('bieznik', bm, m['guma'], 0)
    parts = [tyre, tread]
    M = Mesh()                                             # obręcz: tylko to, co widać spoza opony
    prof = [(86, 201), (94, 205), (100, 202), (102, 196), (92, 190), (76, 185), (49, 178), (-10, 162),
            (-76, 176), (-96, 188), (-100, 196), (-96, 201)]
    prof = fillet(prof, [0, 6, 6, 6, 6, 0, 0, 0, 0, 0, 0, 0], 2)                          # rant od zewnątrz
    seg = [unit(V(b[0] - a[0], b[1] - a[1])) for a, b in zip(prof, prof[1:])]
    for i, (a, b) in enumerate(zip(prof, prof[1:])):
        ends = []
        for (y, r), other in ((a, seg[max(i - 1, 0)]), (b, seg[min(i + 1, len(seg) - 1)])):
            d = unit(seg[i] + other) if float(seg[i] @ other) > 0.7 else seg[i]
            ends.append([M.add((math.cos(t) * r, y, math.sin(t) * r),
                               V(math.cos(t) * d[0], -d[1], math.sin(t) * d[0]))
                         for t in (2 * math.pi * k / OBWOD for k in range(OBWOD))])
        M.grid(list(zip(*ends)), 0, close_u=True)
    parts.append(M.build('obrecz', [m['felga']]))
    dish = curve([(0, 92), (78, 92), (96, 87), (125, 75), (152, 62), (172, 52), (184, 49)])

    def disc(a, b):                                        # tarcza: pięć wypukłych ramion
        r, t = math.hypot(a, b), math.atan2(b, a)
        arm = 0.5 - 0.5 * math.cos(5 * (t - math.pi / 2))
        return V(a, dish(r) + 11 * arm * step(r, 74, 112) * (1 - step(r, 146, 180)), b)

    def pol(r, deg):
        return r * math.cos(math.radians(deg)), r * math.sin(math.radians(deg))

    M = Mesh()
    slots = [fillet([pol(103, c - 18.5), pol(167, c - 17), pol(173, c), pol(167, c + 17), pol(103, c + 18.5)],
                    [21, 21, 0, 21, 21]) for c in range(90, 450, 72)]
    panel(M, [pol(180, 5 * k) for k in range(72)], disc, V(0, 1, 0), slots, grid=16, r=5, depth=16,
          edge=16)
    parts.append(M.build('tarcza', [m['felga']]))
    bm = bmesh.new()                                       # chromowany dekiel z czarnym środkiem
    bm_lathe(bm, (0, 88, 0), (0, 1, 0), fillet([(0, 77), (6, 76), (19, 60), (23, 30)], [0, 14, 30, 0]), caps=False)
    for k in range(5):
        a, b = pol(56, 126 + 72 * k)
        bm_cyl(bm, V(a, 98, b), V(a, 119, b), 10.5, 6)
    parts.append(solid('dekiel', bm, m['chrom'], 0, smooth=40))
    bm = bmesh.new()
    bm_cyl(bm, (0, 104, 0), (0, 113, 0), 30, r2=27)
    parts.append(solid('srodek_dekla', bm, m['czarny'], 0))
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
    wn, cz, seat = m['wnetrze'], m['czarny'], m['fotele']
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
    parts.append(solid('deska', bm, wn, 16))
    bm = bmesh.new()                                       # kierownica po lewej
    ax = unit(V(0.86, 0, 0.42))
    c = V(1126, 372, 1048)
    from geo import basis
    a, b = basis(ax)
    ring = [c + (a * math.cos(t) + b * math.sin(t)) * 186 for t in np.linspace(0, 2 * math.pi, 73)]
    bm_tube(bm, ring, 14, gladko=False, caps=False)
    bm_cyl(bm, c - ax * 210, c - ax * 18, 34)
    bm_cyl(bm, c - ax * 28, c + ax * 4, 74)
    for t in (0.0, math.pi / 2, math.pi):
        e = c + (a * math.cos(t) + b * math.sin(t)) * 180
        bm_cyl(bm, c - ax * 10, e, 13)
    parts.append(solid('kierownica', bm, cz, 0))
    for y in (372, -372):
        bm = bmesh.new()
        bm_box(bm, (1500, y, 640), (500, 500, 170), rotm('y', 6))
        bm_box(bm, (1742, y, 930), (150, 480, 600), rotm('y', 16), (0.8, 0.86))
        bm_box(bm, (1846, y, 1290), (100, 250, 170), rotm('y', 14), (0.8, 0.9))
        parts.append(solid('fotel', bm, seat, 44, angle=20, smooth=60))
    bm = bmesh.new()
    bm_box(bm, (2300, 0, 660), (480, 1090, 170), rotm('y', 6))              # mieści się między nadkolami
    bm_box(bm, (2540, 0, 930), (140, 1090, 540), rotm('y', 16), (0.8, 0.96))
    parts.append(solid('kanapa', bm, seat, 44, angle=20, smooth=60))
    OBJ['wnetrze'] = join('wnetrze', parts)
