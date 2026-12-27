// Opieka nad autem: przebieg i próba przypomnienia. Ekrany terminów dojdą tutaj.
import {el} from './ui.js';
import {dzisiaj, ostatniPrzebieg, OPIS_STATUSU, opisBledu} from './store.js';
import {probnePrzypomnienie} from './ics.js';

export const liczba = n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
export const pelnaData = d => new Date(`${d}T12:00`).toLocaleDateString('pl-PL', {day: 'numeric', month: 'long', year: 'numeric'});

// „187 400”, „187.400” i „187400,5” znaczą to samo: części dziesiętne odpadają.
export const czytajKm = t => Number(t.trim().replace(/[.,]\d{1,2}$/, '').replace(/\D/g, ''));

/** Pole przebiegu. Odświeża tylko teksty, więc wpisywana liczba nie znika, gdy przyjdą dane z drugiego urządzenia. */
export function panelPrzebiegu(magazyn) {
  let numer = null, potwierdzone = null;
  const wartosc = el('strong'), kiedy = el('span', {class: 'cicho'});
  const zmien = el('button', {type: 'button', class: 'drugi', 'aria-expanded': 'false', 'aria-controls': 'przebieg-form', onclick: () => otworz(true)}, 'Wpisz');
  const pole = el('input', {id: 'km', type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: 10, 'aria-describedby': 'przebieg-stan'});
  const zapisz = el('button', {type: 'submit', class: 'glowny'}, 'Zapisz');
  const form = el('form', {id: 'przebieg-form', hidden: '', novalidate: '', onsubmit: wyslij},
    el('label', {for: 'km'}, 'Ile kilometrów pokazuje licznik?'),
    el('div', {class: 'pole'}, pole, el('span', {'aria-hidden': 'true'}, 'km')),
    el('div', {class: 'przyciski'}, zapisz, el('button', {type: 'button', class: 'drugi', onclick: () => otworz(false)}, 'Anuluj')));
  const komunikat = el('p', {id: 'przebieg-stan', role: 'status'});
  const sekcja = el('section', {id: 'przebieg'},
    el('div', {class: 'wiersz'}, el('p', {}, 'Przebieg', el('br'), wartosc, ' ', kiedy), zmien), form, komunikat);

  function otworz(tak) {
    form.hidden = !tak;
    zmien.hidden = tak;
    zmien.setAttribute('aria-expanded', tak);
    komunikat.textContent = '';
    potwierdzone = null;
    if (tak) { pole.value = ''; numer = null; pole.focus(); } else zmien.focus();
  }
  async function wyslij(e) {
    e.preventDefault();
    const km = czytajKm(pole.value), ostatni = ostatniPrzebieg(magazyn.stan);
    if (!(km > 0 && km < 1e6)) { komunikat.textContent = 'Wpisz liczbę z licznika, same cyfry.'; pole.focus(); return; }
    if (ostatni && km < ostatni.km && potwierdzone !== km) {
      potwierdzone = km;
      komunikat.textContent = `To mniej niż ostatnio (${liczba(ostatni.km)} km, ${pelnaData(ostatni.dzien)}). Popraw liczbę. Jeśli licznik naprawdę tyle pokazuje, zapisz jeszcze raz.`;
      return;
    }
    zapisz.disabled = true;
    komunikat.textContent = 'Zapisuję.';
    try {
      numer ??= magazyn.nowyNumer('przebiegi');
      await magazyn.zapisz('przebiegi', numer, {km, dzien: dzisiaj()});
      otworz(false);
      komunikat.textContent = 'Zapisano.';
    } catch (blad) { komunikat.textContent = opisBledu(blad); }
    zapisz.disabled = false;
  }
  function odswiez(stan) {
    const ostatni = ostatniPrzebieg(stan), gotowe = stan.status === 'gotowe';
    wartosc.textContent = ostatni ? `${liczba(ostatni.km)} km` : gotowe ? 'jeszcze nie wpisano' : '';
    kiedy.textContent = ostatni ? pelnaData(ostatni.dzien) : '';
    zmien.textContent = ostatni ? 'Zmień' : 'Wpisz';
    zmien.disabled = !gotowe;
    if (!gotowe) komunikat.textContent = OPIS_STATUSU[stan.status];
    else if (Object.values(OPIS_STATUSU).includes(komunikat.textContent)) komunikat.textContent = '';
  }
  odswiez(magazyn.stan);
  return {sekcja, odswiez};
}

const OPIS_PLIKU = {
  declined: 'Plik nie został zapisany. Dotknij jeszcze raz, gdy zechcesz.',
  rate_limited: 'Okno zapisu jest już otwarte albo było ich za dużo. Odczekaj chwilę i spróbuj ponownie.',
};

/** Próba, czy iPhone przyjmie plik do kalendarza i sam się odezwie. */
export function probaPrzypomnienia(claude = globalThis.claude) {
  let pliki = null;
  const przycisk = el('button', {type: 'button', class: 'glowny', disabled: '', onclick: klik}, 'Zapisz próbne przypomnienie');
  const komunikat = el('p', {id: 'proba-stan', role: 'status'});
  async function klik() {                                      // zapis od razu w kliknięciu, inaczej przeglądarka pyta drugi raz
    const start = new Date(Math.ceil(Date.now() / 60000 + 10) * 60000);
    const godzina = start.toLocaleTimeString('pl-PL', {hour: '2-digit', minute: '2-digit'});
    try {
      await pliki.save({filename: 'jeep-proba.ics', data: probnePrzypomnienie(start)});
      komunikat.textContent = `Teraz otwórz ten plik i dodaj wydarzenie do Kalendarza. iPhone ma się odezwać o\u00a0${godzina}.`;
    } catch (blad) {
      komunikat.textContent = OPIS_PLIKU[blad?.code] ?? 'Tu nie da się zapisać pliku. Otwórz tę stronę na MacBooku i spróbuj tam.';
    }
  }
  (claude?.use?.('downloads') ?? Promise.resolve(null)).catch(() => null).then(p => {
    pliki = p;
    przycisk.disabled = !p;
    if (!p) komunikat.textContent = 'Zapis pliku działa tylko na stronie otwartej w Claude.';
  });
  return el('section', {id: 'proba'},
    el('h3', {}, 'Próba przypomnienia'),
    el('p', {}, 'Strona sama nie wyśle powiadomienia, ale może to zrobić Kalendarz. Sprawdź, czy iPhone przyjmie od niej wydarzenie.'),
    przycisk, komunikat,
    el('p', {class: 'cicho'}, 'Gdy iPhone nie chce otworzyć pliku, zapisz go na MacBooku i otwórz tam. Wydarzenie przejdzie na telefon, jeśli używasz kalendarza iCloud.'));
}
