// Start strony: najpierw listy, potem 3D, żeby opisy były dostępne od razu. Tu jest cała nawigacja.
import {LAKIERY, el, rysujKarte, rysujLakiery, rysujListe, ulozListe} from './ui.js';
import {dzisiaj, opisBledu, stworzMagazyn} from './store.js';
import {terminy} from './schedule.js';
import {kartaUwagi, kartaZadania, miejsceNumeru, naTeraz, rysujTeraz, rysujZadania, wierszZadania} from './tasks.js';
import {kartaGotowe, kartaPrzewodnika, kartaStartu, kartaZrobione, panelPrzebiegu} from './forms.js';
import {kartaDanych, kartaOdczytu, kartaWpisu, przypomnienie, rysujHistorie} from './history.js';
import {stworzZdjecia} from './photos.js';
import {stworzArkusz} from './arkusz.js';
import {stworzPrzejscia, stworzWysuwanie} from './przejscia.js';
import {sluchajNacisku} from './nacisk.js';

const $ = id => document.getElementById(id);
const KLUCZ = 'jeep.wyglad';

const pamiec = {                                               // kopia wyglądu w przeglądarce, żeby auto od razu miało swój kolor
  czytaj() {
    try {
      const {v, ...w} = JSON.parse(localStorage.getItem(KLUCZ)) ?? {};
      return !v && w.lakier === 'VB3' && !w.grillWKolorze ? {} : w;         // dawny wygląd domyślny, sprzed zdjęć auta
    } catch { return {}; }
  },
  zapisz(w) { try { localStorage.setItem(KLUCZ, JSON.stringify({...w, v: 2})); } catch { /* brak miejsca lub zgody */ } },
};
const wyglad = {lakier: 'TCN', grillWKolorze: true, ...pamiec.czytaj()};
if (!LAKIERY.some(l => l.kod === wyglad.lakier)) wyglad.lakier = 'TCN';

let scena = null, widok = 'nadwozie', rentgen = false, uklad = '';
const arkusz = stworzArkusz({arkusz: $('arkusz'), uchwyt: $('uchwyt'), panel: $('panel'), scena: $('scena'), pasek: $('widoki'), naRuch: () => scena?.zaslonieto()});
const przejscia = stworzPrzejscia($('panel'), 'auto');
sluchajNacisku();

const [dane, tresc, wartosci] = await Promise.all(['parts', 'tasks', 'specs'].map(n => fetch(`data/${n}.json`).then(r => r.json()))).catch(() => {
  blad3D('Nie udało się wczytać opisów. Sprawdź połączenie i odśwież stronę.');
  throw new Error('data/*.json');
});
const czesci = new Map([...dane.czesci, ...dane.miejsca].map(c => [c.id, c])), naLiscie = new Set(dane.czesci.map(c => c.id));
const zadania = new Map(tresc.zadania.map(z => [z.id, z]));

/* ---------- to, z czego korzystają wszystkie ekrany ---------- */

let pliki = null;
const magazyn = stworzMagazyn({naZmiane: () => odswiezWkrotce()});
const app = {
  magazyn, wartosci, kto: tresc.kto, nawyki: tresc.nawyki, zdjecia: stworzZdjecia(),
  dzis: () => dzisiaj(),
  zadanie: id => zadania.get(id),
  czesc: id => czesci.get(id),
  punkt: (zadanie, punkt) => zadania.get(zadanie)?.punkty?.find(p => p.id === punkt),
  dotyczy: p => !(p.tylkoGdy && magazyn.stan.profil[p.tylkoGdy] === 'nie'),
  lista: () => terminy(tresc.zadania, magazyn.stan, dzisiaj()),
  termin: id => app.lista().find(t => t.zadanie.id === id),
  pliki: () => pliki ?? {save: async () => { throw {code: 'brak'}; }},
  przypomnienie: () => przypomnienie(app),
  otworz, wroc, zastap, dokad, nowyEkran, pokazNaAucie, powiadom, zakladka: zmienZakladke,
  pisz: arkusz.pisz, poPisaniu: arkusz.poPisaniu,
};
window.claude?.use?.('downloads').then(p => { pliki = p; }, () => {});

/* ---------- nawigacja: każda zakładka ma swój stos kart ---------- */

const ZAKLADKI = {auto: 'Auto', zadania: 'Zadania', historia: 'Historia'};
const KARTY = {czesc: kartaCzesci, zadanie: kartaZadania, uwaga: kartaUwagi, zrobione: kartaZrobione, przewodnik: kartaPrzewodnika, start: kartaStartu, gotowe: kartaGotowe, dane: kartaDanych, wpis: kartaWpisu, odczyt: kartaOdczytu};
const zakladki = Object.fromEntries(Object.keys(ZAKLADKI).map(n => [n, {stos: [], przewiniecie: 0}]));
let zakladka = 'auto', naScenie = null, ileKart = 0;
const stos = () => zakladki[zakladka].stos, wierzch = () => stos().at(-1);

function kartaCzesci(app, k) {
  const c = czesci.get(k.id);
  const przyCzesci = t => (t.zadanie.czesci.includes(c.id) || t.zadanie.punkty?.some(p => p.czesc === c.id)) && !(t.zadanie.raz && t.status === 'ok');
  const rysuj = () => rysujKarte(k.el, c, app, app.lista().filter(przyCzesci).map(t => wierszZadania(app, t)));
  rysuj();
  return {tytul: c.nazwa, odswiez: rysuj, naAucie: () => c.id};
}

function dokad() {
  return stos().at(-2)?.widok?.tytul ?? ZAKLADKI[zakladka];
}
function zapamietaj() {                                        // skąd odchodzimy: przewinięcie i przycisk, na który wróci fokus
  const gdzie = wierzch() ?? zakladki[zakladka];
  gdzie.przewiniecie = $('panel').scrollTop;
  gdzie.skad = $('panel').contains(document.activeElement) ? document.activeElement.dataset.k : null;
}
function otworz(k) {
  zapamietaj();
  dodaj(k);
  pokaz('wjazd');
  arkusz.odslon();
}
function dodaj(k) {
  const nowa = {...k, nr: ++ileKart, el: el('div', {class: 'widok', 'data-rodzaj': k.rodzaj})};
  stos().push(nowa);
  try { nowa.widok = KARTY[k.rodzaj](app, nowa); } catch (e) { stos().pop(); throw e; }
}
/** Zamyka kartę, także spod innych. `idZadania`: razem z nią zamyka się karta tego zadania, bo już po robocie. */
function wroc(k = wierzch(), idZadania) {
  for (const {stos: s} of Object.values(zakladki)) {
    const i = s.indexOf(k);
    if (i < 0) continue;
    const zZadaniem = idZadania && s[i - 1]?.rodzaj === 'zadanie' && s[i - 1].id === idZadania ? 1 : 0, bylWierzch = wierzch();
    s.splice(i - zZadaniem, 1 + zZadaniem);
    if (wierzch() !== bylWierzch) pokaz('powrot', true); else ustawPowrot();
    return;
  }
}
function zastap(k, nowa, jak = 'wjazd') {
  stos().splice(stos().indexOf(k), 1);
  dodaj(nowa);
  pokaz(jak);
  arkusz.odslon();
}
function zmienZakladke(nazwa) {
  arkusz.odslon();
  if (nazwa === zakladka && !stos().length) return $('panel').scrollTo({top: 0, behavior: 'smooth'});
  const taSama = nazwa === zakladka;
  if (taSama) stos().length = 0; else zapamietaj();
  zakladka = nazwa;
  pokaz(taSama ? 'powrot' : 'przenikanie', true);
}
function ustawPowrot() {
  const napis = wierzch()?.el.querySelector('#wroc span');
  if (napis) napis.textContent = dokad();
}
/** Pokazuje wierzch stosu albo samą zakładkę. `jak`: patrz przejscia.js. `zPowrotem`: przewinięcie i fokus wracają tam, gdzie były. */
function pokaz(jak, zPowrotem) {
  const k = wierzch(), cel = k ? $('karta') : $(zakladka);
  if (k?.widok.odswiez) {
    k.widok.odswiez();
    if (wierzch() !== k) return;                               // karta zamknęła się sama, bo jej wpis zniknął
  }
  przejscia.zmien(k ? klucz(k) : zakladka, jak, () => {
    for (const e of $('panel').children) e.hidden = e !== cel;
    $('karta').replaceChildren(...(k ? [k.el] : []));
  });
  for (const b of $('zakladki').children) if (b.dataset.zakladka === zakladka) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  if (!k) rysujZakladke();
  ustawPowrot();
  const {przewiniecie = 0, skad} = k ?? zakladki[zakladka];
  $('panel').scrollTop = zPowrotem ? przewiniecie : 0;
  const naCzym = (zPowrotem && skad && cel.querySelector(`[data-k="${CSS.escape(skad)}"]`)) || (k && k.el.querySelector('h2'));
  naCzym?.focus({preventScroll: true});
  arkusz.poPisaniu();
  zamknijKolory();
  $('podpowiedz').hidden = !!k || $('podpowiedz').dataset.byla === '1' || !scena;
  ustawScene();
}
const klucz = k => `${k.nr}.${k.ekran ?? 0}`;
/** Ta sama karta, inny krok przewodnika albo pierwszych pytań. Karta ma już dla niego nowy `el`. */
function nowyEkran(k, nr) {
  const widac = przejscia.klucz === klucz(k), dalej = nr >= k.ekran;
  k.ekran = nr;
  k.przewiniecie = 0;
  if (!widac) return;                                          // krok zmienił się, zanim karta weszła na ekran
  przejscia.zmien(klucz(k), dalej ? 'wjazd' : 'powrot', () => $('karta').replaceChildren(k.el));
  $('panel').scrollTop = 0;
  k.el.querySelector('h2')?.focus({preventScroll: true});
  arkusz.poPisaniu();
  ustawScene();
}

function rysujZakladke() {
  if (zakladka === 'auto') { rysujTeraz($('teraz'), app); przebieg.odswiez(); daneAuta.hidden = !magazyn.stan.profil.start && ['laczenie', 'gotowe'].includes(magazyn.stan.status); }
  if (zakladka === 'zadania') rysujZadania($('zadania'), app);
  if (zakladka === 'historia') rysujHistorie($('historia'), app, zakladki.historia);
}
let czeka = false;
function odswiezWkrotce() {                                    // trzy zbiory przychodzą osobno, rysujemy raz
  if (czeka) return;
  czeka = true;
  setTimeout(() => {
    czeka = false;
    const k = wierzch();
    if (k) k.widok.odswiez?.(); else rysujZakladke();
    if (wierzch() === k) ustawPowrot();
    zProfilu();
    ustawNumery();
  });
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) odswiezWkrotce(); });      // po nocy dzień jest inny

/* ---------- powiadomienie z „Cofnij” ---------- */

let gasnie = null, potemZrob = null;
// Wysuwa się zza paska zakładek i tam wraca.
const wysuwane = stworzWysuwanie((ile, spokojnie) => {
  $('powiadomienie').style.translate = spokojnie || ile === 1 ? '' : `0 calc(${(1 - ile).toFixed(4)} * (100% + 12px))`;
  $('powiadomienie').style.opacity = spokojnie ? ile.toFixed(3) : '';
}, () => $('powiadomienie').replaceChildren());
function zakoncz() {
  clearTimeout(gasnie);
  potemZrob?.();
  potemZrob = null;
}
function schowaj() {
  zakoncz();
  $('powiadomienie').inert = true;
  wysuwane.schowaj();
}
function powiadom(tekst, cofnij, potem) {
  zakoncz();
  potemZrob = potem ?? null;
  const przycisk = cofnij && el('button', {type: 'button', onclick: async () => {
    clearTimeout(gasnie);
    przycisk.disabled = true;
    potemZrob = null;
    try { await cofnij(); powiadom('Cofnięte.'); } catch (blad) { powiadom(opisBledu(blad)); }
  }}, 'Cofnij');
  $('powiadomienie').replaceChildren(el('span', {}, tekst), ...(przycisk ? [przycisk] : []));
  $('powiadomienie').inert = false;
  wysuwane.pokaz();
  const czekaj = () => { gasnie = setTimeout(() => $('powiadomienie').matches(':focus-within, :hover') ? czekaj() : schowaj(), cofnij ? 9000 : 4500); };
  czekaj();
}

/* ---------- scena ---------- */

function zaznaczWidok() {
  for (const b of $('widoki').children) b.setAttribute('aria-pressed', b.dataset.widok === widok);
  $('rentgen').setAttribute('aria-pressed', rentgen);
  $('scena').dataset.widok = widok;
  $('scena').toggleAttribute('data-czesc', !!naScenie);
}
/** Ustawia auto do tego, co widać w panelu. */
function ustawScene() {
  const k = wierzch(), id = k?.widok.naAucie() ?? null;
  if (id) return pokazNaAucie(id, k.obiekt);
  if (!naScenie) return;
  naScenie = null;
  zaznaczWidok();
  uloz();
  scena?.odznacz();
}
function pokazNaAucie(id, obiekt = null) {
  const c = czesci.get(id), co = `${id} ${obiekt ?? ''}`;
  if (naScenie === co) return;
  naScenie = co;
  if (rentgen && c.widok === 'nadwozie') przeswietl(false);    // blacha w prześwietleniu jest samym zarysem
  if (!(rentgen && widok === 'nadwozie' && c.widok === 'silnik')) widok = c.widok;
  zaznaczWidok();
  scena?.wybierz(id, obiekt, widok);
}
function przeswietl(wlaczone) {
  rentgen = wlaczone;
  zaznaczWidok();
  scena?.rentgen(rentgen);
}
function pokazWidok(nazwa) {
  widok = nazwa;
  $('podpowiedz').dataset.byla = '1';
  if (wierzch()?.rodzaj === 'czesc') {
    while (wierzch()?.rodzaj === 'czesc') stos().pop();
    pokaz('powrot', true);
    widok = nazwa;
  }
  naScenie = null;
  zaznaczWidok();
  if (uloz() && zakladka === 'auto' && !wierzch()) $('panel').scrollTop = 0;
  $('podpowiedz').hidden = true;
  scena?.odznacz();
  scena?.widok(nazwa);
}
function uloz() {                                              // true, gdy kolejność listy się zmieniła
  const nowy = ulozListe($('lista'), widok), inny = nowy !== uklad;
  uklad = nowy;
  return inny;
}
function dotknietaCzesc(id, obiekt) {                          // część po części: nowa karta zastępuje poprzednią
  $('podpowiedz').dataset.byla = '1';
  if (wierzch()?.rodzaj === 'czesc') zastap(wierzch(), {rodzaj: 'czesc', id, obiekt}, 'przenikanie'); else otworz({rodzaj: 'czesc', id, obiekt});
}
let numery = [], ostatnieNumery = '';
function ustawNumery() {
  const {stan} = magazyn;
  numery = (stan.profil.start || stan.status === 'brak' ? naTeraz(app) : []).map((x, i) => ({...miejsceNumeru(app, x), nr: i + 1, x}));
  const opis = JSON.stringify(numery.map(n => [n.id, n.czesc, n.status]));
  if (!scena || opis === ostatnieNumery) return;
  ostatnieNumery = opis;
  scena.zadania(numery);
}
function dotknietyNumer(id) {
  const n = numery.find(x => x.id === id);
  if (!n) return;
  otworz(n.x.uwaga ? {rodzaj: 'uwaga', id: n.x.uwaga.wpis.id, punkt: n.x.uwaga.punkt} : {rodzaj: 'zadanie', id});
}

/* ---------- panel ---------- */

const przebieg = panelPrzebiegu(app);
const daneAuta = el('button', {type: 'button', class: 'dalej', 'data-k': 'dane', hidden: '', onclick: () => otworz({rodzaj: 'dane'})}, 'Dane auta i przypomnienie');
$('stan-auta').append(przebieg.sekcja, daneAuta);
rysujListe($('lista'), dane, id => otworz({rodzaj: 'czesc', id}));
uloz();
$('zakladki').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) zmienZakladke(b.dataset.zakladka);
});
$('widoki').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) pokazWidok(b.dataset.widok);
});
$('rentgen').addEventListener('click', () => przeswietl(!rentgen));
addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (koloryOtwarte) { zamknijKolory(); $('lakier').focus(); }
  else if (document.activeElement.matches('input, textarea, select')) document.activeElement.blur();
  else if (wierzch()) wroc();
});
rysujZakladke();
magazyn.start();

/* ---------- lakier i grill ---------- */

let koloryOtwarte = false;
// Okno wyrasta z przycisku „Kolor” i tam wraca.
const okno = stworzWysuwanie((ile, spokojnie) => {
  $('kolory').style.scale = spokojnie || ile === 1 ? '' : (.3 + .7 * ile).toFixed(4);
  $('kolory').style.opacity = ile === 1 ? '' : Math.min(1, ile * (spokojnie ? 1 : 1.6)).toFixed(3);
}, () => { $('kolory').hidden = true; });
function otworzKolory() {
  const w = $('kolory'), p = $('lakier').getBoundingClientRect(), s = $('scena').getBoundingClientRect();
  koloryOtwarte = true;
  w.hidden = w.inert = false;
  w.style.transformOrigin = `${p.x + p.width / 2 - s.x - w.offsetLeft}px ${p.y + p.height / 2 - s.y - w.offsetTop}px`;
  $('lakier').setAttribute('aria-expanded', 'true');
  okno.pokaz();
}
function zamknijKolory() {
  if (!koloryOtwarte) return;
  koloryOtwarte = false;
  $('kolory').inert = true;
  $('lakier').setAttribute('aria-expanded', 'false');
  okno.schowaj();
}
function ustawLakier() {
  const l = LAKIERY.find(x => x.kod === wyglad.lakier);
  $('lakier').style.setProperty('--kolor', l.kolor);
  scena?.lakier(l.kolor, l.perla);
}
let zapisWygladu = null;
function zmienWyglad(zmiana) {
  Object.assign(wyglad, zmiana);
  pamiec.zapisz(wyglad);
  if (magazyn.stan.status !== 'gotowe') return;
  clearTimeout(zapisWygladu);                                  // przeglądanie próbek to jeden zapis, nie dziesięć
  zapisWygladu = setTimeout(() => { zapisWygladu = null; magazyn.zapiszProfil({...wyglad}).catch(() => {}); }, 700);
}
function pokazLakiery() {
  rysujLakiery({probki: $('probki'), nazwa: $('nazwa-lakieru'), wybrany: wyglad.lakier, naLakier: l => { zmienWyglad({lakier: l.kod}); ustawLakier(); }});
}
function zProfilu() {                                          // kolor wybrany na drugim urządzeniu
  const {lakier: kod, grillWKolorze} = magazyn.stan.profil;
  if (zapisWygladu || !LAKIERY.some(l => l.kod === kod) || (kod === wyglad.lakier && grillWKolorze === wyglad.grillWKolorze)) return;
  Object.assign(wyglad, {lakier: kod, grillWKolorze});
  pamiec.zapisz(wyglad);
  pokazLakiery();
  ustawLakier();
  $('grill').checked = grillWKolorze;
  scena?.grill(grillWKolorze);
}
pokazLakiery();
$('grill').checked = wyglad.grillWKolorze;
$('grill').addEventListener('change', e => { zmienWyglad({grillWKolorze: e.target.checked}); scena?.grill(wyglad.grillWKolorze); });
$('lakier').addEventListener('click', () => { if (koloryOtwarte) zamknijKolory(); else otworzKolory(); });
// Okno koloru zamyka dotknięcie czegokolwiek innego.
for (const co of ['pointerdown', 'focusin']) document.addEventListener(co, e => { if (!e.target.closest?.('#kolory, #lakier')) zamknijKolory(); }, true);
$('plotno').addEventListener('pointerdown', () => { $('podpowiedz').hidden = true; $('podpowiedz').dataset.byla = '1'; });
ustawLakier();

/* ---------- 3D ---------- */

function blad3D(tekst) {
  $('postep').hidden = false;
  $('postep').classList.add('blad');
  $('postep-opis').textContent = tekst;
}
try {
  const {stworzScene} = await import('./scene.js');
  scena = await stworzScene({
    canvas: $('plotno'), zaslona: arkusz.zaslona,
    nakladka: {dawny: $('dawny'), kropki: $('kropki'), numery: $('numery'), metka: $('metka'), odnosnik: $('odnosnik'), cel: $('cel'), przycisk: $('przybory'), pasek: $('widoki')},
    dane,
    // Nad wysokim arkuszem został tylko pasek sceny: dotknięcie ją odsłania, zamiast wybierać część, której prawie nie widać.
    naDotyk: () => {
      if (arkusz.obok || arkusz.nazwa !== 'wysoko') return false;
      arkusz.ustaw('polowa');
      return true;
    },
    naWybor: (id, obiekt) => dotknietaCzesc(id, obiekt),
    naZadanie: dotknietyNumer,
    naNazwe: obiekt => { if (/^maska/.test(obiekt)) pokazWidok(widok === 'silnik' ? 'nadwozie' : 'silnik'); },
    naPostep: ile => {
      $('postep-pasek').style.width = `${(ile * 100).toFixed(1)}%`;
      if (ile >= 1) $('postep-opis').textContent = 'Ustawiam auto w garażu';
    },
    naUtrate: utrata => {
      if (utrata) blad3D('Przeglądarka zwolniła pamięć grafiki. Jeśli auto nie wróci, odśwież stronę.');
      else $('postep').hidden = true;
    },
  });
  ustawLakier();
  scena.grill(wyglad.grillWKolorze);
  $('postep').hidden = true;
  if (matchMedia('(hover: hover)').matches) $('podpowiedz').textContent = 'Obróć myszą. Kliknij część, żeby ją poznać.';
  $('podpowiedz').hidden = !!wierzch();
  new MutationObserver(() => scena.motyw()).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => scena.motyw());
  if (rentgen) scena.rentgen(true);
  ustawNumery();
  if (naScenie) scena.wybierz(naScenie.split(' ')[0], null, widok);
  else if (widok !== 'nadwozie') scena.widok(widok);
  window.scenaTest = scena;
} catch (e) {
  console.warn('3D niedostępne:', e);
  blad3D('Ta przeglądarka nie pokazała modelu 3D. Lista części i zadania działają bez niego.');
}

/* ---------- po pojawieniu się nowej wersji wraca otwarta karta z wpisanym tekstem ---------- */

// Numeru VIN nie przenosimy: strona obiecuje, że go nie zapisuje.
const pola = () => [...$('karta').querySelectorAll('input:not([type=file], #vin), textarea, select')].filter(p => p.type !== 'radio' || p.checked).map(p => [p.type === 'radio' ? `input[name="${p.name}"][value="${p.value}"]` : `#${p.id}`, p.value]);
const migawka = () => ({
  widok, rentgen, zakladka, wysokosc: arkusz.nazwa, pola: pola(), km: przebieg.wpisywane(),
  stosy: Object.fromEntries(Object.entries(zakladki).map(([n, z]) => [n, z.stos.map(({el: _, widok: __, obiekt, skad, ...k}) => k)])),
});
async function odtworz(d) {
  if (!d?.stosy) return;
  arkusz.ustaw(d.wysokosc, true);
  for (let i = 0; i < 100 && magazyn.stan.status === 'laczenie'; i++) await new Promise(ok => setTimeout(ok, 100));
  if (d.widok !== widok) pokazWidok(d.widok);
  if (d.rentgen) przeswietl(true);
  for (const [n, lista] of Object.entries(d.stosy)) {
    if (!zakladki[n]) continue;
    zakladka = n;
    for (const k of lista) try { dodaj(k); } catch { break; }  // np. wpis usunięty na drugim urządzeniu
  }
  zakladka = zakladki[d.zakladka] ? d.zakladka : 'auto';
  pokaz(null, true);
  if (d.km != null) przebieg.przywroc(d.km);
  for (const [gdzie, w] of d.pola ?? []) {
    const p = $('karta').querySelector(gdzie);
    if (!p) continue;
    if (p.type === 'radio') p.checked = true; else p.value = w;
    for (const co of ['input', 'change']) p.dispatchEvent(new Event(co, {bubbles: true}));
  }
}
const hot = window.claude?.hot;
hot?.snapshot?.(migawka);
if (hot?.ready) hot.ready(odtworz); else if (hot?.data) odtworz(hot.data);
