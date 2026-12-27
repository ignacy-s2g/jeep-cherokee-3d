// Wszystko, co się wpisuje: przebieg, „Zrobione”, przegląd punkt po punkcie i pierwsze pytania o auto.
import {czytajKm, el, kroki, pelnaData, podmien, powrot, strony, uwaga} from './ui.js';
import {krokiDla} from './tasks.js';
import {OPIS_STATUSU, opisBledu, ostatniPrzebieg} from './store.js';
import {liczba, odmiana, opisTerminu, otwarteUwagi, skok, sprzecznosc, termin, zaczety} from './schedule.js';
import {czytajVin} from './vin.js';

const kmPoprawne = km => km > 0 && km < 1e6;
const opisSprzecznosci = (o, dzien, rada) => `${pelnaData(o.dzien)} licznik pokazywał ${o.dzien <= dzien ? 'już' : 'dopiero'} ${liczba(o.km)}\u00a0km. ${rada} Jeśli błędna jest tamta liczba, usuń ją w zakładce Historia.`;
/** Pytanie, gdy liczba z licznika wygląda na literówkę. Druga taka sama odpowiedź przechodzi. */
function podejrzane(stan, dzien, km) {
  const mniej = sprzecznosc(stan, dzien, km), wiecej = skok(stan, dzien, km);
  if (mniej) return `To mniej niż ostatnio (${liczba(mniej.km)} km, ${pelnaData(mniej.dzien)}). Popraw liczbę. Jeśli licznik naprawdę tyle pokazuje, zapisz jeszcze raz.`;
  if (wiecej) return `To o ${liczba(km - wiecej.km)} km więcej niż ${pelnaData(wiecej.dzien)}. Popraw liczbę. Jeśli licznik naprawdę tyle pokazuje, zapisz jeszcze raz.`;
  return null;
}

/* ---------- pola ---------- */

const pole = (etykieta, wejscie, dopisek) => el('div', {class: 'pole'}, el('label', {for: wejscie.id}, etykieta), el('div', {class: 'wejscie'}, wejscie, dopisek && el('span', {'aria-hidden': 'true'}, dopisek)));
const tekst = (id, cechy) => el('input', {id, name: id, type: 'text', autocomplete: 'off', ...cechy});
const poleKm = (id, wartosc) => tekst(id, {inputmode: 'numeric', maxlength: 10, value: wartosc ? liczba(wartosc) : null});
/** Jedna odpowiedź z kilku. `odpowiedzi`: [[wartość, podpis]]. */
function wybor(nazwa, pytanie, odpowiedzi, teraz, bezPytania) {
  return el('fieldset', {class: 'wybor'}, el('legend', {class: bezPytania ? 'ukryte' : ''}, pytanie), ...odpowiedzi.map(([w, podpis]) => el('label', {},
    el('input', {type: 'radio', name: nazwa, value: w, ...(w === teraz && {checked: ''})}), el('span', {}, podpis))));
}

/** Zdjęcia do wpisu: zmniejszone w telefonie, wysyłane dopiero razem z zapisem. */
function poleZdjec(app, id, ile = 4) {
  const wybrane = [], podglad = el('div', {class: 'zdjecia'});
  const plik = el('input', {id, type: 'file', accept: 'image/*', ...(ile > 1 && {multiple: ''}), onchange: dodaj});
  const cale = el('div', {class: 'pole', hidden: ''}, el('label', {class: 'drugi', for: id}, ile > 1 ? 'Dodaj zdjęcia' : 'Dodaj zdjęcie'), plik, podglad);
  app.zdjecia.gotowe.then(jest => { cale.hidden = !jest; });
  function dodaj() {
    for (const p of [...plik.files].slice(0, ile - wybrane.length)) wybrane.push({plik: p, adres: URL.createObjectURL(p)});
    plik.value = '';
    rysuj();
  }
  function rysuj() {
    podglad.replaceChildren(...wybrane.map(w => el('span', {}, el('img', {src: w.adres, alt: ''}),
      el('button', {type: 'button', 'aria-label': 'Usuń zdjęcie', onclick: () => { URL.revokeObjectURL(w.adres); wybrane.splice(wybrane.indexOf(w), 1); rysuj(); }}, '×'))));
  }
  return {el: cale, jest: () => wybrane.length > 0, async wyslij() { for (const w of wybrane) w.id ??= await app.zdjecia.wyslij(w.plik); return wybrane.map(w => w.id); }};
}

/* ---------- przebieg ---------- */

/** Odświeża tylko teksty, więc wpisywana liczba nie znika, gdy przyjdą dane z drugiego urządzenia. */
export function panelPrzebiegu(app) {
  const {magazyn} = app;
  let numer = null, potwierdzone = null;
  const wartosc = el('strong'), kiedy = el('span', {class: 'cicho'});
  const zmien = el('button', {type: 'button', class: 'drugi', 'aria-expanded': 'false', 'aria-controls': 'przebieg-form', onclick: () => otworz(true)}, 'Wpisz');
  const km = poleKm('km'), zapisz = el('button', {type: 'submit', class: 'glowny'}, 'Zapisz');
  km.setAttribute('aria-describedby', 'przebieg-stan');
  const form = el('form', {id: 'przebieg-form', hidden: '', novalidate: '', onsubmit: wyslij},
    pole('Ile kilometrów pokazuje licznik?', km, 'km'),
    el('div', {class: 'przyciski'}, zapisz, el('button', {type: 'button', class: 'drugi', onclick: () => otworz(false)}, 'Anuluj')));
  const komunikat = el('p', {id: 'przebieg-stan', role: 'status'});
  const sekcja = el('section', {id: 'przebieg'}, el('div', {class: 'wiersz'}, el('p', {}, 'Przebieg', el('br'), wartosc, ' ', kiedy), zmien), form, komunikat);

  function otworz(tak) {
    form.hidden = !tak;
    zmien.hidden = tak;
    zmien.setAttribute('aria-expanded', tak);
    komunikat.textContent = '';
    potwierdzone = null;
    if (tak) { km.value = ''; numer = null; app.pisz(km); } else { zmien.focus(); app.poPisaniu(); }
  }
  async function wyslij(e) {
    e.preventDefault();
    const ile = czytajKm(km.value), dzis = app.dzis();
    if (!kmPoprawne(ile)) { komunikat.textContent = 'Wpisz liczbę z licznika, same cyfry.'; app.pisz(km); return; }
    const pytanie = potwierdzone !== ile && podejrzane(magazyn.stan, dzis, ile);
    if (pytanie) { potwierdzone = ile; komunikat.textContent = pytanie; return; }
    zapisz.disabled = true;
    komunikat.textContent = 'Zapisuję.';
    try {
      numer ??= magazyn.nowyNumer('przebiegi');
      await magazyn.zapisz('przebiegi', numer, {km: ile, dzien: dzis});
      otworz(false);
      komunikat.textContent = 'Zapisano.';
    } catch (blad) { komunikat.textContent = opisBledu(blad); }
    zapisz.disabled = false;
  }
  function odswiez() {
    const {stan} = magazyn, ostatni = ostatniPrzebieg(stan), gotowe = stan.status === 'gotowe';
    sekcja.hidden = !ostatni && (!gotowe || !stan.profil.start);
    wartosc.textContent = ostatni ? `${liczba(ostatni.km)} km` : 'jeszcze nie wpisano';
    kiedy.textContent = ostatni ? pelnaData(ostatni.dzien) : '';
    zmien.textContent = ostatni ? 'Zmień' : 'Wpisz';
    zmien.disabled = !gotowe;
  }
  odswiez();
  return {sekcja, odswiez, wpisywane: () => form.hidden ? null : km.value, przywroc: w => { otworz(true); km.value = w; }};
}

/* ---------- „Zrobione” ---------- */

export function kartaZrobione(app, k) {
  const z = app.zadanie(k.id), dzis = app.dzis(), ostatni = ostatniPrzebieg(app.magazyn.stan);
  let kmRuszone = false;
  const dzien = el('input', {id: 'dzien', name: 'dzien', type: 'date', value: dzis, max: dzis, onchange: zmianaDnia});
  const km = poleKm('zrobione-km', ostatni?.km), koszt = tekst('koszt', {inputmode: 'decimal', maxlength: 9}), notatka = el('textarea', {id: 'notatka', name: 'notatka', rows: 2, maxlength: 600});
  km.addEventListener('input', () => { kmRuszone = true; });
  const zdjecia = poleZdjec(app, 'zdjecia'), komunikat = el('p', {role: 'status', id: 'zrobione-stan'});
  const zapisz = el('button', {type: 'submit', class: 'glowny'}, 'Zapisz');
  k.el.append(powrot(app), el('h2', {tabindex: '-1'}, `Zrobione: ${z.nazwa[0].toLowerCase()}${z.nazwa.slice(1)}`),
    el('form', {novalidate: '', onsubmit: wyslij},
      el('div', {class: 'obok'}, pole('Kiedy', dzien), pole('Przebieg', km, 'km')),
      el('p', {class: 'cicho'}, 'Robione dawniej? Zmień datę. Przebieg może zostać pusty.'),
      pole('Koszt', koszt, 'zł'), pole('Notatka', notatka), zdjecia.el,
      el('div', {class: 'akcje'}, zapisz, komunikat)));

  // Dzisiejszy przebieg nie pasuje do dawnej daty, więc znika, chyba że ktoś go wpisał.
  function zmianaDnia() { if (!kmRuszone) km.value = dzien.value === dzis && ostatni ? liczba(ostatni.km) : ''; }
  async function wyslij(e) {
    e.preventDefault();
    const ile = czytajKm(km.value), d = dzien.value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d > dzis || d < '1999-01-01') { komunikat.textContent = 'Wybierz dzień, najpóźniej dzisiejszy.'; dzien.focus(); return; }
    if (km.value.trim() && !kmPoprawne(ile)) { komunikat.textContent = 'Wpisz przebieg samymi cyframi albo zostaw puste pole.'; app.pisz(km); return; }
    const spor = ile && sprzecznosc(app.magazyn.stan, d, ile);
    if (spor) { komunikat.textContent = opisSprzecznosci(spor, d, 'Popraw datę albo przebieg.'); app.pisz(km); return; }
    zapisz.disabled = true;
    komunikat.textContent = zdjecia.jest() ? 'Wysyłam zdjęcia.' : 'Zapisuję.';
    try {
      const wpis = {zadanie: z.id, dzien: d, km: ile || null};
      if (ile && !kmRuszone && ostatni.dzien !== d) wpis.kmOkolo = true;    // licznik z innego dnia, nieprzepisany na nowo
      const zl = Number(koszt.value.replace(/\s/g, '').replace(',', '.'));
      if (zl > 0) wpis.koszt = zl;
      if (notatka.value.trim()) wpis.notatka = notatka.value.trim();
      if (zdjecia.jest()) wpis.zdjecia = await zdjecia.wyslij();
      const id = k.numer ??= app.magazyn.nowyNumer('wpisy');
      await app.magazyn.zapisz('wpisy', id, wpis);
      zakoncz(app, z, wpis, async () => { await app.magazyn.usun('wpisy', id); app.zdjecia.usun(wpis.zdjecia ?? []); });
      app.wroc(k, z.id);
    } catch (blad) { komunikat.textContent = opisBledu(blad); zapisz.disabled = false; }
  }
  return {tytul: 'Zrobione', naAucie: () => z.czesci[0] ?? null};
}

function zakoncz(app, z, wpis, cofnij) {
  const {stan} = app.magazyn, t = {zadanie: z, ...termin(z, {...stan, wpisy: [...stan.wpisy.filter(w => w.id !== wpis.id), wpis]}, app.dzis())};
  const nastepny = z.raz || z.zdarzenie ? '' : t.status === 'ok' || t.status === 'wkrotce' ? ` Następny raz ${opisTerminu(t, app.dzis())}.` : ` Z tą datą termin i tak minął: ${opisTerminu(t, app.dzis())}.`;
  app.powiadom(`Zapisane.${nastepny === ' Następny raz bez terminu.' ? '' : nastepny}`, cofnij);
}

/* ---------- przegląd punkt po punkcie ---------- */

export function kartaPrzewodnika(app, k) {
  const z = app.zadanie(k.id), {magazyn} = app, punkty = z.punkty.filter(p => app.dotyczy(p)), stary = zaczety(magazyn.stan, z.id);
  const wpis = {punkty: {}, uwagi: [], ...(stary ? structuredClone(stary) : {id: magazyn.nowyNumer('wpisy'), zadanie: z.id, wTrakcie: true})};
  // „Od nowa” zeruje odpowiedzi, ale zgłoszone usterki zostają, dopóki ten sam punkt nie wyjdzie dobrze.
  if (k.odNowa || !stary) Object.assign(wpis, {dzien: app.dzis(), zaczeto: new Date().toISOString(), punkty: {}});
  k.odNowa = false;
  let ktory, kolejka = Promise.resolve();
  const nastepny = () => {
    const dalej = punkty.findIndex((p, i) => i > (ktory ?? -1) && !wpis.punkty[p.id]);
    ktory = dalej >= 0 ? dalej : punkty.findIndex(p => !wpis.punkty[p.id]);
    if (ktory < 0) ktory = punkty.length;
  };
  // Drugie urządzenie mogło w międzyczasie przejść dalej albo poprawić punkt. Odpowiedź stąd ma pierwszeństwo,
  // dopóki nie pokaże jej baza. Potem liczy się baza, inaczej stare „w porządku” skasowałoby nową uwagę.
  const stad = new Set(), uwagaDo = (w, p) => (w.uwagi ?? []).filter(u => u.punkt === p).map(u => `${u.tekst}|${u.zdjecie ?? ''}`).join();
  function polacz() {
    const tam = magazyn.stan.wpisy.find(w => w.id === wpis.id);
    if (!tam?.wTrakcie || tam.zaczeto !== wpis.zaczeto) return [];
    const inne = Object.keys(tam.punkty ?? {}).filter(p => tam.punkty[p] !== wpis.punkty[p] || uwagaDo(tam, p) !== uwagaDo(wpis, p));
    for (const p of stad) if (tam.punkty?.[p] && !inne.includes(p)) stad.delete(p);
    const nowe = inne.filter(p => !stad.has(p));
    for (const p of nowe) wpis.punkty[p] = tam.punkty[p];
    wpis.uwagi = wpis.uwagi.filter(u => !nowe.includes(u.punkt)).concat((tam.uwagi ?? []).filter(u => nowe.includes(u.punkt)));
    return nowe;
  }
  ktory = punkty.findIndex(p => p.id === k.punkt);             // nowa wersja strony wraca do tego samego punktu
  if (ktory < 0) { ktory = null; nastepny(); }
  const komunikat = el('p', {class: 'cicho', role: 'status'});

  // Każdy punkt zapisuje się od razu, więc kontrolę można dokończyć wieczorem albo na drugim urządzeniu.
  const zapiszPostep = () => {
    const {id, ...dane} = structuredClone(wpis);
    kolejka = kolejka.then(() => magazyn.zapisz('wpisy', id, dane)).then(() => { komunikat.textContent = ''; },
      () => { komunikat.textContent = 'Ostatni punkt się nie zapisał. Sprawdź internet, zapiszę go razem z następnym.'; });
  };
  function odpowiedz(wynik, u) {
    const p = punkty[ktory], tam = magazyn.stan.wpisy.find(w => w.id === wpis.id);
    if (tam && !tam.wTrakcie) { app.powiadom('Ten przegląd jest już zapisany na drugim urządzeniu.'); return app.wroc(k, z.id); }
    k.pisze = false;
    stad.add(p.id);
    wpis.punkty[p.id] = wynik;
    if (wynik !== 'pominiete') wpis.uwagi = wpis.uwagi.filter(x => x.punkt !== p.id).concat(u ?? []);
    polacz();
    nastepny();
    zapiszPostep();
    komunikat.textContent = '';
    rysuj(true);
  }
  const postep = () => el('ol', {class: 'postep', 'aria-label': `Punkt ${Math.min(ktory + 1, punkty.length)} z ${punkty.length}`}, ...punkty.map((p, i) => el('li', {},
    el('button', {type: 'button', 'data-wynik': wpis.punkty[p.id] ?? null, 'aria-current': i === ktory ? 'step' : null, 'aria-label': `${i + 1}. ${p.nazwa}${wpis.punkty[p.id] ? `, ${WYNIK[wpis.punkty[p.id]][1]}` : ''}`, onclick: () => { ktory = i; k.pisze = false; rysuj(true); }},
      wpis.punkty[p.id] ? WYNIK[wpis.punkty[p.id]][0] : String(i + 1)))));

  function rysuj(nowy) {
    k.punkt = punkty[ktory]?.id;
    if (nowy) k.el = k.el.cloneNode(false);                    // poprzedni krok jeszcze odjeżdża
    if (ktory === punkty.length) koniec(); else punkt(punkty[ktory]);
    if (nowy) app.nowyEkran(k, ktory); else k.ekran = ktory;
  }
  function punkt(p) {
    const c = app.czesc(p.czesc), {profil} = magazyn.stan, pola = p.pole && POLA[p.pole](profil);
    const zapiszPole = () => { const w = pola?.wartosc(); if (w) magazyn.zapiszProfil({[p.pole]: w}).catch(blad => { komunikat.textContent = opisBledu(blad); }); };
    const zProfilu = p.zProfilu && profil[p.zProfilu], dawna = otwarteUwagi(magazyn.stan).find(u => u.wpis.zadanie === z.id && u.punkt === p.id);
    const przyciski = el('div', {class: 'akcje'},
      el('button', {type: 'button', class: 'glowny', onclick: () => {
        if (pola && !pola.wartosc()) { komunikat.textContent = pola.brak; app.pisz(pola.el.querySelector('input')); return; }
        zapiszPole();
        odpowiedz('ok');
      }}, pola ? 'Zapisz i dalej' : 'W porządku'),
      el('button', {type: 'button', class: 'drugi', onclick: cosNieGra}, 'Coś nie gra'),
      el('button', {type: 'button', class: 'odnosnik', onclick: () => odpowiedz('pominiete')}, 'Pomiń'));
    podmien(k.el, powrot(app), postep(), el('h2', {tabindex: '-1'}, p.nazwa),
      dawna && el('p', {class: 'dawna'}, el('b', {}, `Zgłoszone ${pelnaData(dawna.wpis.dzien)}`), dawna.tekst ? `: ${dawna.tekst.replace(/[.\s]+$/, '')}. ` : '. ', '„W porządku” zamknie tę uwagę.'),
      kroki(krokiDla(profil, p.kroki ?? c.kroki)),
      zProfilu && el('p', {class: 'zNaklejki'}, `Twoja naklejka: przód ${zProfilu.przod || 'brak danych'}, tył ${zProfilu.tyl || 'brak danych'}.`),
      pola?.el, !p.kroki && c.uwaga && uwaga(c.uwaga),
      el('p', {class: 'zrodlo'}, `Źródło: instrukcja serwisowa, s. ${strony(p.strony ?? c.strony)}.`), przyciski, komunikat);
    if (k.pisze) cosNieGra();
    function cosNieGra() {
      k.pisze = true;
      const opis = el('textarea', {id: 'uwaga-tekst', name: 'uwaga-tekst', rows: 2, maxlength: 600}), zdjecie = poleZdjec(app, 'uwaga-zdjecie', 1);
      const dalej = el('button', {type: 'submit', class: 'glowny'}, 'Zapisz uwagę');
      const form = el('form', {onsubmit: async e => {
        e.preventDefault();
        dalej.disabled = true;
        try {
          if (zdjecie.jest()) komunikat.textContent = 'Wysyłam zdjęcie.';
          const [id] = await zdjecie.wyslij();
          zapiszPole();
          odpowiedz('uwaga', {punkt: p.id, tekst: opis.value.trim(), ...(id && {zdjecie: id})});
        } catch (blad) { komunikat.textContent = opisBledu(blad); dalej.disabled = false; }
      }}, pole('Co jest nie tak?', opis), zdjecie.el, el('div', {class: 'akcje'}, dalej, el('button', {type: 'button', class: 'drugi', onclick: () => { k.pisze = false; form.replaceWith(przyciski); }}, 'Anuluj')));
      przyciski.replaceWith(form);
      app.pisz(opis);
    }
  }
  const podsumowanie = () => {
    const z = w => punkty.filter(p => wpis.punkty[p.id] === w), pominiete = z('pominiete');
    return el('p', {id: 'podsumowanie'}, `W porządku: ${z('ok').length}. Coś nie gra: ${z('uwaga').length}.${pominiete.length ? ` Pominięte: ${pominiete.map(p => p.nazwa.toLowerCase()).join(', ')}.` : ''}`);
  };
  function koniec() {
    const km = poleKm('koniec-km'), zapisz = el('button', {type: 'submit', class: 'glowny'}, 'Zapisz przegląd');
    podmien(k.el, powrot(app), postep(), el('h2', {tabindex: '-1'}, 'To już wszystko'), podsumowanie(),
      el('form', {novalidate: '', onsubmit: async e => {
        e.preventDefault();
        const licznik = czytajKm(km.value), dzis = app.dzis(), spor = licznik && sprzecznosc(magazyn.stan, dzis, licznik);
        if (km.value.trim() && !kmPoprawne(licznik)) { komunikat.textContent = 'Wpisz przebieg samymi cyframi albo zostaw puste pole.'; return app.pisz(km); }
        if (spor) { komunikat.textContent = opisSprzecznosci(spor, dzis, 'Popraw liczbę.'); return app.pisz(km); }
        zapisz.disabled = true;
        const {id, wTrakcie, ...dane} = structuredClone(wpis), wynik = {...dane, dzien: dzis, km: licznik || null};
        try {
          await kolejka;
          await magazyn.zapisz('wpisy', id, wynik);
          zakoncz(app, z, {...wynik, id}, () => magazyn.zapisz('wpisy', id, {...dane, wTrakcie: true}));
          app.wroc(k, z.id);
        } catch (blad) { komunikat.textContent = opisBledu(blad); zapisz.disabled = false; }
      }}, pole('Co pokazuje licznik? Od tego zależą terminy.', km, 'km'), el('div', {class: 'akcje'}, zapisz)), komunikat);
  }
  // Dalej idziemy tylko wtedy, gdy drugie urządzenie odpowiedziało na ten sam punkt. Inaczej zmienia się sam pasek z numerami.
  function odswiez() {
    const nowe = k.pisze ? [] : polacz();
    if (!nowe.length) return;
    if (nowe.includes(punkty[ktory]?.id)) { nastepny(); return rysuj(true); }
    k.el.querySelector('.postep').replaceWith(postep());
    k.el.querySelector('#podsumowanie')?.replaceWith(podsumowanie());
  }
  rysuj();
  return {tytul: z.nazwa, odswiez, naAucie: () => punkty[ktory]?.czesc ?? null};
}
const WYNIK = {ok: ['✓', 'w porządku'], uwaga: ['!', 'coś nie gra'], pominiete: ['–', 'pominięte']};

/** Pola, które przegląd zerowy zapisuje do danych auta. */
const POLA = {
  cisnienie(profil) {
    const przod = tekst('cisnienie-przod', {maxlength: 14, placeholder: 'np. 2,3 bar', value: profil.cisnienie?.przod}), tyl = tekst('cisnienie-tyl', {maxlength: 14, placeholder: 'np. 2,3 bar', value: profil.cisnienie?.tyl});
    return {brak: 'Wpisz ciśnienie z naklejki albo wybierz „Pomiń”.', el: el('div', {class: 'obok'}, pole('Przód', przod), pole('Tył', tyl)), wartosc: () => (przod.value.trim() || tyl.value.trim()) && {przod: przod.value.trim(), tyl: tyl.value.trim()}};
  },
  most(profil) {
    const e = wybor('most', 'Co jest na metce?', [['194', '194'], ['8 1/4', '8 1/4'], ['nie wiem', 'Nie wiem']], profil.most);
    return {brak: 'Wybierz, co jest na metce, albo „Pomiń”.', el: e, wartosc: () => e.querySelector(':checked')?.value};
  },
};

/* ---------- pierwsze pytania ---------- */

const SERWISY = ['olej', 'hamulce', 'chlodniczy', 'skrzynia', 'swiece', 'rotacja'];
const MIESIACE = Array.from({length: 12}, (_, i) => new Date(2026, i, 15).toLocaleDateString('pl-PL', {month: 'long'}));
const TAK_NIE = [['tak', 'Tak'], ['nie', 'Nie'], ['nie wiem', 'Nie wiem']];

/** Cztery kroki. Każdy zapisuje się osobno, więc można przerwać i wrócić. */
export function kartaStartu(app, k) {
  const {magazyn} = app, komunikat = el('p', {class: 'cicho', role: 'status'});
  k.krok ??= 0;
  const KROKI = [przebieg, jazda, serwisy, wyposazenie];
  function rysuj(nowy) {
    const {tytul, wstep, tresc, zapisz, bez} = KROKI[k.krok](), dalej = el('button', {type: 'submit', class: 'glowny'}, k.krok < KROKI.length - 1 ? 'Dalej' : 'Gotowe');
    const idz = async praca => {
      dalej.disabled = true;
      komunikat.textContent = '';
      try { await praca(); } catch (blad) { komunikat.textContent = blad.tekst ?? opisBledu(blad); dalej.disabled = false; return; }
      if (k.krok === KROKI.length - 1 || k.jeden) return zakonczStart();
      k.krok++;
      rysuj(true);
    };
    if (nowy) k.el = k.el.cloneNode(false);                    // poprzedni krok jeszcze odjeżdża
    podmien(k.el, powrot(app), !k.jeden && el('p', {class: 'cicho'}, `Krok ${k.krok + 1} z ${KROKI.length}`), el('h2', {tabindex: '-1'}, tytul), wstep && el('p', {}, wstep),
      el('form', {novalidate: '', onsubmit: e => { e.preventDefault(); idz(zapisz); }}, ...tresc,
        el('div', {class: 'akcje'}, dalej, bez && el('button', {type: 'button', class: 'drugi', onclick: () => idz(bez)}, 'Nie wiem'), k.krok > 0 && !k.jeden && el('button', {type: 'button', class: 'odnosnik', onclick: () => { k.krok--; rysuj(true); }}, 'Wróć'), komunikat)));
    if (nowy) app.nowyEkran(k, k.krok); else k.ekran = k.krok;
  }
  const blad = t => { throw {tekst: t}; };

  function przebieg() {
    const km = poleKm('start-km', ostatniPrzebieg(magazyn.stan)?.km);
    return {tytul: 'Ile kilometrów ma auto?', wstep: 'Przepisz liczbę z licznika. Od niej zależy połowa terminów.', tresc: [pole('Przebieg', km, 'km')],
      bez: async () => {},
      async zapisz() {
        const ile = czytajKm(km.value), {stan} = magazyn, dzis = app.dzis();
        if (!kmPoprawne(ile)) blad('Wpisz liczbę z licznika albo wybierz „Nie wiem”.');
        const dzisiejszy = stan.przebiegi.filter(p => p.dzien === dzis).at(-1);              // poprawka z tego samego dnia zastępuje odczyt
        const pytanie = k.potwierdzone !== ile && podejrzane({...stan, przebiegi: stan.przebiegi.filter(p => p !== dzisiejszy)}, dzis, ile);
        if (pytanie) { k.potwierdzone = ile; blad(pytanie.replace('zapisz jeszcze raz', 'dotknij „Dalej” jeszcze raz')); }
        if (dzisiejszy?.km === ile) return;
        k.numerKm ??= dzisiejszy?.id ?? magazyn.nowyNumer('przebiegi');
        await magazyn.zapisz('przebiegi', k.numerKm, {km: ile, dzien: dzis});
      }};
  }
  function jazda() {
    const e = wybor('jazda', 'Jak najczęściej jeździsz?', [['A', 'Dłuższe trasy, asfalt'], ['B', 'Trasy do 8 km, kurz, teren, przyczepa'], ['nie wiem', 'Różnie, nie wiem']], magazyn.stan.profil.jazdaOdpowiedz, true);
    return {tytul: 'Jak najczęściej jeździsz?', wstep: 'Od tego zależy, który z dwóch harmonogramów z instrukcji liczymy (s. 18).', tresc: [e, el('p', {class: 'cicho'}, 'Gdy nie wiesz, liczymy według gęstszego. To bezpieczniejsze.')],
      async zapisz() {
        const w = e.querySelector(':checked')?.value ?? blad('Wybierz jedną odpowiedź.');
        await magazyn.zapiszProfil({jazda: w === 'A' ? 'A' : 'B', jazdaOdpowiedz: w});
      }};
  }
  function serwisy() {
    const rok = Number(app.dzis().slice(0, 4)), miesiac = Number(app.dzis().slice(5, 7));
    const wiersze = SERWISY.map(id => {
      const z = app.zadanie(id), jest = magazyn.stan.wpisy.some(w => w.zadanie === id && !w.wTrakcie);
      const r = el('select', {id: `rok-${id}`, name: `rok-${id}`, 'aria-label': `${z.nazwa}: rok`}, el('option', {value: ''}, jest ? 'już zapisane' : 'nie wiem'), ...Array.from({length: 6}, (_, i) => el('option', {value: rok - i}, String(rok - i))));
      const m = el('select', {id: `miesiac-${id}`, name: `miesiac-${id}`, 'aria-label': `${z.nazwa}: miesiąc`}), km = poleKm(`km-${id}`), reszta = el('div', {class: 'obok', hidden: ''}, m, el('div', {class: 'wejscie'}, km, el('span', {'aria-hidden': 'true'}, 'km')));
      km.placeholder = 'przebieg';
      km.setAttribute('aria-label', `${z.nazwa}: przebieg wtedy, jeśli pamiętasz`);
      const ustaw = () => {
        const byl = m.value, ile = Number(r.value) === rok ? miesiac : 12;
        reszta.hidden = !r.value;
        m.replaceChildren(el('option', {value: ''}, 'miesiąc?'), ...MIESIACE.slice(0, ile).map((n, i) => el('option', {value: i + 1}, n)));
        m.value = Number(byl) <= ile ? byl : '';
      };
      r.addEventListener('change', ustaw);
      ustaw();
      return {id, r, m, km, el: el('li', {}, el('label', {for: r.id}, z.nazwa), r, reszta)};
    });
    return {tytul: 'Kiedy robiono to ostatnio?', wstep: 'Wystarczy rok i miesiąc, mniej więcej. Czego nie wiesz, zostaw. Znajdzie się na liście „Do sprawdzenia”.', tresc: [el('ul', {class: 'serwisy'}, ...wiersze.map(w => w.el))],
      async zapisz() {
        k.numery ??= {};
        for (const {id, r, m, km} of wiersze) {
          if (!r.value) continue;
          const ile = czytajKm(km.value), dzien = `${r.value}-${String(m.value || 1).padStart(2, '0')}-01`, nazwa = app.zadanie(id).nazwa;
          if (km.value.trim() && !kmPoprawne(ile)) blad(`${nazwa}: wpisz przebieg samymi cyframi albo zostaw puste pole.`);
          const ostatni = ostatniPrzebieg(magazyn.stan);
          if (ile && ostatni && ile > ostatni.km) blad(`${nazwa}: licznik pokazuje teraz ${liczba(ostatni.km)}\u00a0km, więc wtedy musiało być mniej.`);
          k.numery[id] ??= magazyn.nowyNumer('wpisy');
          await magazyn.zapisz('wpisy', k.numery[id], {zadanie: id, dzien, km: ile || null, okolo: true});
        }
      }};
  }
  function wyposazenie() {
    const {profil} = magazyn.stan;
    const pola = {klima: wybor('klima', 'Klimatyzacja', TAK_NIE, profil.klima), abs: wybor('abs', 'ABS', TAK_NIE, profil.abs),
      zegary: wybor('zegary', 'Obrotomierz na zegarach', [['obrotomierz', 'Jest'], ['bez obrotomierza', 'Nie ma'], ['nie wiem', 'Nie wiem']], profil.zegary)};
    const vin = tekst('vin', {maxlength: 24, autocapitalize: 'characters', spellcheck: 'false'}), wynik = el('p', {class: 'cicho', role: 'status'});
    const sprawdz = () => {
      const v = vin.value.trim() && czytajVin(vin.value);
      wynik.textContent = !v ? '' : v.blad ?? (v.literowka ? 'Cyfra kontrolna się nie zgadza. Sprawdź, czy nie ma literówki.' : v.inne.length ? `To auto różni się od tego na stronie: ${v.inne.join(', ')}.` : `Zgadza się: ${v.dane.rocznik}, ${v.dane.silnik}, ${v.dane.naped}, ${v.dane.skrzynia}.`);
      return v;
    };
    vin.addEventListener('change', sprawdz);
    return {tytul: 'Co ma Twoje auto?', wstep: null, tresc: [...Object.values(pola), pole('Numer VIN (nieobowiązkowo)', vin), wynik, el('p', {class: 'cicho'}, 'Z numeru odczytamy silnik, skrzynię i rocznik. Samego numeru strona nie zapisze.')],
      async zapisz() {
        const zmiany = Object.fromEntries(Object.entries(pola).map(([n, e]) => [n, e.querySelector(':checked')?.value]).filter(([, w]) => w)), v = sprawdz();
        if (v?.blad) blad(v.blad);
        if (v && !v.literowka) zmiany.vin = {...v.dane, zgodny: !v.inne.length};
        if (Object.keys(zmiany).length) await magazyn.zapiszProfil(zmiany);
      }};
  }
  async function zakonczStart() {
    if (k.jeden) { app.powiadom('Zapisane.'); return app.wroc(k); }
    try { if (!magazyn.stan.profil.start) await magazyn.zapiszProfil({start: app.dzis()}); } catch (b) { komunikat.textContent = opisBledu(b); return rysuj(); }
    app.zastap(k, {rodzaj: 'gotowe'});
  }
  rysuj();
  return {tytul: 'Twoje auto', naAucie: () => null};
}

export function kartaGotowe(app, k) {
  const lista = app.lista(), ile = s => lista.filter(t => !t.spi && t.status === s).length;
  k.el.append(powrot(app), el('h2', {tabindex: '-1'}, 'Auto jest zapisane'),
    el('p', {}, ile('sprawdz') ? `${odmiana(ile('sprawdz'), 'rzecz jest', 'rzeczy są', 'rzeczy jest')} do sprawdzenia. To normalne na początku: bez dat ostatnich serwisów terminów nie da się policzyć.` : 'Terminy są policzone.'),
    el('p', {}, 'Zacznij od przeglądu zerowego. To spokojny obchód auta z latarką, bez rozbierania czegokolwiek.'),
    app.przypomnienie(),
    el('div', {class: 'akcje'}, el('button', {type: 'button', class: 'glowny', onclick: () => app.zastap(k, {rodzaj: 'przewodnik', id: 'zerowy'})}, 'Zacznij przegląd zerowy'), el('button', {type: 'button', class: 'drugi', onclick: () => app.wroc(k)}, 'Później')));
  return {tytul: 'Gotowe', naAucie: () => null};
}
