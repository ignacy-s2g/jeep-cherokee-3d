// Odczyt numeru VIN według tabeli ze s. 13 instrukcji. Strona zapisuje tylko wynik, nigdy sam numer.

const NAPED = {J: ['4x4', 'po lewej'], N: ['4x4', 'po prawej'], T: ['4x2', 'po lewej'], B: ['4x2', 'po prawej']};
const SKRZYNIA = {N: 'ręczna, 5 biegów', A: 'automat, 3 biegi', B: 'automat, 4 biegi'};
const DRZWI = {7: 2, 8: 4};
const SILNIK = {M: '2.5L diesel', P: '2.5L benzyna', S: '4.0L benzyna'};
const ROCZNIK = {V: 1997, W: 1998, X: 1999, Y: 2000, 1: 2001};
/** Pod takie auto zrobiona jest ta strona. */
export const NASZE = {naped: '4x4', kierownica: 'po lewej', skrzynia: 'automat, 4 biegi', drzwi: 4, silnik: '4.0L benzyna', rocznik: 1999};
const NAZWY = {naped: 'napęd', kierownica: 'kierownica', skrzynia: 'skrzynia', drzwi: 'drzwi boczne', silnik: 'silnik', rocznik: 'rocznik'};

// Cyfra kontrolna na dziewiątym miejscu, wzór z amerykańskich przepisów (49 CFR 565).
const WAGI = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];
const wartosc = z => /\d/.test(z) ? +z : 'ABCDEFGH'.indexOf(z) + 1 || 'JKLMN'.indexOf(z) + 1 || {P: 7, R: 9}[z] || 'STUVWXYZ'.indexOf(z) + 2;
const cyfra = vin => { const r = [...vin].reduce((s, z, i) => s + wartosc(z) * WAGI[i], 0) % 11; return r === 10 ? 'X' : String(r); };

/** {blad} albo {dane, inne: [czym auto różni się od naszego], literowka: true, gdy cyfra kontrolna się nie zgadza}. */
export function czytajVin(tekst) {
  const vin = tekst.toUpperCase().replace(/[\s.-]/g, '');
  if (/[IOQ]/.test(vin)) return {blad: 'W numerze VIN nie ma liter I, O ani Q. Zamiast nich wpisz cyfry 1 lub 0.'};
  if (/[^A-Z\d]/.test(vin)) return {blad: 'Numer VIN to same litery i cyfry.'};
  if (vin.length !== 17) return {blad: `Numer VIN ma 17 znaków, a tu jest ${vin.length}.`};
  if (!vin.startsWith('1J4')) return {blad: 'To nie jest numer Cherokee z 1999 roku. Powinien zaczynać się od 1J4.'};
  const [naped, kierownica] = NAPED[vin[4]] ?? [null, null];
  const dane = {naped, kierownica, skrzynia: SKRZYNIA[vin[5]] ?? null, drzwi: DRZWI[vin[6]] ?? null, silnik: SILNIK[vin[7]] ?? null, rocznik: ROCZNIK[vin[9]] ?? null};
  const inne = Object.keys(NASZE).filter(k => dane[k] !== NASZE[k]).map(k => `${NAZWY[k]}: ${dane[k] ?? 'nieznany kod'}`);
  return {dane, inne, literowka: cyfra(vin) !== vin[8]};
}
