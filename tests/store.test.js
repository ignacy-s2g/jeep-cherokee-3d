// Zapis danych: kiedy strona mówi, że baza milczy, i co się dzieje przy błędach.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {czytajKopie, dzisiaj, kopia, opisBledu, ostatniPrzebieg, stworzMagazyn} from '../app/js/store.js';

const czekaj = ms => new Promise(ok => setTimeout(ok, ms));
function baza({dokumenty = {}, zPamieci = false, blad = null, zapis = async () => {}} = {}) {
  const sluchacze = [], zapisy = [];
  const wycinek = s => ({id: s.split('/').at(-1), exists: s in dokumenty, data: () => dokumenty[s], metadata: {fromCache: zPamieci}});
  const ref = (daj, sciezka) => ({
    id: sciezka.split('/').at(-1),
    onSnapshot(dalej, zle) { sluchacze.push(() => dalej(daj())); blad ? zle(blad) : dalej(daj()); },
    ...Object.fromEntries(['set', 'update', 'delete'].map(co => [co, async d => { zapisy.push([co, sciezka, d]); await zapis(zapisy.length); if (co !== 'delete') dokumenty[sciezka] = {...(co === 'update' ? dokumenty[sciezka] : {}), ...d}; else delete dokumenty[sciezka]; sluchacze.forEach(f => f()); }])),
  });
  let n = 0;
  const db = {
    doc: s => ref(() => wycinek(s), s),
    collection: z => ({
      doc: id => ref(() => wycinek(`${z}/${id}`), `${z}/${id ?? `nowy${++n}`}`),
      onSnapshot: ref(() => ({docs: Object.keys(dokumenty).filter(k => k.startsWith(`${z}/`)).map(wycinek), metadata: {fromCache: zPamieci}}), z).onSnapshot,
    }),
  };
  return {claude: {use: async () => db}, zapisy, dokumenty, potwierdz() { zPamieci = false; sluchacze.forEach(f => f()); }};
}

test('bez Claude i bez zalogowania zapisu nie ma', async () => {
  for (const claude of [undefined, {}, {use: async () => null}, {use: async () => { throw new Error('nie'); }}]) {
    const m = stworzMagazyn({claude, limit: 30});
    await m.start();
    assert.equal(m.stan.status, 'brak');
    await czekaj(50);
    assert.equal(m.stan.status, 'brak', 'zegar nie zmienia tego później');
  }
});

test('dane z pamięci widać od razu, ale zapis jest gotowy dopiero po odpowiedzi bazy', async () => {
  const b = baza({dokumenty: {'odometer/a': {km: 187400, dzien: '2026-12-27'}}, zPamieci: true}), m = stworzMagazyn({claude: b.claude, limit: 30});
  await m.start();
  assert.equal(m.stan.status, 'laczenie');
  assert.equal(ostatniPrzebieg(m.stan).km, 187400);
  await czekaj(50);
  assert.equal(m.stan.status, 'milczy');
  b.potwierdz();
  assert.equal(m.stan.status, 'gotowe', 'spóźniona odpowiedź też się liczy');
});

test('gdy Claude nie odpowiada wcale, strona mówi, że zapis milczy', async () => {
  const m = stworzMagazyn({claude: {use: () => new Promise(() => {})}, limit: 20});
  m.start();
  await czekaj(40);
  assert.equal(m.stan.status, 'milczy');
});

test('utrata połączenia', async () => {
  const m = stworzMagazyn({claude: baza({blad: {code: 'revoked'}}).claude, limit: 30});
  await m.start();
  assert.equal(m.stan.status, 'utracone');
});

test('ostatni przebieg to najnowszy dzień, a tego samego dnia późniejszy wpis; zepsute dokumenty nie przeszkadzają', async () => {
  const b = baza({dokumenty: {
    'odometer/a': {km: 187900, dzien: '2027-01-10', zapisano: '2027-01-10T08:00:00Z'},
    'odometer/b': {km: 187400, dzien: '2026-12-27', zapisano: '2027-02-01T08:00:00Z'},
    'odometer/c': {km: 187950, dzien: '2027-01-10', zapisano: '2027-01-10T18:00:00Z'},
    'odometer/d': {km: 'dużo', dzien: '2027-03-01'}, 'odometer/e': {km: 5}, 'services/x': {dzien: '2027-01-01'},
  }});
  const m = stworzMagazyn({claude: b.claude});
  await m.start();
  assert.equal(ostatniPrzebieg(m.stan).km, 187950);
  assert.equal(m.stan.przebiegi.length, 3);
  assert.equal(m.stan.wpisy.length, 0);
});

test('chwilowy błąd: jedna powtórka w tym samym dokumencie; trwały błąd wraca do strony', async () => {
  const b = baza({zapis: async n => { if (n === 1) throw {code: 'unavailable'}; }}), m = stworzMagazyn({claude: b.claude});
  await m.start();
  const numer = m.nowyNumer('przebiegi');
  await m.zapisz('przebiegi', numer, {km: 5, dzien: '2027-01-01'});
  assert.deepEqual(b.zapisy.map(z => z[1]), [`odometer/${numer}`, `odometer/${numer}`]);
  assert.equal(m.stan.przebiegi.length, 1);

  const c = baza({zapis: async () => { throw {code: 'quota_exceeded'}; }}), n = stworzMagazyn({claude: c.claude});
  await n.start();
  await assert.rejects(n.zapisz('przebiegi', 'x', {}), {code: 'quota_exceeded'});
  assert.equal(c.zapisy.length, 1);
});

test('zapis bez odpowiedzi oddaje głos stronie po limicie', async () => {
  const m = stworzMagazyn({claude: baza({zapis: () => new Promise(() => {})}).claude, limit: 20});
  await m.start();
  await assert.rejects(m.zapisz('przebiegi', 'x', {km: 5, dzien: '2027-01-01'}), {code: 'cisza'});
});

test('profil: pierwszy zapis tworzy, następne dopisują, jeden naraz', async () => {
  let naraz = 0, najwiecej = 0;
  const b = baza({zapis: async () => { najwiecej = Math.max(najwiecej, ++naraz); await czekaj(5); naraz--; }}), m = stworzMagazyn({claude: b.claude});
  await m.start();
  await Promise.all([m.zapiszProfil({jazda: 'A'}), m.zapiszProfil({klima: true})]);
  assert.deepEqual(b.zapisy.map(z => z[0]), ['set', 'update']);
  assert.equal(najwiecej, 1);
  assert.deepEqual(m.stan.profil, {jazda: 'A', klima: true});
});

test('dzień według zegara urządzenia i opis każdego błędu', () => {
  assert.equal(dzisiaj(new Date(2027, 0, 5, 23, 59)), '2027-01-05');
  for (const code of ['cisza', 'quota_exceeded', 'invalid_argument', 'cokolwiek', undefined]) assert.ok(opisBledu({code}).length > 20);
});

test('ostatni przebieg może pochodzić z wpisu o serwisie, ale nie z liczby wpisanej mniej więcej', () => {
  const przebiegi = [{km: 187000, dzien: '2026-12-01'}];
  assert.equal(ostatniPrzebieg({przebiegi, wpisy: [{zadanie: 'olej', dzien: '2026-12-20', km: 187600}]}).km, 187600);
  assert.equal(ostatniPrzebieg({przebiegi, wpisy: [{zadanie: 'olej', dzien: '2026-12-20', km: 190000, okolo: true}]}).km, 187000);
  assert.equal(ostatniPrzebieg({przebiegi, wpisy: [{zadanie: 'olej', dzien: '2026-12-20', km: 187000, kmOkolo: true}]}).dzien, '2026-12-01');
  assert.equal(ostatniPrzebieg({przebiegi: [], wpisy: []}), null);
});

test('kopia historii wraca bez zmian, a obcy lub zepsuty plik dostaje zrozumiałą odpowiedź', () => {
  const stan = {status: 'gotowe', profil: {jazda: 'B'}, przebiegi: [{id: 'a1', km: 187000, dzien: '2026-12-01', zapisano: '2026-12-01T10:00:00.000Z'}],
    wpisy: [{id: 'b-2', zadanie: 'olej', dzien: '2026-12-20', km: 187600, notatka: 'Zażółć „gęślą” jaźń'}]};
  const {status, ...tresc} = stan;
  assert.deepEqual(czytajKopie(kopia(stan)), tresc);
  assert.match(czytajKopie('nie json').blad, /nie da się odczytać/);
  assert.match(czytajKopie('[1,2]').blad, /nie jest kopia/);
  assert.match(czytajKopie('null').blad, /nie jest kopia/);
  assert.match(czytajKopie(JSON.stringify({plik: 'moj-jeep', wersja: 2})).blad, /nowszej wersji/);
  assert.match(czytajKopie(JSON.stringify({plik: 'moj-jeep', wersja: 1, wpisy: 'x'})).blad, /pusta/);
  const zle = {plik: 'moj-jeep', wersja: 1, przebiegi: [{id: '../car', km: 5, dzien: '2026-12-01'}, {id: 'ok', km: 5, dzien: '2026-12-01'}, {id: 'c', km: 'x', dzien: '2026-12-01'}, null]};
  assert.deepEqual(czytajKopie(JSON.stringify(zle)).przebiegi.map(p => p.id), ['ok']);
});
