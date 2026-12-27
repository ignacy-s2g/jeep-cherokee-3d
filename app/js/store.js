// Zapis danych auta w bazie strony w Claude. Każdy wpis to osobny dokument, więc telefon
// i komputer nie nadpisują sobie danych. Gdy baza milczy, strona mówi to wprost
// i niczego nie odkłada po cichu w przeglądarce.
import {odczyty, wedlugDnia} from './schedule.js';

const LIMIT = 10000;                                           // tyle ms czekamy na odpowiedź
const ZBIORY = {przebiegi: 'odometer', wpisy: 'services'};
const DZIEN = /^\d{4}-\d{2}-\d{2}$/;

export const dzisiaj = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const poprawny = {
  przebiegi: d => Number.isInteger(d.km) && d.km > 0 && DZIEN.test(d.dzien),
  wpisy: d => typeof d.zadanie === 'string' && DZIEN.test(d.dzien),
};

/** Statusy: laczenie, gotowe, milczy (brak odpowiedzi, czekamy dalej), brak (tu nie ma bazy), utracone. */
export function stworzMagazyn({claude = globalThis.claude, limit = LIMIT, naZmiane = () => {}} = {}) {
  const stan = {status: 'laczenie', profil: {}, przebiegi: [], wpisy: []};
  const potwierdzone = new Set();
  let db = null, zegar = null, jestProfil = false, kolejka = Promise.resolve();

  function ustaw(status) {
    if (status !== 'milczy') clearTimeout(zegar);
    stan.status = status;
    naZmiane(stan);
  }
  function sluchaj(nazwa, zrodlo, przyjmij) {
    zrodlo.onSnapshot(s => {
      przyjmij(s);
      if (!s.metadata.fromCache) potwierdzone.add(nazwa);
      if (potwierdzone.size === 3 && !['gotowe', 'utracone'].includes(stan.status)) ustaw('gotowe'); else naZmiane(stan);
    }, () => ustaw('utracone'));
  }

  async function start() {
    if (!claude?.use) return ustaw('brak');
    zegar = setTimeout(() => ustaw('milczy'), limit);
    db = await claude.use('db').catch(() => null);
    if (!db) return ustaw('brak');
    sluchaj('profil', db.doc('car/profile'), s => { jestProfil = s.exists; stan.profil = s.exists ? s.data() : {}; });
    for (const [nazwa, zbior] of Object.entries(ZBIORY)) {
      sluchaj(nazwa, db.collection(zbior), s => {
        stan[nazwa] = s.docs.map(d => ({...d.data(), id: d.id})).filter(poprawny[nazwa]).sort(wedlugDnia);
      });
    }
  }

  // Jedna powtórka, gdy baza chwilowo nie odpowiada. Limit czasu nie przerywa zapisu, tylko oddaje głos stronie.
  async function wykonaj(praca) {
    const zPowtorka = async () => {
      try { return await praca(); } catch (e) {
        if (e?.code !== 'unavailable') throw e;
        await new Promise(ok => setTimeout(ok, 400 + Math.random() * 600));
        return praca();
      }
    };
    let z;
    const cisza = new Promise((_, zle) => { z = setTimeout(() => zle({code: 'cisza'}), limit); });
    try { return await Promise.race([zPowtorka(), cisza]); } finally { clearTimeout(z); }
  }

  return {
    stan, start,
    /** Numer nadaje się raz, przed pierwszą próbą: ponowiony zapis trafia w ten sam dokument. */
    nowyNumer: zbior => db.collection(ZBIORY[zbior]).doc().id,
    zapisz: (zbior, id, {id: _, ...dane}) => wykonaj(() => db.collection(ZBIORY[zbior]).doc(id).set({...dane, zapisano: dane.zapisano ?? new Date().toISOString()})),
    usun: (zbior, id) => wykonaj(() => db.collection(ZBIORY[zbior]).doc(id).delete()),
    zapiszProfil(zmiany) {                                     // jeden zapis naraz, bo to jeden dokument
      const praca = () => wykonaj(() => { const d = db.doc('car/profile'); return jestProfil ? d.update(zmiany) : d.set(zmiany); });
      return kolejka = kolejka.then(praca, praca);
    },
  };
}

/** Ostatni stan licznika: z pola przebiegu albo z wpisu o serwisie. */
export const ostatniPrzebieg = stan => odczyty(stan).at(-1) ?? null;

/* ---------- kopia historii ---------- */

const NUMER = /^[\w-]{1,80}$/;
/** Cała historia jako tekst. Zdjęcia zostają w Claude, w pliku są tylko ich numery. */
export const kopia = ({profil, przebiegi, wpisy}, teraz = new Date()) =>
  JSON.stringify({plik: 'moj-jeep', wersja: 1, zapisano: teraz.toISOString(), profil, przebiegi, wpisy}, null, 1);

/** {profil, przebiegi, wpisy} z pliku albo {blad}. Wpisy mają swoje numery, więc drugie wczytanie niczego nie powiela. */
export function czytajKopie(tekst) {
  let k;
  try { k = JSON.parse(tekst); } catch { return {blad: 'Tego pliku nie da się odczytać. Wybierz plik zapisany z tej strony.'}; }
  if (k?.plik !== 'moj-jeep') return {blad: 'To nie jest kopia historii z tej strony.'};
  if (k.wersja !== 1) return {blad: 'Ten plik pochodzi z nowszej wersji strony. Odśwież ją i spróbuj ponownie.'};
  const zbior = nazwa => (Array.isArray(k[nazwa]) ? k[nazwa] : []).filter(d => d && NUMER.test(d.id) && poprawny[nazwa](d));
  const wynik = {profil: k.profil && typeof k.profil === 'object' && !Array.isArray(k.profil) ? k.profil : {}, przebiegi: zbior('przebiegi'), wpisy: zbior('wpisy')};
  if (!wynik.przebiegi.length && !wynik.wpisy.length && !Object.keys(wynik.profil).length) return {blad: 'Ta kopia jest pusta.'};
  return wynik;
}

export const OPIS_STATUSU = {
  laczenie: 'Łączę z zapisem.',
  gotowe: '',
  milczy: 'Zapis nie odpowiada. Sprawdź internet. Strona połączy się sama, gdy wróci.',
  brak: 'Zapis działa tylko na stronie otwartej w Claude, na Twoim koncie.',
  utracone: 'Strona straciła połączenie z zapisem. Odśwież ją.',
};

export const opisBledu = e => ({
  cisza: 'Zapis nie odpowiada. Wpis czeka tutaj. Sprawdź internet i spróbuj ponownie.',
  quota_exceeded: 'Skończyło się miejsce na dane. Usuń stare zdjęcia albo wpisy i spróbuj ponownie.',
  zdjecie: 'Tego zdjęcia nie da się odczytać. Usuń je albo wybierz inne.',
  invalid_argument: 'Claude nie pozwolił na zapis. Sprawdź, czy to strona otwarta na Twoim koncie.',
}[e?.code] ?? 'Zapis się nie udał. Wpis czeka tutaj. Spróbuj ponownie za chwilę.');
