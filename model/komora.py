"""Komora silnika 4.0L, automat, kierownica po lewej, wersja europejska z rezonatorem powietrza.

Położenie części policzone ze zdjęć pięciu aut z tym silnikiem: punkty i źródła są w tools/pomiary_komory.json.
Kształty także z rysunków instrukcji: s. 251 rys. 44 (koła paska), s. 218-219 (obieg płynu), s. 413 (spryskiwacze),
s. 974, 976, 981, 982, 1010, 1012 (komora i silnik), s. 1035-1036 (bagnet i filtr oleju), s. 1253 (filtr powietrza).
Rezonatora w instrukcji nie ma. Naklejki i korki są bez napisów i znaków.
"""
import math

import bmesh
import bpy
import numpy as np
from mathutils import Vector

from geo import (D, Mesh, P, V, basis, bm_box, bm_cyl, bm_lathe, bm_loft, bm_prism, bm_puszka, bm_tube, curve, fillet, join,
                 lerp, material, offset, panel, rect, rotm, rowno, sheet, solid, step, unit)

UP = V(0, 0, 1)
OBJ = {}
Y0, Z0 = -15.0, 500.0                    # oś wału
PX = -316.0                              # płaszczyzna paska
K = 0.92                                 # mm na piksel rysunku 44


def from_front(px, py):
    """Punkt z rysunku 44 (widok od przodu) na (Y, Z) auta."""
    return Y0 + (px - 364) * K, Z0 + (1229 - py) * K


PULLEYS = {                              # nazwa: (Y, Z, promień, kierunek obiegu); dwa górne koła ze zdjęć
    'wal': (*from_front(364, 1229), 98 * K, 1),
    'wentylator': (*from_front(154, 1008), 71 * K, -1),
    'alternator': (*from_front(57, 1148), 34 * K, 1),
    'sprezarka': (-235.0, 890.0, 61.0, 1),
    'pompa_wody': (*from_front(393, 1028), 86 * K, -1),
    'wspomaganie': (191.0, 874.0, 64.0, 1),
    'rolka': (*from_front(593, 1046), 58 * K, -1),
}

cylinder = lambda i: -168 + 111 * i                          # środki cylindrów wzdłuż auta

_BOK = curve([(560, 590), (700, 562), (800, 508), (890, 447), (987, 425), (1053, 445)])
_SRODEK = curve([(560, 592), (700, 588), (800, 560), (900, 522), (987, 504), (1053, 505)])


def wall_x(y, z):
    """Gródź: środek cofnięty o 8 cm, boki wysunięte do przodu, na dole miejsce na skrzynię. Płyta przed kierowcą stoi skosem."""
    if y < 0:
        return lerp(_SRODEK(z), _BOK(z), step(-y, 185, 262))
    skos = lerp(62, 8, step(z, 975, 1060)) * max(0, min(1, (583 - y) / 283))
    return lerp(_SRODEK(z), min(_SRODEK(z), _BOK(z) + skos), step(y, 262, 300))


def mats():
    return {
        'komora': material('lakier_komora', (0.04, 0.09, 0.26), 0.5),
        'czarny': material('czarny'),
        'plastik': material('plastik'),
        'plastik_c': material('plastik_komora', (0.028, 0.029, 0.031), 0.48),
        'mat': material('plastik_matowy', (0.052, 0.051, 0.050), 0.66),
        'guma': material('guma'),
        'waz': material('waz_szary', (0.20, 0.195, 0.185), 0.68),
        'zeliwo': material('zeliwo', (0.085, 0.085, 0.088), 0.7, 0.35),
        'rdzawy': material('kolektor_wydechowy', (0.17, 0.085, 0.055), 0.85, 0.2),
        'alu': material('aluminium', (0.56, 0.57, 0.58), 0.42, 0.8),
        'alu_c': material('aluminium_ciemne', (0.30, 0.31, 0.32), 0.5, 0.7),
        'odlew': material('odlew_matowy', (0.47, 0.465, 0.45), 0.68, 0.45),
        'stal': material('stal', (0.45, 0.46, 0.47), 0.32, 0.95),
        'rdzen': material('rdzen_chlodnicy', (0.10, 0.105, 0.11), 0.6, 0.5),
        'bialy': material('tworzywo_biale', (0.78, 0.78, 0.72), 0.45),
        'papier': material('naklejka', (0.60, 0.60, 0.56), 0.55),
        'krem': material('zbiornik_kremowy', (0.74, 0.68, 0.50), 0.42),
        'zielony': material('plyn_zielony', (0.55, 0.62, 0.34), 0.38),
        'bursztyn': material('plyn_bursztyn', (0.80, 0.62, 0.30), 0.35),
        'niebieski': material('nakretka_niebieska', (0.05, 0.12, 0.30), 0.4),
        'zolty': material('uchwyt_zolty', (0.86, 0.62, 0.02), 0.42),
        'pomarancz': material('uchwyt_pomaranczowy', (0.82, 0.24, 0.03), 0.42),
        'czerwony': material('klema_czerwona', (0.60, 0.03, 0.03), 0.42),
        'filtr': material('puszka_filtra', (0.80, 0.80, 0.77), 0.28),
        'miedz': material('mosiadz', (0.72, 0.52, 0.24), 0.35, 0.9),
    }


class Part:
    """Składa część z kilku brył o różnych materiałach."""

    def __init__(self, name):
        self.name, self.parts = name, []

    def add(self, mat, fn, bevel=2.0, seg=2, angle=46, smooth=38):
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


def korek(bm, c, r, h, zeby=0, dz=4.0):
    """Zakrętka: walec ze ściętą krawędzią, zeby > 0 dodaje karby na obwodzie."""
    bm_lathe(bm, c, UP, [(0, r - 2), (3, r), (h - 5, r), (h, r - 5), (h, 0)], 30)
    for k in range(zeby):
        t = 2 * math.pi * k / zeby
        bm_box(bm, c + V(r * math.cos(t), r * math.sin(t), h / 2), (dz, dz * 1.6, h - 6), rotm('z', math.degrees(t)))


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
    rezonator(m)
    left_side(m)
    right_side(m)
    looms(m)
    podporka(m)
    return OBJ


def naklejka(P, m, us, vs, f, out, wiersze=4, wzdluz='v', off=1.4):
    """Naklejka bez napisów: jasna powierzchnia tuż nad blachą i kilka szarych kresek w miejscu druku."""
    M = Mesh()
    sheet(M, us, vs, f, out, off=off, e=0.5)
    P.mesh(M, m['papier'])
    M = Mesh()
    a, b = (us, vs) if wzdluz == 'v' else (vs, us)
    for k in range(wiersze):
        w = lerp(a[0], a[-1], (k + 1) / (wiersze + 1))
        g = .16 * (a[-1] - a[0]) / (wiersze + 1)
        kon = lerp(b[0], b[-1], .9 if k % 3 else .62)
        dl = [q for q in np.linspace(lerp(b[0], b[-1], .09), kon, len(b))]
        x, y = [w - g, w + g], dl
        sheet(M, *((x, y) if wzdluz == 'v' else (y, x)), f, out, off=off + .5, e=0.5)
    P.mesh(M, m['waz'])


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
        pts = [(0, w + 40 * step(x, -505, -420), zt + 2), (.05, w - 17, zt - 1), (.09, w - 24, zt - 9), (.5, w - 34, zs + 26),
               (.58, w - 58, zs + 3), (.8, 470, zs - 12), (.86, 446, zs - 34), (1, 436, 590)]
        y = curve([(a, b) for a, b, _ in pts])(t)
        z = curve([(a, c) for a, _, c in pts])(t)
        return V(x, y, z)

    xs = np.linspace(-505, 582, 15)
    ts = [0, .03, .05, .07, .09, .13, .3, .46, .5, .54, .58, .64, .72, .8, .83, .86, .92, 1]
    for s in (1, -1):
        f = (lambda x, t: inner(x, t)) if s > 0 else (lambda x, t: inner(x, t) * V(1, -1, 1))
        o = (lambda x, t: V(0, -0.8, 0.5)) if s > 0 else (lambda x, t: V(0, 0.8, 0.5))
        sheet(M, xs, ts, f, o, e=0.004)

    def grodz(u, t):
        """Gródź od podłogi (0) po krawędź (1), dalej półka pod uszczelką (1.2) i próg podszybia (1.35)."""
        y = 744 * u
        tyl = nad.hood_rear(y)
        h = nad.hood_z(tyl, y)
        g = min(1050, h - 50)
        z = lerp(560, g, min(t, 1))
        x = wall_x(y, z)
        if t > 1:
            s = min(1, (t - 1) / 0.2)
            x, z = lerp(x, tyl + 8, s), lerp(g, h - 43, s)
        if t > 1.2:
            z = lerp(z, h - 17, (t - 1.2) / 0.15)
        return V(x, y, z)
    us = sorted([-k for k in (.12, .24, .262, .285, .31, .335, .355, .46, .58, .7, .82, .92, 1)]
                + [0, .12, .24, .345, .36, .377, .392, .408, .46, .58, .7, .784, .9, 1])
    ts = [0, .14, .28, .38, .48, .58, .67, .76, .85, .89, .93, .96, 1, 1.03, 1.1, 1.18, 1.2, 1.23, 1.35]
    sheet(M, us, ts, grodz, lambda u, t: V(-1, 0, 1 if t > .99 else 0), e=0.006)
    a = M.build('komora_blachy', kom)
    P = Part('komora_blachy')
    P.parts.append(a)

    def frame(bm):
        for s in (1, -1):
            bm_box(bm, (30, s * 415, 560), (1140, 74, 110))                      # podłużnice
            bm_box(bm, (-452, s * 578, 815), (34, 222, 230))                     # za lampą
            bm_box(bm, (-486, s * 402, 760), (52, 34, 400))
        bm_box(bm, (-470, 0, 505), (80, 900, 60))
    P.add(kom, frame, 6, 2)

    M = Mesh()                                                                    # belka nad chłodnicą, czarna
    belka = lambda x, y: V(x, y, 938 - 10 * step(abs(y), 600, 700))
    oz = [(-463, -470), (-450, -692), (-396, -692), (-396, 692), (-450, 692), (-463, 470)]
    kolo = lambda x, y, a, b: [(x + a * math.cos(t), y + b * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 17)[:-1]]
    panel(M, oz, belka, UP, [kolo(-427, -452, 17, 22), kolo(-428, 236, 12, 30), kolo(-430, -78, 6, 6), kolo(-430, 398, 7, 14)],
          grid=140, r=7, depth=26, edge=70)
    brzeg = lambda u, t: V(lerp(nad.hood_front(u * 690) + 2, -462 + 12 * step(abs(u), .68, 1), t), u * 690, lerp(966, 932, t))
    sheet(M, np.linspace(-1, 1, 13), [0, 1], brzeg, V(-.2, 0, 1), e=0.01)
    P.mesh(M, m['mat'])
    for y0, y1 in ((-257, -121), (72, 188)):
        naklejka(P, m, [-430, -456], [y0, y1], belka, UP)
    naklejka(P, m, np.linspace(576, 322, 5), np.linspace(1048, 990, 4), lambda y, z: V(wall_x(y, z), y, z), V(-1, 0, 0), 5, 'u', 2.4)

    def towers(bm):
        for s in (1, -1):
            bm_lathe(bm, (12, s * 520, 776), (0, 0, 1), [(0, 92), (16, 88), (26, 70), (30, 40), (30, 0)], 28)
            bm_box(bm, (-330, s * 662, 868), (200, 22, 70))
        bm_box(bm, (41, -668, 992), (24, 118, 5))                                 # wspornik podpórki maski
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
            bm_box(bm, (-433, s * 612, 940), (34, 42, 8))                        # zaczepy maski
            bm_tube(bm, [(-446, s * 596, 934), (-446, s * 596, 947), (-446, s * 628, 946), (-446, s * 628, 932)], 4, 6, 2)
        for x, y in ((-425, -565), (-426, -510), (-437, -298), (-426, -15), (-437, 298), (-426, 510), (-425, 565)):
            bm_lathe(bm, (x, y, 937), (0, 0, 1), [(0, 11), (3, 11), (3, 7), (9, 6.5), (9, 0)], 8)
        for y, z in ((73, 1024), (106, 1021), (188, 1020), (221, 1013), (221, 996), (-150, 1018), (-420, 1012), (-300, 1020)):
            x = wall_x(y, z)
            bm_cyl(bm, (x + 2, y, z), (x - 9, y, z), 8, 6)
    P.add(m['stal'], bolts, 0)

    def guma(bm):
        pts = []
        for y in np.linspace(-738, 738, 15):                                      # uszczelka podszybia
            t = nad.hood_rear(y)
            pts.append((t - 6, y, nad.hood_z(t, y) - 35))
        bm_tube(bm, pts, 9, 8, 2)
        for s in (1, -1):                                                         # zawiasy maski
            x = wall_x(s * 635, 1000)
            bm_box(bm, (x - 6, s * 635, 1006), (12, 48, 72))
            bm_box(bm, (x + 24, s * 635, 1036), (68, 48, 8), rotm('y', -8))
        x = wall_x(301, 986)
        bm_lathe(bm, (x + 3, 301, 986), (-1, 0, 0), [(0, 22), (6, 22), (10, 16), (16, 14), (16, 0)], 16)
        bm_box(bm, (-545, 0, 600), (8, 1420, 330))                                # ciemno za zderzakiem
    P.add(m['guma'], guma, 0)
    P.done()


def engine(m):
    P = Part('silnik')

    def block(bm):
        sec = [(-116, 438), (116, 438), (138, 470), (142, 560), (112, 610), (112, 748), (-112, 748),
               (-112, 640), (-150, 590), (-150, 480)]
        bm_prism(bm, sec, lambda y, z: V(-240, Y0 + y, z), lambda y, z: V(515, Y0 + y, z))
        for i in range(6):                                                        # korki technologiczne
            bm_cyl(bm, (cylinder(i), Y0 - 114, 690), (cylinder(i), Y0 - 108, 690), 24, 18)
    P.add(m['zeliwo'], block, 7, 2)

    def head(bm):
        bm_box(bm, (114, Y0, 802), (704, 222, 112))
        for i in range(6):
            bm_box(bm, (cylinder(i), Y0 - 112, 782), (58, 26, 62))
    P.add(m['zeliwo'], head, 5, 2)

    M = Mesh()                                                                    # czarna pokrywa zaworów
    L0, L1, YC, zb, zt = -252.0, 463.0, -36.0, 866.0, 962.0

    def cover(u, a):
        """u wzdłuż silnika, a: przekrój -1..1; boki zwężają się przy śrubach, przód jest zaokrąglony."""
        x = lerp(L0, L1, u)
        s = abs(a)
        e = min(1.0, (x - L0) / 74, (L1 - x) / 46)
        e = math.sqrt(max(0.0, 1 - (1 - e) ** 2))
        fala = 9 * (0.5 + 0.5 * math.cos(2 * math.pi * (x - cylinder(0) - 55.5) / 111)) ** 2 * step(e, .8, 1)
        if s > 0.62:
            t = (s - 0.62) / 0.38
            y = lerp(50, 61, t) - fala
            z = lerp(zt - 13, zb, t)
        else:
            t = s / 0.62
            y = 50 * min(1.0, t * 1.02) - fala * step(t, .7, 1)
            z = zt - 13 * step(t, 0.72, 1.0)
            if t < 0.66:
                z += 2.2 * (0.5 + 0.5 * math.cos(t * 9 * math.pi)) * step(e, .75, 1)
        return V(x, YC + math.copysign(y * lerp(.34, 1, e), a), lerp(zb, z, min(1, e * 1.1) ** .8))

    us = sorted({round(v, 4) for v in [*(.104 * (1 - math.cos(k * math.pi / 14)) for k in range(8)), *np.linspace(.104, .936, 46),
                                       *(1 - .064 * (1 - math.cos(k * math.pi / 10)) for k in range(6))]})
    aa = [0, .046, .092, .138, .184, .23, .276, .322, .368, .41, .45, .49, .53, .575, .62, .68, .8, 1]
    aa = sorted({round(s * v, 4) for s in (1, -1) for v in aa})
    sheet(M, us, aa, cover, lambda u, a: V(0, a * 0.9, 1), e=0.0015)
    P.mesh(M, m['plastik_c'])
    ob = fillet(rect(L0 - 14, YC - 73, L1 + 10, YC + 73), 46, 6)
    P.add(m['plastik_c'], lambda bm: bm_prism(bm, ob, lambda x, y: V(x, y, 857), lambda x, y: V(x, y, 869)), 2)

    def bolts(bm):
        for i in range(7):
            x = cylinder(i) - 55.5
            for s in (1, -1):
                x1, y1 = min(max(x, -224), 440), YC + s * 65
                bm_cyl(bm, (x1, y1, 866), (x1, y1, 879), 7, 6)
    P.add(m['stal'], bolts, 0)
    naklejka(P, m, [-161, -218], [-75, -31], lambda x, y: V(x, y, 964.4), UP)

    def odma(bm):                                                                 # odma: z przodu do filtra, z tyłu do dolotu
        bm_tube(bm, [(-141, -36, 974), (-139, -24, 988), (-132, 12, 989), (-126, 86, 981), (-132, 190, 971), (-138, 276, 959),
                     (-137, 326, 948), (-141, 350, 933), (-146, 368, 925), (-148, 408, 922)], 9.5, 12, 6)
        bm_tube(bm, [(339, -44, 970), (337, -18, 982), (322, 14, 975), (296, 48, 946), (262, 84, 928), (240, 150, 905),
                     (226, 196, 880)], 9, 10, 5)
    P.add(m['waz'], odma, 0)
    P.add(m['guma'], lambda bm: [bm_lathe(bm, (x, y, 960), (0, 0, 1), [(0, 17), (5, 17), (8, 12), (16, 12)], 18)
                                 for x, y in ((-141, -36), (339, -44))], 0)

    def intake(bm):                                                               # kolektor dolotowy, matowy odlew
        k = [(-44, 214), (-30, 300), (37, 322), (326, 322), (352, 300), (352, 214)]
        bm_puszka(bm, k, offset(k[::-1], 7)[::-1], 790, 870, 18, 12)
        q = [(-152, 84), (-46, 84), (0, 226), (-34, 296), (-150, 214)]            # płaska półka z przodu
        bm_puszka(bm, q, q, 836, 868, 12, 6)
        for i in range(6):
            x = cylinder(i)
            bm_tube(bm, [(x, 92, 806), (x, 140, 826), (lerp(x, 150, .12), 190, 842), (lerp(x, 150, .16), 232, 836)], 24, 14, 4)
        bm_box(bm, (110, 100, 812), (690, 14, 64))
        bm_box(bm, (95, 228, 874), (112, 118, 12))
    P.add(m['odlew'], intake, 2)

    def throttle(bm):
        bm_cyl(bm, (95, 228, 876), (95, 228, 908), 44, 26)
        bm_box(bm, (95, 286, 892), (52, 30, 36))
        bm_cyl(bm, (34, 206, 892), (60, 210, 892), 17, 14)
    P.add(m['alu'], throttle, 3, 2)

    wtryski = [c + d for c in (-112, 110, 332) for d in (-33, 33)]

    def rail(bm):
        bm_cyl(bm, (-176, 104, 902), (436, 104, 902), 10, 12)
        for x in wtryski:
            bm_cyl(bm, (x, 104, 900), (x, 98, 846), 9, 10)
        bm_lathe(bm, (-196, 96, 846), (0, 0, 1), [(0, 11), (10, 11), (10, 8), (30, 8), (30, 0)], 10)
    P.add(m['stal'], rail, 0)
    P.add(m['pomarancz'], lambda bm: [bm_box(bm, (x, 121, 896), (15, 15, 13)) for x in wtryski], 2)

    def loom(bm):                                                                 # korytko z wiązką wtrysków
        bm_box(bm, (52, 64, 933), (494, 26, 20))
        for y in (55, 64, 73):
            bm_box(bm, (52, y, 944), (494, 4, 4))
        bm_box(bm, (-186, 64, 928), (24, 32, 26))
        bm_box(bm, (95, 316, 892), (38, 30, 26))
        bm_box(bm, (-280, 42, 918), (30, 22, 20), rotm('z', 30))
        bm_box(bm, (26, 172, 898), (60, 40, 46))
    P.add(m['plastik_c'], loom, 2)
    P.add(m['guma'], lambda bm: bm_tube(bm, rowno([(-194, 64, 928), (-222, 68, 914), (-246, 62, 902), (-266, 50, 910)], 6), 7, 8, 1,
                                        rib=.14), 0)

    def exhaust(bm):
        bm_tube(bm, [(-168, 92, 760), (-184, 128, 776), (-206, 164, 764), (-205, 204, 716), (-150, 220, 660)], 25, 14, 5)
        for i in range(1, 6):
            x = cylinder(i)
            bm_tube(bm, [(x, 92, 756), (x, 150, 740), (lerp(x, 170, .25), 208, 700)], 20, 10, 3)
        bm_tube(bm, [(-160, 216, 672), (-40, 218, 690), (100, 222, 690), (250, 222, 640), (330, 210, 520), (430, 180, 420)],
                32, 12, 4)
    P.add(m['rdzawy'], exhaust, 0)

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
    c = V(86, -38, 962)
    P.add(m['plastik_c'], lambda bm: (bm_lathe(bm, c - V(0, 0, 3), UP, [(0, 27), (8, 27)], 24), korek(bm, c + V(0, 0, 4), 31, 21, 12, 6)), 1.2)
    kropla = [(0, 14), (5, 5), (8, -3), (7, -9), (3, -13), (-3, -13), (-7, -9), (-8, -3), (-5, 5)]
    P.add(m['bialy'], lambda bm: bm_prism(bm, kropla, lambda a, b: c + V(-b, a, 24), lambda a, b: c + V(-b, a, 26)), 0)
    P.done()

    P = Part('bagnet_oleju')
    top = V(224, -269, 915)
    P.add(m['stal'], lambda bm: bm_tube(bm, [(236, Y0 - 135, 560), (242, Y0 - 150, 690), (236, -214, 820), (228, -256, 880)], 6.5, 10, 6), 0)
    P.add(m['zolty'], lambda bm: (
        bm_cyl(bm, top + V(3, 9, -30), top + V(0, 2, -14), 10, 14),
        bm_tube(bm, [top + V(0, 0, -17), top + V(0, -15, -8), top + V(0, -16, 9), top + V(0, 0, 22), top + V(0, 16, 9),
                     top + V(0, 15, -8), top + V(0, 0, -17)], 6, 10, 6)), 0)
    P.done()

    P = Part('bagnet_skrzyni')
    top = V(265, -222, 945)
    P.add(m['guma'], lambda bm: bm_tube(bm, [(604, -200, 540), (520, -204, 660), (400, -212, 790), (300, -220, 885), top + V(4, 0, -22)],
                                        10, 12, 6), 0)
    P.add(m['zolty'], lambda bm: (
        bm_cyl(bm, top + V(5, 0, -30), top + V(0, 0, 2), 9, 14),
        bm_tube(bm, [top + V(0, -25, -3), top + V(0, -20, 2), top + V(0, 0, 4), top + V(0, 20, 6), top + V(0, 25, 4)], 7.5, 12, 4)), 0)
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
            x = cylinder(cyl - 1)
            q = V(x, Y0 - 128, 776)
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
    P.add(m['alu'], lambda bm: (bm_lathe(bm, (PX + 14, y, z), (1, 0, 0), [(0, 22), (30, 24), (36, 62), (68, 66)], 28),
                                bm_box(bm, (-256, y + 66, z + 20), (44, 80, 60)),
                                bm_cyl(bm, (-262, y - 60, z), (-262, y - 130, z - 10), 24, 16)), 5, 2)
    P.add(m['zeliwo'], lambda bm: (bm_box(bm, (-254, Y0, 560), (30, 250, 230)),   # pokrywa rozrządu
                                   bm_cyl(bm, (PX + 14, Y0, Z0), (-246, Y0, Z0), 40, 24)), 8, 2)
    y, z, r, _ = PULLEYS['sprezarka']

    def ac(bm):
        bm_lathe(bm, (-300, y, z), (1, 0, 0), [(0, 50), (6, 60), (46, 62), (50, 57), (56, 58), (196, 58), (208, 50), (210, 0)], 36)
        for s in (1, -1):
            for w in (1, -1):
                bm_cyl(bm, (-276, y + s * 66, z + w * 40), (-236, y + s * 66, z + w * 40), 13, 12)
                bm_box(bm, (-256, y + s * 50, z + w * 34), (34, 42, 24))
        q = rect(-190, -290, -116, -200)
        bm_puszka(bm, q, q, 930, 961, 9, 4)
        bm_cyl(bm, (-150, -272, 958), (-150, -272, 976), 11, 12)
        bm_box(bm, (-150, -222, 962), (34, 30, 8))
    P.add(m['alu'], ac, 2, 2)
    P.add(m['stal'], lambda bm: (pulley(bm, 'sprezarka'),
                                 [bm_cyl(bm, (-286, y + s * 66, z + 40), (-272, y + s * 66, z + 40), 9, 6) for s in (1, -1)]), 0, smooth=30)
    naklejka(P, m, [-196, -234], np.linspace(-22, 44, 6),
             lambda x, a: V(x, y + 58 * math.sin(math.radians(a)), z + 58 * math.cos(math.radians(a))), UP, 3, off=.8)
    P.add(m['zeliwo'], lambda bm: (bm_box(bm, (-232, y + 80, z - 60), (100, 64, 110)),
                                   bm_box(bm, (-220, y + 40, z - 100), (110, 130, 40))), 8, 2)
    P.add(m['guma'], lambda bm: bm_tube(bm, [(222, -462, 962), (196, -436, 978), (160, -372, 986), (92, -312, 984), (12, -262, 972),
                                             (-62, -236, 956), (-112, -236, 946)], 13, 14, 6), 0)  # wąż klimatyzacji

    def ac_lines(bm):
        bm_cyl(bm, (238, -476, 960), (208, -448, 971), 15, 16)
        bm_cyl(bm, (-84, -236, 951), (-120, -236, 944), 15, 16)
        bm_tube(bm, [(-150, -272, 972), (-152, -290, 984), (-176, -322, 966), (-236, -372, 916), (-330, -396, 868), (-442, -400, 850)],
                7, 9, 6)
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
        bm_lathe(bm, (PX + 16, y, z), (1, 0, 0), [(0, 30), (16, 34), (20, 50), (74, 52), (86, 42), (88, 0)], 30)
        q = [(-296, 260), (-292, 344), (-236, 354), (-186, 314), (-190, 252)]
        g = [(-286, 268), (-284, 336), (-236, 345), (-194, 310), (-197, 259)]
        bm_puszka(bm, q, g, 842, 938, 14, 8)
        bm_cyl(bm, (-233, 317, 930), (-233, 317, 944), 24, 22)
    P.add(m['plastik_c'], ps, 0)
    c = V(-233, 317, 940)
    P.add(m['plastik_c'], lambda bm: (korek(bm, c, 30, 19, 9, 9), bm_box(bm, c + V(0, 0, 20), (10, 40, 6))), 1.5)
    P.add(m['krem'], lambda bm: bm_tube(bm, [(-168, 206, 890), (-190, 230, 920), (-214, 252, 938), (-250, 274, 943), (-280, 278, 937),
                                             (-293, 264, 920), (-288, 240, 902)], 7, 10, 6), 0)
    P.add(m['stal'], lambda bm: (bm_cyl(bm, (-290, 256, 912), (-288, 240, 898), 11, 6), bm_cyl(bm, (-168, 206, 880), (-168, 206, 896), 11, 6)), 0)
    P.done()


def cooling(m):
    P = Part('chlodnica')
    P.add(m['rdzen'], lambda bm: bm_box(bm, (-428, 0, 735), (30, 786, 372)), 0)

    def fins(bm):
        for i in range(34):
            z = 556 + i * 11
            bm_box(bm, (-411, 0, z), (4, 782, 2.4))
    P.add(m['alu_c'], fins, 0)

    def tanks(bm):
        for s in (1, -1):
            q = fillet(rect(-452, s * 421 - 28, -400, s * 421 + 28), 12, 3)
            bm_prism(bm, q, lambda x, y: V(x, y, 540), lambda x, y: V(x, y, 926))
            for k in range(8):
                bm_box(bm, (-426, s * 421, 566 + 45 * k), (58, 60, 9))
    P.add(m['plastik_c'], tanks, 2)
    P.add(m['plastik_c'], lambda bm: (bm_tube(bm, [(-408, 428, 878), (-380, 434, 890), (-361, 438, 908), (-355, 438, 936)], 20, 16, 5),
                                      bm_cyl(bm, (-404, -430, 898), (-352, -437, 900), 20, 18),
                                      bm_cyl(bm, (-404, 430, 580), (-356, 430, 580), 20, 18)), 0)
    c = V(-355, 438, 932)
    P.add(m['stal'], lambda bm: (bm_lathe(bm, c, (0, 0, 1), [(0, 33), (8, 34), (10, 29), (13, 24), (17, 21), (17, 0)], 34),
                                 [bm_box(bm, c + V(0, 35 * d, 5), (22, 18, 6)) for d in (1, -1)],
                                 bm_cyl(bm, c + V(0, 0, -10), c + V(0, 0, 0), 24, 20)), 1)
    P.done()

    P = Part('wentylator')
    y, z, _, _ = PULLEYS['wentylator']

    def fan(bm, cx, cy, cz, r, blades, twist, hub):
        for k in range(blades):
            t0 = 2 * math.pi * k / blades
            q = [(-0.16, hub), (-0.24, r * .6), (-0.20, r), (0.20, r), (0.26, r * .6), (0.24, hub)]
            f = lambda d: (lambda a, rr: V(cx + d + twist * a * 60, cy + rr * math.cos(t0 + a), cz + rr * math.sin(t0 + a)))
            bm_prism(bm, q, f(-2), f(2))
    P.add(m['plastik_c'], lambda bm: (fan(bm, -368, y, z, 186, 8, 1.0, 62),
                                      bm_cyl(bm, (-382, y, z), (-354, y, z), 64, 28)), 0)

    def clutch(bm):
        bm_lathe(bm, (-400, y, z), (1, 0, 0), [(0, 0), (0, 26), (6, 58), (18, 60), (24, 40), (66, 24), (72, 0)], 28)
        for k in range(16):
            t = 2 * math.pi * k / 16
            bm_box(bm, (-398, y + 42 * math.cos(t), z + 42 * math.sin(t)), (12, 32, 3), rotm('x', math.degrees(t)))
    P.add(m['alu'], clutch, 0)

    def rings(bm):
        for cy, cz, r, x1 in ((y, z, 196, -334), (200, 720, 178, -368)):
            bm_lathe(bm, (-406, cy, cz), (1, 0, 0), [(0, r + 12), (x1 + 406, r + 4), (x1 + 406, r), (0, r)], 44, caps=False)
    P.add(m['plastik_c'], rings, 0)

    M = Mesh()                                                                    # osłony nad oboma wentylatorami

    def daszek(y0, w, przod, tyl, spad):
        """Łukowaty daszek: przednia krawędź przy belce, tylna nad paskiem, dalej zagięta w dół."""
        def f(u, t):
            yy, a = y0 + w * u, abs(u)
            p = V(-402, yy, przod - 34 * a ** 3.4)
            x1, z1 = tyl
            q = V(x1 - (spad[0] if u < 0 else spad[1]) * a ** 2.1, yy, z1 - spad[2] * a ** 2.5)
            c = lerp(p, q, min(1, t))
            c[2] += 5 * math.sin(math.pi * min(1, t)) * (1 - a)
            if t > 1:
                c = c + V(4 * (t - 1) / .2, 0, -30 * (t - 1) / .2)
            return c
        sheet(M, np.linspace(-1, 1, 21), [0, .25, .5, .75, .94, 1, 1.03, 1.2], f, lambda u, t: V(1 if t > 1 else 0, 0, .3 if t > 1 else 1), e=0.01)
        return f
    f1 = daszek(-197, 170, 934, (-306, 957), (56, 30, 48))
    f2 = daszek(200, 152, 922, (-330, 942), (52, 52, 28))
    P.mesh(M, m['mat'])
    for f, u0, u1, t0, t1 in ((f1, -.34, .28, .55, .95), (f2, -.18, .46, .5, .88)):
        naklejka(P, m, np.linspace(u0, u1, 6), np.linspace(t0, t1, 3), f, UP, 3, 'u')

    def zebra(bm):                                                                # dwa ukośne przetłoczenia
        for u0, u1 in ((-.42, -.80), (.38, .84)):
            bm_tube(bm, [f1(lerp(u0, u1, 1 - t), t) + V(0, 0, 1) for t in np.linspace(.04, .98, 6)][::-1], 3, 6, 2)
    P.add(m['mat'], zebra, 0)

    def efan(bm):
        fan(bm, -390, 200, 720, 166, 9, -0.8, 48)
        bm_cyl(bm, (-400, 200, 720), (-346, 200, 720), 50, 26)
        for t in (0.5, 2.6, 4.7):
            bm_box(bm, (-366, 200 + 108 * math.cos(t), 720 + 108 * math.sin(t)), (10, 130, 12), rotm('x', math.degrees(t)))
    P.add(m['plastik_c'], efan, 0)
    P.done()

    P = Part('weze')
    gorny = rowno([(-312, -22, 894), (-296, -52, 900), (-279, -80, 909), (-244, -114, 932), (-203, -140, 957), (-152, -157, 985),
                   (-114, -188, 996), (-100, -248, 997), (-132, -312, 987), (-206, -352, 960), (-292, -406, 920), (-326, -426, 906),
                   (-366, -438, 900)], 15)

    def hoses(bm):
        bm_tube(bm, gorny, 23, 18, 1)                                             # gruby wąż do chłodnicy
        bm_tube(bm, [(-262, -118, 676), (-270, -60, 560), (-290, 160, 520), (-320, 330, 556), (-362, 430, 580)], 21, 12, 5)
        bm_tube(bm, [(-292, -4, 906), (-287, -14, 916), (-252, -44, 944), (-206, -80, 962), (-130, -108, 960), (-35, -117, 955),
                     (90, -118, 946), (176, -116, 936), (224, -140, 928), (262, -205, 916), (322, -294, 900), (410, -330, 886), (470, -336, 878)],
                14, 14, 6)
        bm_tube(bm, [(-262, -110, 700), (-226, -136, 800), (-130, -156, 872), (60, -160, 892), (190, -166, 896), (246, -206, 888),
                     (320, -322, 868), (410, -366, 852), (480, -372, 846)], 14, 14, 6)
    P.add(m['guma'], hoses, 0)
    P.add(m['waz'], lambda bm: (                                                  # osłony i cienkie węże
        bm_tube(bm, gorny[9:13], 26, 18, 1), bm_tube(bm, gorny[-9:-2], 26, 18, 1),
        bm_tube(bm, [(-370, 414, 926), (-386, 384, 944), (-398, 300, 948), (-402, 160, 950), (-405, -10, 950), (-408, -232, 950),
                     (-404, -360, 949), (-388, -404, 947), (-350, -424, 946), (-280, -438, 950), (-210, -440, 960)], 7, 10, 6),
        bm_tube(bm, [(60, -462, 982), (104, -462, 976), (150, -462, 956)], 7, 10, 5)), 0)
    P.add(m['guma'], lambda bm: bm_tube(bm, rowno([(-222, -440, 958), (-150, -446, 975), (-60, -455, 984), (20, -461, 984), (72, -462, 981)],
                                                  6), 11, 12, 1, rib=.13), 0)
    P.add(m['odlew'], lambda bm: (bm_box(bm, (-276, 2, 874), (80, 74, 64)),        # obudowa termostatu
                                  bm_cyl(bm, (-296, 6, 884), (-312, -24, 894), 26, 18),
                                  bm_cyl(bm, (-288, 16, 896), (-288, -6, 912), 15, 14),
                                  bm_cyl(bm, (-282, 26, 896), (-282, 34, 912), 12, 8)), 5, 2)

    def clamps(bm):
        for p, q, r in ((gorny[5], gorny[6], 26), (gorny[-2], gorny[-1], 25)):
            a = lerp(p, q, .1)
            bm_cyl(bm, a, a + unit(q - p) * 12, r, 22)
        bm_cyl(bm, (-287, -14, 916), (-277, -22, 924), 16.5, 16)
    P.add(m['stal'], clamps, 0)
    P.add(m['bialy'], lambda bm: [bm_cyl(bm, (-399, yy, 949.6), (-401, yy - 12, 949.8), 9, 12) for yy in (278, -96)], 0)
    P.done()

    P = Part('zbiornik_plynu_chlodniczego')
    q = [(-28, -524), (-22, -372), (96, -366), (150, -440), (152, -522)]
    d = [(-16, -514), (-12, -384), (88, -380), (136, -444), (138, -512)]
    P.add(m['zielony'], lambda bm: bm_puszka(bm, d, [tuple(lerp(np.array(a), np.array(b), .55)) for a, b in zip(d, q)], 735, 842, 16, 1, 4, 1), 0,
          smooth=60)
    P.add(m['krem'], lambda bm: (bm_puszka(bm, [tuple(lerp(np.array(a), np.array(b), .55)) for a, b in zip(d, q)], q, 841, 930, 16, 14, 4, 4),
                                 bm_cyl(bm, (31, -471, 924), (31, -471, 958), 25, 22),
                                 bm_puszka(bm, [(112, -500), (112, -438), (150, -438), (150, -500)], [(124, -486), (124, -446), (148, -446), (148, -486)],
                                           918, 950, 10, 6)), 0, smooth=60)
    c = V(31, -471, 954)
    P.add(m['zolty'], lambda bm: (korek(bm, c, 30, 22, 12, 5),
                                  bm_box(bm, c + V(-3, 6, 25), (50, 58, 2), rotm('y', -7))), 1)  # korek z żółtą, pustą metką
    P.done()


def rezonator(m):
    """Pudło wyciszające zasysanie nad silnikiem: tylko auta na Europę, filtra w nim nie ma."""
    P = Part('rezonator')
    wieko = lambda x: 1018 + 0.11 * (x - 150)                                     # pochylone jak maska
    T = lambda x, y, z: V(x, y, wieko(x) + z)
    ob = [(-97, 25), (351, 24), (350, 327), (128, 317), (-92, 192)]
    r = [34, 32, 30, 60, 34]
    wiekszy, mniejszy = offset(ob, -5), offset(ob, 6)
    P.add(m['mat'], lambda bm: (bm_puszka(bm, ob, ob, -13, 0, r, 8, 5, 4, T),
                                bm_puszka(bm, wiekszy, wiekszy, -20, -12, r, 3, 5, 2, T),
                                bm_puszka(bm, mniejszy, mniejszy, -36, -18, r, 1, 5, 1, T)), 0)

    def komora(bm):                                                               # głęboka część nad przepustnicą
        a = fillet([(-70, 104), (338, 104), (338, 306), (122, 294), (-66, 182)], 26, 3)
        b = fillet([(2, 150), (270, 150), (270, 290), (96, 284), (2, 232)], 26, 3)
        g = lambda s: [lerp(T(*p, -34), V(q[0], q[1], 908), s) for p, q in zip(a, b)]
        bm_loft(bm, [g(0), g(.45), g(.9), g(1)])
    P.add(m['mat'], komora, 0)

    def zeberka(bm):
        for j in range(11):
            yt, yp = 43 + 26.7 * j, 56 + 21 * j
            x1, x0 = 300 - 2 * j, (-38 if j < 6 else 0 if j == 6 else 160)
            y = lambda x: lerp(yp, yt, (x + 38) / 338)
            q = [(x0, y(x0) - 6), (x1, y(x1) - 6.5), (x1, y(x1) + 6.5), (x0, y(x0) + 6)]
            bm_puszka(bm, q, [(q[0][0] + 6, q[0][1] + 1), (q[1][0] - 3, q[1][1] + 1), (q[2][0] - 3, q[2][1] - 1), (q[3][0] + 6, q[3][1] - 1)],
                      -1, 5, 3, 2, 2, 2, T)
    P.add(m['mat'], zeberka, 0)
    P.add(m['czarny'], lambda bm: bm_puszka(bm, rect(35, 200, 59, 216), rect(36, 201, 58, 215), -1, .8, 2, .4, 1, 1, T), 0)

    wylot, os_ = V(82, 281, 961), unit(V(-.78, .626, 0))
    P.add(m['mat'], lambda bm: (bm_lathe(bm, wylot - os_ * 60, os_, [(0, 45), (62, 45), (62, 48.5), (70, 48.5), (70, 42)], 32, caps=False),
                                bm_cyl(bm, wylot - os_ * 60, wylot - os_ * 58, 45, 32)), 0)

    def gumy(bm):                                                                 # dwie gumki przytrzymujące wieko i kołnierz
        for w in ([(316, 17, -16), (316, 20, -4), (316, 30, 3), (317, 100, 8), (314, 200, 8), (300, 300, 8), (292, 322, 3), (290, 333, -4), (290, 335, -16)],
                  [(12, 17, -16), (12, 20, -4), (11, 30, 3), (2, 110, 8), (-18, 190, 8), (-36, 214, 3), (-44, 226, -4), (-46, 230, -16)]):
            bm_tube(bm, [T(*p) for p in w], 2.6, 6, 4)
        bm_lathe(bm, (95, 228, 896), (0, 0, 1), [(0, 49), (4, 53), (30, 53), (34, 50)], 30)
    P.add(m['guma'], gumy, 0)
    P.add(m['stal'], lambda bm: bm_lathe(bm, (95, 228, 904), (0, 0, 1), [(0, 53.5), (0, 55), (10, 55), (10, 53.5)], 30, caps=False), 0)
    P.done()


def left_side(m):
    P = Part('filtr_powietrza')                                                   # s. 1253
    gora = [(-312, 409), (-25, 435), (-24, 528), (-311, 510)]

    def box(bm):
        q = rect(-322, 408, -24, 546)
        bm_puszka(bm, q, q, 802, 880, 16, 2)
        bm_puszka(bm, rect(-310, 420, -110, 534), rect(-320, 410, -92, 544), 655, 806, 16, 2)
        bm_puszka(bm, rect(-335, 397, -12, 556), rect(-335, 397, -12, 556), 874, 889, 16, 3)
        bm_box(bm, (-368, 470, 800), (96, 92, 60))
        bm_puszka(bm, rect(-327, 404, -19, 549), gora, 887, 971, 28, 22, 5, 5)
    P.add(m['mat'], box, 0)

    def rowki(bm):                                                                # dwie pary cienkich rowków
        for a, b in (((-89, 443), (-293, 424)), ((-89, 450), (-293, 431)), ((-90, 488), (-290, 465)), ((-90, 495), (-290, 472))):
            q = [(a[0], a[1] - 1.3), (a[0], a[1] + 1.3), (b[0], b[1] + 1.3), (b[0], b[1] - 1.3)]
            bm_prism(bm, q, lambda x, y: V(x, y, 969), lambda x, y: V(x, y, 971.5))
    P.add(m['czarny'], rowki, 0)
    P.add(m['stal'], lambda bm: [bm_box(bm, (x, y, 880), s) for x, y, s in
                                 ((-260, 393, (24, 5, 40)), (-60, 393, (24, 5, 40)), (-260, 560, (24, 5, 40)), (-60, 560, (24, 5, 40)))], 1.5)

    w = rowno([(74, 287, 961), (44, 311, 961), (14, 334, 960), (-24, 358, 957), (-52, 378, 951), (-68, 400, 943), (-74, 440, 926)], 7)
    k = 17                                                                        # harmonijka, dalej gładkie kolanko
    P.add(m['mat'], lambda bm: (bm_tube(bm, w[:k], 42, 26, 1, rib=.13), bm_tube(bm, w[k - 1:], 46, 26, 1),
                                bm_cyl(bm, w[k - 1], w[k], 49, 26)), 0)
    P.add(m['stal'], lambda bm: bm_cyl(bm, w[0], w[0] + unit(w[1] - w[0]) * 11, 50.5, 28), 0)
    P.done()

    P = Part('plyn_hamulcowy')                                                    # s. 974: serwo, pompa i zbiorniczek
    P.add(m['plastik_c'], lambda bm: bm_lathe(bm, (470, 476, 843), (-1, 0, 0),
                                              [(0, 56), (10, 96), (42, 111), (46, 114), (84, 114), (88, 111), (102, 110), (114, 104),
                                               (142, 78), (166, 44), (176, 40), (178, 0)], 44, caps=True), 0, smooth=30)
    P.add(m['alu'], lambda bm: (bm_cyl(bm, (300, 470, 862), (112, 466, 862), 23, 22),
                                bm_box(bm, (186, 460, 886), (124, 40, 26)),
                                bm_cyl(bm, (104, 466, 862), (114, 466, 862), 27, 22)), 3)
    q = [(116, 419), (246, 423), (246, 497), (116, 493)]
    P.add(m['bialy'], lambda bm: bm_puszka(bm, offset(q, -3), offset(q, -3), 893, 912, 22, 3, 4, 2), 0)
    P.add(m['bursztyn'], lambda bm: (bm_puszka(bm, q, offset(q, 5), 910, 970, 22, 16, 4, 4),
                                     bm_cyl(bm, (172, 460, 960), (172, 460, 984), 22, 22)), 0, smooth=60)
    P.add(m['zolty'], lambda bm: korek(bm, V(172, 460, 980), 26, 24, 16, 4), 1.2)
    P.add(m['niebieski'], lambda bm: bm_cyl(bm, (352, 412, 912), (298, 401, 924), 13, 14), 1.5)
    P.add(m['guma'], lambda bm: bm_tube(bm, [(304, 402, 923), (289, 395, 942), (296, 379, 974), (344, 354, 1002), (392, 300, 996),
                                             (404, 230, 962), (366, 180, 900)], 10, 12, 6), 0)
    P.add(m['stal'], lambda bm: (bm_tube(bm, [(210, 446, 858), (212, 420, 868), (190, 400, 880), (120, 408, 884), (100, 470, 882), (112, 552, 892)], 4, 8, 5),
                                 bm_tube(bm, [(160, 446, 858), (156, 416, 862), (110, 420, 868), (90, 480, 868), (112, 552, 878)], 4, 8, 5)), 0)
    P.done()

    P = Part('abs_blok')                                                          # tylko auta z ABS
    P.add(m['alu'], lambda bm: bm_box(bm, (144, 603, 896), (72, 112, 68)), 3)
    P.add(m['plastik_c'], lambda bm: (bm_lathe(bm, (110, 603, 893), (-1, 0, 0), [(0, 45), (8, 45), (10, 41), (102, 41), (112, 34), (114, 0)], 30),
                                      bm_box(bm, (144, 603, 846), (68, 106, 34))), 0)

    def rurki(bm):
        for i in range(5):
            x, y = 126 + 34 * (i % 2), 562 + 20 * i
            bm_cyl(bm, (x, y, 928), (x, y, 940), 7, 6)
            bm_tube(bm, [(x, y, 936), (x, y, 958), (x + 6, y - 5, 971), (x + 24, y - 12, 973), (x + 60, y - 22, 956), (x + 100, y - 30, 900),
                         (x + 130, y - 30, 820)], 3.6, 7, 5)
    P.add(m['stal'], rurki, 0)
    P.done()

    P = Part('spryskiwacze')                                                      # wlew w połowie błotnika, s. 411 i 413
    c = V(-63, 654, 0)
    P.add(m['bialy'], lambda bm: bm_lathe(bm, c + V(0, 0, 792), (0, 0, 1), [(0, 36), (24, 36), (46, 25), (152, 25)], 26), 0)
    P.add(m['zolty'], lambda bm: (korek(bm, c + V(0, 0, 940), 32, 20, 0), bm_box(bm, c + V(0, 0, 961), (10, 44, 6)),
                                  bm_box(bm, c + V(-37, 0, 948), (22, 18, 4))), 1.5)
    P.done()

    P = Part('sterownik')                                                         # komputer silnika z przodu, przy błotniku
    R = rotm('y', -3)
    c = V(-252, 650, 880)
    P.add(m['alu'], lambda bm: (bm_box(bm, c, (204, 26, 148), R),
                                [bm_box(bm, c + R @ V(-88 + 22 * k, 17, 0), (7, 10, 136), R) for k in range(9)]), 2)
    P.add(m['plastik_c'], lambda bm: (bm_box(bm, c + R @ V(0, -26, -6), (184, 26, 122), R),
                                      [bm_box(bm, c + R @ V(-58 + 58 * k, -46, -4), (44, 26, 92), R) for k in range(3)]), 3)
    P.done()


def right_side(m):
    P = Part('akumulator')                                                        # s. 982; przekręcony, bieguny od strony silnika
    A = rotm('z', -25.7)
    c = V(-244, -508, 0)
    T = lambda x, y, z: c + A @ V(x, y, 0) + V(0, 0, z)
    q = rect(-87, -130, 87, 130)
    P.add(m['plastik_c'], lambda bm: (bm_puszka(bm, offset(q, 3), offset(q, 3), 692, 868, 10, 1, 3, 1, T),
                                      bm_puszka(bm, q, q, 862, 890, 10, 3, 3, 2, T),
                                      bm_box(bm, T(0, 0, 684), (204, 290, 18), A)), 0)
    wieko = material('akumulator_wieko', (0.075, 0.078, 0.082), 0.55)
    P.add(wieko, lambda bm: (bm_puszka(bm, offset(q, 2), offset(q, 2), 888, 899, 9, 3, 3, 2, T),
                             bm_puszka(bm, rect(-74, -120, 32, 120), rect(-72, -118, 30, 118), 897, 905, 8, 3, 3, 2, T),
                             [bm_puszka(bm, rect(-52, s * 60 - 48, -14, s * 60 + 48), rect(-50, s * 60 - 46, -16, s * 60 + 46), 903, 909, 6, 2, 2, 2, T)
                              for s in (1, -1)]), 0)
    P.add(m['stal'], lambda bm: (bm_box(bm, T(0, 0, 912), (196, 24, 6), A), bm_cyl(bm, T(-95, 0, 760), T(-95, 0, 924), 5, 8),
                                 bm_cyl(bm, T(95, 0, 760), T(95, 0, 924), 5, 8), bm_cyl(bm, T(-95, 0, 914), T(-95, 0, 922), 10, 6),
                                 bm_cyl(bm, T(95, 0, 914), T(95, 0, 922), 10, 6)), 1)
    P.add(m['miedz'], lambda bm: [(bm_lathe(bm, T(57, s * 107, 897), (0, 0, 1), [(0, 11), (20, 9), (20, 0)], 16),
                                   bm_box(bm, T(62, s * 107, 906), (44, 32, 12), A)) for s in (1, -1)], 1.5)
    P.add(m['czerwony'], lambda bm: (bm_box(bm, T(74, 107, 908), (40, 44, 20), A),   # plus od strony silnika
                                     bm_tube(bm, [T(90, 107, 908), T(116, 112, 912), T(150, 96, 900), T(176, 60, 884)], 9, 10, 6)), 3)
    P.add(m['czarny'], lambda bm: (bm_box(bm, T(74, -107, 908), (36, 38, 18), A),    # minus od strony błotnika
                                   bm_tube(bm, [T(88, -107, 908), T(110, -116, 900), T(124, -124, 850), T(130, -130, 770)], 9, 10, 6)), 3)
    P.done()

    P = Part('bezpieczniki')                                                      # s. 976 i 982; pochylone do tyłu
    a = unit(V(314, -68, -74))
    b = unit(np.cross(UP, a))
    n = np.cross(a, b)
    c = V(84, -566, 942)
    T = lambda u, v, w: c + a * u + b * v + n * w
    P.add(m['plastik_c'], lambda bm: (bm_puszka(bm, rect(-160, -40, 160, 40), rect(-162, -41, 162, 41), -92, -26, 8, 1, 2, 1, T),
                                      bm_puszka(bm, rect(-170, -48, 170, 48), rect(-170, -48, 170, 48), -34, -24, 9, 2, 3, 1, T),
                                      bm_puszka(bm, rect(-166, -45, 166, 45), rect(-160, -38, 160, 38), -26, 2, 9, 6, 3, 3, T)), 0)
    M3 = np.stack([a, b, n], 1)
    P.add(m['plastik_c'], lambda bm: (bm_box(bm, (-104, -526, 902), (66, 92, 46)), bm_box(bm, (-104, -526, 928), (56, 78, 8)),
                                      [bm_box(bm, T(-171, s * 26, -20), (8, 16, 34), M3) for s in (1, -1)],
                                      bm_box(bm, T(171, 0, -20), (8, 18, 34), M3)), 2)
    P.add(m['stal'], lambda bm: [bm_cyl(bm, (-112, -526 + s * 26, 932), (-112, -526 + s * 26, 940), 7, 6) for s in (1, -1)], 0)
    P.done()

    P = Part('tempomat')                                                          # siłownik podciśnieniowy; tylko auta z tempomatem
    c = V(-98, -650, 0)
    P.add(m['bialy'], lambda bm: bm_lathe(bm, c + V(0, 0, 848), (0, 0, 1), [(0, 54), (12, 54), (20, 51), (30, 40), (35, 22), (36, 0)], 32), 0, smooth=50)
    P.add(m['plastik_c'], lambda bm: (bm_lathe(bm, c + V(0, 0, 812), (0, 0, 1), [(0, 42), (6, 50), (34, 53), (38, 53)], 32),
                                      bm_box(bm, c + V(0, 10, 802), (70, 70, 26))), 0)
    P.add(m['guma'], lambda bm: bm_tube(bm, [(-74, -630, 872), (-56, -612, 890), (-30, -600, 886), (0, -590, 868)], 13, 12, 5), 0)
    P.done()

    P = Part('dmuchawa')                                                          # w grodzi, s. 972 i 976
    c, d = V(510, -470, 812), unit(V(-1, 0, -.35))
    P.add(m['plastik_c'], lambda bm: bm_lathe(bm, c, d, [(-26, 112), (4, 112), (10, 98), (22, 70), (28, 58), (78, 56), (88, 44), (88, 0)], 36), 0)
    P.add(m['stal'], lambda bm: bm_cyl(bm, c + d * 86, c + d * 94, 14, 16), 0)
    P.done()

    P = Part('osuszacz')                                                          # zasobnik klimatyzacji, s. 972
    c = V(262, -504, 0)
    P.add(m['alu'], lambda bm: (
        bm_lathe(bm, c + V(0, 0, 730), (0, 0, 1), [(0, 42), (8, 50), (206, 50), (220, 43), (228, 20), (228, 0)], 34),
        [bm_box(bm, c + V(0, y, 962), (24, 24, 18)) for y in (-25, 1)],
        bm_tube(bm, [(262, -529, 966), (264, -524, 990), (268, -534, 1015), (272, -553, 1024), (273, -582, 1012), (270, -601, 986),
                     (265, -594, 962), (260, -566, 953), (252, -528, 954), (238, -476, 960)], 8.5, 12, 6),
        bm_tube(bm, [(262, -503, 966), (265, -507, 990), (269, -504, 1014), (274, -490, 1028), (280, -470, 1014), (285, -455, 980),
                     (288, -443, 930), (290, -436, 892), (298, -426, 872), (322, -408, 870), (386, -396, 878), (452, -390, 870)], 8.5, 12, 6)), 0)
    P.add(m['stal'], lambda bm: bm_lathe(bm, c + V(0, 0, 806), (0, 0, 1), [(0, 51), (0, 53), (18, 53), (18, 51)], 34, caps=False), 0)
    P.done()


def looms(m):
    P = Part('wiazki')

    def run(bm):
        glowna = [(326, -566, 900), (368, -500, 944), (392, -430, 974), (400, -330, 989), (424, -210, 988), (466, -118, 985), (476, 0, 986),
                  (460, 140, 986), (416, 262, 986), (400, 370, 984), (394, 460, 979), (376, 540, 965), (330, 610, 951), (268, 654, 947),
                  (212, 678, 940), (140, 681, 939), (64, 661, 939), (0, 632, 934), (-50, 604, 924), (-108, 582, 900), (-150, 572, 850), (-160, 566, 790)]
        bm_tube(bm, rowno(glowna, 9), 16, 14, 1, rib=.10)
        druga = [(436, 196, 958), (410, 290, 958), (402, 420, 952), (398, 500, 985), (364, 584, 981), (298, 644, 972), (226, 688, 966),
                 (140, 696, 964), (56, 682, 958), (-8, 660, 940), (-34, 640, 900), (-40, 630, 850)]
        bm_tube(bm, rowno(druga, 9), 11, 12, 1, rib=.12)
        bm_tube(bm, [(400, -330, 989), (392, -290, 940), (372, -250, 880), (360, -230, 800)], 11, 10, 5)
        for x, y in ((50, 0), (16, 0), (-14, 0)):                                 # linki gazu, tempomatu i skrzyni
            bm_tube(bm, [(x + 190 + x, -330, 900), (x + 70, -250, 944), (x + 4, -180, 966), (x, -146, 973), (x - 2, -86, 974), (x - 4, 10, 966),
                         (x + 4, 60, 958), (x + 20, 120, 930), (x + 30, 176, 900)], 3.6, 8, 5)
        bm_lathe(bm, (430, -706, 986), unit(V(-58, 22, -40)), [(0, 38), (22, 38), (52, 25), (74, 20)], 22)          # gumowa osłona w rogu
        bm_tube(bm, rowno([(376, -686, 950), (346, -672, 926), (322, -660, 888), (300, -646, 850)], 8), 17, 14, 1, rib=.10)
    P.add(m['guma'], run, 0)
    P.add(m['plastik_c'], lambda bm: (bm_box(bm, (16, -86, 974), (82, 18, 14)), bm_box(bm, (16, -150, 970), (82, 16, 14)),
                                      bm_box(bm, (478, -30, 988), (26, 18, 44)), bm_box(bm, (300, 470, 986), (20, 26, 42), rotm('z', 40))), 2)
    P.done()


STOPA, KONIEC = V(41, -618, 998), V(-431, -640, 950)            # podpórka maski: oś na błotniku i koniec pręta pod zamkniętą maską


def podporka(m):
    """Pręt podpierający maskę, złożony wzdłuż błotnika. Strona obraca go wokół osi, gdy maska się podnosi."""
    d = KONIEC - STOPA
    L = float(np.linalg.norm(d))
    bm = bmesh.new()
    bm_cyl(bm, (0, 0, 0), (0, 0, L), 5, 10)
    o = solid('podporka', bm, m['stal'], 0)
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(D(d / L))
    o.location = P(STOPA)
    bpy.context.view_layer.update()
    OBJ['podporka'] = o
