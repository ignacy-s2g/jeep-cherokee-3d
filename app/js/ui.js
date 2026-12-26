// Lista części, karta części i wybór lakieru. Działa także bez 3D.

// Lakiery rocznika 1999 (s. 1697). Barwy na ekranie są dobrane na oko.
export const LAKIERY = [
  {kod: 'VB3', nazwa: 'Intense Blue', kolor: '#1c3f8c', perla: true},
  {kod: 'PR4', nazwa: 'Flame Red', kolor: '#b1121b', perla: false},
  {kod: 'VEA', nazwa: 'Chili Pepper Red', kolor: '#74121d', perla: true},
  {kod: 'SG8', nazwa: 'Forest Green', kolor: '#1c3a2e', perla: true},
  {kod: 'RJP', nazwa: 'Medium Fern', kolor: '#54715f', perla: true},
  {kod: 'TCN', nazwa: 'Deep Amethyst', kolor: '#3b2447', perla: true},
  {kod: 'WTD', nazwa: 'Desert Sand', kolor: '#b7a383', perla: false},
  {kod: 'TQ7', nazwa: 'Gunmetal', kolor: '#5a6166', perla: true},
  {kod: 'DX8', nazwa: 'Black', kolor: '#0f1012', perla: false},
  {kod: 'SW1', nazwa: 'Stone White', kolor: '#e4e3dc', perla: false},
];

// Tekst zawsze trafia do strony jako tekst, nigdy jako HTML.
function el(znacznik, cechy = {}, ...dzieci) {
  const e = document.createElement(znacznik);
  for (const [k, w] of Object.entries(cechy)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), w);
    else if (k === 'class') e.className = w;
    else if (w !== null && w !== undefined) e.setAttribute(k, w);
  }
  e.append(...dzieci.filter(d => d !== null && d !== undefined && d !== false));
  return e;
}

const strzalka = () => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('width', 22);
  s.setAttribute('height', 22);
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  for (const [k, w] of Object.entries({d: 'M15 5l-7 7 7 7', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'})) p.setAttribute(k, w);
  s.append(p);
  return s;
};

const zdanie = z => typeof z === 'string' ? [z] : [z.t, ' ', el('span', {class: 'nasze'}, '(nasza rada)')];

const strony = s => {                                          // 18, 236–237
  const zakresy = [];
  for (const n of s) {
    const z = zakresy.at(-1);
    if (z && n === z[1] + 1) z[1] = n; else zakresy.push([n, n]);
  }
  return zakresy.map(([a, b]) => a === b ? `${a}` : `${a}–${b}`).join(', ');
};

export function rysujListe(cel, dane, naWybor) {
  cel.replaceChildren(
    ...dane.grupy.map(g => el('section', {'data-grupa': g.id},
      el('h2', {}, g.nazwa),
      el('p', {}, g.opis),
      el('ul', {}, ...dane.czesci.filter(c => c.grupa === g.id).map(c =>
        el('li', {}, el('button', {type: 'button', 'data-czesc': c.id, onclick: () => naWybor(c.id)},
          el('span', {}, c.nazwa), el('small', {}, c.skrot)))))
    )),
    el('section', {id: 'proba'},
      el('h2', {}, 'Oceń tę próbę'),
      el('p', {}, 'Zanim powstanie reszta, trzeba wiedzieć, czy model jest dobry. Odpisz w rozmowie:'),
      el('ul', {},
        el('li', {}, 'Czy od razu widać, że to Cherokee?'),
        el('li', {}, 'Czy auto obraca się płynnie?'),
        el('li', {}, 'Czy trafiasz w część, której chcesz dotknąć?')),
      el('p', {id: 'plynnosc'}, 'Obróć auto, a pokażę tu zmierzoną płynność.'),
      el('p', {class: 'nasze'}, 'Tryb niskiego zużycia energii ogranicza iPhone’a do 30 klatek na sekundę.')),
  );
}

// Zakładka „Nadwozie” zaczyna od tego, co widać na aucie, pozostałe od części pod maską.
export function ulozListe(cel, widok) {
  const zewnatrz = cel.querySelector('[data-grupa=zewnatrz]'), pierwsza = cel.querySelector('[data-grupa=sprawdzasz]');
  if (widok === 'nadwozie') cel.prepend(zewnatrz);
  else if (cel.firstElementChild === zewnatrz) cel.querySelector('#proba').before(zewnatrz);
  return cel.firstElementChild === pierwsza ? 'silnik' : 'nadwozie';
}

export function rysujKarte(cel, c, naPowrot) {
  const kroki = c.kroki?.length ? [el('h3', {}, 'Co zrobić'), el(c.kroki.length > 1 ? 'ol' : 'p', {},
    ...(c.kroki.length > 1 ? c.kroki.map(k => el('li', {}, ...zdanie(k))) : zdanie(c.kroki[0])))] : [];
  cel.replaceChildren(
    el('button', {id: 'wroc', type: 'button', onclick: naPowrot}, strzalka(), 'Wszystkie części'),
    el('h2', {tabindex: '-1'}, c.nazwa),
    el('p', {class: 'en'}, 'W instrukcji: ', el('span', {lang: 'en'}, c.en)),
    ...(c.gdzie ? [el('h3', {}, 'Gdzie jest'), el('p', {}, c.gdzie)] : []),
    ...(c.poco ? [el('h3', {}, 'Do czego służy'), el('p', {}, c.poco)] : []),
    ...kroki,
    ...(c.uwaga ? [el('div', {class: 'uwaga'}, el('h3', {}, 'Uwaga'), el('p', {}, ...zdanie(c.uwaga)))] : []),
    el('p', {class: 'zrodlo'}, `Źródło: instrukcja serwisowa, s. ${strony(c.strony)}.`),
  );
}

export function rysujLakiery({probki, nazwa, wybrany, naLakier}) {
  const przyciski = LAKIERY.map(l => {
    const b = el('button', {type: 'button', role: 'radio', 'aria-checked': 'false', 'aria-label': `${l.nazwa}, kod ${l.kod}`, title: l.nazwa},
      el('span', {class: 'probka'}));
    b.style.setProperty('--kolor', l.kolor);
    b.addEventListener('click', () => { zaznacz(l.kod); naLakier(l); });
    return b;
  });
  function zaznacz(kod) {
    LAKIERY.forEach((l, i) => {
      przyciski[i].setAttribute('aria-checked', l.kod === kod);
      przyciski[i].tabIndex = l.kod === kod ? 0 : -1;
      if (l.kod === kod) nazwa.textContent = `${l.nazwa}, kod ${l.kod}`;
    });
  }
  probki.addEventListener('keydown', e => {
    const krok = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key];
    if (!krok) return;
    e.preventDefault();
    const b = przyciski[(przyciski.indexOf(document.activeElement) + krok + przyciski.length) % przyciski.length];
    b.focus();
    b.click();
  });
  probki.replaceChildren(...przyciski);
  zaznacz(wybrany);
}
