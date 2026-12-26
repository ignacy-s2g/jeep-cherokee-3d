"""Buduje app/model/xj.glb.

Uruchomienie (Python 3.13, pip install bpy==5.3.1 numpy):
    python model/build_xj.py app/model/xj.glb
"""
import math
import os
import sys
import time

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


def tree(objs):
    vs, fs = [], []
    for o in objs:
        me = o.data
        skip = {i for i, m in enumerate(me.materials) if m and m.name in GLASS}
        mw = o.matrix_world
        k = len(vs)
        vs += [mw @ v.co for v in me.vertices]
        fs += [tuple(k + i for i in p.vertices) for p in me.polygons if p.material_index not in skip]
    s = 6.0                                                # ziemia też zaciemnia
    k = len(vs)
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


def occlusion(objs, bvh, rays=40, dist=0.9, floor=0.18, gamma=1.0):
    """Zapisuje zacienienie zakamarków w kolorach wierzchołków."""
    H = [Vector(h) for h in hemisphere(rays)]
    for o in objs:
        me = o.data
        if 'Color' in me.color_attributes:
            continue
        mw, nm = o.matrix_world, o.matrix_world.to_3x3().inverted().transposed()
        acc = {}
        val = np.ones(len(me.loops) * 4, dtype=np.float32)
        cn = me.corner_normals
        glass = {i for i, m in enumerate(me.materials) if m and m.name in GLASS}
        for p in me.polygons:
            for li in p.loop_indices:
                if p.material_index in glass:
                    continue
                vi = me.loops[li].vertex_index
                n = cn[li].vector
                key = (vi, round(n.x, 1), round(n.y, 1), round(n.z, 1))
                a = acc.get(key)
                if a is None:
                    w = (nm @ n).normalized()
                    c = mw @ me.vertices[vi].co + w * 0.004
                    q = Vector((0, 0, 1)).rotation_difference(w)
                    s = 0.0
                    for h in H:
                        hit = bvh.ray_cast(c, q @ h, dist)
                        s += 1.0 if hit[0] is None else min(1.0, (hit[3] / dist) ** 0.8)
                    a = floor + (1 - floor) * (s / rays) ** gamma
                    acc[key] = a
                val[li * 4:li * 4 + 3] = a
        ca = me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER')
        ca.data.foreach_set('color', val)
        me.color_attributes.active_color = ca


def main(path, ao=True):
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
        rest = [o for o in objs if o not in inbay]
        occlusion(rest, tree(objs))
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
    print(f'{path}: {os.path.getsize(path) / 1e6:.2f} MB, {time.time() - t0:.1f} s')


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    main(args[0] if args else 'app/model/xj.glb', ao='--bez-cieni' not in sys.argv)
