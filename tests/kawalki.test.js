import test from 'node:test';
import assert from 'node:assert/strict';
import {Mesh, MeshBasicMaterial, Raycaster, SphereGeometry, Vector3} from '../app/vendor/three.js';
import {podziel} from '../app/js/kawalki.js';

test('szukanie po kawałkach trafia w te same ściany co pełne', () => {
  const zwykla = new Mesh(new SphereGeometry(1, 61, 43), new MeshBasicMaterial());
  zwykla.position.set(.3, -.2, .1);
  zwykla.scale.setScalar(1.4);
  zwykla.updateMatrixWorld();
  const podzielona = zwykla.clone();
  podzielona.geometry = zwykla.geometry.clone();
  podziel(podzielona);
  const promien = new Raycaster(), opis = m => promien.intersectObject(m, false).map(t => [t.faceIndex, t.distance]).sort((a, b) => a[0] - b[0]);
  let trafione = 0;
  for (let i = 0; i < 400; i++) {
    const los = () => Math.sin(i * 12.9898 + los.n++ * 78.233) * 2;
    los.n = 0;
    const skad = new Vector3(los(), los(), 4), dokad = new Vector3(los(), los(), 0);
    promien.set(skad, dokad.sub(skad).normalize());
    const wynik = opis(podzielona);
    assert.deepEqual(wynik, opis(zwykla));
    trafione += !!wynik.length;
  }
  assert.ok(trafione > 100 && trafione < 400, `trafionych ${trafione}`);
  assert.deepEqual(podzielona.geometry.drawRange, {start: 0, count: Infinity});
});
