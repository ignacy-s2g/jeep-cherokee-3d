// node --test tests/*.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {doZrobienia, dniMiedzy, dodajDni, dodajMiesiace, odczyty, odmiana, okres, opisTerminu, otwarteUwagi, skok, sprzecznosc, tempo, termin, terminy, zaczety} from '../app/js/schedule.js';

const OLEJ = {id: 'olej', waga: 2, odstep: {A: {km: 12000, mies: 6}, B: {km: 5000}}};
const HAMULCE = {id: 'hamulce', waga: 1, odstep: {A: {km: 36000, mies: 18}, B: {km: 19000}}};
const MIESIECZNA = {id: 'kontrola', waga: 1, zapas: 7, odstep: {A: {mies: 1}}};
const MOSTY = {id: 'mosty', waga: 3, odstep: {A: {}, B: {km: 19000}}};
const WODA = {id: 'woda', waga: 1, zdarzenie: true};
const wpis = (zadanie, dzien, km, reszta) => ({zadanie, dzien, km, ...reszta});
const stan = (wpisy = [], przebiegi = [], jazda = 'A') => ({wpisy, przebiegi: przebiegi.map(([dzien, km]) => ({dzien, km})), profil: {jazda}});
const co = (z, s, dzis) => { const t = termin(z, s, dzis); return [t.status, t.powod]; };
const pierwszaSobota = (r, m) => { const d = new Date(Date.UTC(r, m, 1)); return dodajDni(d.toISOString().slice(0, 10), (6 - d.getUTCDay() + 7) % 7); };

test('daty: koniec miesiąca, rok przestępny i zmiana czasu', () => {
  assert.equal(dodajMiesiace('2026-08-31', 6), '2027-02-28');
  assert.equal(dodajMiesiace('2027-08-31', 6), '2028-02-29');
  assert.equal(dodajMiesiace('2026-12-15', 1), '2027-01-15');
  assert.equal(dodajMiesiace('2026-01-31', 24), '2028-01-31');
  assert.equal(dniMiedzy('2027-03-27', '2027-03-29'), 2);
  assert.equal(dodajDni('2026-12-31', 1), '2027-01-01');
});

test('kilometry mijają przed czasem', () => {
  const s = stan([wpis('olej', '2026-10-01', 180000)], [['2026-12-01', 192100]]);
  assert.deepEqual(co(OLEJ, s, '2026-12-01'), ['zalegle', 'km']);
  assert.equal(opisTerminu(termin(OLEJ, s, '2026-12-01'), '2026-12-01'), '100\u00a0km po terminie');
});

test('czas mija przed kilometrami', () => {
  const s = stan([wpis('olej', '2026-01-10', 180000)], [['2026-07-11', 182000]]);
  assert.deepEqual(co(OLEJ, s, '2026-07-10'), ['wkrotce', 'czas']);
  assert.equal(opisTerminu(termin(OLEJ, s, '2026-07-10'), '2026-07-10'), 'dziś');
  assert.deepEqual(co(OLEJ, s, '2026-07-11'), ['zalegle', 'czas']);
  assert.equal(opisTerminu(termin(OLEJ, s, '2026-07-11'), '2026-07-11'), '1\u00a0dzień po terminie');
});

test('„Wkrótce” zaczyna się dokładnie 1000 km przed terminem, a przy krótkim odstępie na ostatnich 20%', () => {
  const przy = (z, zostalo, odst) => termin(z, stan([wpis(z.id, '2026-12-01', 180000)], [['2026-12-02', 180000 + odst - zostalo]]), '2026-12-02').status;
  assert.deepEqual([1001, 1000, 1, 0].map(k => przy(OLEJ, k, 12000)), ['ok', 'wkrotce', 'wkrotce', 'zalegle']);
  const krotki = {id: 'k', waga: 1, odstep: {A: {km: 1000}}};
  assert.deepEqual([201, 200, 0].map(k => przy(krotki, k, 1000)), ['ok', 'wkrotce', 'zalegle']);
});

test('nieznana historia to „Do sprawdzenia”, nie zaległość', () => {
  const s = stan([], [['2026-12-01', 187400]]);
  assert.deepEqual(co(HAMULCE, s, '2026-12-27'), ['sprawdz', 'brak wpisu']);
  assert.deepEqual(co(OLEJ, stan(), '2026-12-27'), ['sprawdz', 'brak wpisu']);
});

test('ponad 192 000 km cykl idzie dalej', () => {
  const s = stan([wpis('olej', '2026-12-01', 250000)], [['2026-12-20', 251000]]);
  const t = termin(OLEJ, s, '2026-12-20');
  assert.deepEqual([t.status, t.doKm, t.zostaloKm, t.doDnia], ['ok', 262000, 11000, '2027-06-01']);
});

test('zmiana jazdy z A na B skraca kilometry, miesiące zostają z A', () => {
  const wpisy = [wpis('olej', '2026-11-01', 180000)], przebiegi = [['2026-12-20', 185200]];
  assert.equal(termin(OLEJ, stan(wpisy, przebiegi, 'A'), '2026-12-20').status, 'ok');
  const b = termin(OLEJ, stan(wpisy, przebiegi, 'B'), '2026-12-20');
  assert.deepEqual([b.status, b.powod, b.doDnia, b.odstep.naszeMiesiace], ['zalegle', 'km', '2027-05-01', true]);
});

test('cofnięcie „Zrobione” przywraca poprzedni termin', () => {
  const stary = wpis('olej', '2026-01-10', 180000), przebiegi = [['2026-12-20', 187400]];
  const przed = termin(OLEJ, stan([stary], przebiegi), '2026-12-20');
  assert.equal(przed.status, 'zalegle');
  assert.equal(termin(OLEJ, stan([stary, wpis('olej', '2026-12-20', 187400)], przebiegi), '2026-12-20').status, 'ok');
  assert.deepEqual(termin(OLEJ, stan([stary], przebiegi), '2026-12-20'), przed);
});

test('zadanie po zdarzeniu śpi, budzi się i zasypia po „Zrobione”, także tego samego dnia', () => {
  assert.equal(termin(WODA, stan(), '2026-12-20').spi, true);
  const zdarzenie = wpis('woda', '2026-12-20', 187400, {zdarzenie: true, zapisano: '2026-12-20T10:00:00Z'});
  assert.deepEqual(co(WODA, stan([zdarzenie]), '2026-12-21'), ['sprawdz', 'zdarzenie']);
  assert.equal(termin(WODA, stan([zdarzenie, wpis('woda', '2026-12-20', 187400, {zapisano: '2026-12-20T18:00:00Z'})]), '2026-12-21').spi, true);
});

test('praca jednorazowa znika po zrobieniu', () => {
  const zerowy = {id: 'zerowy', waga: 0, raz: true};
  assert.deepEqual(co(zerowy, stan(), '2026-12-20'), ['sprawdz', 'brak wpisu']);
  assert.equal(termin(zerowy, stan([wpis('zerowy', '2026-12-20')]), '2027-12-20').spi, true);
});

test('jeden odczyt przebiegu nie daje prognozy, dwa odległe o 14 dni dają', () => {
  const wpisy = [wpis('olej', '2026-11-01', 180000, {okolo: true})];
  assert.equal(termin(OLEJ, stan(wpisy, [['2026-12-01', 182000]]), '2026-12-01').prognoza, null);
  assert.equal(termin(OLEJ, stan(wpisy, [['2026-12-01', 182000], ['2026-12-14', 183300]]), '2026-12-14').prognoza, null);
  const t = termin(OLEJ, stan(wpisy, [['2026-12-01', 182000], ['2026-12-21', 184000]]), '2026-12-21');
  assert.equal(t.prognoza, dodajDni('2026-12-21', 80));
  assert.equal(t.status, 'ok');
});

test('prognoza z tempa zapala „Wkrótce” wcześniej niż same kilometry', () => {
  const s = stan([wpis('olej', '2026-11-01', 180000)], [['2026-12-01', 186000]]);           // 200 km dziennie
  assert.deepEqual(co(OLEJ, s, '2026-12-01'), ['wkrotce', 'prognoza']);
  assert.equal(opisTerminu(termin(OLEJ, s, '2026-12-01'), '2026-12-01'), 'za około 30\u00a0dni');
  assert.equal(opisTerminu(termin(OLEJ, s, '2027-01-05'), '2027-01-05'), 'pewnie już teraz, wpisz przebieg');
});

test('wpis bez kilometrów liczy sam czas, a mosty w trudnych warunkach proszą o przebieg', () => {
  const t = termin(OLEJ, stan([wpis('olej', '2026-11-01', null)], [['2026-12-01', 199000]]), '2026-12-01');
  assert.deepEqual([t.status, t.bezKm], ['ok', true]);
  assert.deepEqual(co(MOSTY, stan([wpis('mosty', '2026-11-01', null)], [], 'B'), '2026-12-01'), ['sprawdz', 'brak przebiegu']);
  const a = termin(MOSTY, stan([wpis('mosty', '2020-11-01', 100000)], [['2026-12-01', 187400]]), '2026-12-01');
  assert.equal(opisTerminu(a, '2026-12-01'), 'bez terminu');
});

test('kontrola miesięczna: świeżo zrobiona jest w porządku, a w rytmie pierwszych sobót nigdy nie jest zaległa', () => {
  assert.equal(termin(MIESIECZNA, stan([wpis('kontrola', '2027-01-02')]), '2027-01-02').status, 'ok');
  for (let i = 0; i < 120; i++) {
    const a = pierwszaSobota(2026, i), b = pierwszaSobota(2026, i + 1), s = stan([wpis('kontrola', a)]);
    assert.notEqual(termin(MIESIECZNA, s, b).status, 'zalegle', `${a} → ${b}`);
    assert.equal(termin(MIESIECZNA, s, dodajDni(a, 20)).status, 'ok');
    assert.equal(termin(MIESIECZNA, s, dodajDni(a, 45)).status, 'zalegle');
  }
});

test('zadanie półroczne pokaże się przed terminem przynajmniej przy jednej kontroli w pierwszą sobotę', () => {
  for (let i = 0; i < 800; i++) {
    const dzien = dodajDni('2026-01-01', i), s = stan([wpis('olej', dzien)]), koniec = dodajMiesiace(dzien, 6);
    const soboty = Array.from({length: 9}, (_, k) => pierwszaSobota(+dzien.slice(0, 4), +dzien.slice(5, 7) - 1 + k)).filter(d => d > dzien && d <= koniec);
    assert.ok(soboty.some(d => termin(OLEJ, s, d).status === 'wkrotce'), dzien);
  }
});

test('stan zadania z czasem się tylko pogarsza', () => {
  const kolej = ['ok', 'wkrotce', 'zalegle'], s = stan([wpis('hamulce', '2025-03-31', 170000)], [['2025-06-01', 172000]]);
  let ostatnio = 0;
  for (let i = 0; i < 700; i++) {
    const n = kolej.indexOf(termin(HAMULCE, s, dodajDni('2025-06-01', i)).status);
    assert.ok(n >= ostatnio);
    ostatnio = n;
  }
  assert.equal(ostatnio, 2);
});

test('kolejność: bezpieczeństwo przed olejem, a „Wkrótce” po zaległych', () => {
  const s = stan([wpis('olej', '2025-01-10', 170000), wpis('kontrola', '2026-12-01')], [['2026-12-20', 187400]]);
  assert.deepEqual(doZrobienia(terminy([OLEJ, HAMULCE, MIESIECZNA, WODA], s, '2026-12-28')).map(t => t.zadanie.id), ['hamulce', 'olej', 'kontrola']);
});

test('odczyty łączą pole przebiegu z wpisami, a przybliżone pomijają', () => {
  const s = stan([wpis('olej', '2026-12-10', 187000), wpis('hamulce', '2025-01-01', 170000, {okolo: true})], [['2026-12-01', 186800]]);
  assert.deepEqual(odczyty(s).map(o => o.km), [186800, 187000]);
  assert.equal(tempo([{dzien: '2026-01-01', km: 190000}, {dzien: '2026-03-01', km: 187000}]), null);
});

test('uwagi z przewodnika zostają, dopóki ktoś ich nie zamknie', () => {
  const s = stan([wpis('kontrola', '2026-12-05', null, {uwagi: [{punkt: 'opony', tekst: 'pęknięcie'}, {punkt: 'olej', tekst: 'mało', zamknieta: '2026-12-06'}]})]);
  assert.deepEqual(otwarteUwagi(s).map(u => u.punkt), ['opony']);
});

test('polskie odmiany', () => {
  assert.equal(odmiana(1, 'dzień', 'dni', 'dni'), '1\u00a0dzień');
  assert.deepEqual([2, 5, 12, 22, 25].map(n => odmiana(n, 'miesiąc', 'miesiące', 'miesięcy').slice(-8)), ['miesiące', 'miesięcy', 'miesięcy', 'miesiące', 'miesięcy']);
  assert.equal(okres(61), '2\u00a0miesiące');
  assert.equal(odmiana(12000, 'kilometr', 'kilometry', 'kilometrów'), '12\u00a0000\u00a0kilometrów');
});

test('przegląd przerwany w połowie nie liczy się jako zrobiony, ale wraca na sam początek listy', () => {
  const s = stan([wpis('kontrola', '2026-10-03', null), wpis('kontrola', '2026-12-05', null, {wTrakcie: true, punkty: {opony: 'ok'}})]);
  assert.deepEqual(co(MIESIECZNA, s, '2026-12-06'), ['zalegle', 'czas']);
  assert.equal(zaczety(s, 'kontrola').dzien, '2026-12-05');
  assert.equal(terminy([HAMULCE, WODA, OLEJ, MIESIECZNA], s, '2026-12-06')[0].zadanie.id, 'kontrola');
  const swiezy = stan([wpis('kontrola', '2026-12-05', null), wpis('kontrola', '2026-12-06', null, {wTrakcie: true})]);
  assert.deepEqual(doZrobienia(terminy([MIESIECZNA], swiezy, '2026-12-06')).map(t => t.zadanie.id), ['kontrola']);
});

test('nowa liczba kłóci się z wcześniejszym większym albo późniejszym mniejszym odczytem', () => {
  const s = stan([wpis('olej', '2026-06-01', 182000), wpis('swiece', '2025-01-01', 500000, {okolo: true})], [['2026-01-10', 180000], ['2026-12-01', 187000]]);
  assert.equal(sprzecznosc(s, '2026-12-27', 186999).km, 187000);
  assert.equal(sprzecznosc(s, '2026-12-01', 186999).km, 187000);     // tego samego dnia licznik też nie maleje
  assert.equal(sprzecznosc(s, '2026-03-01', 183000).dzien, '2026-06-01');
  assert.equal(sprzecznosc(s, '2026-03-01', 181000), null);
  assert.equal(sprzecznosc(s, '2025-12-01', 170000), null);
  assert.equal(sprzecznosc(stan(), '2026-12-27', 1), null);
});

test('najnowsze uwagi są pierwsze, a zamknięte znikają', () => {
  const s = stan([
    wpis('kontrola', '2026-11-07', null, {uwagi: [{punkt: 'opony', tekst: 'bąbel'}, {punkt: 'olej', tekst: 'mało', zamknieta: '2026-11-08'}]}),
    wpis('kontrola', '2026-12-05', null, {wTrakcie: true, uwagi: [{punkt: 'swiatla', tekst: 'nie świeci'}]}),
  ]);
  assert.deepEqual(otwarteUwagi(s).map(u => u.punkt), ['swiatla', 'opony']);
});

test('nowa odpowiedź na ten sam punkt zastępuje starą uwagę, a pominięcie jej nie zamyka', () => {
  const stara = wpis('kontrola', '2026-12-05', null, {punkty: {opony: 'uwaga', olej: 'uwaga'}, uwagi: [{punkt: 'opony', tekst: 'bąbel'}, {punkt: 'olej', tekst: 'mało'}]});
  const nowa = (punkty, uwagi = []) => stan([stara, wpis('kontrola', '2027-01-02', null, {wTrakcie: true, punkty, uwagi})]);
  assert.deepEqual(otwarteUwagi(nowa({opony: 'ok', olej: 'pominiete'})).map(u => u.tekst), ['mało']);
  assert.deepEqual(otwarteUwagi(nowa({opony: 'uwaga'}, [{punkt: 'opony', tekst: 'nadal bąbel'}])).map(u => u.tekst), ['nadal bąbel', 'mało']);
  assert.equal(otwarteUwagi(stan([stara, wpis('zerowy', '2027-01-02', null, {punkty: {opony: 'ok'}})])).length, 2);
});

test('literówka w przebiegu nie psuje następnych liczb', () => {
  const o = (dzien, km, zapisano = '') => ({dzien, km, zapisano}), km = (...przebiegi) => odczyty({przebiegi}).map(x => x.km);
  const start = o('2026-10-01', 183100), dobry = o('2026-12-20', 187400, '1');
  assert.deepEqual(km(start, o('2026-12-20', 287400, '1'), o('2026-12-20', 187400, '2')), [183100, 187400]);   // o cyfrę za dużo i poprawka
  assert.deepEqual(km(start, dobry, o('2026-12-27', 18740)), [18740]);                                         // potwierdzony ostatni odczyt wygrywa
  assert.deepEqual(km(start, dobry, o('2026-12-27', 18740), o('2027-01-10', 188000)), [183100, 187400, 188000]);
  assert.deepEqual(km(dobry, o('2026-12-27', 18740), o('2027-01-10', 188000)), [187400, 188000]);              // równie długie: mniejszy skok
  const poprawione = {przebiegi: [start, o('2026-12-20', 287400, '1'), o('2026-12-20', 187400, '2')]};
  assert.equal(sprzecznosc(poprawione, '2026-12-27', 187500), null);
});

test('skok: za dużo kilometrów jak na liczbę dni', () => {
  const s = {przebiegi: [{dzien: '2026-12-20', km: 187400}]};
  assert.equal(skok(s, '2026-12-27', 287400).km, 187400);
  assert.equal(skok(s, '2026-12-20', 192400), null);                 // do 5000 km zawsze wolno, bo ktoś mógł wrócić z trasy
  assert.equal(skok(s, '2026-12-20', 192401).km, 187400);
  assert.equal(skok(s, '2027-12-20', 260000), null);
  assert.equal(skok({}, '2026-12-27', 187400), null);
});
