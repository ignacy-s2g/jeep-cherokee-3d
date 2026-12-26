"""Komora silnika 4.0L, automat, kierownica po lewej.

Położenie części: s. 974, 976, 981, 982, 1010, 1012 (komora i silnik), s. 251 rys. 44
(koła paska), s. 218 (obieg płynu), s. 219 (zbiorniczek), s. 413 (spryskiwacze),
s. 1035-1036 (bagnet i filtr oleju), s. 1253 (filtr powietrza).
"""
import math

import bmesh
import numpy as np

from geo import (Mesh, V, basis, bm_box, bm_cyl, bm_lathe, bm_prism, bm_tube, curve, fillet, join,
                 lerp, material, panel, rect, rotm, sheet, soft, solid, step, unit)

UP = V(0, 0, 1)
OBJ = {}
Y0, Z0 = -15.0, 500.0                    # oś wału
PX = -322.0                              # płaszczyzna paska
K = 0.92                                 # mm na piksel rysunku 44


def from_front(px, py):
    """Punkt z rysunku 44 (widok od przodu) na (Y, Z) auta."""
    return Y0 + (px - 364) * K, Z0 + (1229 - py) * K


PULLEYS = {                              # nazwa: (Y, Z, promień, kierunek obiegu)
    'wal': (*from_front(364, 1229), 98 * K, 1),
    'wentylator': (*from_front(154, 1008), 71 * K, -1),
    'alternator': (*from_front(57, 1148), 34 * K, 1),
    'sprezarka': (*from_front(139, 812), 71 * K, 1),
    'pompa_wody': (*from_front(393, 1028), 86 * K, -1),
    'wspomaganie': (*from_front(615, 870), 80 * K, 1),
    'rolka': (*from_front(593, 1046), 58 * K, -1),
}


def mats():
    return {
        'komora': material('lakier_komora', (0.04, 0.09, 0.26), 0.5),
        'czarny': material('czarny'),
        'plastik': material('plastik'),
        'plastik_c': material('plastik_komora', (0.028, 0.029, 0.031), 0.48),
        'guma': material('guma'),
        'zeliwo': material('zeliwo', (0.085, 0.085, 0.088), 0.7, 0.35),
        'alu': material('aluminium', (0.56, 0.57, 0.58), 0.42, 0.8),
        'alu_c': material('aluminium_ciemne', (0.30, 0.31, 0.32), 0.5, 0.7),
        'stal': material('stal', (0.45, 0.46, 0.47), 0.32, 0.95),
        'rdzen': material('rdzen_chlodnicy', (0.10, 0.105, 0.11), 0.6, 0.5),
        'bialy': material('tworzywo_biale', (0.78, 0.78, 0.72), 0.45),
        'zielony': material('plyn_zielony', (0.42, 0.66, 0.36), 0.35),
        'bursztyn': material('plyn_bursztyn', (0.80, 0.66, 0.36), 0.35),
        'niebieski': material('nakretka_niebieska', (0.05, 0.22, 0.62), 0.4),
        'zolty': material('uchwyt_zolty', (0.86, 0.58, 0.03), 0.42),
        'pomarancz': material('uchwyt_pomaranczowy', (0.82, 0.24, 0.03), 0.42),
        'czerwony': material('klema_czerwona', (0.60, 0.03, 0.03), 0.42),
        'filtr': material('puszka_filtra', (0.80, 0.80, 0.77), 0.28),
        'miedz': material('mosiadz', (0.72, 0.52, 0.24), 0.35, 0.9),
    }


class Part:
    """Składa część z kilku brył o różnych materiałach."""

    def __init__(self, name):
        self.name, self.parts = name, []

    def add(self, mat, fn, bevel=2.0, seg=2, angle=32, smooth=38):
        bm = bmesh.new()
        fn(bm)
        self.parts.append(solid(self.name, bm, mat, bevel, seg, angle=angle, smooth=smooth))
        return self

    def mesh(self, M, mat):
        self.parts.append(M.build(self.name, mat))
        return self

    def done(self):
        OBJ[self.name] = join(self.name, self.parts)
        return OBJ[self.name]


def belt_path(step_deg=9):
    """Przebieg paska: styczne między kołami i łuki na kołach."""
    order = ['wal', 'wentylator', 'alternator', 'sprezarka', 'pompa_wody', 'wspomaganie', 'rolka']
    C = [PULLEYS[k] for k in order]
    n = len(C)
    arr, dep = [None] * n, [None] * n
    for i in range(n):
        (y1, z1, r1, s1), (y2, z2, r2, s2) = C[i], C[(i + 1) % n]
        D = V(y2 - y1, z2 - z1)
        L = np.linalg.norm(D)
        d0 = D / L
        sa = (s2 * r2 - s1 * r1) / L
        ca = math.sqrt(1 - sa * sa)
        d = d0 * ca + V(-d0[1], d0[0]) * sa
        nl = V(-d[1], d[0])
        dep[i] = V(y1, z1) + nl * (s1 * r1)
        arr[(i + 1) % n] = V(y2, z2) + nl * (s2 * r2)
    pts = []
    for i in range(n):
        y, z, r, s = C[i]
        a0 = math.atan2(arr[i][1] - z, arr[i][0] - y)
        a1 = math.atan2(dep[i][1] - z, dep[i][0] - y)
        da = (a1 - a0) % (2 * math.pi)
        if s > 0:                                          # zgodnie z ruchem wskazówek
            da -= 2 * math.pi
        k = max(2, int(abs(math.degrees(da)) / step_deg))
        for j in range(k + 1):
            a = a0 + da * j / k
            pts.append(V(y + r * math.cos(a), z + r * math.sin(a)))
    return pts


def pulley(bm, key, x0=PX - 14, x1=PX + 14, hub=0.35, dish=9):
    y, z, r, _ = PULLEYS[key]
    r = r - 2.5
    L = x1 - x0
    bm_lathe(bm, (x0, y, z), (1, 0, 0),
             [(dish, 0), (dish, r * hub), (dish + 3, r * 0.62), (dish, r * 0.86), (0, r * 0.9), (0, r + 4),
              (3, r + 4), (4, r), (L - 4, r), (L - 3, r + 4), (L, r + 4), (L, 0)], 30, caps=False)


def build(nad):
    m = mats()
    structure(m, nad)
    engine(m)
    front_drive(m)
    cooling(m)
    left_side(m, nad)
    right_side(m, nad)
    looms(m, nad)
    return OBJ


def structure(m, nad):
    kom, cz = m['komora'], m['czarny']
    top = lambda x, y: nad.hood_z(x, y) - 34
    M = Mesh()
    sec = curve([(-560, 690), (-360, 700), (-250, 770), (0, 792), (250, 770), (400, 740), (600, 730)])

    def inner(x, t):
        """Wewnętrzny błotnik: t od krawędzi maski (0) po podłużnicę (1)."""
        w = nad.hood_w(x)
        zt = top(x, w)
        zs = sec(x)
        pts = [(0, w + 62 * step(x, -505, -420), zt + 2), (.05, w - 17, zt - 1), (.09, w - 24, zt - 9), (.5, w - 34, zs + 26),
               (.58, w - 58, zs + 3), (.8, 470, zs - 12), (.86, 446, zs - 34), (1, 436, 590)]
        y = curve([(a, b) for a, b, _ in pts])(t)
        z = curve([(a, c) for a, _, c in pts])(t)
        return V(x, y, z)

    xs = np.linspace(-505, 582, 15)
    ts = [0, .03, .05, .07, .09, .13, .3, .46, .5, .54, .58, .64, .72, .8, .83, .86, .92, 1]
    out = lambda x, t: V(0, -0.8, 0.5)
    for s in (1, -1):
        f = (lambda x, t: inner(x, t)) if s > 0 else (lambda x, t: inner(x, t) * V(1, -1, 1))
        o = (lambda x, t: V(0, -0.8, 0.5)) if s > 0 else (lambda x, t: V(0, 0.8, 0.5))
        sheet(M, xs, ts, f, o, e=0.004)
    wall = lambda y, z: V(584 - 10 * (y / 740) ** 2, y, z)  # gródź
    panel(M, [(-744, 560), (744, 560), (744, 1052), (400, 1074), (0, 1082), (-400, 1074), (-744, 1052)],
          wall, V(-1, 0, 0), grid=120, hem=False)
    a = M.build('komora_blachy', kom)
    P = Part('komora_blachy')
    P.parts.append(a)

    def frame(bm):
        for s in (1, -1):
            bm_box(bm, (30, s * 415, 560), (1140, 74, 110))                      # podłużnice
            bm_box(bm, (-452, s * 560, 815), (34, 250, 230))                     # za lampą
            bm_box(bm, (-486, s * 402, 760), (52, 34, 400))
        bm_box(bm, (-476, 0, 921), (46, 1330, 32))                               # pas nad chłodnicą
        bm_box(bm, (-470, 0, 505), (80, 900, 60))
    P.add(kom, frame, 6, 2)

    def towers(bm):
        for s in (1, -1):
            bm_lathe(bm, (12, s * 520, 776), (0, 0, 1), [(0, 92), (16, 88), (26, 70), (30, 40), (30, 0)], 28)
            bm_box(bm, (-330, s * 662, 868), (200, 22, 70))
    P.add(kom, towers, 3, 2)

    def bolts(bm):
        for s in (1, -1):
            for x in (-400, -180, 60, 290, 470):
                y = s * (nad.hood_w(x) - 9)
                z = top(x, y)
                bm_lathe(bm, (x, y, z - 1), (0, 0, 1), [(0, 11), (3, 11), (3, 7.5), (9, 7), (9, 0)], 8)
            for t in (0.4, 2.5, 4.6):
                bm_cyl(bm, (12 + 48 * math.cos(t), s * 520 + 48 * math.sin(t), 802),
                       (12 + 48 * math.cos(t), s * 520 + 48 * math.sin(t), 818), 8, 6)
        for y in (-600, -300, 300, 600):
            bm_lathe(bm, (-476, y, 937), (0, 0, 1), [(0, 10), (3, 10), (3, 7), (9, 6.5), (9, 0)], 8)
    P.add(m['stal'], bolts, 0)

    def seal(bm):                                                                 # uszczelka na grodzi
        pts = [(588 - 8 * (y / 740) ** 2, y, 1086 - 34 * abs(y / 744) ** 2.4) for y in np.linspace(-738, 738, 13)]
        bm_tube(bm, pts, 9, 8, 2)
    P.add(m['guma'], seal, 0)

    def dark(bm):                                                                 # osłona od dołu
        bm_box(bm, (30, 0, 372), (1120, 880, 10))
        bm_box(bm, (-545, 0, 600), (8, 1420, 330))
    P.add(cz, dark, 0)
    P.done()


def engine(m):
    P = Part('silnik')

    def block(bm):
        sec = [(-95, 405), (95, 405), (138, 470), (142, 560), (112, 610), (112, 745), (-112, 745),
               (-112, 640), (-150, 590), (-150, 480)]
        bm_prism(bm, sec, lambda y, z: V(-228, Y0 + y, z), lambda y, z: V(515, Y0 + y, z))
        bm_box(bm, (140, Y0, 372), (560, 190, 80))                               # miska olejowa
        bm_box(bm, (585, Y0, 560), (150, 380, 330), None, (1, 0.8))              # obudowa przekładni
        for i in range(6):                                                        # korki technologiczne
            bm_cyl(bm, (-150 + 111 * i, Y0 - 114, 690), (-150 + 111 * i, Y0 - 108, 690), 24, 18)
    P.add(m['zeliwo'], block, 7, 2)

    def head(bm):
        bm_box(bm, (143, Y0, 795), (728, 222, 98))
        for i in range(6):
            bm_box(bm, (-132 + 111 * i, Y0 - 112, 778), (58, 26, 62))
    P.add(m['zeliwo'], head, 5, 2)

    M = Mesh()                                                                    # pokrywa zaworów
    L0, L1, zb, zt = -212.0, 488.0, 846.0, 938.0

    def cover(u, a):
        """u wzdłuż silnika, a: przekrój -1..1 z falą na bokach i żebrami na górze."""
        x = lerp(L0, L1, u)
        s = abs(a)
        end = min(1, min(u, 1 - u) / 0.045)
        end = math.sqrt(max(0, 1 - (1 - end) ** 2))
        wave = 5.5 * (1 - abs(math.cos(math.pi * u * 9))) if 0.05 < u < 0.95 else 0
        if s > 0.62:
            t = (s - 0.62) / 0.38
            y = 80 + 14 * t - wave * (1 - t) * 1.2
            z = lerp(zt - 14, zb, t)
        else:
            t = s / 0.62
            y = 80 * min(1, t * 1.02) - wave * step(t, .8, 1) * 1.2
            z = zt - 14 * step(t, 0.82, 1.0)
            if t < 0.72:
                z += 2.8 * (0.5 + 0.5 * math.cos(t * 11 * math.pi)) * step(end, .6, 1)
        z = lerp(zb, z, end)
        y = y * (0.86 + 0.14 * end)
        return V(x, Y0 + math.copysign(y, a), z)

    us = sorted({round(v, 4) for v in list(np.linspace(0, 0.05, 5)) + list(np.linspace(0.05, 0.95, 37))
                 + list(np.linspace(0.95, 1, 5))})
    aa = [0, .0564, .1127, .169, .2255, .282, .338, .395, .45, .51, .545, .575, .605, .635, .69, .82, 1]
    aa = sorted({round(s * v, 4) for s in (1, -1) for v in aa})
    sheet(M, us, aa, cover, lambda u, a: V(0, a * 0.9, 1), e=0.0015)
    P.mesh(M, m['alu_c'])

    def flange(bm):
        bm_box(bm, (138, Y0, 845), (716, 206, 12))
    P.add(m['alu_c'], flange, 3, 2)

    def bolts(bm):
        for i in range(7):
            for s in (1, -1):
                bm_cyl(bm, (-200 + 113 * i, Y0 + s * 97, 850), (-200 + 113 * i, Y0 + s * 97, 859), 7.5, 6)
    P.add(m['stal'], bolts, 0)

    def ccv(bm):                                                                  # rurki odmy na pokrywie
        for x, dy in ((-120, 60), (420, 60)):
            bm_cyl(bm, (x, Y0 + 22, 936), (x, Y0 + 22, 962), 13, 14)
            bm_tube(bm, [(x, Y0 + 22, 962), (x, Y0 + 30, 978), (x + 6, Y0 + 70, 976)], 8, 8, 4)
        bm_tube(bm, [(420, Y0 + 92, 975), (420, 150, 965), (380, 230, 930), (330, 262, 880)], 9, 8, 6)
        bm_tube(bm, [(-114, Y0 + 92, 975), (-120, 170, 975), (-150, 260, 960), (-170, 330, 940)], 9, 8, 6)
    P.add(m['guma'], ccv, 0)

    def intake(bm):                                                               # kolektor dolotowy
        bm_tube(bm, [(-150, 300, 800), (0, 304, 804), (150, 306, 806), (300, 304, 804), (440, 298, 800)],
                52, 16, 3)
        for i in range(6):
            x = -132 + 111 * i
            bm_tube(bm, [(x, Y0 + 105, 808), (x, 160, 822), (lerp(x, 150, .10), 226, 842),
                         (lerp(x, 150, .14), 290, 826)], 23, 12, 4)
        bm_box(bm, (143, Y0 + 116, 806), (690, 16, 60))
        bm_cyl(bm, (150, 306, 850), (150, 306, 872), 50, 26)
    P.add(m['alu'], intake, 2, 2)

    def throttle(bm):
        bm_cyl(bm, (150, 306, 872), (150, 306, 934), 43, 28)
        bm_box(bm, (150, 306, 878), (112, 104, 18))
        bm_box(bm, (214, 306, 900), (44, 44, 40))
        bm_cyl(bm, (150, 352, 904), (150, 372, 904), 26, 18)
    P.add(m['alu'], throttle, 3, 2)

    def rail(bm):
        bm_cyl(bm, (-170, 150, 868), (460, 150, 868), 11, 12)
        for i in range(6):
            x = -132 + 111 * i
            bm_cyl(bm, (x, 150, 866), (x, 134, 834), 10, 10)
    P.add(m['stal'], rail, 0)

    def inj(bm):
        for i in range(6):
            x = -132 + 111 * i
            bm_box(bm, (x, 162, 850), (18, 26, 20))
            bm_tube(bm, [(x, 172, 854), (x + 8, 184, 866), (x + 14, 178, 884)], 4, 6, 1)
        bm_tube(bm, [(-190, 180, 886), (0, 184, 888), (200, 184, 888), (470, 178, 888)], 11, 7, 2)
        bm_box(bm, (214, 306, 926), (30, 30, 14))
    P.add(m['plastik_c'], inj, 0)

    def exhaust(bm):
        for i in range(6):
            x = -132 + 111 * i
            bm_tube(bm, [(x, Y0 + 105, 756), (x, 170, 740), (lerp(x, 170, .25), 214, 700)], 20, 10, 3)
        bm_tube(bm, [(-110, 214, 700), (100, 222, 690), (250, 222, 640), (330, 210, 520), (430, 180, 420)],
                32, 12, 4)
    P.add(m['zeliwo'], exhaust, 0)

    def coil(bm):                                                                 # cewka i wspornik
        bm_box(bm, (-60, Y0 - 150, 716), (110, 60, 70))
        bm_cyl(bm, (-60, Y0 - 150, 748), (-60, Y0 - 150, 782), 15, 14)
    P.add(m['plastik_c'], coil, 5, 2)

    def starter(bm):
        bm_cyl(bm, (290, Y0 - 190, 470), (480, Y0 - 190, 470), 44, 22)
        bm_cyl(bm, (330, Y0 - 215, 540), (470, Y0 - 215, 540), 26, 18)
    P.add(m['zeliwo'], starter, 4, 2)
    P.done()

    P = Part('korek_oleju')
    P.add(m['plastik_c'], lambda bm: (
        bm_lathe(bm, (170, Y0, 936), (0, 0, 1), [(0, 30), (8, 30), (8, 37), (22, 37), (25, 34), (25, 0)], 28),
        bm_box(bm, (170, Y0, 966), (16, 58, 16)),
        [bm_cyl(bm, (170 + 36 * math.cos(t), Y0 + 36 * math.sin(t), 945),
                (170 + 36 * math.cos(t), Y0 + 36 * math.sin(t), 957), 5, 8)
         for t in np.linspace(0, 2 * math.pi, 9)[:-1]]), 2, 2)
    P.done()

    P = Part('bagnet_oleju')
    top = V(330, Y0 - 168, 958)
    P.add(m['stal'], lambda bm: bm_tube(bm, [(300, Y0 - 146, 560), (312, Y0 - 156, 700),
                                             (326, Y0 - 166, 850), top - V(0, 0, 18)], 7, 10, 5), 0)
    P.add(m['zolty'], lambda bm: (
        bm_cyl(bm, top - V(0, 0, 26), top + V(0, 0, 6), 13, 14),
        bm_tube(bm, [top + V(0, 0, 4), top + V(-22, 0, 24), top + V(-24, 0, 50), top + V(0, 0, 64),
                     top + V(24, 0, 50), top + V(22, 0, 24), top + V(0, 0, 4)], 6.5, 10, 6)), 0)
    P.done()

    P = Part('bagnet_skrzyni')
    top = V(512, Y0 - 118, 988)
    P.add(m['stal'], lambda bm: bm_tube(bm, [(610, Y0 - 190, 520), (560, Y0 - 170, 700),
                                             (522, Y0 - 128, 880), top - V(0, 0, 16)], 11, 12, 5), 0)
    P.add(m['pomarancz'], lambda bm: (
        bm_cyl(bm, top - V(0, 0, 26), top + V(0, 0, 8), 17, 16),
        bm_tube(bm, [top + V(0, 0, 4), top + V(0, -24, 22), top + V(0, -26, 44), top + V(0, 0, 56),
                     top + V(0, 26, 44), top + V(0, 24, 22), top + V(0, 0, 4)], 7, 10, 6)), 0)
    P.done()

    P = Part('filtr_oleju')
    c = V(176, Y0 - 206, 552)
    P.add(m['alu'], lambda bm: (bm_box(bm, c + V(-34, 30, 0), (62, 96, 84)),
                                bm_cyl(bm, c + V(-10, 0, 0), c + V(4, 0, 0), 40, 26)), 6, 2)
    P.add(m['filtr'], lambda bm: bm_lathe(bm, c, (1, 0, 0), [(0, 42), (6, 47), (12, 47), (16, 45), (104, 45),
                                                             (116, 40), (120, 28), (120, 0)], 32), 0)

    def flutes(bm):
        for k in range(14):
            t = 2 * math.pi * k / 14
            bm_box(bm, c + V(103, 43 * math.cos(t), 43 * math.sin(t)), (24, 9, 9), rotm('x', math.degrees(t)))
    P.add(m['filtr'], flutes, 2, 2)
    P.done()

    P = Part('aparat_zaplonowy')
    c = V(128, Y0 - 196, 640)
    P.add(m['alu'], lambda bm: (bm_lathe(bm, c - V(0, 0, 70), (0, 0, 1), [(0, 26), (50, 28), (60, 52), (96, 54)], 28),
                                bm_box(bm, c + V(0, 62, 0), (50, 34, 40))), 3, 2)
    P.add(m['plastik_c'], lambda bm: (
        bm_lathe(bm, c + V(0, 0, 26), (0, 0, 1), [(0, 58), (14, 58), (22, 54), (54, 48), (58, 0)], 30),
        [bm_cyl(bm, c + V(34 * math.cos(t), 34 * math.sin(t), 78), c + V(34 * math.cos(t), 34 * math.sin(t), 106),
                11, 12) for t in np.linspace(0, 2 * math.pi, 7)[:-1]],
        bm_cyl(bm, c + V(0, 0, 80), c + V(0, 0, 112), 12, 12)), 0)

    def wires(bm):
        order = [1, 5, 3, 6, 2, 4]                                                # kolejność ze s. 1086
        for i, cyl in enumerate(order):
            t = 2 * math.pi * i / 6
            p = c + V(34 * math.cos(t), 34 * math.sin(t), 106)
            x = -132 + 111 * (cyl - 1)
            q = V(x, Y0 - 128, 772)
            h = 800 + 9 * i
            bm_tube(bm, [p, p + V(0, 0, 26), V(lerp(p[0], x, .35), p[1] + 6, h + 20),
                         V(lerp(p[0], x, .8), Y0 - 176, h), q + V(0, -30, 6), q], 5, 7, 5)
            bm_cyl(bm, q + V(0, -34, 5), q + V(0, 10, -4), 10, 10)
        bm_tube(bm, [c + V(0, 0, 112), c + V(-30, 0, 150), V(-20, Y0 - 160, 800), V(-60, Y0 - 150, 782)], 5, 7, 5)
    P.add(m['guma'], wires, 0)
    P.done()


def front_drive(m):
    pts = belt_path()
    M = Mesh()
    n = len(pts)
    c0 = None
    rows = []
    for i, p in enumerate(pts):
        t = unit(pts[(i + 1) % n] - pts[i - 1])
        nr = V(-t[1], t[0])
        row = []
        for dx, dn, nx, nn in ((-11, 2.5, 0, 1), (11, 2.5, 0, 1), (11, 2.5, 1, 0), (11, -2.5, 1, 0),
                               (11, -2.5, 0, -1), (-11, -2.5, 0, -1), (-11, -2.5, -1, 0), (-11, 2.5, -1, 0)):
            q = p + nr * dn
            row.append(M.add(V(PX + dx, q[0], q[1]), V(nx, nr[0] * nn, nr[1] * nn)))
        rows.append(row)
    for i in range(n):
        a, b = rows[i], rows[(i + 1) % n]
        for j in (0, 2, 4, 6):
            M.face([a[j], a[j + 1], b[j + 1], b[j]])
    P = Part('pasek')
    P.mesh(M, m['guma'])
    P.done()

    P = Part('osprzet')
    P.add(m['stal'], lambda bm: [pulley(bm, k) for k in ('wal', 'pompa_wody', 'wentylator', 'rolka')], 0, smooth=30)
    y, z, r, _ = PULLEYS['pompa_wody']
    P.add(m['alu'], lambda bm: (bm_lathe(bm, (PX + 14, y, z), (1, 0, 0), [(0, 22), (30, 24), (40, 62), (78, 66)], 28),
                                bm_box(bm, (-254, y + 66, z + 20), (44, 80, 60)),
                                bm_cyl(bm, (-262, y - 60, z), (-262, y - 130, z - 10), 24, 16)), 5, 2)
    P.add(m['zeliwo'], lambda bm: (bm_box(bm, (-248, Y0, 560), (40, 250, 230)),   # pokrywa rozrządu
                                   bm_cyl(bm, (PX + 14, Y0, Z0), (-240, Y0, Z0), 40, 24)), 8, 2)
    y, z, r, _ = PULLEYS['sprezarka']

    def ac(bm):
        bm_lathe(bm, (PX + 16, y, z), (1, 0, 0), [(0, 56), (24, 58), (26, 50), (40, 52), (150, 52), (158, 44), (158, 0)], 32)
        for k in range(4):
            t = math.pi / 4 + k * math.pi / 2
            bm_box(bm, (PX + 118, y + 50 * math.cos(t), z + 50 * math.sin(t)), (110, 20, 20), rotm('x', math.degrees(t)))
        bm_box(bm, (PX + 126, y + 14, z + 56), (52, 64, 26))
    P.add(m['alu'], ac, 4, 2)
    P.add(m['stal'], lambda bm: pulley(bm, 'sprezarka'), 0, smooth=30)
    P.add(m['zeliwo'], lambda bm: (bm_box(bm, (-232, y + 74, z - 60), (120, 70, 110)),
                                   bm_box(bm, (-220, y + 40, z - 100), (110, 130, 40))), 8, 2)

    def ac_lines(bm):
        bm_tube(bm, [(PX + 112, y + 10, z + 70), (PX + 112, y - 20, z + 92), (-150, y - 120, 930), (0, -400, 930),
                     (300, -420, 930), (470, -400, 900)], 10, 9, 6)
        bm_tube(bm, [(PX + 138, y + 20, z + 70), (PX + 150, y - 30, z + 84), (-190, -400, 930), (-300, -430, 910),
                     (-430, -400, 880)], 8, 9, 6)
    P.add(m['alu'], ac_lines, 0)
    P.done()

    y, z, r, _ = PULLEYS['alternator']
    P = Part('alternator')

    def gen(bm):
        bm_lathe(bm, (PX + 22, y, z), (1, 0, 0), [(0, 34), (4, 58), (22, 66), (54, 66), (56, 62), (72, 62),
                                                  (74, 66), (108, 64), (126, 52), (128, 0)], 36)
        for k in range(14):
            t = 2 * math.pi * k / 14
            for x in (PX + 34, PX + 116):
                bm_box(bm, (x, y + 57 * math.cos(t), z + 57 * math.sin(t)), (26, 7, 20), rotm('x', math.degrees(t)))
        bm_box(bm, (PX + 76, y + 70, z + 14), (80, 30, 30))
    P.add(m['alu'], gen, 0)
    P.add(m['stal'], lambda bm: pulley(bm, 'alternator', hub=0.5, dish=4), 0, smooth=30)
    P.add(m['czerwony'], lambda bm: bm_cyl(bm, (PX + 148, y - 24, z + 24), (PX + 166, y - 24, z + 24), 10, 12), 2, 2)
    P.done()

    y, z, r, _ = PULLEYS['wspomaganie']
    P = Part('wspomaganie')
    P.add(m['stal'], lambda bm: pulley(bm, 'wspomaganie'), 0, smooth=30)

    def ps(bm):
        bm_lathe(bm, (PX + 18, y, z), (1, 0, 0), [(0, 30), (20, 34), (26, 58), (84, 62), (100, 52), (102, 0)], 30)
        bm_box(bm, (PX + 78, y + 6, z + 40), (84, 108, 96), None, (0.86, 0.8))
        bm_cyl(bm, (PX + 78, y + 6, z + 84), (PX + 78, y + 6, z + 112), 24, 22)
    P.add(m['plastik_c'], ps, 8, 3)
    P.add(m['zolty'], lambda bm: (bm_lathe(bm, (PX + 78, y + 6, z + 110), (0, 0, 1),
                                           [(0, 30), (12, 30), (16, 26), (16, 0)], 24),
                                  bm_box(bm, (PX + 78, y + 6, z + 130), (12, 46, 14))), 2, 2)
    P.done()


def cooling(m):
    P = Part('chlodnica')
    P.add(m['rdzen'], lambda bm: bm_box(bm, (-452, 0, 735), (34, 680, 372)), 0)

    def fins(bm):
        for i in range(34):
            z = 556 + i * 11
            bm_box(bm, (-433, 0, z), (4, 676, 2.4))
    P.add(m['alu_c'], fins, 0)

    def tanks(bm):
        for s in (1, -1):
            bm_box(bm, (-450, s * 366, 735), (56, 56, 400))
            for k in range(8):
                bm_box(bm, (-450, s * 366, 570 + 47 * k), (62, 62, 10))
    P.add(m['plastik_c'], tanks, 6, 2)
    P.add(m['plastik_c'], lambda bm: (bm_cyl(bm, (-452, 366, 916), (-452, 366, 950), 22, 20),
                                      bm_cyl(bm, (-430, -366, 880), (-392, -366, 880), 21, 18),
                                      bm_cyl(bm, (-430, 366, 580), (-392, 366, 580), 21, 18)), 0)
    P.add(m['stal'], lambda bm: (bm_lathe(bm, (-452, 366, 946), (0, 0, 1),
                                          [(0, 34), (7, 34), (9, 30), (13, 24), (17, 22), (17, 0)], 30),
                                 [bm_box(bm, (-452 + 34 * dx, 366 + 34 * dy, 951), (26, 26, 6), rotm('z', 45))
                                  for dx, dy in ((0, 1), (0, -1))]), 1.5, 2)
    P.done()

    P = Part('wentylator')
    y, z, _, _ = PULLEYS['wentylator']

    def fan(bm, cx, cy, cz, r, blades, twist, hub):
        for k in range(blades):
            t0 = 2 * math.pi * k / blades
            q = []
            for a, rr in ((-0.16, hub), (-0.24, r * .6), (-0.20, r), (0.20, r), (0.26, r * .6), (0.24, hub)):
                q.append((a, rr))
            f = lambda d: (lambda a, rr: V(cx + d + twist * a * 60, cy + rr * math.cos(t0 + a), cz + rr * math.sin(t0 + a)))
            bm_prism(bm, q, f(-2), f(2))
    P.add(m['plastik_c'], lambda bm: (fan(bm, -372, y, z, 188, 8, 1.0, 62),
                                      bm_cyl(bm, (-386, y, z), (-358, y, z), 64, 28)), 0)

    def clutch(bm):
        bm_lathe(bm, (-404, y, z), (1, 0, 0), [(0, 0), (0, 26), (6, 58), (18, 60), (24, 40), (66, 24), (72, 0)], 28)
        for k in range(16):
            t = 2 * math.pi * k / 16
            bm_box(bm, (-402, y + 42 * math.cos(t), z + 42 * math.sin(t)), (12, 32, 3), rotm('x', math.degrees(t)))
    P.add(m['alu'], clutch, 0)

    def shroud(bm):
        for cy, cz, r, x1 in ((y, z, 200, -330), (196, 720, 178, -372)):
            bm_lathe(bm, (-426, cy, cz), (1, 0, 0), [(0, r + 12), (x1 + 426, r + 4), (x1 + 426, r), (0, r)], 44, caps=False)
        sq = rect(-338, 548, 338, 922)
        bm_prism(bm, sq, lambda a, b: V(-430, a, b), lambda a, b: V(-426, a, b))
    P.add(m['plastik_c'], shroud, 0)

    def efan(bm):
        fan(bm, -404, 196, 720, 166, 9, -0.8, 48)
        bm_cyl(bm, (-420, 196, 720), (-352, 196, 720), 50, 26)
        for t in (0.5, 2.6, 4.7):
            bm_box(bm, (-376, 196 + 108 * math.cos(t), 720 + 108 * math.sin(t)), (10, 130, 12), rotm('x', math.degrees(t)))
    P.add(m['plastik_c'], efan, 0)
    P.done()

    P = Part('weze')

    def hoses(bm):
        bm_tube(bm, [(-226, Y0 - 34, 858), (-250, -110, 884), (-240, -300, 900), (-290, -372, 890), (-392, -366, 880)],
                21, 12, 6)
        bm_tube(bm, [(-262, -118, 676), (-270, -60, 560), (-290, 160, 520), (-340, 330, 560), (-392, 366, 580)],
                21, 12, 5)
        bm_tube(bm, [(-206, Y0 - 40, 850), (-150, -150, 880), (60, -170, 890), (300, -190, 905), (480, -230, 900),
                     (580, -250, 890)], 11, 10, 6)
        bm_tube(bm, [(-262, -100, 700), (-200, -170, 820), (60, -200, 868), (300, -216, 880), (480, -270, 868),
                     (580, -290, 850)], 11, 10, 6)
        bm_tube(bm, [(-452, 336, 944), (-444, 200, 950), (-440, -250, 950), (-430, -372, 948), (-360, -398, 938),
                     (-160, -404, 944), (-50, -440, 960), (-20, -500, 944)], 5.5, 8, 6)
    P.add(m['guma'], hoses, 0)
    P.add(m['alu'], lambda bm: (bm_box(bm, (-226, Y0 - 6, 838), (50, 92, 66)),   # obudowa termostatu
                                bm_cyl(bm, (-236, Y0 - 10, 850), (-236, Y0 - 52, 862), 23, 16)), 7, 3)

    def clamps(bm):
        for p, q in (((-246, -96, 880), (-248, -106, 882)), ((-376, -367, 881), (-388, -367, 881)),
                     ((-376, 364, 578), (-388, 366, 580))):
            bm_cyl(bm, p, q, 24, 18)
    P.add(m['stal'], clamps, 0)
    P.done()

    P = Part('zbiornik_plynu_chlodniczego')
    c = V(20, -505, 0)

    def tank(z0, z1):
        return lambda bm: bm_box(bm, V(c[0], c[1], (z0 + z1) / 2), (190, 96, z1 - z0))
    P.add(m['zielony'], tank(720, 838), 12, 4, smooth=60)
    P.add(m['bialy'], tank(828, 912), 12, 4, smooth=60)
    P.add(m['bialy'], lambda bm: bm_cyl(bm, c + V(-40, 0, 908), c + V(-40, 0, 930), 22, 22), 0)
    P.add(m['plastik_c'], lambda bm: (bm_lathe(bm, c + V(-40, 0, 924), (0, 0, 1), [(0, 30), (18, 30), (22, 26), (22, 0)], 26),
                                      bm_box(bm, c + V(0, -40, 880), (230, 10, 26)),
                                      [bm_box(bm, c + V(-40 + 30 * math.cos(t), 30 * math.sin(t), 933), (5, 5, 16),
                                              rotm('z', math.degrees(t))) for t in np.linspace(0, 2 * math.pi, 13)[:-1]]), 1.5, 2)
    P.done()


def left_side(m, nad):
    P = Part('filtr_powietrza')                                                   # s. 1253
    c = V(-205, 455, 0)

    def box(bm):
        bm_box(bm, (c[0], c[1], 795), (330, 190, 130), None, None)
        bm_box(bm, (c[0] - 10, c[1], 700), (270, 150, 70))
        bm_box(bm, (-392, c[1] + 16, 790), (90, 96, 60))
    P.add(m['plastik_c'], box, 9, 3)

    def lid(bm):
        bm_box(bm, (c[0], c[1], 868), (346, 206, 18))
        bm_box(bm, (c[0], c[1], 912), (306, 170, 74), None, (0.84, 0.62))
        for i in range(8):
            for s in (1, -1):
                bm_box(bm, (c[0] - 133 + 38 * i, c[1] + s * 86, 890), (6, 26, 36))
        for s in (1, -1):
            for k in range(3):
                bm_box(bm, (c[0] - 8, c[1] + s * 24 + (k - 1) * 9, 951), (210, 4, 5))
    P.add(m['plastik_c'], lid, 3)

    def clips(bm):
        for x, y in ((-300, 352), (-110, 352), (-205, 558)):
            bm_box(bm, (x, y, 862), (26, 6, 46))
    P.add(m['stal'], clips, 1.5, 2)
    P.add(m['plastik_c'], lambda bm: bm_tube(bm, [(-52, 430, 916), (-20, 420, 930), (30, 395, 950), (90, 350, 968), (138, 318, 966),
                                                   (150, 306, 940)], 41, 20, 6, rib=0.07), 0)
    P.add(m['stal'], lambda bm: (bm_cyl(bm, (150, 306, 934), (150, 306, 944), 46, 26),
                                 bm_cyl(bm, (-60, 433, 912), (-48, 428, 917), 46, 26)), 0)
    P.done()

    P = Part('plyn_hamulcowy')                                                    # s. 974
    c = V(0, 470, 880)
    P.add(m['plastik_c'], lambda bm: bm_lathe(bm, c + V(430, 0, 0), (1, 0, 0),
                                              [(0, 40), (8, 92), (34, 118), (62, 126), (70, 131), (78, 131), (84, 126),
                                               (120, 120), (140, 90), (146, 0)], 44, caps=True), 0, smooth=30)
    P.add(m['alu'], lambda bm: (bm_cyl(bm, c + V(212, 0, 0), c + V(440, 0, 0), 25, 22),
                                bm_box(bm, c + V(320, 0, 20), (170, 40, 34)),
                                bm_box(bm, c + V(300, -44, -40), (74, 40, 74)),
                                bm_cyl(bm, c + V(204, 0, 0), c + V(214, 0, 0), 29, 22)), 4, 2)

    def res(z0, z1, dy=0):
        return lambda bm: bm_box(bm, c + V(318, 0, (z0 + z1) / 2), (172, 82, z1 - z0), None)
    P.add(m['bursztyn'], res(34, 74), 9, 3, smooth=60)
    P.add(m['bialy'], res(68, 96), 9, 3, smooth=60)
    P.add(m['plastik_c'], lambda bm: [(bm_lathe(bm, c + V(x, 0, 92), (0, 0, 1), [(0, 33), (15, 33), (19, 28), (19, 0)], 26),
                                       [bm_box(bm, c + V(x + 33 * math.cos(t), 33 * math.sin(t), 100), (5, 5, 14),
                                               rotm('z', math.degrees(t))) for t in np.linspace(0, 2 * math.pi, 13)[:-1]])
                                      for x in (280, 356)], 1.2, 1)
    P.add(m['stal'], lambda bm: (bm_tube(bm, [c + V(240, -26, -6), c + V(230, -60, -20), c + V(262, -80, -44), c + V(290, -62, -50)], 4, 7, 5),
                                 bm_tube(bm, [c + V(300, -26, -6), c + V(296, -56, 6), c + V(330, -84, -20), c + V(322, -62, -46)], 4, 7, 5),
                                 bm_tube(bm, [c + V(300, -50, -80), c + V(330, -60, -160), c + V(420, -40, -230), c + V(560, -60, -300)], 4, 7, 5)), 0)
    P.add(m['guma'], lambda bm: bm_tube(bm, [c + V(438, -60, 70), c + V(400, -100, 96), c + V(320, -150, 70), c + V(230, -170, 20)], 9, 9, 6), 0)
    P.done()

    P = Part('spryskiwacze')                                                      # wlew, s. 411 i 413
    c = V(-404, 612, 0)
    P.add(m['bialy'], lambda bm: (bm_cyl(bm, c + V(0, 0, 870), c + V(0, 0, 930), 25, 22),
                                  bm_lathe(bm, c + V(0, 0, 750), (0, 0, 1), [(0, 60), (90, 60), (130, 27)], 26)), 0)
    P.add(m['niebieski'], lambda bm: (bm_lathe(bm, c + V(0, 0, 924), (0, 0, 1), [(0, 36), (14, 36), (19, 31), (19, 0)], 28),
                                      bm_box(bm, c + V(0, 0, 946), (14, 56, 12)),
                                      bm_box(bm, c + V(0, -40, 938), (16, 24, 5))), 2, 2)
    P.done()

    P = Part('sterownik')                                                         # PCM na lewym nadkolu
    x = 40
    y = nad.hood_w(x) - 46
    P.add(m['alu'], lambda bm: (bm_box(bm, (x, y - 22, 900), (210, 34, 150)),
                                [bm_box(bm, (x - 80 + 32 * k, y - 42, 912), (8, 10, 110)) for k in range(6)]), 5, 2)
    P.add(m['plastik_c'], lambda bm: [bm_box(bm, (x - 60 + 60 * k, y - 34, 812), (50, 30, 42)) for k in range(3)], 4, 2)
    P.done()


def right_side(m, nad):
    P = Part('akumulator')                                                        # s. 982
    c = V(-330, -548, 0)
    P.add(m['plastik_c'], lambda bm: (bm_box(bm, c + V(0, 0, 806), (176, 262, 168)),
                                      bm_box(bm, c + V(0, 0, 712), (200, 290, 18))), 5, 2)
    P.add(material('akumulator_wieko', (0.13, 0.14, 0.15), 0.5),
          lambda bm: (bm_box(bm, c + V(0, 0, 902), (180, 266, 26)),
                      bm_box(bm, c + V(-26, 0, 917), (88, 240, 8)),
                      [bm_cyl(bm, c + V(-26, -92 + 37 * k, 920), c + V(-26, -92 + 37 * k, 925), 13, 14) for k in range(6)]), 4, 2)
    P.add(m['stal'], lambda bm: (bm_box(bm, c + V(-100, 0, 830), (10, 40, 210)),
                                 bm_box(bm, c + V(0, 0, 920), (206, 26, 8)),
                                 bm_box(bm, c + V(100, 0, 830), (10, 40, 210))), 2, 2)
    P.add(m['miedz'], lambda bm: [bm_lathe(bm, c + V(58, s * 98, 912), (0, 0, 1), [(0, 11), (20, 9), (20, 0)], 16) for s in (1, -1)], 0)
    P.add(m['czerwony'], lambda bm: (bm_box(bm, c + V(62, -98, 927), (52, 40, 20)),
                                     bm_tube(bm, [c + V(84, -98, 926), c + V(130, -96, 934), c + V(178, -84, 912), c + V(206, -76, 880)], 9, 9, 6)), 5, 2)
    P.add(m['czarny'], lambda bm: (bm_box(bm, c + V(62, 98, 927), (46, 34, 18)),
                                   bm_tube(bm, [c + V(82, 98, 926), c + V(130, 110, 920), c + V(150, 150, 850), c + V(160, 220, 740)], 9, 9, 6)), 4, 2)
    P.done()

    P = Part('bezpieczniki')                                                      # PDC, s. 976 i 982
    c = V(-20, -650, 915)
    P.add(m['plastik_c'], lambda bm: (bm_box(bm, c + V(0, 0, -20), (330, 104, 70)),
                                      bm_box(bm, c + V(-20, 0, -76), (250, 80, 50))), 6, 2)
    P.add(m['plastik_c'], lambda bm: (bm_box(bm, c + V(0, 0, 24), (338, 112, 26), None, (0.97, 0.9)),
                                      [bm_box(bm, c + V(-120 + 40 * k, 0, 39), (6, 84, 5)) for k in range(7)],
                                      bm_box(bm, c + V(-90, 58, 4), (32, 8, 44)),
                                      bm_box(bm, c + V(90, 58, 4), (32, 8, 44))), 5, 2)
    P.add(m['czerwony'], lambda bm: (bm_box(bm, c + V(-178, 20, 0), (28, 40, 30)),), 4, 2)
    P.done()

    P = Part('dmuchawa')                                                          # w grodzi, s. 972 i 976
    c = V(576, -470, 820)
    P.add(m['plastik_c'], lambda bm: (bm_lathe(bm, c, (-1, 0, 0), [(0, 128), (12, 128), (20, 112), (24, 70), (30, 58), (74, 56), (82, 44), (82, 0)], 40),
                                      bm_box(bm, c + V(-4, 0, 0), (12, 300, 300))), 6, 2)
    P.add(m['stal'], lambda bm: (bm_cyl(bm, c + V(-82, 0, 0), c + V(-88, 0, 0), 14, 16),
                                 [bm_cyl(bm, c + V(-8, 132 * a, 132 * b), c + V(-16, 132 * a, 132 * b), 8, 6) for a in (1, -1) for b in (1, -1)]), 0)
    P.done()

    P = Part('osuszacz')                                                          # klimatyzacja, s. 972
    c = V(400, -610, 0)
    P.add(m['alu'], lambda bm: (bm_lathe(bm, c + V(0, 0, 720), (0, 0, 1), [(0, 44), (8, 50), (176, 50), (190, 40), (196, 14), (212, 14), (212, 0)], 30),
                                bm_tube(bm, [c + V(0, 0, 930), c + V(20, 20, 960), c + V(60, 80, 950), c + V(120, 130, 900), c + V(176, 140, 860)], 9, 9, 6)), 0)
    P.add(m['stal'], lambda bm: bm_lathe(bm, c + V(0, 0, 806), (0, 0, 1), [(0, 51), (0, 53), (18, 53), (18, 51)], 30, caps=False), 0)
    P.done()


def looms(m, nad):
    P = Part('wiazki')

    def run(bm):
        for s in (1, -1):
            pts = []
            for x in np.linspace(-430, 520, 8):
                w = nad.hood_w(x) - 40
                pts.append((x, s * w, nad.hood_z(x, w) - 62 + 5 * math.sin(x * 0.02)))
            pts.append((562, s * 620, 1030))
            bm_tube(bm, pts, 12, 8, 5, rib=0.10)
        bm_tube(bm, [(562, 620, 1030), (566, 300, 1044), (566, 0, 1050), (566, -300, 1044), (562, -620, 1030)], 14, 8, 9, rib=0.10)
        bm_tube(bm, [(566, 200, 1044), (500, 170, 1000), (440, 170, 940), (400, 176, 895)], 12, 8, 6, rib=0.10)
        bm_tube(bm, [(-440, 560, 925), (-440, 440, 944), (-432, 330, 940), (-416, 240, 915), (-400, 200, 870)], 7, 7, 5, rib=0.10)
        bm_tube(bm, [(150, 372, 904), (260, 400, 930), (420, 330, 960), (560, 300, 960)], 5, 7, 7)      # linka gazu
    P.add(m['guma'], run, 0)
    P.done()
