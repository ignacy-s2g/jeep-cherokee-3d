// Historia wpisów z kopią w pliku, dane auta i przypomnienie w Kalendarzu.
import {el, pelnaData, podmien, powrot} from './ui.js';
import {OPIS_STATUSU, czytajKopie, kopia, opisBledu} from './store.js';
import {liczba, odmiana} from './schedule.js';
import {kontrolaMiesieczna, pierwszaSobota, probnePrzypomnienie} from './ics.js';

const NA_RAZ = 40;
const nazwaWpisu = (app, w) => `${w.zdarzenie ? 'Zdarzyło się: ' : ''}${app.zadanie(w.zadanie)?.nazwa ?? w.zadanie}`;
const zdjeciaWpisu = w => [...(w.zdjecia ?? []), ...(w.uwagi ?? []).map(u => u.zdjecie).filter(Boolean)];
const zlote = zl => `${zl.toLocaleString('pl-PL', {maximumFractionDigits: 2})}\u00a0zł`;

export function rysujHistorie(cel, app, k) {
  const {stan} = app.magazyn, komunikat = OPIS_STATUSU[stan.status];
  const wszystko = [...stan.wpisy.map(w => ({w, d: w})), ...stan.przebiegi.map(o => ({o, d: o}))]
    .sort((a, b) => b.d.dzien.localeCompare(a.d.dzien) || String(b.d.zapisano).localeCompare(String(a.d.zapisano)));
  const ile = k.ile ??= NA_RAZ, lata = new Map();
  for (const x of wszystko.slice(0, ile)) {
    const rok = x.d.dzien.slice(0, 4);
    lata.set(rok, [...(lata.get(rok) ?? []), x]);
  }
  const wiersz = ({w, o, d}) => el('li', {}, el('button', {type: 'button', 'data-wpis': d.id, 'data-k': `h-${d.id}`, onclick: () => app.otworz({rodzaj: w ? 'wpis' : 'odczyt', id: d.id})},
    el('span', {}, w ? nazwaWpisu(app, w) : `Przebieg ${liczba(o.km)}\u00a0km`,
      el('small', {}, w?.wTrakcie && el('b', {}, 'Zaczęte '), [`${w?.okolo ? 'około ' : ''}${pelnaData(d.dzien)}`, w?.km && `${w.kmOkolo ? 'około ' : ''}${liczba(w.km)}\u00a0km`, w?.koszt && zlote(w.koszt)].filter(Boolean).join(', '),
        w?.uwagi?.length > 0 && `, ${odmiana(w.uwagi.length, 'uwaga', 'uwagi', 'uwag')}`))));
  podmien(cel,
    komunikat && el('p', {class: 'cicho', role: 'status'}, komunikat),
    !wszystko.length && el('section', {}, el('h2', {}, 'Historia'), el('p', {}, stan.status === 'gotowe' ? 'Tu pojawi się wszystko, co zapiszesz: serwisy, przeglądy i przebieg.' : 'Tu widać zapisane serwisy, przeglądy i przebieg.')),
    ...[...lata].map(([rok, lista]) => el('section', {}, el('h2', {}, rok), el('ul', {class: 'zadania'}, ...lista.map(wiersz)))),
    wszystko.length > ile && el('button', {type: 'button', class: 'dalej', 'data-k': 'starsze', onclick: () => { k.ile += NA_RAZ; rysujHistorie(cel, app, k); }}, 'Pokaż starsze'),
    k.kopia ??= sekcjaKopii(app));
}

/** Zapis historii do pliku i wczytanie z powrotem. Wczytanie tylko dodaje to, czego brakuje. */
function sekcjaKopii(app) {
  const komunikat = el('p', {role: 'status', id: 'kopia-stan'}), pytanie = el('div', {hidden: ''});
  const zapisz = el('button', {type: 'button', class: 'drugi', onclick: async () => {
    try {
      await app.pliki().save({filename: `jeep-historia-${app.dzis()}.json`, data: kopia(app.magazyn.stan)});
      komunikat.textContent = 'Kopia zapisana.';
    } catch (blad) { komunikat.textContent = opisPliku(blad); }
  }}, 'Zapisz do pliku');
  const wybor = el('input', {type: 'file', id: 'kopia-plik', accept: '.json,application/json', onchange: async () => {
    const plik = wybor.files[0];
    wybor.value = '';
    if (!plik) return;
    const k = czytajKopie(await plik.text());
    pytanie.hidden = !!k.blad;
    komunikat.textContent = k.blad ?? '';
    if (k.blad) return;
    const brakuje = zbior => k[zbior].filter(d => !app.magazyn.stan[zbior].some(x => x.id === d.id)).map(d => [zbior, d]);
    const nowe = [...brakuje('przebiegi'), ...brakuje('wpisy')];
    const wczytaj = el('button', {type: 'button', class: 'glowny', onclick: () => dodaj(nowe, k.profil, wczytaj)}, 'Wczytaj');
    pytanie.replaceChildren(el('p', {}, `W pliku: ${odmiana(k.wpisy.length, 'wpis', 'wpisy', 'wpisów')} i ${odmiana(k.przebiegi.length, 'odczyt licznika', 'odczyty licznika', 'odczytów licznika')}. Nowych: ${nowe.length}. To, co już tu jest, zostanie bez zmian.`),
      el('div', {class: 'przyciski'}, wczytaj, el('button', {type: 'button', class: 'drugi', onclick: () => { pytanie.hidden = true; }}, 'Anuluj')));
    wczytaj.focus();
  }});
  async function dodaj(nowe, profil, przycisk) {
    przycisk.disabled = true;
    try {
      for (const [i, [zbior, d]] of nowe.entries()) {
        komunikat.textContent = `Wczytuję ${i + 1} z ${nowe.length}.`;
        await app.magazyn.zapisz(zbior, d.id, d);
      }
      const odpowiedzi = Object.fromEntries(Object.entries(profil).filter(([n]) => !(n in app.magazyn.stan.profil)));
      if (Object.keys(odpowiedzi).length) await app.magazyn.zapiszProfil(odpowiedzi);
      pytanie.hidden = true;
      komunikat.textContent = 'Historia wczytana.';
    } catch (blad) { komunikat.textContent = opisBledu(blad); przycisk.disabled = false; }
  }
  return el('section', {id: 'kopia'}, el('h2', {}, 'Kopia w pliku'),
    el('p', {class: 'cicho'}, 'Zapisz ją raz na jakiś czas, na wszelki wypadek. Zdjęcia zostają tylko na tej stronie.'),
    el('div', {class: 'przyciski'}, zapisz, el('label', {class: 'drugi', for: wybor.id}, 'Wczytaj z pliku'), wybor), pytanie, komunikat);
}

const OPIS_PLIKU = {
  declined: 'Plik nie został zapisany. Dotknij jeszcze raz, gdy zechcesz.',
  rate_limited: 'Okno zapisu jest już otwarte albo było ich za dużo. Odczekaj chwilę i spróbuj ponownie.',
};
const opisPliku = blad => OPIS_PLIKU[blad?.code] ?? 'Tu nie da się zapisać pliku. Otwórz tę stronę w Claude na MacBooku i spróbuj tam.';

/* ---------- jeden wpis ---------- */

const WYNIKI = {ok: 'W porządku', uwaga: 'Coś nie gra', pominiete: 'Pominięte'};

export function kartaWpisu(app, k) {
  const wpis = () => app.magazyn.stan.wpisy.find(w => w.id === k.id);
  function rysuj() {
    const w = wpis(), z = w && app.zadanie(w.zadanie);
    if (!w) return app.wroc(k);
    const fakt = (n, t) => t && el('div', {}, el('dt', {}, n), el('dd', {}, t));
    podmien(k.el, powrot(app), el('h2', {tabindex: '-1'}, nazwaWpisu(app, w)),
      el('dl', {class: 'fakty'}, fakt('Kiedy', `${w.okolo ? 'około ' : ''}${pelnaData(w.dzien)}`), fakt('Przebieg', w.km && `${w.kmOkolo ? 'około ' : ''}${liczba(w.km)}\u00a0km`), fakt('Koszt', w.koszt && zlote(w.koszt)), fakt('Notatka', w.notatka)),
      ...(z?.punkty && w.punkty ? [el('h3', {}, 'Punkty'), el('dl', {class: 'dane'}, ...z.punkty.filter(p => w.punkty[p.id]).map(p => {
        const u = w.uwagi?.find(x => x.punkt === p.id);
        return el('div', {}, el('dt', {}, p.nazwa), el('dd', {'data-wynik': w.punkty[p.id]}, WYNIKI[w.punkty[p.id]], u?.tekst && el('small', {}, u.tekst), u?.zamknieta && el('small', {}, `Naprawione ${pelnaData(u.zamknieta)}.`)));
      }))] : []),
      ...zdjeciaWpisu(w).map(id => el('img', {class: 'zdjecie', src: app.zdjecia.adres(id), alt: 'Zdjęcie do wpisu', loading: 'lazy'})),
      el('div', {class: 'akcje'}, w.wTrakcie && el('button', {type: 'button', class: 'glowny', onclick: () => app.otworz({rodzaj: 'przewodnik', id: w.zadanie})}, 'Dokończ'),
        z && !w.wTrakcie && el('button', {type: 'button', class: 'drugi', onclick: () => app.otworz({rodzaj: 'zadanie', id: z.id})}, 'Otwórz zadanie'),
        el('button', {type: 'button', class: 'drugi', 'data-k': 'usun', onclick: e => usun(e.currentTarget)}, 'Usuń wpis')));
  }
  async function usun(przycisk) {
    const w = wpis();
    przycisk.disabled = true;
    try {
      await app.magazyn.usun('wpisy', w.id);
      app.powiadom('Wpis usunięty.', () => app.magazyn.zapisz('wpisy', w.id, w), () => app.zdjecia.usun(zdjeciaWpisu(w)));
      app.wroc(k);
    } catch (blad) { app.powiadom(opisBledu(blad)); przycisk.disabled = false; }
  }
  rysuj();
  return {tytul: 'Wpis', odswiez: rysuj, naAucie: () => app.zadanie(wpis()?.zadanie)?.czesci[0] ?? null};
}

export function kartaOdczytu(app, k) {
  const odczyt = () => app.magazyn.stan.przebiegi.find(o => o.id === k.id);
  function rysuj() {
    const o = odczyt();
    if (!o) return app.wroc(k);
    podmien(k.el, powrot(app), el('h2', {tabindex: '-1'}, `Przebieg ${liczba(o.km)}\u00a0km`), el('p', {}, `Wpisany ${pelnaData(o.dzien)}.`),
      el('div', {class: 'akcje'}, el('button', {type: 'button', class: 'drugi', 'data-k': 'usun', onclick: async e => {
        const b = e.currentTarget;
        b.disabled = true;
        try {
          await app.magazyn.usun('przebiegi', o.id);
          app.powiadom('Odczyt usunięty.', () => app.magazyn.zapisz('przebiegi', o.id, o));
          app.wroc(k);
        } catch (blad) { app.powiadom(opisBledu(blad)); b.disabled = false; }
      }}, 'Usuń odczyt')));
  }
  rysuj();
  return {tytul: 'Przebieg', odswiez: rysuj, naAucie: () => null};
}

/* ---------- dane auta ---------- */

const JAZDA = {A: 'Dłuższe trasy, asfalt. Odstępy z harmonogramu A.', B: 'Trasy do 8 km, kurz, teren, przyczepa. Gęstsze odstępy z harmonogramu B.', 'nie wiem': 'Nie wiadomo, więc liczymy według gęstszego harmonogramu B.'};

export function kartaDanych(app, k) {
  // Przyciski Claude: udostępnianie i uwagi do strony. Poza Claude są niewidoczne.
  const kalendarz = przypomnienie(app), strona = el('div', {class: 'przyciski', id: 'od-claude'}, el('claude-share'), el('claude-comment'));
  function rysuj() {
    const {profil: p, status} = app.magazyn.stan, wiersz = (n, t) => el('div', {}, el('dt', {}, n), el('dd', {}, t ?? 'nie wiadomo'));
    const zmien = (krok, tekst) => { const b = el('button', {type: 'button', class: 'drugi', 'data-k': `zmien-${krok}`, onclick: () => app.otworz({rodzaj: 'start', krok, jeden: true})}, tekst); b.disabled = status !== 'gotowe'; return b; };
    podmien(k.el, powrot(app), el('h2', {tabindex: '-1'}, 'Dane auta'),
      el('p', {}, 'Cherokee Sport 1999, silnik 4.0L, automat AW4, 4x4 z reduktorem NV231.'),
      el('h3', {}, 'Sposób jazdy'), el('p', {}, JAZDA[p.jazdaOdpowiedz] ?? 'Jeszcze bez odpowiedzi. Liczymy według harmonogramu A.'), zmien(1, 'Zmień sposób jazdy'),
      el('h3', {}, 'Wyposażenie'), el('dl', {class: 'dane'}, wiersz('Klimatyzacja', p.klima), wiersz('ABS', p.abs), wiersz('Zegary', p.zegary),
        p.vin && wiersz('Z numeru VIN', `${p.vin.rocznik}, ${p.vin.silnik}, ${p.vin.naped}, ${p.vin.skrzynia}`)), zmien(3, 'Zmień wyposażenie'),
      el('h3', {}, 'Z przeglądu zerowego'), el('dl', {class: 'dane'}, wiersz('Ciśnienie w oponach', p.cisnienie && `przód ${p.cisnienie.przod || '?'}, tył ${p.cisnienie.tyl || '?'}`), wiersz('Tylny most', p.most)),
      kalendarz,
      strona);
  }
  rysuj();
  return {tytul: 'Dane auta', odswiez: rysuj, naAucie: () => null};
}

/** Jedno stałe wydarzenie co miesiąc. Strona sama nie wyśle powiadomienia, robi to Kalendarz. */
export function przypomnienie(app) {
  const komunikat = el('p', {role: 'status', id: 'kalendarz-stan'});
  const zapisz = async (filename, data, potem) => {           // wołane od razu w kliknięciu, inaczej przeglądarka pyta drugi raz
    try {
      await app.pliki().save({filename, data});
      komunikat.textContent = potem;
      return true;
    } catch (blad) { komunikat.textContent = opisPliku(blad); }
  };
  const dodaj = el('button', {type: 'button', class: 'drugi', onclick: async () => {
    if (await zapisz('jeep-kontrola-miesieczna.ics', kontrolaMiesieczna(), 'Teraz otwórz ten plik i dodaj wydarzenie. Jeśli iPhone go nie otworzy, zrób to na MacBooku: iCloud przeniesie je na telefon.')) {
      app.magazyn.zapiszProfil({kalendarz: app.dzis()}).catch(() => {});
    }
  }}, 'Zapisz plik do Kalendarza');
  const proba = el('button', {type: 'button', class: 'odnosnik', 'data-k': 'proba', onclick: () => {
    const start = new Date(Math.ceil(Date.now() / 60000 + 10) * 60000);
    const godzina = start.toLocaleTimeString('pl-PL', {hour: '2-digit', minute: '2-digit'});
    zapisz('jeep-proba.ics', probnePrzypomnienie(start), `Teraz otwórz ten plik i dodaj wydarzenie. Telefon ma się odezwać o\u00a0${godzina}.`);
  }}, 'Sprawdź na próbę: odezwie się za 10 minut');
  const kiedy = pierwszaSobota(new Date()).toLocaleDateString('pl-PL', {day: 'numeric', month: 'long'});
  return el('section', {id: 'kalendarz'}, el('h3', {}, 'Przypomnienie w Kalendarzu'),
    el('p', {}, `Kontrola miesięczna, w każdą pierwszą sobotę o\u00a010:00. Najbliższa wypada ${kiedy}. Dodaj je raz, dzień i godzinę zmienisz potem w Kalendarzu.`),
    dodaj, komunikat, proba,
    el('details', {}, el('summary', {}, 'Wolę dodać ręcznie'), el('ol', {class: 'kroki'},
      el('li', {}, 'W Kalendarzu utwórz wydarzenie „Jeep: kontrola miesięczna”.'),
      el('li', {}, `Ustaw ${kiedy}, godzinę 10:00.`),
      el('li', {}, 'Włącz powtarzanie co miesiąc, w pierwszą sobotę.'),
      el('li', {}, 'Ustaw alert na godzinę wydarzenia.'))));
}
