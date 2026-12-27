// Szybkie szukanie ściany pod palcem. Model powstaje rzędami, więc kolejne ILE trójkątów mieści się w małym pudełku.
// Promień sprawdza trójkąty tylko w pudełkach, przez które przechodzi.

import {Box3, Mesh, Vector3} from '../vendor/three.js';

const ILE = 64;

export function podziel(siatka) {
  const g = siatka.geometry, {position} = g.attributes, {array} = g.index, punkt = new Vector3();
  g.userData.kawalki ??= Array.from({length: Math.ceil(array.length / ILE / 3)}, (_, i) => {
    const od = i * ILE * 3, pudlo = new Box3();
    for (const w of array.subarray(od, od + ILE * 3)) pudlo.expandByPoint(punkt.fromBufferAttribute(position, w));
    return {od, pudlo};
  });
  siatka.raycast = raycast;
}

function raycast(promien, trafienia) {
  const g = this.geometry, lokalny = promien.ray.clone().applyMatrix4(this.matrixWorld.clone().invert());
  for (const {od, pudlo} of g.userData.kawalki) {
    if (!lokalny.intersectsBox(pudlo)) continue;
    g.setDrawRange(od, ILE * 3);
    Mesh.prototype.raycast.call(this, promien, trafienia);
  }
  g.setDrawRange(0, Infinity);
}
