// Rozpakowuje model zapisany jako gzip. Własna funkcja, bo Safari umie to samo dopiero od iOS 16.4.

// RFC 1951. Długości i odległości powtórzeń: wartość początkowa i liczba dodatkowych bitów.
const DODATKI = (n, krok) => Array.from({length: n}, (_, i) => Math.max(0, (i >> krok) - 1));
const POCZATKI = (bity, od) => bity.map((_, i) => bity.slice(0, i).reduce((s, b) => s + (1 << b), od));
const BITY_D = [...DODATKI(28, 2), 0], BITY_O = DODATKI(30, 1);
const DLUGOSC = POCZATKI(BITY_D, 3), ODLEGLOSC = POCZATKI(BITY_O, 1);
DLUGOSC[28] = 258;
const KOLEJNOSC = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

/** Tablica kodów Huffmana: najbliższe bity strumienia → symbol i długość jego kodu. */
function tablica(dlugosci) {
  const max = Math.max(...dlugosci), t = new Uint16Array(1 << max);
  let kod = 0;
  for (let d = 1; d <= max; d++, kod <<= 1) {
    dlugosci.forEach((x, symbol) => {
      if (x !== d) return;
      let odwrocony = 0;
      for (let i = 0; i < d; i++) odwrocony |= (kod >> i & 1) << d - 1 - i;
      for (let i = odwrocony; i < t.length; i += 1 << d) t[i] = symbol << 4 | d;
      kod++;
    });
  }
  return {t, maska: t.length - 1};
}

/** Bajty gzip → rozpakowane bajty. Nagłówek ma dokładnie 10 bajtów: model/build_xj.py nie zapisuje w nim nic więcej. */
export function rozpakuj(z) {
  const wyn = new Uint8Array(new DataView(z.buffer, z.byteOffset + z.length - 4, 4).getUint32(0, true));
  let p = 10, zapas = 0, ile = 0, k = 0, ostatni;
  const bity = n => {
    while (ile < n) { zapas |= z[p++] << ile; ile += 8; }
    const w = zapas & (1 << n) - 1;
    zapas >>>= n;
    ile -= n;
    return w;
  };
  const symbol = ({t, maska}) => {
    while (ile < 15 && p < z.length) { zapas |= z[p++] << ile; ile += 8; }
    const w = t[zapas & maska], d = w & 15;
    zapas >>>= d;
    ile -= d;
    return w >> 4;
  };
  do {
    ostatni = bity(1);
    const rodzaj = bity(2);
    if (rodzaj === 0) {                                       // bez pakowania
      p -= ile >> 3;
      zapas = ile = 0;
      const n = z[p] | z[p + 1] << 8;
      wyn.set(z.subarray(p + 4, p + 4 + n), k);
      p += 4 + n;
      k += n;
      continue;
    }
    let litery, odleglosci;
    if (rodzaj === 1) {
      litery = tablica(Array.from({length: 288}, (_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8));
      odleglosci = tablica(new Array(30).fill(5));
    } else {
      const nl = bity(5) + 257, no = bity(5) + 1, nk = bity(4) + 4, kody = new Array(19).fill(0), dl = [];
      for (let i = 0; i < nk; i++) kody[KOLEJNOSC[i]] = bity(3);
      const t = tablica(kody);
      while (dl.length < nl + no) {
        const s = symbol(t);
        if (s < 16) dl.push(s);
        else if (s === 16) dl.push(...new Array(3 + bity(2)).fill(dl[dl.length - 1]));
        else dl.push(...new Array(s === 17 ? 3 + bity(3) : 11 + bity(7)).fill(0));
      }
      litery = tablica(dl.slice(0, nl));
      odleglosci = tablica(dl.slice(nl));
    }
    for (let s; (s = symbol(litery)) !== 256;) {
      if (s < 256) { wyn[k++] = s; continue; }
      const n = DLUGOSC[s - 257] + bity(BITY_D[s - 257]), o = symbol(odleglosci), skad = k - ODLEGLOSC[o] - bity(BITY_O[o]);
      for (let i = 0; i < n; i++) wyn[k++] = wyn[skad + i];
    }
  } while (!ostatni);
  return wyn;
}
