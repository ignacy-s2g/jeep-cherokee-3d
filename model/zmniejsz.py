"""Zmniejsza plik GLB bez dekoderów po stronie przeglądarki.

Położenia i normalne lakieru 16 bitów, pozostałe normalne i zacienienie 8 bitów
(rozszerzenie KHR_mesh_quantization, które three.js czyta wprost).
"""
import json
import struct

import numpy as np

TYPES = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
WIDTH = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
SMOOTH = {'lakier', 'grill', 'szklo', 'klosz', 'chrom'}


def read(path):
    raw = open(path, 'rb').read()
    n = struct.unpack('<I', raw[12:16])[0]
    return json.loads(raw[20:20 + n]), raw[28 + n:]


def quat(q, v):
    x, y, z, w = q
    u = np.array([x, y, z])
    return v + 2 * np.cross(u, np.cross(u, v) + w * v)


def elementy(j, blob, i):
    """Tablica z akcesora i: wiersz na każdy element."""
    a = j['accessors'][i]
    bv = j['bufferViews'][a['bufferView']]
    t, w = np.dtype(TYPES[a['componentType']]), WIDTH[a['type']]
    krok = bv.get('byteStride', t.itemsize * w) // t.itemsize
    at = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    return np.frombuffer(blob, t, a['count'] * krok, at).reshape(-1, krok)[:, :w]


def shrink(src, dst):
    j, blob = read(src)
    get = lambda i: elementy(j, blob, i)
    out, views, accs = bytearray(), [], []

    def put(arr, target, ctype, kind, norm=False, bounds=None):
        while len(out) % 4:
            out.append(0)
        raw = arr
        if target == 34962:                                # każdy element zajmuje wielokrotność 4 bajtów
            size = arr.dtype.itemsize * arr.shape[1]
            pad = (-size) % 4 // arr.dtype.itemsize
            if pad:
                raw = np.hstack([arr, np.zeros((len(arr), pad), arr.dtype)])
        v = {'buffer': 0, 'byteOffset': len(out), 'byteLength': raw.nbytes, 'target': target}
        if target == 34962:
            v['byteStride'] = raw.dtype.itemsize * raw.shape[1]
        out.extend(raw.tobytes())
        views.append(v)
        a = {'bufferView': len(views) - 1, 'componentType': ctype, 'count': len(arr), 'type': kind}
        if norm:
            a['normalized'] = True
        if bounds:
            a['min'], a['max'] = bounds
        accs.append(a)
        return len(accs) - 1

    boxes = []
    for m in j['meshes']:
        ps = [get(p['attributes']['POSITION']) for p in m['primitives']]
        lo, hi = np.min([p.min(0) for p in ps], 0), np.max([p.max(0) for p in ps], 0)
        c, h = (lo + hi) / 2, float((hi - lo).max() / 2)
        boxes.append((c, h))
        for p, pos in zip(m['primitives'], ps):
            q = np.clip(np.round((pos - c) / h * 32767), -32767, 32767).astype(np.int16)
            nor = get(p['attributes']['NORMAL'])
            fine = j['materials'][p['material']]['name'] in SMOOTH
            new = {'POSITION': put(q, 34962, 5122, 'VEC3', True, (q.min(0).tolist(), q.max(0).tolist()))}
            if fine:
                new['NORMAL'] = put(np.round(nor * 32767).astype(np.int16), 34962, 5122, 'VEC3', True)
            else:
                new['NORMAL'] = put(np.round(nor * 127).astype(np.int8), 34962, 5120, 'VEC3', True)
            if 'COLOR_0' in p['attributes']:
                col = get(p['attributes']['COLOR_0'])[:, :3].astype(float)
                col = col / (65535 if col.max() > 255 else 255)
                new['COLOR_0'] = put(np.round(col * 255).astype(np.uint8), 34962, 5121, 'VEC3', True)
            ix = get(p['indices'])
            big = ix.max() > 65534
            p['indices'] = put(ix.astype(np.uint32 if big else np.uint16), 34963, 5125 if big else 5123, 'SCALAR')
            p['attributes'] = new
    for n in j['nodes']:
        if 'mesh' not in n:
            continue
        c, h = boxes[n['mesh']]
        t = np.array(n.get('translation', [0, 0, 0]), float)
        n['translation'] = (t + quat(n.get('rotation', [0, 0, 0, 1]), c)).round(6).tolist()
        n['scale'] = [h] * 3
    j['accessors'], j['bufferViews'], j['buffers'] = accs, views, [{'byteLength': len(out)}]
    for k in ('extensionsUsed', 'extensionsRequired'):
        j[k] = sorted(set(j.get(k, [])) | {'KHR_mesh_quantization'})
    js = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode()
    js += b' ' * (-len(js) % 4)
    out.extend(b'\0' * (-len(out) % 4))
    with open(dst, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(out)))
        f.write(struct.pack('<II', len(js), 0x4E4F534A) + js)
        f.write(struct.pack('<II', len(out), 0x004E4942) + bytes(out))
