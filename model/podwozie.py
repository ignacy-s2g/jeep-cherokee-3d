"""Podwozie: nadkola, podłoga, mosty, wały, skrzynia, wydech, zbiornik.

Układ z s. 26 (widok od spodu), s. 1201 (rama), s. 1785-1789 (podłoga). Na razie tło;
klikalne części podwozia dochodzą w etapach 1 i 2.
"""
import math

import bmesh
import numpy as np

from geo import (Mesh, V, bm_box, bm_cyl, bm_lathe, bm_prism, bm_tube, fillet, join, material, panel,
                 rect, rotm, sheet, solid)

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
    zel = material('zeliwo')
    stal = material('stal')
    alu = material('aluminium')
    gu = material('guma')

    # --- ciemne tło za szczelinami i nadkola ---
    M = Mesh()
    for s in (1, -1):
        sd = (lambda x, z: nad.side(x, z)) if s > 0 else (lambda x, z: nad.side(x, z) * V(1, -1, 1))
        out = V(0, s, 0)
        ztop = lambda x: nad.ZD(x) + 3
        o = ([(560, 420), (2110, 420), (2250, 660), (2360, 790), (2800, 790), (2890, 690), (3000, 440),
              (3330, 500), (3330, 1090), (3120, ztop(3120)), (1120, ztop(1120)), (690, 1070), (560, 1040)])
        panel(M, o, sd, out, [fillet(nad.WIN_F, [22, 24, 26, 60], 4), fillet(nad.WIN_R, 24, 4),
                              fillet(nad.WIN_Q, 26, 4)], grid=170, hem=False, off=-26)
        for xc in (0, 2576):                               # nadkola
            arch = reach(nad.ARCH_F if xc == 0 else nad.ARCH_R, xc)

            def f(a, y, xc=xc, s=s, arch=arch):
                r = 440 if y < 730 else arch(a) + 13       # przy błotniku liner idzie za wycięciem
                return V(xc + r * math.cos(math.radians(a)), s * y, 345 + r * math.sin(math.radians(a)))

            sheet(M, np.linspace(14, 166, 20), [840, 752, 700, 560], f, lambda a, y: V(0, 0, 345) + V(xc, 0, 0) - f(a, y) * V(1, 0, 1), e=0.5)
            g = lambda a, r: V(xc + r * math.cos(math.radians(a)), s * 560, 345 + r * math.sin(math.radians(a)))
            sheet(M, np.linspace(14, 166, 15), [150, 300, 440], g, out, e=0.5)
    gate = lambda y, z: nad.gate(y, z) - V(26, 0, 0)
    e = [(nad.GATE(z) + 16, z) for z in (560, 800, 945, 1060, 1200, 1350, 1470, 1545)]
    panel(M, e + [(-y, z) for y, z in e[::-1]], gate, V(1, 0, 0),
          [fillet([(552, 1096), (-552, 1096), (-496, 1470), (496, 1470)], 42, 5)], grid=200, hem=False)
    skin = [M.build('tlo', pod)]                           # w prześwietleniu znika razem z blachą
    parts = []

    bm = bmesh.new()                                       # podłoga, podłużnice, poprzeczki, tył
    bm_box(bm, (1400, 0, 425), (1660, 1500, 14))
    bm_box(bm, (2700, 0, 560), (1360, 1080, 14))
    bm_box(bm, (3392, 0, 560), (14, 1480, 210))
    for s in (1, -1):
        bm_box(bm, (1440, s * 430, 392), (1500, 84, 70))
        bm_box(bm, (2790, s * 470, 520), (1200, 70, 90))
        bm_box(bm, (2190, s * 450, 455), (220, 80, 80), rotm('y', -28))
        bm_box(bm, (3060, s * 700, 560), (640, 300, 14))
        bm_box(bm, (640, s * 735, 1010), (150, 150, 110))   # za stykiem błotnika, słupka i drzwi
    bm_box(bm, (1300, 0, 372), (110, 860, 40))
    bm_box(bm, (-600, 0, 600), (10, 1500, 250))            # za przednim zderzakiem
    skin.append(solid('podloga_spod', bm, pod, 4, 1))
    OBJ['tlo'] = join('tlo', skin)

    bm = bmesh.new()                                       # mosty
    for x, off in ((0, 175), (2576, 0)):                   # przednia gruszka po lewej
        bm_cyl(bm, (x, -620, 345), (x, 620, 345), 38, 18)
        bm_lathe(bm, (x + (92 if x == 0 else -92), off, 345), (-1 if x == 0 else 1, 0, 0),
                 [(-70, 34), (-40, 58), (20, 108), (92, 122), (150, 112), (176, 80), (184, 0)], 24)
        for s in (1, -1):
            bm_cyl(bm, (x, s * 600, 345), (x, s * 662, 345), 74, 20)
    parts.append(solid('mosty', bm, zel, 3, 1))
    bm = bmesh.new()                                       # zawieszenie, kierownica
    for s in (1, -1):
        c = [(12 + 62 * math.cos(t), s * 500 + 62 * math.sin(t), 400 + 310 * t / (2 * math.pi * 6))
             for t in np.linspace(0, 2 * math.pi * 6, 61)]
        bm_tube(bm, c, 8, 6, 1)
        bm_cyl(bm, (120, s * 520, 330), (70, s * 520, 800), 24, 14)
        bm_tube(bm, [(60, s * 440, 300), (400, s * 440, 340), (720, s * 430, 370)], 26, 8, 3)
        for k in range(4):                                 # resory piórowe
            L = 660 - 130 * k
            bm_tube(bm, [(2576 - L, s * 560, 418 - 9 * k + 0.00012 * L * L * 0), (2576, s * 560, 376 - 9 * k),
                         (2576 + L, s * 560, 432 - 9 * k)], 9, 6, 3)
        bm_cyl(bm, (2660, s * 500, 330), (2440, s * 420, 610), 24, 14)
    bm_cyl(bm, (-150, -560, 330), (-150, 560, 316), 13, 10)
    bm_cyl(bm, (-200, -600, 390), (-180, 330, 470), 14, 10)
    parts.append(solid('zawieszenie', bm, cz, 0))
    bm = bmesh.new()                                       # skrzynia AW4, reduktor NV231
    bm_lathe(bm, (590, -15, 500), (1, 0, 0), [(0, 185), (120, 180), (190, 140), (420, 120), (620, 105), (640, 0)], 26)
    bm_box(bm, (900, -15, 402), (330, 280, 60))
    bm_box(bm, (1320, 40, 470), (190, 420, 240))
    bm_cyl(bm, (1400, -15, 480), (1600, -15, 470), 62, 20)
    parts.append(solid('skrzynia', bm, alu, 10, 2))
    bm = bmesh.new()                                       # wały
    bm_cyl(bm, (1560, -15, 468), (2400, 0, 370), 38, 18)
    bm_cyl(bm, (1230, 175, 430), (190, 175, 362), 26, 16)
    for p in ((1570, -15, 467), (2400, 0, 370), (1230, 175, 430), (190, 175, 362)):
        bm_box(bm, p, (70, 86, 60))
    parts.append(solid('waly', bm, zel, 5, 2))
    bm = bmesh.new()                                       # wydech
    bm_tube(bm, [(430, 180, 420), (700, -120, 330), (900, -330, 320), (1200, -340, 320)], 29, 10, 4)
    bm_box(bm, (1420, -340, 322), (420, 190, 100))
    bm_tube(bm, [(1620, -340, 322), (1900, -330, 330), (2100, -300, 380)], 28, 12, 5)
    bm_box(bm, (2230, -300, 398), (300, 250, 130))
    bm_tube(bm, [(2380, -330, 420), (2540, -400, 520), (2760, -520, 500), (3060, -640, 400), (3300, -700, 380)], 25, 10, 4)
    parts.append(solid('wydech', bm, stal, 18, 2, angle=40))
    bm = bmesh.new()                                       # zbiornik paliwa, s. 26
    bm_box(bm, (3110, 40, 472), (470, 780, 170))
    parts.append(solid('zbiornik', bm, cz, 26, 3))
    OBJ['podwozie'] = join('podwozie', parts)
    return OBJ
