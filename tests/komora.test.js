// Komora silnika: każdy punkt zmierzony na zdjęciach (tools/pomiary_komory.json) leży w modelu najwyżej 4 cm od swojej części.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const plik = p => readFileSync(new URL(p, import.meta.url));
const {punkty, zdjecia} = JSON.parse(plik('../tools/pomiary_komory.json'));

/** Trójkąty każdego obiektu modelu, w milimetrach i w układzie auta: x do tyłu, y w stronę kierowcy, z w górę. */
function wczytaj(glb) {
  const ile = glb.readUInt32LE(12), g = JSON.parse(glb.subarray(20, 20 + ile)), bin = glb.subarray(28 + ile);
  const TYP = {5122: [Int16Array, 32767], 5123: [Uint16Array], 5125: [Uint32Array], 5126: [Float32Array]};
  const dane = i => {
    const a = g.accessors[i], w = g.bufferViews[a.bufferView], n = {SCALAR: 1, VEC3: 3}[a.type], [T, dziel] = TYP[a.componentType];
    const b = T.BYTES_PER_ELEMENT, krok = (w.byteStride ?? n * b) / b, wynik = new Float64Array(a.count * n);
    const od = (w.byteOffset ?? 0) + (a.byteOffset ?? 0), t = new T(bin.buffer.slice(bin.byteOffset + od, bin.byteOffset + od + ((a.count - 1) * krok + n) * b));
    for (let k = 0; k < a.count; k++) for (let j = 0; j < n; j++) wynik[k * n + j] = t[k * krok + j] / (a.normalized ? dziel : 1);
    return wynik;
  };
  const obroc = ([x, y, z, w], [a, b, c]) => {
    const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a);
    return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx];
  };
  const rodzic = new Map(g.nodes.flatMap((n, i) => (n.children ?? []).map(d => [d, i])));
  const obiekty = new Map();
  g.nodes.forEach((n, i) => {
    if (n.mesh === undefined) return;
    const naAuto = p => {
      for (let k = i; k !== undefined; k = rodzic.get(k)) {
        const {translation: t = [0, 0, 0], rotation: q = [0, 0, 0, 1], scale: s = [1, 1, 1]} = g.nodes[k];
        p = obroc(q, p.map((v, j) => v * s[j])).map((v, j) => v + t[j]);
      }
      return [-p[2] * 1000, p[0] * 1000, p[1] * 1000];
    };
    const trojkaty = g.meshes[n.mesh].primitives.flatMap(p => {
      const v = dane(p.attributes.POSITION), w = Array.from({length: v.length / 3}, (_, k) => naAuto([v[3 * k], v[3 * k + 1], v[3 * k + 2]]));
      const ix = dane(p.indices);
      return Array.from({length: ix.length / 3}, (_, k) => [w[ix[3 * k]], w[ix[3 * k + 1]], w[ix[3 * k + 2]]]);
    });
    obiekty.set(n.name, [...(obiekty.get(n.name) ?? []), ...trojkaty]);
  });
  return obiekty;
}

const minus = (a, b) => a.map((v, i) => v - b[i]), il = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Odległość punktu od trójkąta (najbliższy punkt: wierzchołek, krawędź albo wnętrze). */
function odleglosc(p, [a, b, c]) {
  const ab = minus(b, a), ac = minus(c, a), n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]], nn = il(n, n);
  const ap = minus(p, a);
  if (nn > 1e-9) {
    const krzyz = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const s = il(krzyz(ap, ac), n) / nn, t = il(krzyz(ab, ap), n) / nn;
    if (s >= 0 && t >= 0 && s + t <= 1) return Math.abs(il(ap, n)) / Math.sqrt(nn);
  }
  return Math.min(...[[a, b], [b, c], [c, a]].map(([u, v]) => {
    const d = minus(v, u), w = minus(p, u), t = Math.max(0, Math.min(1, il(w, d) / (il(d, d) || 1)));
    return Math.hypot(...w.map((x, i) => x - d[i] * t));
  }));
}

const model = wczytaj(plik('../model/xj.glb'));

test('części komory stoją tam, gdzie na zdjęciach', () => {
  const daleko = [];
  for (const {nazwa, obiekt, punkt, promien = 0} of punkty) {
    assert.ok(model.has(obiekt), `${nazwa}: w modelu nie ma obiektu ${obiekt}`);
    const mm = Math.round(Math.abs(Math.min(...model.get(obiekt).map(t => odleglosc(punkt, t))) - promien));
    if (process.env.GADAJ) console.log(String(mm).padStart(4), 'mm', nazwa);
    if (mm > 40) daleko.push(`${nazwa}: ${mm} mm`);
  }
  assert.deepEqual(daleko, []);
});

test('każdy pomiar ma źródło', () => {
  for (const p of punkty) assert.ok(p.zdjecia.length && p.zdjecia.every(z => zdjecia[z]), p.nazwa);
});
