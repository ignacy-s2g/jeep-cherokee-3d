import test from 'node:test';
import assert from 'node:assert/strict';
import {czytajVin, NASZE} from '../app/js/vin.js';

// Numery są wymyślone. Cyfrę kontrolną dobiera ta funkcja, liczona inną drogą niż w kodzie strony.
const TABELA = Object.fromEntries([...'0123456789'].map(c => [c, +c]).concat(
  'A1 B2 C3 D4 E5 F6 G7 H8 J1 K2 L3 M4 N5 P7 R9 S2 T3 U4 V5 W6 X7 Y8 Z9'.split(' ').map(p => [p[0], +p[1]])));
function zCyfra(vin) {
  const wagi = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];
  let suma = 0;
  for (let i = 0; i < 17; i++) if (i !== 8) suma += TABELA[vin[i]] * wagi[i];
  return vin.slice(0, 8) + (suma % 11 === 10 ? 'X' : suma % 11) + vin.slice(9);
}

test('znany przykład z przepisów: 1M8GDM9AXKP042788 ma cyfrę X', () => {
  assert.equal(zCyfra('1M8GDM9A0KP042788'), '1M8GDM9AXKP042788');
});

test('VIN takiego auta jak nasze', () => {
  const w = czytajVin(zCyfra('1J4FJB8S0XL000001').toLowerCase().replace(/(.{4})/g, '$1 '));
  assert.deepEqual(w, {dane: NASZE, inne: [], literowka: false});
});

test('VIN innej wersji mówi, co się różni', () => {
  const w = czytajVin(zCyfra('1J4FTN7P0WL000001'));
  assert.deepEqual(w.inne, ['napęd: 4x2', 'skrzynia: ręczna, 5 biegów', 'drzwi boczne: 2', 'silnik: 2.5L benzyna', 'rocznik: 1998']);
  assert.equal(czytajVin(zCyfra('1J4FZB8S0XL000001')).inne[0], 'napęd: nieznany kod');
});

test('literówka: cyfra kontrolna się nie zgadza', () => {
  const dobry = zCyfra('1J4FJB8S0XL123456');
  assert.equal(czytajVin(dobry).literowka, false);
  assert.equal(czytajVin(dobry.slice(0, 16) + '7').literowka, true);
});

test('cyfra kontrolna zgadza się z drugim sposobem liczenia dla wszystkich znaków', () => {
  const znaki = Object.keys(TABELA), widziane = new Set();
  let los = 7;
  for (let i = 0; i < 600; i++) {
    const reszta = Array.from({length: 14}, () => znaki[(los = los * 48271 % 2147483647) % znaki.length]).join('');
    const vin = zCyfra('1J4' + reszta);
    widziane.add(vin[8]);
    assert.equal(czytajVin(vin).literowka, false, vin);
  }
  assert.equal(widziane.size, 11);                             // cyfry 0–9 i X
});

test('zły numer dostaje jasny powód', () => {
  assert.match(czytajVin('1J4FJB8S').blad, /17 znaków, a tu jest 8/);
  assert.match(czytajVin('1J4FJB8S0XLO00001').blad, /nie ma liter I, O ani Q/);
  assert.match(czytajVin('1J4FJB8S0XL0000!1').blad, /same litery i cyfry/);
  assert.match(czytajVin('WVWZZZ1JZXW000001').blad, /od 1J4/);
  assert.match(czytajVin('').blad, /jest 0/);
});
