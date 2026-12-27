// Start strony: najpierw lista, potem 3D, żeby opisy były dostępne od razu.
import {LAKIERY, rysujListe, ulozListe, rysujKarte, rysujLakiery} from './ui.js';
import {stworzMagazyn} from './store.js';
import {panelPrzebiegu, probaPrzypomnienia} from './tasks.js';

const $ = id => document.getElementById(id);
const KLUCZ = 'jeep.wyglad';

const pamiec = {                                               // wybór lakieru to wygoda jednej przeglądarki
  czytaj() { try { return JSON.parse(localStorage.getItem(KLUCZ)) ?? {}; } catch { return {}; } },
  zapisz(w) { try { localStorage.setItem(KLUCZ, JSON.stringify(w)); } catch { /* brak miejsca lub zgody */ } },
};
const wyglad = {lakier: 'VB3', grillWKolorze: false, ...pamiec.czytaj()};
if (!LAKIERY.some(l => l.kod === wyglad.lakier)) wyglad.lakier = 'VB3';
const lakier = () => LAKIERY.find(l => l.kod === wyglad.lakier);

let scena = null, widok = 'nadwozie', rentgen = false, czesc = null, przewiniecie = 0, uklad = '';

const dane = await fetch('data/parts.json').then(r => r.json()).catch(() => {
  blad3D('Nie udało się wczytać opisów części. Sprawdź połączenie i odśwież stronę.');
  throw new Error('data/parts.json');
});

/* ---------- panel ---------- */

function zaznaczWidok() {
  for (const b of $('widoki').children) b.setAttribute('aria-pressed', b.dataset.widok === widok);
  $('rentgen').setAttribute('aria-pressed', rentgen);
  $('scena').dataset.widok = widok;
  $('scena').toggleAttribute('data-czesc', !!czesc);
}
function uloz() {                                              // true, gdy kolejność listy się zmieniła
  const nowy = ulozListe($('lista'), widok), inny = nowy !== uklad;
  uklad = nowy;
  return inny;
}
function pokazCzesc(id, obiekt, zListy) {
  const c = dane.czesci.find(x => x.id === id);
  if (!c) return;
  if (!czesc) przewiniecie = $('panel').scrollTop;
  czesc = id;
  if (rentgen && c.widok === 'nadwozie') przeswietl(false);      // blacha w prześwietleniu jest samym zarysem
  if (!(rentgen && widok === 'nadwozie' && c.widok === 'silnik')) widok = c.widok;
  zaznaczWidok();
  rysujKarte($('karta'), c, () => pokazListe(true));
  $('glowna').hidden = true;
  $('karta').hidden = false;
  $('panel').scrollTop = 0;
  zamknijKolory();
  $('podpowiedz').hidden = true;
  if (zListy) $('karta').querySelector('h2').focus({preventScroll: true});
  scena?.wybierz(id, obiekt, widok);
}
function pokazListe(oddajFokus) {
  const id = czesc;
  czesc = null;
  zaznaczWidok();
  $('karta').hidden = true;
  $('glowna').hidden = false;
  const b = id && $('lista').querySelector(`[data-czesc="${id}"]`);
  if (uloz()) b?.scrollIntoView({block: 'center'}); else $('panel').scrollTop = przewiniecie;
  if (oddajFokus) b?.focus({preventScroll: true});
  scena?.odznacz();
}
function przeswietl(wlaczone) {
  rentgen = wlaczone;
  zaznaczWidok();
  scena?.rentgen(rentgen);
}
function pokazWidok(nazwa) {
  widok = nazwa;
  if (czesc) pokazListe();
  zaznaczWidok();
  uloz();
  $('panel').scrollTop = 0;
  $('podpowiedz').hidden = true;
  scena?.widok(nazwa);
}

rysujListe($('lista'), dane, id => pokazCzesc(id, null, true));
uloz();
$('widoki').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) pokazWidok(b.dataset.widok);
});
$('rentgen').addEventListener('click', () => { zamknijKolory(); przeswietl(!rentgen); });
addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!$('kolory').hidden) { zamknijKolory(); $('lakier').focus(); }
  else if (czesc) pokazListe(true);
});

/* ---------- zapis ---------- */

let odswiezPrzebieg = () => {};
const magazyn = stworzMagazyn({naZmiane: stan => odswiezPrzebieg(stan)});
{
  const przebieg = panelPrzebiegu(magazyn);
  odswiezPrzebieg = przebieg.odswiez;
  $('teraz').replaceChildren(przebieg.sekcja, probaPrzypomnienia());
  magazyn.start();
}

/* ---------- lakier i grill ---------- */

function zamknijKolory() {
  $('kolory').hidden = true;
  $('lakier').setAttribute('aria-expanded', 'false');
}
function ustawLakier() {
  const l = lakier();
  $('lakier').style.setProperty('--kolor', l.kolor);
  scena?.lakier(l.kolor, l.perla);
}
rysujLakiery({
  probki: $('probki'), nazwa: $('nazwa-lakieru'), wybrany: wyglad.lakier,
  naLakier: l => { wyglad.lakier = l.kod; pamiec.zapisz(wyglad); ustawLakier(); },
});
$('grill').checked = wyglad.grillWKolorze;
$('grill').addEventListener('change', e => {
  wyglad.grillWKolorze = e.target.checked;
  pamiec.zapisz(wyglad);
  scena?.grill(wyglad.grillWKolorze);
});
$('lakier').addEventListener('click', () => {
  const otworz = $('kolory').hidden;
  $('kolory').hidden = !otworz;
  $('lakier').setAttribute('aria-expanded', otworz);
});
$('plotno').addEventListener('pointerdown', () => { zamknijKolory(); $('podpowiedz').hidden = true; });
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
    canvas: $('plotno'),
    nakladka: {kropki: $('kropki'), numery: $('numery'), metka: $('metka'), odnosnik: $('odnosnik'), cel: $('cel'), przycisk: $('przybory'), pasek: $('widoki')},
    dane,
    naWybor: (id, obiekt) => pokazCzesc(id, obiekt),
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
  $('podpowiedz').hidden = !!czesc;
  new MutationObserver(() => scena.motyw()).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => scena.motyw());
  if (rentgen) scena.rentgen(true);
  if (widok !== 'nadwozie') scena.widok(widok);
  if (czesc) scena.wybierz(czesc, null, widok);
  window.scenaTest = scena;
} catch (e) {
  console.warn('3D niedostępne:', e);
  blad3D('Ta przeglądarka nie pokazała modelu 3D. Lista części działa bez niego.');
}

/* ---------- po publikacji nowej wersji wraca otwarta karta ---------- */

const wroc = d => {
  if (d?.widok && d.widok !== widok) pokazWidok(d.widok);
  if (d?.rentgen) przeswietl(true);
  if (d?.czesc) pokazCzesc(d.czesc);
};
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({widok, rentgen, czesc}));
if (hot?.ready) hot.ready(wroc); else if (hot?.data) wroc(hot.data);
