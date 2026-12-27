// Plik do kalendarza według RFC 5545.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ADRES, kontrolaMiesieczna, pierwszaSobota, plikKalendarza, probnePrzypomnienie} from '../app/js/ics.js';

const rozwin = plik => plik.replace(/\r\n /g, '');
const pola = plik => Object.fromEntries(rozwin(plik).trim().split('\r\n').map(w => [w.slice(0, w.indexOf(':')), w.slice(w.indexOf(':') + 1)]));
const poprawny = plik => {
  assert.ok(plik.endsWith('END:VCALENDAR\r\n'));
  assert.ok(!/[^\r]\n|\r[^\n]/.test(plik), 'wiersze kończy CRLF');
  for (const w of plik.split('\r\n')) assert.ok(Buffer.byteLength(w) <= 75, `wiersz ma ${Buffer.byteLength(w)} bajtów`);
  assert.ok(!plik.includes('\ufffd'));
  const otwarte = [];
  for (const w of rozwin(plik).trim().split('\r\n')) {
    assert.match(w, /^[A-Z-]+:/);
    if (w.startsWith('BEGIN:')) otwarte.push(w.slice(6));
    if (w.startsWith('END:')) assert.equal(otwarte.pop(), w.slice(4));
  }
  assert.equal(otwarte.length, 0);
};

test('kontrola miesięczna: pierwsza sobota, 10:00, co miesiąc', () => {
  const plik = kontrolaMiesieczna(new Date(2026, 11, 27, 15, 30)), p = pola(plik);
  poprawny(plik);
  assert.equal(p.DTSTART, '20270102T100000');                  // bez strefy, więc zawsze 10:00 na zegarze telefonu
  assert.equal(p.RRULE, 'FREQ=MONTHLY;BYDAY=1SA');
  assert.equal(p.URL, ADRES);
  assert.equal(p.TRIGGER, 'PT0S');
  assert.match(p.DTSTAMP, /^\d{8}T\d{6}Z$/);
  assert.ok(p.UID.length > 10);
});

test('numer kontroli miesięcznej jest stały, więc drugie dodanie nie robi dwóch wydarzeń', () => {
  assert.equal(pola(kontrolaMiesieczna(new Date(2027, 0, 1))).UID, pola(kontrolaMiesieczna(new Date(2027, 5, 1))).UID);
});

test('pierwsza sobota: przed godziną, po godzinie i w miesiącu zaczynającym się sobotą', () => {
  const dzien = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()} ${d.getHours()}`;
  assert.equal(dzien(pierwszaSobota(new Date(2027, 0, 2, 9, 59))), '2027-1-2 10');
  assert.equal(dzien(pierwszaSobota(new Date(2027, 0, 2, 10, 0))), '2027-2-6 10');
  assert.equal(dzien(pierwszaSobota(new Date(2027, 4, 1, 8))), '2027-5-1 10');
  for (let m = 0; m < 48; m++) {
    const s = pierwszaSobota(new Date(2027, m, 1, 0, 0));
    assert.equal(s.getDay(), 6);
    assert.ok(s.getDate() <= 7);
  }
});

test('próbne przypomnienie: chwila bezwzględna i za każdym razem nowy numer', () => {
  const plik = probnePrzypomnienie(new Date(Date.UTC(2026, 11, 27, 14, 15))), p = pola(plik);
  poprawny(plik);
  assert.equal(p.DTSTART, '20261227T141500Z');
  assert.equal(p.RRULE, undefined);
  assert.notEqual(p.UID, pola(probnePrzypomnienie(new Date())).UID);
});

test('polskie litery, przecinki i średniki', () => {
  const opis = 'Zażółć gęślą jaźń; sprawdź: olej, płyn \\ koła.\n'.repeat(6);
  const plik = plikKalendarza({uid: 'u', start: new Date(), minuty: 5, tytul: 'Próba', opis});
  poprawny(plik);
  const wartosc = pola(plik).DESCRIPTION;                      // ostatni DESCRIPTION należy do alarmu
  assert.equal(wartosc, 'Próba');
  const pelny = rozwin(plik).match(/DESCRIPTION:(Za.*?)\r\n/)[1];
  assert.equal(pelny.replace(/\\([\\;,n])/g, (_, z) => z === 'n' ? '\n' : z), opis);
});
