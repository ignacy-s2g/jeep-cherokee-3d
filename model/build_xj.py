"""Buduje model/xj.glb oraz jego wersję dla strony: app/model/xj.json, cien.png i info.json.

Uruchomienie (Python 3.13, pip install bpy==5.3.1 numpy):
    python model/build_xj.py
"""
import base64
import gzip
import json
import math
import os
import struct
import sys
import time
import zlib

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

import komora
import nadwozie
import podwozie
import sprawdz
import zmniejsz

GLASS = {'szklo', 'klosz'}


def world_mesh(o, dg):
    e = o.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(e, preserve_all_data_layers=True, depsgraph=dg)
    return me


def bake(objs):
    """Utrwala modyfikatory, żeby geometria i cieniowanie były ostateczne."""
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    seen = {}
    for o in objs:
        if o.type != 'MESH' or not o.modifiers:
            continue
        if o.data in seen:
            o.data = seen[o.data]
        else:
            old = o.data
            me = world_mesh(o, dg)
            o.modifiers.clear()
            o.data = me
            seen[old] = me


def tree(objs, ziemia=True):
    vs, fs = [], []
    for o in objs:
        me = o.data
        skip = {i for i, m in enumerate(me.materials) if m and m.name in GLASS}
        mw = o.matrix_world
        k = len(vs)
        vs += [mw @ v.co for v in me.vertices]
        fs += [tuple(k + i for i in p.vertices) for p in me.polygons if p.material_index not in skip]
    if ziemia:                                             # ona też zaciemnia
        s, k = 6.0, len(vs)
        vs += [Vector(q) for q in ((-s, -s, 0), (s, -s, 0), (s, s + 3, 0), (-s, s + 3, 0))]
        fs.append((k, k + 1, k + 2, k + 3))
    return BVHTree.FromPolygons(vs, fs, epsilon=0.0)


def hemisphere(n):
    """Równomierne kierunki ważone cosinusem (ciąg Fibonacciego)."""
    out = []
    for i in range(n):
        z = math.sqrt((i + 0.5) / n)
        r = math.sqrt(1 - z * z)
        a = i * 2.399963
        out.append((r * math.cos(a), r * math.sin(a), z))
    return out


def rownolegle(f, ile):
    """Tablica f(0..ile-1) policzona w kilku procesach naraz; f(i) to funkcja numeru wiersza."""
    k = os.cpu_count() if hasattr(os, 'fork') else 1
    if k < 2 or ile < 500:
        return np.array([f(i) for i in range(ile)], np.float32)
    rury = []
    for w in range(k):
        r, z = os.pipe()
        if os.fork() == 0:
            with os.fdopen(z, 'wb') as g:
                g.write(np.array([f(i) for i in range(w, ile, k)], np.float32).tobytes())
            os._exit(0)
        os.close(z)
        rury.append(os.fdopen(r, 'rb'))
    wyn = np.empty(ile, np.float32)
    for w, r in enumerate(rury):
        wyn[w::k] = np.frombuffer(r.read(), np.float32)    # inna długość znaczy, że proces padł: numpy to zgłosi
        r.close()
        os.wait()
    return wyn


def occlusion(objs, bvh, rays=40, dist=0.9, floor=0.18):
    """Zapisuje zacienienie zakamarków w kolorach wierzchołków."""
    H = [Vector(h) for h in hemisphere(rays)]
    siatki, punkty = [], []
    for o in objs:
        me = o.data
        if 'Color' in me.color_attributes or me in (s[0] for s in siatki):       # cztery koła mają wspólną siatkę
            continue
        n = len(me.loops)
        vi, nor, co = np.empty(n, np.int32), np.empty(n * 3, np.float32), np.empty(len(me.vertices) * 3, np.float32)
        me.loops.foreach_get('vertex_index', vi)
        me.corner_normals.foreach_get('vector', nor)
        me.vertices.foreach_get('co', co)
        nor, co = nor.reshape(-1, 3), co.reshape(-1, 3)
        mat, ile = np.empty(len(me.polygons), np.int32), np.empty(len(me.polygons), np.int32)
        me.polygons.foreach_get('material_index', mat)
        me.polygons.foreach_get('loop_total', ile)
        szklo = [i for i, m in enumerate(me.materials) if m and m.name in GLASS]
        zwykle = np.flatnonzero(~np.isin(np.repeat(mat, ile), szklo))
        _, pierwszy, ktory = np.unique(np.column_stack([vi, np.round(nor * 10)])[zwykle], axis=0, return_index=True, return_inverse=True)
        p = zwykle[pierwszy]
        mw = np.array(o.matrix_world)
        w = nor[p] @ np.linalg.inv(mw[:3, :3])
        w /= np.linalg.norm(w, axis=1)[:, None]
        siatki.append((me, n, zwykle, ktory.ravel(), sum(len(q) for q in punkty)))
        punkty.append(np.hstack([co[vi[p]] @ mw[:3, :3].T + mw[:3, 3] + w * 0.004, w]))
    punkty = np.vstack(punkty)
    gora = Vector((0, 0, 1))

    def jasnosc(i):
        c, q = Vector(punkty[i, :3]), gora.rotation_difference(Vector(punkty[i, 3:]))
        s = 0.0
        for h in H:
            hit = bvh.ray_cast(c, q @ h, dist)
            s += 1.0 if hit[0] is None else min(1.0, (hit[3] / dist) ** 0.8)
        return floor + (1 - floor) * s / rays

    a = rownolegle(jasnosc, len(punkty))
    for me, n, zwykle, ktory, od in siatki:
        val = np.ones((n, 4), np.float32)
        val[zwykle, :3] = a[od + ktory][:, None]
        ca = me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER')
        ca.data.foreach_set('color', val.ravel())
        me.color_attributes.active_color = ca


def ground_shadow(objs, path, w=128, h=216, rays=48):
    """Cień auta na ziemi jako mała mapa szarości (biel = pełny cień)."""
    bvh = tree(objs)
    H = [Vector(r) for r in hemisphere(rays)]

    def cien(k):
        c = Vector((-1.6 + 3.2 * (k % w + 0.5) / w, -1.3 + 5.4 * (k // w + 0.5) / h, 0.004))
        return sum(1 for r in H if bvh.ray_cast(c, r, 1.7)[0] is not None) / rays

    a = rownolegle(cien, w * h).reshape(h, w).astype(float)
    for _ in range(2):                                     # wygładzenie szumu próbek
        p = np.pad(a, 1, mode='edge')
        a = (p[1:-1, 1:-1] * 4 + p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 8
    y, x = np.mgrid[0:h, 0:w]                              # łagodne zejście do zera na brzegach
    edge = np.minimum.reduce([x, w - 1 - x, y, h - 1 - y]) / 14.0
    img = (np.clip(a, 0, 1) * np.clip(edge, 0, 1) * 255).astype(np.uint8)
    chunk = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    raw = b''.join(b'\0' + row.tobytes() for row in img)
    with open(path, 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 0, 0, 0, 0))
                + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))


def dla_strony(glb, katalog, trojkaty):
    """Strona w Claude nie podaje plików .glb ani .bin (błąd 415), więc dostaje ten sam model spakowany i jako tekst.

    Rozpakowuje go app/js/rozpakuj.js, który liczy na nagłówek gzip bez dodatkowych pól.
    """
    cel = os.path.join(katalog, 'xj.json')
    with open(glb, 'rb') as f, open(cel, 'w') as g:
        json.dump({'format': 'glb, gzip, base64', 'glb': base64.b64encode(gzip.compress(f.read(), 9, mtime=0)).decode()}, g)
        g.write('\n')
    with open(os.path.join(katalog, 'info.json'), 'w') as f:  # rozmiar dla paska postępu
        json.dump({'bajty': os.path.getsize(cel), 'trojkaty': trojkaty}, f)
        f.write('\n')


def main(path, strona, ao=True):
    t0 = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.unit_settings.system = 'METRIC'
    body = nadwozie.build()
    bay = komora.build(nadwozie)
    podwozie.build(nadwozie)
    objs = [o for o in sc.objects if o.type == 'MESH']
    bake(objs)
    bpy.context.view_layer.update()
    print(f'budowa {time.time() - t0:.1f} s, obiektów {len(objs)}, w komorze {len(bay)}')
    print('wystaje przez maskę / przód (mm):', sprawdz.check(objs, bay, nadwozie))
    if ao:
        hood = [o for o in objs if o.name.startswith('maska')]
        inbay = [o for o in objs if o.name in bay]
        spod = [o for o in objs if o.name in podwozie.OBJ and o.name != 'tlo']
        rest = [o for o in objs if o not in inbay and o not in spod]
        occlusion(rest, tree(objs))
        ham = [o for o in spod if o.name.startswith(('hamulec_', 'zwrotnica_'))]     # oglądane przez przezroczyste koło
        bez_kol = [o for o in objs if o.name != 'zaslona' and not o.name.startswith('kolo_')]
        occlusion(ham, tree(bez_kol, ziemia=False), dist=0.3, floor=0.35)
        occlusion([o for o in spod if o not in ham], tree(bez_kol, ziemia=False), dist=0.4, floor=0.25)              # na podnośniku
        if inbay:
            occlusion(inbay, tree([o for o in objs if o not in hood]), dist=0.45, floor=0.22)
        print(f'cienie {time.time() - t0:.1f} s')
    tri = {}
    for o in objs:
        o.data.calc_loop_triangles()
        tri[o.name] = len(o.data.loop_triangles)
    print('trójkąty', sum(tri.values()), sorted(tri.items(), key=lambda k: -k[1])[:60])
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_apply=False, export_yup=True,
                              export_animations=False, export_texcoords=False, export_normals=True,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False,
                              export_active_vertex_color_when_no_material=True, export_extras=False,
                              export_cameras=False, export_lights=False)
    zmniejsz.shrink(path, path)
    os.makedirs(strona, exist_ok=True)
    if ao:
        ground_shadow(objs, os.path.join(strona, 'cien.png'))
    dla_strony(path, strona, sum(tri.values()))
    print(f'załamane o ponad 18°: {sprawdz.kanty(path):.1f}% długości gładkich krawędzi (cel: do 8%)')
    print(f'{path}: {os.path.getsize(path) / 1e6:.2f} MB, na stronie {os.path.getsize(os.path.join(strona, "xj.json")) / 1e6:.2f} MB, {time.time() - t0:.1f} s')


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    repo = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    main(args[0] if args else os.path.join(repo, 'model/xj.glb'), args[1] if len(args) > 1 else os.path.join(repo, 'app/model'),
         ao='--bez-cieni' not in sys.argv)
