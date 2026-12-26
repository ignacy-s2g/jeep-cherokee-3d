"""Sprawdza, czy części komory mieszczą się pod zamkniętą maską i za pasem przednim."""
import numpy as np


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
