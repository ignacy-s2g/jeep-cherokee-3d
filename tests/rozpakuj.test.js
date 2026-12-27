import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {constants, gzipSync} from 'node:zlib';
import {rozpakuj} from '../app/js/rozpakuj.js';

const plik = nazwa => readFileSync(new URL(nazwa, import.meta.url));
const model = plik('../model/xj.glb');

test('model na stronie po rozpakowaniu jest identyczny z model/xj.glb', () => {
  const paczka = Buffer.from(JSON.parse(plik('../app/model/xj.json')).glb, 'base64');
  assert.ok(Buffer.from(rozpakuj(paczka)).equals(model));
});

test('każdy rodzaj bloku i nietypowe dane', () => {
  const tekst = plik('../app/js/main.js');
  const dane = {pusty: Buffer.alloc(0), 'jeden bajt': Buffer.from([7]), zera: Buffer.alloc(3e5), losowe: randomBytes(2e5), tekst, 'kawałek modelu': model.subarray(0, 4e5)};
  const opcje = [{level: 0}, {level: 1}, {level: 9}, {strategy: constants.Z_FIXED}, {strategy: constants.Z_HUFFMAN_ONLY}, {strategy: constants.Z_RLE}];
  for (const [nazwa, bajty] of Object.entries(dane)) {
    for (const o of opcje) assert.ok(Buffer.from(rozpakuj(gzipSync(bajty, o))).equals(bajty), `${nazwa} ${JSON.stringify(o)}`);
  }
});
