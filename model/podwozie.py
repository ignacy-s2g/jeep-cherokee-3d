"""Podwozie: nadkola, podłoga i części pod autem, każda jako osobny obiekt.

Układ z s. 26 (widok od spodu), s. 37 i 41 (przód), s. 45 (resory), s. 50 (wały), s. 1114 (miska oleju),
s. 1179 (wydech), s. 1201 (rama), s. 1223 (zbiornik), s. 1317 (drążki), s. 1616 (reduktor).
"""
import math

import bmesh
import numpy as np

from geo import (P, Mesh, V, bm_box, bm_cyl, bm_lathe, bm_prism, bm_tube, boki, fillet, join, material, panel,
                 rotm, sheet, solid, unit)

OBJ = {}
LEFT = V(0, 1, 0)


def reach(poly, xc):
    """Odległość od środka koła do krawędzi wycięcia błotnika w kierunku a (stopnie)."""
    def r(a):
        d = (math.cos(math.radians(a)), math.sin(math.radians(a)))
        best = 440.0
        for p, q in zip(poly, poly[1:]):
            px, pz, ex, ez = p[0] - xc, p[1] - 345, q[0] - p[0], q[1] - p[1]
            det = d[0] * -ez + ex * d[1]
            if abs(det) < 1e-9:
                continue
            t = (px * -ez + ex * pz) / det
            u = (d[0] * pz - d[1] * px) / det
            if t > 0 and -0.02 <= u <= 1.02:
                best = t
        return best
    return r


def build(nad):
    cz = material('czarny')
    pod = material('podwozie', (0.035, 0.036, 0.038), 0.85, double=True)
    material('stal_ciemna', (0.20, 0.202, 0.208), 0.5, 0.45)
    material('most', (0.125, 0.127, 0.132), 0.6, 0.35)
    material('wydech_puszki', (0.40, 0.385, 0.36), 0.45, 0.8)
    material('tworzywo_czarne', (0.05, 0.052, 0.056), 0.6)
    material('miedz_przewod', (0.55, 0.36, 0.20), 0.4, 0.6)

    # --- ciemne tło za szczelinami i nadkola ---
    M = Mesh()
    for s in (1, -1):
        sd = (lambda x, z: nad.side(x, z)) if s > 0 else (lambda x, z: nad.side(x, z) * V(1, -1, 1))
        out = V(0, s, 0)
        ztop = lambda x: nad.ZD(x) + 3
        o = ([(560, 420), (2110, 420), (2250, 660), (2360, 790), (2800, 790), (2890, 690), (3000, 440),
              (3330, 500), (3330, 1065), (3313, 1166), (3288, 1267), (3256, 1370), (3209, 1474),
              (3160, ztop(3160)), (1120, ztop(1120)), (690, 1070), (560, 1040)])
        panel(M, o, sd, out, [fillet(nad.WIN_F, [22, 24, 26, 60]), fillet(nad.WIN_R, 24),
                              fillet(nad.WIN_Q, 26)], grid=170, hem=False, off=-26)
        kat = (lambda u, z: nad.quarter(u, z)) if s > 0 else (lambda u, z: nad.quarter(u, z) * V(1, -1, 1))
        sheet(M, np.linspace(3300, nad.quarter_u(955, nad.GATE(955) - 30), 12), [880, 990], kat, V(1, s, 0), off=-18)  # nad lampą
        for xc in (0, 2576):                               # nadkola
            arch = reach(nad.ARCH_F if xc == 0 else nad.ARCH_R, xc)

            def f(a, y, xc=xc, s=s, arch=arch):
                r = 440 if y < 730 else arch(a) + 13       # przy błotniku liner idzie za wycięciem
                x, z = xc + r * math.cos(math.radians(a)), 345 + r * math.sin(math.radians(a))
                return V(x, s * min(y, nad.side(x, z)[1] - 4), z)              # nie wystaje przez blachę

            sheet(M, np.linspace(14, 166, 39), [840, 752, 700, 560], f, lambda a, y: V(0, 0, 345) + V(xc, 0, 0) - f(a, y) * V(1, 0, 1), e=0.5)
            g = lambda a, r: V(xc + r * math.cos(math.radians(a)), s * 560, 345 + r * math.sin(math.radians(a)))
            sheet(M, np.linspace(14, 166, 39), [150, 300, 440], g, out, e=0.5)
    gate = lambda y, z: nad.gate(y, z) - V(26, 0, 0)
    e = [(nad.GATE(z) + 16, z) for z in (560, 800, 945, 1060, 1200, 1350)]
    e += [(nad.gate_flat(z) + 45, z) for z in (1470, 1545)]            # do narożnika pod krawędzią dachu
    panel(M, e + [(-y, z) for y, z in e[::-1]], gate, V(1, 0, 0),
          [fillet([(602, 1099), (-602, 1099), (-551, 1484), (551, 1484)], 50)], grid=200, hem=False)
    skin = [M.build('tlo', pod)]                           # w prześwietleniu znika razem z blachą

    bm = bmesh.new()
    for t in (1, -1):
        bm_box(bm, (640, t * 735, 1010), (150, 150, 110))   # za stykiem błotnika, słupka i drzwi
    bm_box(bm, (-600, 0, 600), (10, 1500, 250))            # za przednim zderzakiem
    skin.append(solid('tlo', bm, pod, 4))
    OBJ['tlo'] = join('tlo', skin)
    bm = bmesh.new()                                       # zasłania pustkę pod silnikiem; w widoku od spodu znika
    bm_box(bm, (100, 0, 400), (980, 880, 10))
    OBJ['zaslona'] = solid('zaslona', bm, cz, 0)

    podloga(pod)
    naped()
    zawieszenie_i_kierownica()
    hamulce()
    return OBJ


# --- pomocnicze ---

def czesc(nazwa, *bryly):
    """Składa obiekt z brył: (materiał, funkcja, faza)."""
    gotowe = []
    for mat, fn, faza in bryly:
        bm = bmesh.new()
        fn(bm)
        gotowe.append(solid(nazwa, bm, material(mat), faza))
    OBJ[nazwa] = join(nazwa, gotowe)


def warstwy(bm, obrys, poziomy):
    """Bryła z obrysu (y, z) powtórzonego na kolejnych x ze skalą względem środka obrysu."""
    o = np.array(obrys, float)
    c = (o.max(0) + o.min(0)) / 2
    rings = [[bm.verts.new(P(V(x, *(c + (q - c) * k)))) for q in o] for x, k in poziomy]
    n = len(o)
    for A, B in zip(rings, rings[1:]):
        for i in range(n):
            bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))
    bm.faces.new(rings[0])
    bm.faces.new(rings[-1])


def elipsa(y, z, a, b):
    n = boki(max(a, b))
    return [(y + a * math.cos(2 * math.pi * k / n), z + b * math.sin(2 * math.pi * k / n)) for k in range(n)]


def otoczka(*kola, n=0):
    """Obrys taśmy opiętej na kołach (y, z, r)."""
    n = n or boki(max(r for _, _, r in kola))
    pts = sorted({(round(y + r * math.cos(2 * math.pi * k / n), 2), round(z + r * math.sin(2 * math.pi * k / n), 2))
                  for y, z, r in kola for k in range(n)})

    def polowa(ps):
        h = []
        for p in ps:
            while len(h) > 1 and ((h[-1][0] - h[-2][0]) * (p[1] - h[-2][1])
                                  - (h[-1][1] - h[-2][1]) * (p[0] - h[-2][0])) <= 0:
                h.pop()
            h.append(p)
        return h[:-1]
    return polowa(pts) + polowa(pts[::-1])


def sruby(bm, punkty, kier, r=8, h=7):
    for p in punkty:
        p = np.array(p, float)
        bm_cyl(bm, p, p + V(*kier) * h, r, 6)


def krzyzak(bm, p, d, r=34, dl=46):
    """Przegub krzyżakowy: dwie widełki obrócone o 90 stopni i krzyżak z czterema kubkami."""
    p, d = np.array(p, float), unit(V(*d))
    a = unit(np.cross(V(0, 0, 1), d))
    b = np.cross(d, a)
    for os, k in ((a, -1), (b, 1)):
        bm_cyl(bm, p - os * (r + 7), p + os * (r + 7), 12)
        for t in (1, -1):
            R = np.column_stack([d, os, np.cross(d, os)])
            bm_box(bm, p + os * t * r + d * k * (dl / 2 - 10), (dl + 20, 9, 34), R)
        bm_cyl(bm, p + d * k * (dl - 4), p + d * k * (dl + 12), r + 2)


# --- części ---

# Tunel na skrzynię, reduktor i wały: (x od, x do, lewa krawędź, prawa krawędź). Po stronie kierowcy
# jest szerszy, bo tam idzie przedni wał i wyjście reduktora.
TUNEL = ((570, 1180, 215, -176), (1180, 1430, 276, -176), (1430, 2230, 176, -176))


def platy_podlogi(bm, z, h, y=750):
    """Podłoga po obu stronach tunelu, wspólna dla spodu i wnętrza."""
    for x0, x1, l, p in TUNEL:
        bm_box(bm, ((x0 + x1) / 2, (l + y) / 2, z), (x1 - x0, y - l, h))
    bm_box(bm, (1400, (p - y) / 2, z), (1660, y + p, h))


def podloga(pod):
    bm = bmesh.new()                                       # podłoga, podłużnice, poprzeczki, tył
    platy_podlogi(bm, 425, 14)
    for x0, x1, l, p in TUNEL:                             # ściany i strop tunelu
        xs, d = (x0 + x1) / 2, x1 - x0
        for y in (l, p):
            bm_box(bm, (xs, y, 522), (d, 6, 206))
        bm_box(bm, (xs, (l + p) / 2, 628), (d, l - p, 6))
    bm_box(bm, (2700, 0, 560), (1360, 1080, 14))
    bm_box(bm, (3392, 0, 560), (14, 1480, 210))
    for t in (1, -1):
        bm_box(bm, (1440, t * 430, 392), (1500, 84, 70))
        bm_box(bm, (2790, t * 470, 520), (1200, 70, 90))
        bm_box(bm, (2190, t * 450, 455), (220, 80, 80), rotm('y', -28))
        bm_box(bm, (3060, t * 700, 560), (640, 300, 14))
        for y in (560, 640):                               # przetłoczenia podłogi
            bm_box(bm, (1420, t * y, 415), (1300, 26, 10))
        for x in (760, 1560, 2060):
            bm_box(bm, (x, t * 500, 412), (60, 440, 16))
        for y in (150, 300):
            bm_box(bm, (2560, t * y, 551), (560, 30, 10))
    bm_box(bm, (1120, 0, 366), (92, 800, 34))              # belka pod skrzynią
    bm_box(bm, (2860, 0, 545), (70, 900, 34))
    OBJ['podloga'] = solid('podloga', bm, pod, 0)


def most(bm_, off, d, x):
    """Rury, gruszka i pokrywa. d: w którą stronę patrzy pokrywa (-1 przód, 1 tył)."""
    bm_cyl(bm_, (x, -612, 345), (x, 612, 345), 38)
    bm_lathe(bm_, (x - d * 92, off, 345), (d, 0, 0),
             [(-74, 0), (-74, 38), (-52, 40), (-36, 62), (20, 106), (84, 120), (112, 122), (112, 134),
              (124, 134), (124, 122), (146, 112), (168, 76), (176, 0)], caps=False)
    for t in (1, -1):                                      # zgrubienia rur przy gruszce
        bm_cyl(bm_, (x, off + t * 96, 345), (x, off + t * 150, 345), 52)


def pokrywa_sruby(off, d, x):
    return [(x + d * 32, off + 128 * math.cos(a), 345 + 128 * math.sin(a))
            for a in (math.radians(18 + 36 * k) for k in range(10))]


def naped():
    Y0 = -15.0

    def miska(bm):                                         # s. 1114: płytki przód nad mostem, głęboki tył
        bm_box(bm, (143, Y0, 434), (738, 244, 8))
        bok = [(-216, 434), (-216, 408), (-196, 398), (92, 398), (150, 326), (168, 318), (462, 318),
               (482, 330), (500, 434)]
        bm_prism(bm, bok, lambda x, z: V(x, Y0 - 78 - 22 * (z - 318) / 116, z),
                 lambda x, z: V(x, Y0 + 78 + 22 * (z - 318) / 116, z))

    def miska_sruby(bm):
        sruby(bm, [(-196 + 113 * i, Y0 + t * 113, 430) for i in range(7) for t in (1, -1)], (0, 0, -1), 7.5, 7)
        bm_cyl(bm, (484, Y0 + 30, 352), (498, Y0 + 30, 352), 16)         # korek spustowy
        bm_cyl(bm, (498, Y0 + 30, 352), (510, Y0 + 30, 352), 11, 6)
    czesc('miska_oleju', ('most', miska, 9), ('stal', miska_sruby, 0))

    def aw4(bm):
        bm_lathe(bm, (516, Y0, 500), (1, 0, 0),
                 [(0, 186), (14, 186), (14, 178), (96, 168), (138, 138), (150, 128), (196, 128), (196, 134), (206, 134),
                  (206, 126), (300, 126), (300, 132), (310, 132), (310, 122), (420, 116), (420, 122), (430, 122),
                  (430, 104), (600, 98), (690, 104), (690, 116), (704, 116)])
        for a in (-62, -118, 200, -20):                    # żebra wzdłuż obudowy
            c, z = math.cos(math.radians(a)), math.sin(math.radians(a))
            bm_box(bm, (780, Y0 + 124 * c, 500 + 124 * z), (240, 10, 12), rotm('x', a))

    def aw4_miska(bm):
        bm_box(bm, (856, Y0 - 14, 394), (330, 264, 9))
        bm_box(bm, (856, Y0 - 14, 380), (296, 230, 24), rotm('x', 180), (0.94, 0.92))

    def aw4_sruby(bm):
        for i in range(5):
            sruby(bm, [(710 + 73 * i, Y0 - 14 + t * 125, 390) for t in (1, -1)], (0, 0, -1), 7, 6)
        sruby(bm, [(699, Y0 - 14 + y, 390) for y in (-62, 0, 62)] + [(1013, Y0 - 14 + y, 390) for y in (-62, 0, 62)], (0, 0, -1), 7, 6)
        bm_cyl(bm, (960, Y0 + 40, 369), (960, Y0 + 40, 361), 15)          # korek spustowy
        bm_cyl(bm, (960, Y0 + 40, 361), (960, Y0 + 40, 351), 10, 6)
    czesc('skrzynia', ('aluminium', aw4, 0), ('aluminium_ciemne', aw4_miska, 5), ('stal', aw4_sruby, 0))

    ob = otoczka((Y0, 488, 116), (175, 434, 88))

    def nv231(bm):
        warstwy(bm, ob, [(1220, .80), (1232, .95), (1244, 1), (1296, 1), (1296, 1.06), (1318, 1.06), (1318, 1),
                         (1372, 1), (1386, .93), (1390, .84)])
        bm_lathe(bm, (1384, Y0, 488), (1, 0, 0), [(0, 74), (30, 66), (44, 52), (150, 46), (150, 54), (168, 54)])
        bm_lathe(bm, (1238, 175, 434), (-1, 0, 0), [(0, 60), (26, 52), (30, 40), (46, 40)])
        for k in range(7):                                 # żebra wokół łożyska, s. 1616
            a = 2 * math.pi * k / 7
            bm_box(bm, (1388, 175 + 48 * math.cos(a), 434 + 48 * math.sin(a)), (14, 44, 6), rotm('x', math.degrees(a)))
        bm_cyl(bm, (1384, 175, 434), (1398, 175, 434), 24)

    def nv231_korki(bm):                                   # wlew wyżej, spust na dole, s. 1616
        for y, z in ((84, 470), (92, 384)):
            bm_cyl(bm, (1388, y, z), (1398, y, z), 17)
            bm_cyl(bm, (1398, y, z), (1408, y, z), 11, 6)
        for q in otoczka((Y0, 488, 119), (175, 434, 91), n=9):
            bm_cyl(bm, (1318, *q), (1325, *q), 7, 6)
    czesc('reduktor', ('aluminium', nv231, 0), ('stal', nv231_korki, 0))

    # wały, s. 50 i 55: przedni ma podwójny przegub przy reduktorze
    def wal(bm, p, q, r):
        p, q = np.array(p, float), np.array(q, float)
        d = unit(q - p)
        bm_lathe(bm, p + d * 40, d, [(0, r * .8), (26, r), (np.linalg.norm(q - p) - 106, r), (np.linalg.norm(q - p) - 80, r * .8)])

    def przedni(bm):
        a, b = V(1096, 175, 424), V(176, 175, 372)
        d = unit(a - b)
        krzyzak(bm, b, d, 30, 40)
        krzyzak(bm, a, d, 30, 34)
        krzyzak(bm, a + d * 62, d, 30, 34)
        wal(bm, a, b, 25)
        bm_cyl(bm, a + d * 100, V(1192, 175, 434), 30)
        bm_cyl(bm, b - d * 66, b - d * 44, 40)

    def smarowniczka(bm):                                  # na wielowypuście przedniego wału, s. 49
        p = V(985, 175, 393)
        bm_cyl(bm, p, p - V(0, 0, 6), 7, 6)
        bm_cyl(bm, p - V(0, 0, 6), p - V(0, 0, 15), 4)
    czesc('wal_przedni', ('stal_ciemna', przedni, 0), ('mosiadz', smarowniczka, 0))

    def tylny(bm):
        a, b = V(1650, -13, 462), V(2408, 0, 372)
        d = unit(b - a)
        krzyzak(bm, a, d, 38, 46)
        krzyzak(bm, b, d, 38, 46)
        wal(bm, a, b, 39)
        bm_cyl(bm, V(1548, -15, 474), a - d * 40, 34)
        bm_cyl(bm, b + d * 50, V(2492, 0, 360), 46)
    czesc('wal_tylny', ('stal_ciemna', tylny, 0))

    def rury(bm):                                          # wydech, s. 1179: rura, katalizator, tłumik, końcówka
        bm_tube(bm, [(330, 180, 610), (410, 200, 510), (640, 202, 470), (716, 150, 452), (762, 112, 392),
                     (850, 10, 330), (1000, -200, 316), (1110, -286, 316)], 27)
        bm_tube(bm, [(1390, -286, 318), (1720, -266, 330)], 26, gladko=False)
        bm_tube(bm, [(2130, -290, 340), (2290, -352, 410), (2440, -384, 520), (2600, -388, 536), (2760, -392, 480),
                     (2960, -410, 420), (3180, -470, 404), (3280, -590, 388), (3344, -690, 366)], 24)

    def puszki(bm):
        warstwy(bm, elipsa(-286, 318, 84, 47), [(1100, .32), (1150, .96), (1164, 1), (1352, 1), (1366, .96), (1410, .32)])
        warstwy(bm, elipsa(-268, 334, 122, 60), [(1706, .55), (1716, 1), (1726, 1.05), (1732, 1), (2116, 1), (2122, 1.05),
                                                 (2132, 1), (2142, .55)])
    czesc('wydech', ('stal', rury, 0), ('wydech_puszki', puszki, 0))

    def zbiornik(bm):
        bm_box(bm, (3110, 40, 476), (470, 780, 150), rotm('x', 180), (0.94, 0.95))

    def tasmy(bm):                                         # dwie taśmy, s. 1223
        for y in (-150, 230):
            bm_box(bm, (3110, y, 398), (452, 44, 5))
            for x, k in ((2880, 1), (3340, -1)):
                bm_box(bm, (x, y, 470), (5, 44, 148), rotm('y', 5.5 * k))
    czesc('zbiornik_paliwa', ('tworzywo_czarne', zbiornik, 22), ('stal', tasmy, 0))


def zawieszenie_i_kierownica():
    def przod(bm):
        most(bm, 175, -1, 0)
        for t in (1, -1):
            bm_box(bm, (0, t * 634, 345), (62, 34, 150))   # jarzma, na których siedzą zwrotnice
            for z in (68, -68):
                bm_box(bm, (0, t * 656, 345 + z), (56, 44, 22))
            bm_cyl(bm, (12, t * 500, 380), (12, t * 500, 398), 72)
            for y in (412, 466):
                bm_box(bm, (44, t * y, 312), (76, 8, 70))

    def tyl(bm):
        most(bm, 0, 1, 2576)
        for t in (1, -1):
            bm_box(bm, (2576, t * 560, 376), (130, 74, 12))

    czesc('most_przedni', ('most', przod, 0),
          ('stal', lambda bm: sruby(bm, pokrywa_sruby(175, -1, 0), (-1, 0, 0)), 0))
    x, y, z = pokrywa_sruby(0, 1, 2576)[2]

    def metka(bm):                                         # metka pod śrubą pokrywy, s. 95
        bm_box(bm, (x + 4, y + 2, z - 26), (3, 26, 52))
    czesc('most_tylny', ('most', tyl, 0),
          ('stal', lambda bm: sruby(bm, pokrywa_sruby(0, 1, 2576), (1, 0, 0)), 0),
          ('mosiadz', metka, 0))

    for t, n in ((1, 'L'), (-1, 'P')):                     # zwrotnice: górny i dolny sworzeń, ramię drążka
        def zwrotnica(bm):
            bm_box(bm, (0, t * 672, 345), (66, 26, 176))
            for k in (1, -1):
                bm_box(bm, (0, t * 660, 345 + k * 98), (54, 50, 20))
            bm_box(bm, (-70, t * 640, 318), (150, 30, 24), rotm('z', t * 24))
            bm_cyl(bm, (-136, t * 612, 304), (-136, t * 612, 334), 20)
            bm_cyl(bm, (0, t * 676, 351), (0, t * 700, 351), 52)

        def sworznie(bm):
            for k in (1, -1):
                bm_lathe(bm, (0, t * 656, 345 + k * 78), (0, 0, k), [(0, 14), (6, 24), (14, 24), (20, 12)])
                bm_cyl(bm, (0, t * 656, 345 + k * 108), (0, t * 656, 345 + k * 120), 13, 6)
        czesc(f'zwrotnica_{n}', ('most', zwrotnica, 0), ('guma', sworznie, 0))

    # drążki, s. 1317: drążek podłużny od przekładni do prawej zwrotnicy, poprzeczny od lewej do podłużnego
    A, B = V(-172, 352, 414), V(-136, -612, 344)
    na = lambda y: A + (B - A) * (y - A[1]) / (B[1] - A[1])

    def drazki(bm):
        bm_cyl(bm, A, B, 14)
        L, R = V(-136, 612, 334), na(-430) + V(-4, 0, -22)
        bm_cyl(bm, L, R, 14)
        for a, b, y1, y2 in ((A, B, 230, 100), (L, R, 470, 330)):     # tuleje regulacyjne
            d = (b - a) / (b[1] - a[1])
            p, q = a + d * (y1 - a[1]), a + d * (y2 - a[1])
            bm_cyl(bm, p, q, 20)
        bm_box(bm, (-214, 356, 432), (110, 34, 18), rotm('y', 10))    # ramię przekładni
        bm_lathe(bm, (-262, 360, 430), (0, 0, 1), [(0, 26), (20, 26), (20, 46), (110, 50), (110, 40), (130, 36)])

    def przeguby(bm):
        for p in (A, B, V(-136, 612, 334), na(-430) + V(-4, 0, -22), na(40)):
            bm_lathe(bm, p - V(0, 0, 22), (0, 0, 1), [(0, 15), (6, 21), (24, 21), (36, 10)])

    def amortyzator(bm):
        p, q = V(-74, -340, 380), na(40)
        k = p + (q - p) * .58
        bm_cyl(bm, p, k, 23)
        bm_cyl(bm, k, q, 8)
        bm_box(bm, (-46, -340, 380), (60, 40, 40))
    czesc('drazki', ('stal', drazki, 0), ('guma', przeguby, 0), ('czarny', amortyzator, 0))

    def sprezyste(bm):
        for t in (1, -1):
            c = [(12 + 60 * math.cos(a), t * 500 + 60 * math.sin(a), 404 + 306 * a / (2 * math.pi * 6))
                 for a in np.linspace(0, 2 * math.pi * 6, 121)]
            bm_tube(bm, c, 8.5, gladko=False)
            for k in range(4):                             # resory piórowe, s. 45
                L = 640 - 135 * k
                x0, x1 = 2576 - L, 2576 + L * .96
                bm_tube(bm, [(x0, t * 560, 416 - 10 * k), (2576, t * 560, 366 - 10 * k + 14), (x1, t * 560, 424 - 10 * k)], 9, n=4)
            for x in (2530, 2622):                         # cybanty
                bm_box(bm, (x, t * 560, 356), (12, 84, 84))
            bm_box(bm, (3196, t * 560, 458), (26, 60, 80))

    def reszta(bm):
        for t in (1, -1):
            bm_cyl(bm, (118, t * 470, 330), (86, t * 474, 560), 27)                 # amortyzatory
            bm_cyl(bm, (86, t * 474, 560), (66, t * 478, 800), 21)
            bm_cyl(bm, (2664, t * 470, 322), (2560, t * 440, 480), 27)
            bm_cyl(bm, (2560, t * 440, 480), (2476, t * 416, 610), 21)
            bm_tube(bm, [(52, t * 439, 304), (250, t * 436, 332), (470, t * 430, 366)], 23)   # wahacze dolne
            bm_cyl(bm, (30, t * 330, 432), (400, t * 380, 462), 15)
            bm_cyl(bm, (-20, t * 566, 384), (-40, t * 566, 520), 9)                 # łączniki stabilizatora
        bm_tube(bm, [(-40, 566, 520), (-250, 470, 470), (-300, 380, 392), (-300, -380, 392), (-250, -470, 470),
                     (-40, -566, 520)], 13)
        bm_cyl(bm, (-66, 420, 500), (-66, -430, 396), 16)                         # drążek Panharda
    czesc('zawieszenie', ('czarny', sprezyste, 0), ('stal_ciemna', reszta, 0))


def hamulce():
    for t, n in ((1, 'LP'), (-1, 'PP')):
        def tarcza(bm):
            bm_lathe(bm, (0, t * 690, 351), (0, t, 0), [(0, 60), (0, 140), (24, 140), (24, 82), (46, 78), (46, 0)], caps=False)

        def zacisk(bm):                                    # obejmuje tarczę od tyłu
            luk = lambda r, k: [(r * math.cos(math.radians(a)), r * math.sin(math.radians(a))) for a in (-34, -17, 0, 17, 34)[::k]]
            ob = luk(150, 1) + luk(92, -1)
            bm_prism(bm, ob, lambda x, z: V(x, t * 662, 351 + z), lambda x, z: V(x, t * 688, 351 + z))
            bm_prism(bm, ob, lambda x, z: V(x, t * 716, 351 + z), lambda x, z: V(x, t * 734, 351 + z))
            ob = luk(158, 1) + luk(143, -1)
            bm_prism(bm, ob, lambda x, z: V(x, t * 664, 351 + z), lambda x, z: V(x, t * 732, 351 + z))
            bm_cyl(bm, (112, t * 640, 351), (112, t * 664, 351), 30)
        czesc(f'hamulec_{n}', ('stal', tarcza, 0), ('aluminium_ciemne', zacisk, 0))
    for t, n in ((1, 'LT'), (-1, 'PT')):
        def beben(bm):
            bm_lathe(bm, (2576, t * 668, 351), (0, t, 0), [(0, 128), (8, 134), (56, 134), (66, 122), (70, 0)], caps=False)

        def plyta(bm):
            bm_lathe(bm, (2576, t * 654, 345), (0, t, 0), [(0, 0), (0, 60), (6, 66), (8, 138), (16, 138)], caps=False)
        czesc(f'hamulec_{n}', ('most', beben, 0), ('stal_ciemna', plyta, 0))

    def przewody(bm):
        r = lambda pts: bm_tube(bm, pts, 5)
        r([(300, 372, 520), (520, 380, 412), (720, 380, 378), (1400, 380, 378), (2060, 380, 380), (2230, 396, 450), (2440, 396, 500), (2480, 250, 508)])
        r([(300, 372, 520), (60, 376, 520), (30, 380, 520)])
        r([(60, 376, 520), (-120, 200, 476), (-120, -200, 476), (30, -380, 520)])
        r([(2560, 590, 392), (2556, 160, 390), (2510, 120, 392), (2510, -120, 392), (2556, -160, 390), (2560, -590, 392)])

    def weze(bm):                                          # giętkie węże przy kołach i nad tylnym mostem
        for t in (1, -1):
            bm_tube(bm, [(30, t * 380, 520), (60, t * 470, 470), (104, t * 590, 440), (112, t * 646, 372)], 8)
        bm_tube(bm, [(2480, 250, 508), (2500, 200, 440), (2510, 120, 392)], 8)
    czesc('przewody_hamulcowe', ('miedz_przewod', przewody, 0), ('guma', weze, 0))
