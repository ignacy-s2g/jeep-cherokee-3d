"""Sprawdza, czy części komory mieszczą się pod maską i za pasem przednim oraz czy na krągłościach widać kanty."""
import math

import numpy as np

import zmniejsz


def check(objs, bay, nad):
    bad = []
    for o in objs:
        if o.name not in bay or o.type != 'MESH':
            continue
        me = o.data
        co = np.empty(len(me.vertices) * 3)
        me.vertices.foreach_get('co', co)
        co = co.reshape(-1, 3)
        mw = np.array(o.matrix_world)
        co = (co @ mw[:3, :3].T + mw[:3, 3]) * 1000
        up = fr = -999.0
        at = None
        for y, x, z in co[:: max(1, len(co) // 1500)]:
            if nad.hood_front(y) + 12 < x < nad.hood_rear(y) - 12 and abs(y) < nad.hood_w(x) - 12:
                d = z - (nad.hood_z(x, y) - 24)
                if d > up:
                    up, at = d, (round(x), round(y), round(z))
            if abs(y) < nad.YE and 690 < z < 985:
                fr = max(fr, nad.HX(nad.HV(z)) + 36 * (y / 705) ** 2 + 8 - x)
        if up > 0 or fr > 0:
            bad.append((o.name, round(up), round(fr), at))
    return bad


def kanty(path, prog=18):
    """Procent długości gładkich krawędzi, na których sąsiednie ściany załamują się o więcej niż `prog` stopni."""
    j, blob = zmniejsz.read(path)
    ostre = razem = 0.0
    for n in j['nodes']:
        for p in j['meshes'][n['mesh']]['primitives'] if 'mesh' in n else []:
            q = zmniejsz.elementy(j, blob, p['attributes']['POSITION']) * float(n['scale'][0])
            t = zmniejsz.elementy(j, blob, p['indices']).reshape(-1, 3).astype(int)
            nor = np.cross(q[t[:, 1]] - q[t[:, 0]], q[t[:, 2]] - q[t[:, 0]])
            pole = np.linalg.norm(nor, axis=1)
            t, nor = t[pole > 0], nor[pole > 0] / pole[pole > 0, None]
            k = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), axis=1)
            o = np.lexsort((k[:, 1], k[:, 0]))
            k, sciana = k[o], np.tile(np.arange(len(t)), 3)[o]
            para = np.flatnonzero((k[1:] == k[:-1]).all(1))    # wspólne wierzchołki, czyli wspólne normalne
            dl = np.linalg.norm(q[k[para, 0]] - q[k[para, 1]], axis=1)
            cos = (nor[sciana[para]] * nor[sciana[para + 1]]).sum(1)
            razem += dl.sum()
            ostre += dl[cos < math.cos(math.radians(prog))].sum()
    return 100 * ostre / razem
