// Terminy zadań. Czyste funkcje: bez strony, bez bazy i bez zegara, dzisiejszy dzień przychodzi z zewnątrz.
// Dzień to napis 'YYYY-MM-DD'. Liczymy w UTC, więc zmiana czasu na letni nie przesuwa terminów.

export const STATUSY = {zalegle: 'Zaległe', sprawdz: 'Do sprawdzenia', wkrotce: 'Wkrótce', ok: 'W porządku'};

// „Wkrótce” to ostatnie 20% odstępu, najwcześniej 1000 km lub 35 dni przed terminem. Kontrole w pierwsze
// soboty miesiąca dzieli najwyżej 35 dni, więc każde zadanie pokaże się przy jednej z nich przed terminem.
const OKNO = {czesc: .2, km: 1000, dni: 35};
const MIN_DNI = 14;                                            // z bliższych odczytów nie zgadujemy tempa jazdy
const DOBA = 864e5;

const ms = dzien => Date.parse(`${dzien}T00:00:00Z`);
const zapisz = t => new Date(t).toISOString().slice(0, 10);
export const dniMiedzy = (a, b) => Math.round((ms(b) - ms(a)) / DOBA);
export const dodajDni = (dzien, n) => zapisz(ms(dzien) + n * DOBA);
export function dodajMiesiace(dzien, n) {
  const [r, m, d] = dzien.split('-').map(Number), koniec = new Date(Date.UTC(r, m + n, 0)).getUTCDate();
  return zapisz(Date.UTC(r, m - 1 + n, Math.min(d, koniec)));
}
export const wedlugDnia = (a, b) => a.dzien.localeCompare(b.dzien) || String(a.zapisano).localeCompare(String(b.zapisano));

/**
 * Stany licznika z pola przebiegu i z wpisów, od najstarszego. Kilometry „mniej więcej” się nie liczą.
 * Licznik się nie cofa, więc literówkę zdradza to, że nie pasuje do reszty: bierzemy najdłuższy
 * ciąg rosnący, który kończy się na ostatnim odczycie, a z równie długich ten z mniejszym skokiem.
 */
export function odczyty({przebiegi = [], wpisy = []}) {
  const lista = [...przebiegi, ...wpisy.filter(w => Number.isInteger(w.km) && !w.okolo && !w.kmOkolo)].sort(wedlugDnia);
  const ile = [], przed = [], dobre = [];
  lista.forEach((o, i) => {
    ile[i] = 1;
    przed[i] = -1;
    for (let j = 0; j < i; j++) {
      if (lista[j].km > o.km || ile[j] + 1 < ile[i]) continue;
      if (ile[j] + 1 > ile[i] || lista[j].km >= lista[przed[i]].km) { ile[i] = ile[j] + 1; przed[i] = j; }
    }
  });
  for (let i = lista.length - 1; i >= 0; i = przed[i]) dobre.unshift(lista[i]);
  return dobre;
}

/** Odczyt, z którym kłóci się nowa liczba: wcześniej było więcej kilometrów albo później mniej. */
export function sprzecznosc(stan, dzien, km) {
  const lista = odczyty(stan);
  return lista.filter(o => o.dzien <= dzien && o.km > km).at(-1) ?? lista.find(o => o.dzien > dzien && o.km < km) ?? null;
}

/** Ostatni odczyt, od którego do nowej liczby jest nienaturalnie daleko: pewnie dodatkowa cyfra. */
export function skok(stan, dzien, km) {
  const o = odczyty(stan).at(-1);
  return o && km - o.km > Math.max(5000, 1000 * dniMiedzy(o.dzien, dzien)) ? o : null;
}

/** Przegląd przerwany w połowie. Kontrola trwa czasem cały dzień, bo zaczyna się na zimnym silniku, a kończy po jeździe. */
export const zaczety = (stan, id) => stan.wpisy.filter(w => w.wTrakcie && w.zadanie === id).sort(wedlugDnia).at(-1) ?? null;

/** Kilometry na dzień z dwóch odczytów oddalonych o co najmniej 14 dni, w miarę możności z ostatniego roku. */
export function tempo(lista) {
  const koniec = lista.at(-1), wczesniej = lista.filter(o => dniMiedzy(o.dzien, koniec.dzien) >= MIN_DNI);
  const start = wczesniej.find(o => dniMiedzy(o.dzien, koniec.dzien) <= 365) ?? wczesniej.at(-1);
  const wynik = start ? (koniec.km - start.km) / dniMiedzy(start.dzien, koniec.dzien) : 0;
  return wynik > 0 ? wynik : null;
}

/** Harmonogram B (trudne warunki) nie podaje miesięcy, więc bierzemy je z A i oznaczamy jako nasze. */
export function odstep(zadanie, jazda) {
  const {A = {}, B} = zadanie.odstep ?? {};
  if (jazda !== 'B' || !B) return {km: A.km ?? null, mies: A.mies ?? null, naszeMiesiace: false};
  return {km: B.km ?? A.km ?? null, mies: B.mies ?? A.mies ?? null, naszeMiesiace: !B.mies && !!A.mies && !zadanie.nasze};
}

/**
 * Stan jednego zadania. `spi` znaczy, że nie ma czego pokazywać: praca jednorazowa jest zrobiona
 * albo zdarzenie (głęboka woda, zdjęte koło) się nie wydarzyło.
 */
export function termin(zadanie, stan, dzis) {
  const ostatni = stan.wpisy.filter(w => w.zadanie === zadanie.id && !w.wTrakcie).sort(wedlugDnia).at(-1) ?? null;
  const o = odstep(zadanie, stan.profil?.jazda);
  const t = {status: 'ok', powod: null, spi: false, ostatni, odstep: o,
    doKm: null, zostaloKm: null, doDnia: null, zostaloDni: null, prognoza: null, bezKm: false};
  if (zadanie.zdarzenie) return ostatni?.zdarzenie ? {...t, status: 'sprawdz', powod: 'zdarzenie'} : {...t, spi: true};
  if (!ostatni) return {...t, status: 'sprawdz', powod: 'brak wpisu'};
  if (zadanie.raz) return {...t, spi: true};

  const lista = odczyty(stan), licznik = lista.at(-1);
  if (o.mies) {
    t.doDnia = dodajMiesiace(ostatni.dzien, o.mies);
    t.zostaloDni = dniMiedzy(dzis, t.doDnia);
  }
  if (o.km && ostatni.km && licznik) {
    t.doKm = ostatni.km + o.km;
    t.zostaloKm = t.doKm - licznik.km;
    const naDzien = tempo(lista);
    if (naDzien) t.prognoza = dodajDni(licznik.dzien, Math.round(t.zostaloKm / naDzien));
  }
  t.bezKm = !!o.km && t.zostaloKm === null;
  if (t.bezKm && !o.mies) return {...t, status: 'sprawdz', powod: 'brak przebiegu'};

  const oknoKm = Math.min(OKNO.km, OKNO.czesc * o.km);
  const oknoDni = o.mies ? Math.min(OKNO.dni, OKNO.czesc * dniMiedzy(ostatni.dzien, t.doDnia)) : OKNO.dni;
  const poKm = t.zostaloKm !== null && t.zostaloKm <= 0;
  const poDniach = t.zostaloDni !== null && t.zostaloDni < -(zadanie.zapas ?? 0);
  if (poKm || poDniach) return {...t, status: 'zalegle', powod: poKm ? 'km' : 'czas'};
  if (t.zostaloKm !== null && t.zostaloKm <= oknoKm) return {...t, status: 'wkrotce', powod: 'km'};
  if (t.zostaloDni !== null && t.zostaloDni <= oknoDni) return {...t, status: 'wkrotce', powod: 'czas'};
  if (t.prognoza && dniMiedzy(dzis, t.prognoza) <= oknoDni) return {...t, status: 'wkrotce', powod: 'prognoza'};
  return t;
}

/** Rzeczy zaznaczone w przewodniku jako „Coś nie gra”. Znikają, gdy ktoś je zamknie albo gdy w późniejszym przeglądzie
    ten sam punkt dostał nową odpowiedź. Najnowsze pierwsze. */
export function otwarteUwagi(stan) {
  const pozniej = new Set(), otwarte = [];
  for (const w of [...stan.wpisy].sort(wedlugDnia).reverse()) {
    for (const u of w.uwagi ?? []) if (!u.zamknieta && !pozniej.has(`${w.zadanie} ${u.punkt}`)) otwarte.push({...u, wpis: w});
    for (const [punkt, wynik] of Object.entries(w.punkty ?? {})) if (wynik !== 'pominiete') pozniej.add(`${w.zadanie} ${punkt}`);
  }
  return otwarte;
}

const KOLEJNOSC = Object.keys(STATUSY);
const pilne = s => s === 'zalegle' || s === 'sprawdz' ? 0 : 1;
/** Zadania z terminami. Najpierw zaczęte, potem zaległe i nieznane, w nich bezpieczeństwo (waga 1), potem chłodzenie i olej, potem reszta. */
export function terminy(zadania, stan, dzis) {
  return zadania.map(zadanie => ({zadanie, zaczety: zaczety(stan, zadanie.id), ...termin(zadanie, stan, dzis)})).sort((a, b) =>
    !a.zaczety - !b.zaczety || pilne(a.status) - pilne(b.status) || a.zadanie.waga - b.zadanie.waga || KOLEJNOSC.indexOf(a.status) - KOLEJNOSC.indexOf(b.status));
}
export const doZrobienia = lista => lista.filter(t => t.zaczety || !t.spi && t.status !== 'ok');

// Opisy po polsku.
export const liczba = n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
export const odmiana = (n, jeden, kilka, wiele) =>
  `${liczba(n)}\u00a0${n === 1 ? jeden : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? kilka : wiele}`;
export const okres = dni => dni < 60 ? odmiana(dni, 'dzień', 'dni', 'dni') : odmiana(Math.round(dni / 30.44), 'miesiąc', 'miesiące', 'miesięcy');
const km = n => `${liczba(n)}\u00a0km`;

export function opisTerminu(t, dzis) {
  if (t.powod === 'zdarzenie') return 'po zdarzeniu';
  if (t.powod === 'brak wpisu') return t.zadanie?.raz ? 'jeszcze nie zrobione' : 'nie wiadomo, kiedy ostatnio';
  if (t.powod === 'brak przebiegu') return 'wpisz przebieg';
  if (t.status === 'zalegle') return `${t.powod === 'km' ? (t.zostaloKm ? km(-t.zostaloKm) : 'właśnie') : okres(-t.zostaloDni)} po terminie`.replace('właśnie po terminie', 'termin właśnie minął');
  if (t.powod === 'prognoza') {
    const dni = dniMiedzy(dzis, t.prognoza);
    return dni > 0 ? `za około ${okres(dni)}` : 'pewnie już teraz, wpisz przebieg';
  }
  if (t.zostaloDni !== null && t.zostaloDni < 0) return 'już pora';        // w zapasie po terminie
  if (t.status === 'wkrotce') return t.powod === 'km' ? `za ${km(t.zostaloKm)}` : t.zostaloDni ? `za ${okres(t.zostaloDni)}` : 'dziś';
  const reszta = [t.zostaloKm !== null && km(t.zostaloKm), t.zostaloDni !== null && okres(t.zostaloDni)].filter(Boolean);
  return reszta.length ? `za ${reszta.join(' lub ')}` : 'bez terminu';
}
