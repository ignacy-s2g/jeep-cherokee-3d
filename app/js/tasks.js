// Zadania na ekranie: „Teraz”, pełna lista, karta zadania i karta uwagi z przeglądu.
import {el, kroki, pelnaData, podmien, powrot, strony, uwaga, zdanie} from './ui.js';
import {OPIS_STATUSU, opisBledu} from './store.js';
import {STATUSY, doZrobienia, liczba, odmiana, opisTerminu, otwarteUwagi} from './schedule.js';

const NAJWIECEJ = 3, UWAG = 2;                                // „Teraz” ma się mieścić na jednym spojrzeniu

/** Do trzech rzeczy na teraz: najwyżej dwie uwagi, reszta to zadania. Te same numery stoją na aucie. */
export function naTeraz(app) {
  const uwagi = otwarteUwagi(app.magazyn.stan).filter(u => app.punkt(u.wpis.zadanie, u.punkt)).slice(0, UWAG);
  return [...uwagi.map(u => ({uwaga: u})), ...doZrobienia(app.lista()).map(t => ({t}))].slice(0, NAJWIECEJ);
}
/** Gdzie na aucie stoi numer: przy uwadze, przy części albo tam, gdzie zaczyna się przegląd. */
export function miejsceNumeru(app, {uwaga: u, t}) {
  if (u) return {id: `u-${u.wpis.id}-${u.punkt}`, czesc: app.punkt(u.wpis.zadanie, u.punkt).czesc, status: 'zalegle'};
  const {zadanie: z, zaczety} = t;
  return {id: z.id, czesc: z.czesci[0] ?? (z.punkty.find(p => !zaczety?.punkty?.[p.id]) ?? z.punkty[0]).czesc, status: t.status};
}

const ileZrobione = (z, w) => `${z.punkty.filter(p => w.punkty?.[p.id]).length} z ${z.punkty.length}`;
const stanZadania = (app, t, zPodpisem) => {
  if (t.zaczety) return el('small', {}, el('b', {}, 'Zaczęte'), ` ${ileZrobione(t.zadanie, t.zaczety)}`);
  if (t.zadanie.zdarzenie && t.spi) return el('small', {}, 'gdy się wydarzy');
  const opis = zPodpisem || t.powod !== 'brak wpisu' ? opisTerminu(t, app.dzis()) : app.kto[t.zadanie.kto];
  return el('small', {}, zPodpisem && el('b', {'data-status': t.status}, STATUSY[t.status]), zPodpisem ? ` ${opis}` : opis);
};
const znak = (status, nr) => nr ? el('b', {class: 'numer', 'data-status': status, 'aria-hidden': 'true'}, String(nr)) : el('i', {class: 'znak', 'data-status': status});

export const wierszZadania = (app, t, {nr, zPodpisem = true} = {}) =>
  el('li', {}, el('button', {type: 'button', 'data-zadanie': t.zadanie.id, 'data-k': `z-${t.zadanie.id}`, onclick: () => app.otworz({rodzaj: 'zadanie', id: t.zadanie.id})},
    znak(t.status, nr), el('span', {}, t.zadanie.nazwa, stanZadania(app, t, zPodpisem))));

const wierszUwagi = (app, u, nr) => {
  const p = app.punkt(u.wpis.zadanie, u.punkt);
  return el('li', {}, el('button', {type: 'button', 'data-uwaga': u.punkt, 'data-k': `u-${u.wpis.id}-${u.punkt}`, onclick: () => app.otworz({rodzaj: 'uwaga', id: u.wpis.id, punkt: u.punkt})},
    znak('zalegle', nr), el('span', {}, p.nazwa, el('small', {}, el('b', {'data-status': 'zalegle'}, 'Coś nie gra'), ` ${u.tekst || `od ${pelnaData(u.wpis.dzien)}`}`))));
};

export function rysujTeraz(cel, app) {
  const {stan} = app.magazyn, opis = OPIS_STATUSU[stan.status];
  const komunikat = opis && el('p', {class: 'cicho', role: 'status'}, opis);
  if (!['gotowe', 'brak'].includes(stan.status) && !stan.wpisy.length) return podmien(cel, el('h2', {}, 'Teraz'), komunikat);
  if (stan.status === 'gotowe' && !stan.profil.start) {
    return podmien(cel, el('div', {class: 'zaproszenie'},
      el('h2', {}, 'Zacznij od swojego auta'),
      el('p', {}, 'Cztery krótkie kroki: przebieg, sposób jazdy, ostatnie serwisy i wyposażenie. Wszędzie możesz wybrać „nie wiem”.'),
      el('button', {type: 'button', class: 'glowny', 'data-k': 'start', onclick: () => app.otworz({rodzaj: 'start'})}, 'Zaczynam')));
  }
  const teraz = naTeraz(app), wszystkie = doZrobienia(app.lista()).length;
  podmien(cel, el('h2', {}, 'Teraz'), komunikat,
    teraz.length ? el('ol', {class: 'zadania'}, ...teraz.map((x, i) => x.uwaga ? wierszUwagi(app, x.uwaga, i + 1) : wierszZadania(app, x.t, {nr: i + 1})))
      : el('p', {}, 'Nic nie czeka. Wróć przy następnej kontroli miesięcznej.'),
    wszystkie > teraz.filter(x => x.t).length && el('button', {type: 'button', class: 'dalej', 'data-k': 'wszystkie', onclick: () => app.zakladka('zadania')}, `Zobacz ${odmiana(wszystkie, 'zadanie', 'zadania', 'zadań')}`));
}

const OPIS_GRUPY = {
  sprawdz: 'Nie wiadomo, kiedy robiono to ostatnio. Zrób to teraz albo zapisz dawną datę.',
};
export function rysujZadania(cel, app) {
  const {stan} = app.magazyn, lista = app.lista(), uwagi = otwarteUwagi(stan).filter(u => app.punkt(u.wpis.zadanie, u.punkt));
  const czynne = lista.filter(t => !t.zadanie.zdarzenie || t.zaczety || !t.spi);
  const grupa = (nazwa, opis, wiersze) => wiersze.length > 0 && el('section', {}, el('h2', {}, nazwa), opis && el('p', {class: 'cicho'}, opis), el('ul', {class: 'zadania'}, ...wiersze));
  const komunikat = OPIS_STATUSU[stan.status];
  podmien(cel,
    komunikat && el('p', {class: 'cicho', role: 'status'}, komunikat),
    grupa('Coś nie gra', null, uwagi.map(u => wierszUwagi(app, u))),
    grupa('Zaczęte', null, czynne.filter(t => t.zaczety).map(t => wierszZadania(app, t))),
    ...Object.entries(STATUSY).map(([status, nazwa]) => grupa(nazwa, OPIS_GRUPY[status], czynne.filter(t => !t.zaczety && t.status === status).map(t => wierszZadania(app, t, {zPodpisem: false})))),
    el('section', {}, el('h2', {}, 'Gdy coś się wydarzy'), el('ul', {class: 'zadania'}, ...lista.filter(t => t.zadanie.zdarzenie && t.spi).map(t =>
      el('li', {}, el('button', {type: 'button', 'data-zadanie': t.zadanie.id, 'data-k': `z-${t.zadanie.id}`, onclick: () => app.otworz({rodzaj: 'zadanie', id: t.zadanie.id})}, el('span', {}, t.zadanie.pytanie)))))),
    el('section', {}, el('h2', {}, 'Przy tankowaniu'), el('p', {class: 'cicho'}, 'O tym pamiętasz bez strony, więc nie ma tu terminów.'),
      el('ul', {class: 'nawyki'}, ...app.nawyki.map(n => el('li', {}, n.t, ' ', el('button', {type: 'button', class: 'odnosnik', onclick: () => app.otworz({rodzaj: 'czesc', id: n.czesc})}, 'Pokaż, gdzie'))))),
    el('p', {class: 'zrodlo'}, 'Terminy pochodzą z harmonogramów na s. 18–22 instrukcji. Kończą się na 192 000 km, dalej powtarzamy te same odstępy.'));
}

const mies = n => n === 1 ? 'co miesiąc' : `co ${odmiana(n, 'miesiąc', 'miesiące', 'miesięcy')}`;
/** „Co 12 000 km lub 6 miesięcy” i skąd to wiadomo. */
function skadTermin(z, t, jazda) {
  const {km, mies: m, naszeMiesiace} = t.odstep;
  if (z.raz) return {kiedy: 'Raz, na początek', skad: null};
  if (z.zdarzenie) return {kiedy: 'Gdy się wydarzy', skad: null};
  const kiedy = [km && `co ${liczba(km)}\u00a0km`, m && mies(m)].filter(Boolean).join(' lub ').replace(/(km lub) co /, '$1 ');
  const b = jazda === 'B' && z.odstep.B, zHarmonogramu = z.strony.some(s => s >= 18 && s <= 22) || b;
  const skad = [
    kiedy && km && m && 'Liczy się to, co wypadnie pierwsze.',
    kiedy && km && (b ? 'Odstęp jest z harmonogramu B na trudne warunki (s. 20–22).' : 'Odstęp jest z harmonogramu A na zwykłą jazdę (s. 18–20).'),
    !km && m && !z.nasze && zHarmonogramu && 'Tak podaje instrukcja (s. 18).',
    naszeMiesiace && 'Harmonogram B nie podaje miesięcy, więc bierzemy je z harmonogramu A (nasza rada).',
  ].filter(Boolean).join(' ');
  return {kiedy: kiedy ? kiedy[0].toUpperCase() + kiedy.slice(1) : 'Bez terminu', skad};
}

const wartosc = (d, profil) => d.wedlug?.[profil[d.wedlug.pole]] ?? d.wartosc;
const wierszDanych = (d, profil) => el('div', {}, el('dt', {}, d.nazwa), el('dd', {}, wartosc(d, profil), el('small', {}, `s. ${strony(d.strony)}`),
  ...[d.inna, d.trzecia].filter(Boolean).map(i => el('small', {}, `Na s. ${strony(i.strony)} instrukcja podaje ${i.wartosc}.`))));

const pasuje = (profil, x) => !x?.gdy || Object.entries(x.gdy).every(([k, w]) => !profil[k] || profil[k] === 'nie wiem' || profil[k] === w);
export const krokiDla = (profil, lista) => (lista ?? []).filter(k => pasuje(profil, k));

function kopiuj(app, tekst, przycisk) {
  const recznie = () => { getSelection().selectAllChildren(przycisk.parentElement.querySelector('blockquote')); app.powiadom('Zaznaczone. Skopiuj ręcznie.'); };
  (navigator.clipboard?.writeText(tekst) ?? Promise.reject()).then(() => app.powiadom('Skopiowane. Możesz wkleić do wiadomości.'), recznie);
}

export function kartaZadania(app, k) {
  const z = app.zadanie(k.id);
  k.czesc ??= z.czesci[0] ?? null;
  function rysuj() {
    const {profil} = app.magazyn.stan, t = app.termin(z.id), gotowe = app.magazyn.stan.status === 'gotowe';
    const {kiedy, skad} = skadTermin(z, t, profil.jazda), {ostatni, zaczety} = t;
    const spiZdarzenie = z.zdarzenie && t.spi;
    const lista = krokiDla(profil, z.krokiZCzesci ? app.czesc(z.czesci[0]).kroki : z.kroki);
    const punkty = z.punkty?.filter(p => app.dotyczy(p));
    const wynik = {ok: 'w porządku', uwaga: 'coś nie gra', pominiete: 'pominięte'}, ostatnie = (zaczety ?? ostatni)?.punkty ?? {};
    podmien(k.el, powrot(app),
      el('h2', {tabindex: '-1'}, z.nazwa),
      !spiZdarzenie && el('p', {class: 'stan'}, znak(t.status), stanZadania(app, t, true)),
      el('p', {}, z.co),
      el('dl', {class: 'fakty'},
        el('div', {}, el('dt', {}, 'Kto'), el('dd', {}, app.kto[z.kto])),
        el('div', {}, el('dt', {}, 'Kiedy'), el('dd', {}, kiedy)),
        ostatni && el('div', {}, el('dt', {}, 'Ostatnio'), el('dd', {}, `${ostatni.okolo ? 'około ' : ''}${pelnaData(ostatni.dzien)}${ostatni.km ? `, ${ostatni.kmOkolo ? 'około ' : ''}${liczba(ostatni.km)}\u00a0km` : ''}`))),
      z.czesci.length > 0 && el('div', {class: 'czesci', role: 'group', 'aria-label': 'Pokaż na aucie'}, ...z.czesci.map(id =>
        el('button', {type: 'button', 'data-k': `c-${id}`, 'data-pokaz': id, 'aria-pressed': String(k.czesc === id), onclick: () => { k.czesc = id; rysuj(); app.pokazNaAucie(id); }}, app.czesc(id).nazwa))),
      z.uwaga && pasuje(profil, z.uwaga) && uwaga(typeof z.uwaga === 'string' ? z.uwaga : z.uwaga.t),
      ...(punkty ? [el('h3', {}, 'Po kolei'), el('ol', {class: 'kroki'}, ...punkty.map(p => el('li', {}, p.nazwa, ostatnie[p.id] && el('small', {'data-wynik': ostatnie[p.id]}, ` ${wynik[ostatnie[p.id]]}`))))] : []),
      ...(lista.length ? [el('h3', {}, 'Jak to zrobić'), kroki(lista)] : []),
      ...(z.powiedz ? [el('h3', {}, z.kto === 'warsztat' ? 'Powiedz w warsztacie' : 'Gdy wolisz warsztat, powiedz'),
        el('div', {class: 'powiedz'}, el('blockquote', {}, z.powiedz), el('button', {type: 'button', class: 'drugi', onclick: e => kopiuj(app, z.powiedz, e.currentTarget)}, 'Kopiuj'))] : []),
      ...(z.narzedzia ? [el('h3', {}, 'Przygotuj'), el('ul', {class: 'proste'}, ...z.narzedzia.map(n => el('li', {}, n)))] : []),
      ...(z.dane ? [el('h3', {}, 'Dane'), el('dl', {class: 'dane'}, ...z.dane.map(d => wierszDanych(app.wartosci[d], profil)))] : []),
      ...(z.przyOkazji ? [el('h3', {}, 'Przy okazji obejrzeć'), el('ul', {class: 'proste'}, ...z.przyOkazji.map(p => el('li', {}, p.t, el('small', {}, ` s. ${strony(p.strony)}`))))] : []),
      ...(skad || z.skadUwaga ? [el('h3', {}, 'Skąd ten termin'), el('p', {}, skad, skad && z.skadUwaga ? ' ' : '', ...(z.skadUwaga ? zdanie(z.skadUwaga) : []), profil.jazda === 'B' && z.skadUwagaB ? ` ${z.skadUwagaB}` : '')] : []),
      z.strony.length > 0 && el('p', {class: 'zrodlo'}, `Źródło: instrukcja serwisowa, s. ${strony(z.strony)}.`),
      el('div', {class: 'akcje'}, ...akcje(t, spiZdarzenie, gotowe)));
  }
  function akcje(t, spiZdarzenie, gotowe) {
    const b = (tekst, klasa, onclick) => { const p = el('button', {type: 'button', class: klasa, 'data-k': tekst, onclick}, tekst); p.disabled = !gotowe; return p; };
    if (spiZdarzenie) return [b('Zdarzyło się', 'glowny', e => zdarzyloSie(e.currentTarget)), t.ostatni && el('span', {class: 'cicho'}, 'Zadanie trafi do „Teraz”.')].filter(Boolean);
    if (z.punkty) return [b(t.zaczety ? 'Dokończ' : 'Zacznij', 'glowny', () => app.otworz({rodzaj: 'przewodnik', id: z.id})),
      t.zaczety && b('Od nowa', 'drugi', () => app.otworz({rodzaj: 'przewodnik', id: z.id, odNowa: true}))].filter(Boolean);
    return [b('Zrobione', 'glowny', () => app.otworz({rodzaj: 'zrobione', id: z.id}))];
  }
  async function zdarzyloSie(przycisk) {
    przycisk.disabled = true;
    try {
      const numer = app.magazyn.nowyNumer('wpisy');
      await app.magazyn.zapisz('wpisy', numer, {zadanie: z.id, dzien: app.dzis(), zdarzenie: true});
      app.powiadom('Zadanie czeka w „Teraz”.', () => app.magazyn.usun('wpisy', numer));
    } catch (blad) { app.powiadom(opisBledu(blad)); przycisk.disabled = false; }
  }
  rysuj();
  return {tytul: z.nazwa, odswiez: rysuj, naAucie: () => k.czesc};
}

export function kartaUwagi(app, k) {
  const wpis = () => app.magazyn.stan.wpisy.find(w => w.id === k.id);
  const p = app.punkt(wpis().zadanie, k.punkt);
  function rysuj() {
    const w = wpis(), u = w?.uwagi?.find(x => x.punkt === k.punkt), c = app.czesc(p.czesc);
    if (!u || u.zamknieta) return app.wroc(k);
    const naprawione = el('button', {type: 'button', class: 'glowny', 'data-k': 'naprawione', onclick: () => zamknij(w, naprawione)}, 'Naprawione');
    podmien(k.el, powrot(app),
      el('h2', {tabindex: '-1'}, p.nazwa),
      el('p', {class: 'stan'}, znak('zalegle'), el('small', {}, el('b', {'data-status': 'zalegle'}, 'Coś nie gra'), ` ${pelnaData(w.dzien)}, ${app.zadanie(w.zadanie).nazwa.toLowerCase()}`)),
      u.tekst && el('p', {}, u.tekst),
      u.zdjecie && el('img', {class: 'zdjecie', src: app.zdjecia.adres(u.zdjecie), alt: `Zdjęcie: ${p.nazwa}`, loading: 'lazy'}),
      c.uwaga && uwaga(c.uwaga),
      c.kroki && el('button', {type: 'button', class: 'odnosnik', onclick: () => app.otworz({rodzaj: 'czesc', id: c.id})}, 'Otwórz kartę tej części'),
      el('div', {class: 'akcje'}, naprawione, el('span', {class: 'cicho'}, 'Zniknie z „Teraz”, zostanie w historii.')));
  }
  async function zamknij(w, przycisk) {
    przycisk.disabled = true;
    const {id, ...dane} = w, bylo = dane.uwagi;
    try {
      await app.magazyn.zapisz('wpisy', id, {...dane, uwagi: bylo.map(u => u.punkt === k.punkt ? {...u, zamknieta: app.dzis()} : u)});
      app.powiadom('Uwaga zamknięta.', () => app.magazyn.zapisz('wpisy', id, {...dane, uwagi: bylo}));
      app.wroc(k);
    } catch (blad) { app.powiadom(opisBledu(blad)); przycisk.disabled = false; }
  }
  rysuj();
  return {tytul: p.nazwa, odswiez: rysuj, naAucie: () => p.czesc};
}
