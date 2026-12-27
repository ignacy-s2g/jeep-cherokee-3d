// Spójność danych: zadania, miejsca, wartości i części muszą do siebie pasować. Liczby z PDF sprawdza tools/verify_specs.py.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const czytaj = p => JSON.parse(readFileSync(new URL(`../app/${p}`, import.meta.url)));
const {czesci, miejsca, nazwy} = czytaj('data/parts.json'), {zadania, nawyki, kto} = czytaj('data/tasks.json'), dane = czytaj('data/specs.json');
const wgId = new Map([...czesci, ...miejsca].map(c => [c.id, c]));
const niepuste = x => typeof x === 'string' ? x.trim() : x?.t?.trim();

test('identyfikatory się nie powtarzają', () => {
  for (const lista of [[...czesci, ...miejsca], zadania, ...zadania.map(z => z.punkty ?? [])]) {
    const id = lista.map(x => x.id);
    assert.deepEqual(id, [...new Set(id)]);
  }
});

test('zadania wskazują istniejące części, wartości i osoby', () => {
  for (const z of zadania) {
    assert.ok(z.kto in kto, z.id);
    assert.ok([0, 1, 2, 3].includes(z.waga), z.id);
    for (const c of [...z.czesci, ...(z.punkty ?? []).map(p => p.czesc), ...(z.przyOkazji ?? []).map(p => p.czesc)]) assert.ok(wgId.has(c), `${z.id}: ${c}`);
    for (const k of z.dane ?? []) assert.ok(k in dane, `${z.id}: ${k}`);
  }
  for (const n of nawyki) assert.ok(wgId.has(n.czesc) && n.strony.length);
});

test('każde zadanie ma termin albo powód, że go nie ma', () => {
  for (const z of zadania) assert.equal([z.odstep, z.raz, z.zdarzenie].filter(Boolean).length, 1, z.id);
});

test('zadanie ma opis i coś do zrobienia, a zadanie dla warsztatu ma gotowe zdanie', () => {
  for (const z of zadania) {
    assert.ok(niepuste(z.co), z.id);
    assert.ok(z.punkty || z.kroki || z.krokiZCzesci || z.powiedz, z.id);
    if (z.kto === 'warsztat') assert.ok(z.powiedz, z.id);
    if (z.zdarzenie) assert.ok(z.pytanie, z.id);
  }
});

test('każdy punkt przewodnika mówi, co zrobić i skąd to wiadomo', () => {
  for (const z of zadania) for (const p of z.punkty ?? []) {
    const c = wgId.get(p.czesc);
    const kroki = p.kroki ?? c.kroki;
    assert.ok(kroki?.length && kroki.every(niepuste), `${z.id}.${p.id}`);
    assert.ok((p.strony ?? c.strony)?.length, `${z.id}.${p.id}`);
  }
});

test('kontrola miesięczna ma osiem punktów, a olej jest ostatni, bo wymaga rozgrzanego silnika', () => {
  const {punkty} = zadania.find(z => z.id === 'kontrola');
  assert.equal(punkty.length, 8);
  assert.equal(punkty.at(-1).id, 'olej');
});

test('każda karta ma źródło: strony instrukcji albo opis, skąd to wiadomo', () => {
  for (const c of czesci) assert.equal(Boolean(c.strony?.length) + Boolean(c.zrodlo?.trim()), 1, c.id);
});

test('miejsca bez karty leżą na nazwanych obiektach modelu', () => {
  for (const m of miejsca) {
    assert.ok(m.obiekty.every(o => o in nazwy), m.id);
    assert.equal(m.kamera.length, 3);
    if (m.bezObrysu) assert.equal(m.punkt?.length, 3, `${m.id}: bez obrysu potrzebny jest punkt`);
  }
});
