// Przykładowa historia auta do testów. Daty liczą się od dziś, więc terminy wychodzą zawsze takie same.
const dzien = ile => {
  const d = new Date(), x = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ile);
  return [x.getFullYear(), x.getMonth() + 1, x.getDate()].map(n => String(n).padStart(2, '0')).join('-');
};
const wpis = (ile, dane) => ({...dane, dzien: dzien(ile), zapisano: `${dzien(ile)}T10:00:00.000Z`});

const przyklad = () => ({
  'car/profile': {start: dzien(87), jazda: 'B', jazdaOdpowiedz: 'B', klima: 'tak', abs: 'nie', zegary: 'obrotomierz', most: '8 1/4', cisnienie: {przod: '2,3 bar', tyl: '2,3 bar'}},
  'odometer/a': wpis(87, {km: 183100}),
  'odometer/b': wpis(7, {km: 187400}),
  'services/z1': wpis(86, {zadanie: 'zerowy', km: 183100}),
  'services/o1': wpis(84, {zadanie: 'olej', km: 183200, koszt: 320, notatka: 'Olej 10W-30 i filtr z gwintem calowym'}),
  'services/k1': wpis(22, {zadanie: 'kontrola', km: 186900, punkty: {opony: 'uwaga', akumulator: 'ok'}, uwagi: [{punkt: 'opony', tekst: 'Pęknięcia na boku prawej tylnej'}]}),
  'services/s1': wpis(605, {zadanie: 'swiece', km: null, okolo: true}),
  'services/c1': wpis(1060, {zadanie: 'chlodniczy', km: 160000, okolo: true}),
});
module.exports = {dzien, przyklad};
