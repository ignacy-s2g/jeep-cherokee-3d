// Plik do kalendarza zgodny z RFC 5545. Strona nie może sama wysłać powiadomienia, robi to Kalendarz Apple.

export const ADRES = 'https://example.com/moj-jeep';

const dwa = n => String(n).padStart(2, '0');
const lokalny = d => `${d.getFullYear()}${dwa(d.getMonth() + 1)}${dwa(d.getDate())}T${dwa(d.getHours())}${dwa(d.getMinutes())}00`;
const wUtc = d => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
const tekst = s => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

// Wiersz ma najwyżej 75 bajtów, a ciąg dalszy zaczyna się od spacji. Nie dzielimy liter w środku.
function zawin(wiersz) {
  const bajty = z => new TextEncoder().encode(z).length, czesci = [''];
  for (const znak of wiersz) {
    if (bajty(czesci.at(-1)) + bajty(znak) > 75) czesci.push(' ');
    czesci[czesci.length - 1] += znak;
  }
  return czesci;
}

/** `wedlugZegara`: godzina taka sama w każdej strefie i po zmianie czasu; bez tego chwila jest bezwzględna. */
export function plikKalendarza({uid, start, minuty, tytul, opis, regula, wedlugZegara, teraz = new Date()}) {
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Moj Jeep Cherokee//Terminy//PL', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${wUtc(teraz)}`,
    `DTSTART:${wedlugZegara ? lokalny(start) : wUtc(start)}`,
    `DURATION:PT${minuty}M`,
    ...(regula ? [`RRULE:${regula}`] : []),
    `SUMMARY:${tekst(tytul)}`,
    `DESCRIPTION:${tekst(opis)}`,
    `URL:${ADRES}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${tekst(tytul)}`, 'TRIGGER:PT0S', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].flatMap(zawin).join('\r\n') + '\r\n';
}

export function pierwszaSobota(od, godzina = 10) {
  for (let m = 0; ; m++) {
    const d = new Date(od.getFullYear(), od.getMonth() + m, 1, godzina);
    d.setDate(1 + (6 - d.getDay() + 7) % 7);
    if (d > od) return d;
  }
}

// Stały numer: dodane drugi raz wydarzenie zastępuje pierwsze, a nie dubluje go.
export const kontrolaMiesieczna = (teraz = new Date()) => plikKalendarza({
  uid: '7f1c5c0e-5b0e-4c55-9d0e-3a2f8f0c4b11', start: pierwszaSobota(teraz), minuty: 30, teraz, wedlugZegara: true,
  regula: 'FREQ=MONTHLY;BYDAY=1SA',
  tytul: 'Jeep: kontrola miesięczna',
  opis: `Osiem punktów, bez narzędzi. Strona poprowadzi Cię po aucie i pokaże, co jest na teraz.\n${ADRES}`,
});

export const probnePrzypomnienie = (start, teraz = new Date()) => plikKalendarza({
  uid: crypto.randomUUID(), start, minuty: 5, teraz,
  tytul: 'Jeep: próbne przypomnienie',
  opis: 'Jeśli to widzisz, przypomnienia działają. To wydarzenie możesz usunąć.',
});
