// Wspólne klocki strony, lista i karta części oraz wybór lakieru. Działa także bez 3D.

// Lakiery rocznika 1999 (s. 1697). TCN dobrany do zdjęć auta, pozostałe barwy na oko.
export const LAKIERY = [
  {kod: 'TCN', nazwa: 'Deep Amethyst', kolor: '#383648', perla: true},
  {kod: 'VB3', nazwa: 'Intense Blue', kolor: '#1c3f8c', perla: true},
  {kod: 'PR4', nazwa: 'Flame Red', kolor: '#b1121b', perla: false},
  {kod: 'VEA', nazwa: 'Chili Pepper Red', kolor: '#74121d', perla: true},
  {kod: 'SG8', nazwa: 'Forest Green', kolor: '#1c3a2e', perla: true},
  {kod: 'RJP', nazwa: 'Medium Fern', kolor: '#54715f', perla: true},
  {kod: 'WTD', nazwa: 'Desert Sand', kolor: '#b7a383', perla: false},
  {kod: 'TQ7', nazwa: 'Gunmetal', kolor: '#5a6166', perla: true},
  {kod: 'DX8', nazwa: 'Black', kolor: '#0f1012', perla: false},
  {kod: 'SW1', nazwa: 'Stone White', kolor: '#e4e3dc', perla: false},
];

// Spójnik nie zostaje sam na końcu wiersza, a liczba nie rozstaje się z jednostką.
const spojniki = /(^|[\s„(])([aiouwz]) /gi;
const twarde = t => t.replace(spojniki, '$1$2\u00a0').replace(spojniki, '$1$2\u00a0').replace(/(\d) (?=(?:km|V|l|mm|cm|m|N·m|bar|°C|zł)(?![\p{L}\d]))/gu, '$1\u00a0')
  .replace(/(^|[\s(])s\. (?=\d)/g, '$1s.\u00a0').replace(/(\d–)(?=\d)/g, '$1\u2060');

// Tekst zawsze trafia do strony jako tekst, nigdy jako HTML.
export function el(znacznik, cechy = {}, ...dzieci) {
  const e = document.createElement(znacznik);
  for (const [k, w] of Object.entries(cechy)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), w);
    else if (k === 'class') e.className = w;
    else if (w !== null && w !== undefined) e.setAttribute(k, w);
  }
  e.append(...dzieci.filter(d => d !== null && d !== undefined && d !== false).map(d => typeof d === 'string' ? twarde(d) : d));
  return e;
}

/** Podmienia treść i oddaje fokus przyciskowi o tym samym `data-k`, gdy dane odświeżą się pod palcem. */
export function podmien(cel, ...dzieci) {
  const k = cel.contains(document.activeElement) && document.activeElement.dataset.k;
  cel.replaceChildren(...dzieci.filter(Boolean));
  if (k) cel.querySelector(`[data-k="${CSS.escape(k)}"]`)?.focus({preventScroll: true});
}

export const pelnaData = d => new Date(`${d}T12:00`).toLocaleDateString('pl-PL', {day: 'numeric', month: 'long', year: 'numeric'});
// „187 400”, „187.400” i „187400,5” znaczą to samo: części dziesiętne odpadają. Puste pole daje 0.
export const czytajKm = t => Number(t.trim().replace(/[.,]\d{1,2}$/, '').replace(/\D/g, ''));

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

export const powrot = app => el('button', {id: 'wroc', type: 'button', onclick: () => app.wroc()}, strzalka(), el('span', {}, app.dokad()));

export const zdanie = z => typeof z === 'string' ? [z] : [z.t, ' ', el('span', {class: 'nasze'}, '(nasza rada)')];

export const strony = s => {                                          // 18, 236–237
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
        el('li', {}, el('button', {type: 'button', 'data-czesc': c.id, 'data-k': `l-${c.id}`, onclick: () => naWybor(c.id)},
          el('span', {}, c.nazwa), el('small', {}, c.skrot)))))
    )),
  );
}

// Lista zaczyna się od tego, co właśnie widać na aucie.
const NAJPIERW = {nadwozie: 'zewnatrz', silnik: 'sprawdzasz', spod: 'pod_autem'};
export function ulozListe(cel, widok) {
  const kolejnosc = ['sprawdzasz', 'wymieniasz', 'poznaj', 'pod_autem', 'zewnatrz'], pierwsza = NAJPIERW[widok];
  const grupy = [pierwsza, ...kolejnosc.filter(g => g !== pierwsza)];
  if ([...cel.children].some((s, i) => s.dataset.grupa !== grupy[i])) cel.append(...grupy.map(g => cel.querySelector(`[data-grupa=${g}]`)));
  return pierwsza;
}

export const kroki = lista => lista.length > 1 ? el('ol', {class: 'kroki'}, ...lista.map(k => el('li', {}, ...zdanie(k)))) : el('p', {}, ...zdanie(lista[0]));
export const uwaga = z => el('div', {class: 'uwaga'}, el('h3', {}, 'Uwaga'), el('p', {}, ...zdanie(z)));

/** `zadania`: wiersze zadań, które dotyczą tej części. */
export function rysujKarte(cel, c, app, zadania) {
  podmien(cel,
    powrot(app),
    el('h2', {tabindex: '-1'}, c.nazwa),
    el('p', {class: 'en'}, c.zrodlo ? 'W katalogu części: ' : 'W instrukcji: ', el('span', {lang: 'en'}, c.en)),
    ...(c.gdzie ? [el('h3', {}, 'Gdzie jest'), el('p', {}, c.gdzie)] : []),
    ...(c.poco ? [el('h3', {}, 'Do czego służy'), el('p', {}, c.poco)] : []),
    ...(c.kroki?.length ? [el('h3', {}, 'Co zrobić'), kroki(c.kroki)] : []),
    c.uwaga && uwaga(c.uwaga),
    ...(zadania.length ? [el('h3', {}, 'Zadania przy tej części'), el('ul', {class: 'zadania'}, ...zadania)] : []),
    el('p', {class: 'zrodlo'}, `Źródło: ${c.zrodlo ?? `instrukcja serwisowa, s. ${strony(c.strony)}.`}`),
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
